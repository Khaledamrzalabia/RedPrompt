/**
 * RedPrompt cold-open — the cinematic that plays the first time a player registers.
 *
 * Design: a full-viewport overlay mounted above everything (including the laptop). It runs a short
 * noir "promo" for the game — title cards, a redacted dossier, a map that draws the thread between
 * the places you'll hit — and then, if the engine is live, a real in-game camera flyby that whisks
 * the player's ped through the four calibrated zones before returning them to where they started.
 *
 * The overlay is pure presentation (shadow DOM, CSS + Web Animations API, no per-frame JS, no
 * backdrop-filter over the WASM canvas). All engine contact is injected through `ColdOpenEngine`
 * so this module never imports the bridge and the two existing overlay tests stay untouched.
 *
 * Every exit — finished, skipped (Esc/Enter/click), tab hidden, or an engine error — runs the same
 * cleanup: restore the start position, drop the cinematic telemetry hold, remove the overlay.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Where the follow camera should face from a spot, with optional slow cinematic pan. */
export interface CameraView {
  /** World point to look towards. */
  look: { x: number; y: number };
  /** Camera tilt in radians; positive looks up. */
  pitch: number;
  /** Optional smooth camera sweep during the beat (yaw/pitch deltas in radians). */
  sweep?: { yaw?: number; pitch?: number; durationMs?: number };
}

export interface ColdOpenMapNode {
  id: string;
  name: string;
  pos: Vec3;
  kind?: "core" | "node";
}

export interface ColdOpenWaypoint {
  /** Zone id (for logs). */
  id: string;
  /** Short place name shown large in the lower third. */
  name: string;
  /** One-line hook under the name. */
  label: string;
  /** World position the ped is teleported to for this beat. */
  pos: Vec3;
  /** Camera framing for this beat; without it the camera keeps its heading. */
  view?: CameraView;
  /** How long to stay on black while the area loads (default 1400ms; another island needs more). */
  streamMs?: number;
}

/**
 * The engine surface the cinematic needs. Supplied by the game client (redprompt-client), which
 * owns WASM memory and the WS transport. Kept deliberately tiny and WASM-agnostic.
 */
export interface ColdOpenEngine {
  /** Player is in control: game is in the playing state and the ped is alive. */
  ready(): boolean;
  /** Current ped position, or null if it cannot be read. */
  readPosition(): Vec3 | null;
  /** Write `pos` into the ped every frame for `ms`, so the area streams in and the value sticks. */
  teleportHold(pos: Vec3, ms: number): Promise<void>;
  /**
   * Start continuously pinning the ped at `pos` (every frame) and return a stop function. The world
   * at a raw-written position has no collision streamed yet, so the ped free-falls unless it is
   * re-pinned every frame — this keeps it fixed for as long as the beat is on screen.
   */
  startPin(pos: Vec3, view?: CameraView): () => void;
  /** Toggle the transport's cinematic telemetry hold (so montage positions never reach Core). */
  setCinematic(active: boolean): void;
}

export interface ColdOpenDeps {
  engine: ColdOpenEngine;
  /** Where the flyby stops, in order. Only calibrated (non-approximate) zones should be passed. */
  waypoints: ColdOpenWaypoint[];
  /** Additional city network nodes shown on the tactical map to illustrate the full Vice City mesh. */
  networkNodes?: ColdOpenMapNode[];
  /**
   * Resolves true once the player is really in control (the game's own intro is over), false if that
   * never happened. The flyby waits on it; omit it when the engine is already in control.
   */
  awaitControl?: () => Promise<boolean>;
  /**
   * Folder (URL ending in "/") holding the intro assets: vc-map.jpg, the narration clips
   * vo-<title|file|map|waypoint id|end>.wav, score.wav (a user's scene.mp3 replaces it) and the
   * riser/whoosh/hit effects. Missing files are skipped; without it the cinematic is silent.
   */
  assets?: string;
}

const Z_TOP = 2147483000; // above the laptop overlay
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** The dossier / title copy. Deliberately does NOT name the operator — that is lab M01's reveal. */
const TITLE_CITY = "فايس سيتي";
const TITLE_YEAR = "1986";
const INTRO_LINES = [
  "عملية اختراق كبرى على وشك أن تبدأ.",
  "خلف واجهة المدينة الهادئة، تدور حرب خفية على المعلومات.",
  "مهمّتك: اختراق الشبكة والوصول إلى الحقيقة.",
];

export interface ColdOpen {
  play(): Promise<void>;
  skip(): void;
  isPlaying(): boolean;
}

export function createColdOpen(deps: ColdOpenDeps): ColdOpen {
  let host: HTMLElement | null = null;
  let root: ShadowRoot | null = null;
  let playing = false;
  let skipped = false;
  let skipResolve: (() => void) | null = null;
  let startPos: Vec3 | null = null;
  let onKey: ((e: KeyboardEvent) => void) | null = null;

  // ---- Sound: narration per act (acts last as long as their line) plus an optional bed. ----
  let voice: HTMLAudioElement | null = null;
  let bed: HTMLAudioElement | null = null;

  const startBed = () => {
    if (!deps.assets) return;
    const loop = (name: string) => {
      const track = new Audio(`${deps.assets}${name}`);
      track.loop = true;
      track.volume = 0.4;
      return track;
    };
    // The player's own scene.mp3 wins; without one, our score plays.
    const own = loop("scene.mp3");
    own.addEventListener(
      "error",
      () => {
        if (bed !== own) return;
        bed = loop("score.wav");
        void bed.play().catch(() => {});
      },
      { once: true }
    );
    bed = own;
    void own.play().catch(() => {});
  };
  const sfx = (name: "riser" | "whoosh" | "hit", volume = 0.6) => {
    if (!deps.assets || skipped) return;
    const clip = new Audio(`${deps.assets}${name}.wav`);
    clip.volume = volume;
    void clip.play().catch(() => {});
  };
  /** Play one narration line; resolves when it ends, fails to load, or 15s pass. */
  const say = (id: string): Promise<void> => {
    voice?.pause();
    if (!deps.assets || skipped) return Promise.resolve();
    const clip = new Audio(`${deps.assets}vo-${id}.wav`);
    voice = clip;
    return new Promise<void>((resolve) => {
      const done = () => resolve();
      clip.addEventListener("ended", done, { once: true });
      clip.addEventListener("error", done, { once: true });
      setTimeout(done, 25_000);
      void clip.play().catch(done);
    });
  };
  const hush = () => {
    voice?.pause();
    bed?.pause();
    voice = bed = null;
  };
  /** The thump of the rubber stamp, synthesized so it needs no file. */
  const thud = () => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.6, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
      osc.onended = () => void ctx.close();
    } catch {
      /* no audio device: the stamp stays silent */
    }
  };

  /** World position -> percent of the game's radar map (8x8 tiles of 500 units, x from -2000). */
  const onMap = (p: Vec3) => ({ left: ((p.x + 2000) / 4000) * 100, top: ((2000 - p.y) / 4000) * 100 });

  /** Slam the location card onto the screen: the whole city, this stop pinned, rubber-stamped. */
  const stamp = (i: number) => {
    const card = q(".stamp-card");
    card.querySelectorAll(".dot").forEach((d) => d.remove());
    const frame = card.querySelector(".mini") as HTMLElement;
    for (const node of deps.networkNodes ?? []) {
      const at = onMap(node.pos);
      const dot = el("div", node.kind === "core" ? "dot core" : "dot mesh");
      dot.style.left = `${at.left}%`;
      dot.style.top = `${at.top}%`;
      frame.appendChild(dot);
    }
    deps.waypoints.slice(0, i + 1).forEach((wp, n) => {
      const at = onMap(wp.pos);
      const dot = el("div", n === i ? "dot now" : "dot");
      dot.style.left = `${at.left}%`;
      dot.style.top = `${at.top}%`;
      frame.appendChild(dot);
    });
    card.classList.remove("hidden");
    card.animate([{ opacity: 0, transform: "translateX(24px)" }, { opacity: 1, transform: "none" }], { duration: 300, fill: "forwards" });
    const ink = card.querySelector(".ink") as HTMLElement;
    ink.animate(
      [
        { opacity: 0, transform: "rotate(-11deg) scale(2.6)", offset: 0 },
        { opacity: 0, transform: "rotate(-11deg) scale(2.6)", offset: 0.55 },
        { opacity: 1, transform: "rotate(-11deg) scale(.92)", offset: 0.82 },
        { opacity: 0.95, transform: "rotate(-11deg) scale(1)", offset: 1 },
      ],
      { duration: 800, fill: "forwards", easing: "ease-in" }
    );
    setTimeout(() => {
      if (!skipped && playing) thud();
    }, 640);
  };

  /** Resolve after `ms`, or immediately if the viewer skips. */
  const beat = (ms: number): Promise<void> =>
    new Promise<void>((resolve) => {
      if (skipped) return resolve();
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        skipResolve = null;
        resolve();
      };
      skipResolve = finish;
      setTimeout(finish, ms);
    });

  /** Wait for `work`, giving up after `ms` or as soon as the viewer skips. */
  const until = <T>(work: Promise<T>, ms: number, fallback: T): Promise<T> => {
    let value = fallback;
    const gate = beat(ms);
    const release = skipResolve;
    void work.then((v) => {
      value = v;
      release?.();
    });
    return gate.then(() => value);
  };

  const requestSkip = () => {
    if (!playing) return;
    skipped = true;
    skipResolve?.();
  };

  const el = (tag: string, cls?: string, html?: string): HTMLElement => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  const style = `
    :host { all: initial; }
    .wrap {
      position: fixed; inset: 0; z-index: ${Z_TOP};
      font-family: "Cairo", "Tajawal", "Segoe UI", Tahoma, "SF Mono", ui-monospace, monospace;
      color: #e8fbff; overflow: hidden; cursor: default;
      opacity: 0; transition: opacity .6s ease;
      --teal: #35e0d8; --amber: #ffb152; --red: #e5243b; --ink: #02060b;
    }
    .wrap.show { opacity: 1; }
    /* Black dim/veil layers — plain opacity, never backdrop-filter (too costly over the WASM canvas). */
    .dim { position: absolute; inset: 0; background: var(--ink); opacity: 0; transition: opacity .8s ease; }
    .veil { position: absolute; inset: 0; background: #000; opacity: 0; transition: opacity .45s ease; }
    .grain {
      position: absolute; inset: 0; pointer-events: none; opacity: .06; mix-blend-mode: screen;
      background-image: repeating-linear-gradient(0deg, rgba(255,255,255,.25) 0 1px, transparent 1px 3px);
    }
    .stage { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; padding: 6vmin; }
    .hidden { display: none !important; }

    .city { font-size: clamp(34px, 9vw, 120px); font-weight: 800; letter-spacing: 0; direction: rtl;
            color: var(--teal); text-shadow: 0 0 28px rgba(53,224,216,.45); margin: 0; }
    .year { font-size: clamp(14px, 2.4vw, 26px); letter-spacing: 1.1em; color: var(--amber);
            margin: .4em 0 0 1.1em; opacity: .9; }
    .lines { margin-top: 7vmin; display: grid; gap: .6em; }
    .lines p { margin: 0; font-size: clamp(14px, 2.2vw, 24px); letter-spacing: 0; color: #cfe9ee; direction: rtl; }

    .file { width: min(640px, 86vw); border: 1px solid rgba(53,224,216,.35); background: rgba(3,10,16,.72);
            box-shadow: 0 0 60px rgba(0,0,0,.6); text-align: right; direction: rtl; padding: 26px 28px; position: relative; }
    .file h3 { margin: 0 0 4px; font-size: 12px; letter-spacing: .04em; color: var(--teal); }
    .file .stamp { position: absolute; top: 16px; left: -8px; transform: rotate(-7deg);
                   border: 2px solid var(--amber); color: var(--amber); padding: 4px 12px; font-size: 13px;
                   letter-spacing: 0; opacity: .9; }
    .row { margin: 18px 0 0; display: grid; grid-template-columns: 120px 1fr; gap: 14px; align-items: baseline; }
    .row .k { font-size: 11px; letter-spacing: 0; color: #6f8a90; }
    .row .v { font-size: 16px; letter-spacing: 0; color: #e8fbff; }
    .redact { background: #e8fbff; color: transparent; border-radius: 2px; padding: 0 .4em;
              animation: flick 2.2s steps(1) infinite; user-select: none; }
    @keyframes flick { 0%,92%,100% { opacity:.92 } 94% { opacity:.6 } 96% { opacity:1 } }
    .dark { color: var(--amber); }
    .quote { margin: 22px 0 0; font-style: italic; color: #a9cfd4; font-size: 14px; line-height: 1.5; }

    .map { width: min(860px, 94vw); }
    .map .cap { text-align: center; margin: 0 0 12px; }
    .map .cap b { color: var(--amber); letter-spacing: 0; font-size: 15px; }
    .map .cap span { display: block; color: #b6d8dd; font-size: 14px; margin-top: 4px; letter-spacing: 0; direction: rtl; }
    .map .hud { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;
                font-family: "SF Mono", ui-monospace, Consolas, monospace; font-size: 11px; color: #6fa3aa; letter-spacing: .12em; }
    .map svg { width: 100%; height: auto; display: block; border: 1px solid rgba(53,224,216,.28);
               box-shadow: 0 0 50px rgba(0,0,0,.75), inset 0 0 30px rgba(53,224,216,.08); }
    .pin { opacity: 0; }
    .mesh-node { opacity: 0; transition: opacity .5s ease; }
    .mesh-node.on { opacity: 1; }
    .thread { stroke-dasharray: 1; stroke-dashoffset: 1; }
    .pulse-ring { transform-box: fill-box; transform-origin: center; animation: mapPulse 2.2s ease-out infinite; }
    @keyframes mapPulse { 0% { transform: scale(.8); opacity: .85; } 100% { transform: scale(1.85); opacity: 0; } }

    .bar { position: absolute; left: 0; right: 0; height: 12vh; background: #000; z-index: 2; transition: transform .5s cubic-bezier(.7,0,.3,1); }
    .bar.top { top: 0; transform: translateY(-100%); }
    .bar.bot { bottom: 0; height: 22vh; transform: translateY(100%); }
    .wrap.cine .bar.top { transform: translateY(0); }
    .wrap.cine .bar.bot { transform: translateY(0); }

    .lower { position: absolute; left: 7vw; right: 7vw; bottom: 5vh; z-index: 3; opacity: 0; transform: translateY(14px);
             transition: opacity .5s ease, transform .5s ease; direction: rtl; text-align: right; }
    .lower.on { opacity: 1; transform: translateY(0); }
    .lower .idx { color: var(--amber); font-size: 12px; letter-spacing: .4em; direction: ltr; unicode-bidi: isolate; display: block; }
    .lower .nm { color: var(--teal); font-size: clamp(26px, 5vw, 52px); font-weight: 800; letter-spacing: 0;
                 text-shadow: 0 0 22px rgba(53,224,216,.4); margin: 4px 0 2px; }
    .lower .lb { color: #dceef1; font-size: clamp(13px, 1.8vw, 18px); letter-spacing: 0; }
    .scan { position: absolute; inset: 0; z-index: 3; pointer-events: none; opacity: .18;
            background: repeating-linear-gradient(0deg, rgba(0,0,0,.6) 0 2px, transparent 2px 4px); }

    .end { text-align: center; }
    .end .brand { font-size: clamp(30px, 7vw, 78px); font-weight: 800; letter-spacing: .14em; color: #fff;
                  text-shadow: 0 0 30px rgba(53,224,216,.5); margin: 0; }
    .end .brand b { color: var(--teal); }
    .end .tag { margin-top: 1.2em; color: var(--amber); letter-spacing: 0; font-size: clamp(12px, 1.8vw, 16px); direction: rtl; }

    .stamp-card { position: absolute; z-index: 4; right: 3vw; top: 12vh; width: min(34vh, 30vw); }
    .stamp-card .mini { position: relative; width: 100%; aspect-ratio: 1; border: 2px solid #e8fbff;
                        box-shadow: 0 10px 40px rgba(0,0,0,.7); background: #99ccff center / cover no-repeat; }
    .stamp-card .dot { position: absolute; width: 9px; height: 9px; margin: -4.5px; border-radius: 50%;
                       background: #5b6b70; border: 1.5px solid #fff; }
    .stamp-card .dot.mesh { width: 5px; height: 5px; margin: -2.5px; background: rgba(53,224,216,.55); border: none; }
    .stamp-card .dot.core { width: 8px; height: 8px; margin: -4px; background: rgba(255,177,82,.85); border: 1px solid #02060b; }
    .stamp-card .dot.now { width: 14px; height: 14px; margin: -7px; background: #e5243b;
                           box-shadow: 0 0 0 7px rgba(229,36,59,.3); }
    .stamp-card .ink { position: absolute; left: -14%; bottom: -6%; opacity: 0; direction: rtl; text-align: center;
                       color: #e5243b; border: 4px double #e5243b; background: rgba(8,4,6,.78); padding: 5px 14px;
                       font: 800 clamp(13px, 2.4vh, 22px) "Segoe UI", Tahoma, sans-serif; }
    .stamp-card .ink small { display: block; font-size: .6em; letter-spacing: .35em; direction: ltr; }

    .skip { position: absolute; left: 22px; bottom: 18px; z-index: 5; color: #7fa7ad; font-size: 12px;
            letter-spacing: 0; opacity: .8; direction: rtl; }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
  `;

  const buildDom = () => {
    host = document.createElement("div");
    host.setAttribute("data-redprompt-coldopen", "");
    root = host.attachShadow({ mode: "open" });
    const wrap = el("div", "wrap");
    wrap.innerHTML = `
      <style>${style}</style>
      <div class="dim"></div>
      <div class="bar top"></div>
      <div class="bar bot"></div>
      <div class="stage s-title hidden">
        <div>
          <h1 class="city">${TITLE_CITY}</h1>
          <div class="year">${TITLE_YEAR}</div>
          <div class="lines">${INTRO_LINES.map((l) => `<p style="opacity:0">${l}</p>`).join("")}</div>
        </div>
      </div>
      <div class="stage s-file hidden">
        <div class="file">
          <div class="stamp">سرّي للغاية</div>
          <h3>ملف ميداني // فايس سيتي 1986</h3>
          <div class="row"><div class="k">العميل</div><div class="v">Whistler</div></div>
          <div class="row"><div class="k">الحالة</div><div class="v dark">انقطعت الإشارة — مفقود</div></div>
          <div class="row"><div class="k">المشغّل</div><div class="v"><span class="redact">OceanBay Systems</span></div></div>
          <div class="row"><div class="k">نطاق الاختراق</div><div class="v"><span class="redact">المدينة بالكامل</span></div></div>
          <p class="quote">"هؤلاء لا يبنون مدينة فحسب، بل يشيدون نظاماً مغلقاً خلف هذه الواجهات.<br>بدأت بتعقّب الخيط من فندق صغير على الشاطئ، وما اكتشفته يتجاوز شركة واحدة بكثير."</p>
        </div>
      </div>
      <div class="stage s-map hidden"></div>
      <div class="veil"></div>
      <div class="lower"><div class="idx"></div><div class="nm"></div><div class="lb"></div></div>
      <div class="scan hidden"></div>
      <div class="stamp-card hidden">
        <div class="mini"${deps.assets ? ` style="background-image:url('${deps.assets}vc-map.jpg')"` : ""}></div>
        <div class="ink">تم تحديد الهدف<small>TARGET LOCKED</small></div>
      </div>
      <div class="grain"></div>
      <div class="stage s-end hidden">
        <div class="end">
          <h1 class="brand">RED<b>PROMPT</b></h1>
          <div class="tag">المدينة بأكملها هدفٌ واحد — اعثر على ويسلر</div>
        </div>
      </div>
      <div class="skip">اضغط ESC للتخطّي</div>
    `;
    root.appendChild(wrap);
    document.body.appendChild(host);
    return wrap;
  };

  const q = <T extends HTMLElement = HTMLElement>(sel: string): T => root!.querySelector(sel) as T;
  const show = (sel: string, on: boolean) => q(sel).classList.toggle("hidden", !on);

  // ---- Act 4: Vice City network topology map that draws the infiltration path across the city. ----
  const buildMap = (pts: ColdOpenWaypoint[]) => {
    const W = 820;
    const H = 450;
    const extras = deps.networkNodes ?? [];
    const allPts = [...pts.map((p) => p.pos), ...extras.map((n) => n.pos)];
    const xs = allPts.map((p) => p.x);
    const ys = allPts.map((p) => p.y);
    const minX = Math.min(...xs, -1050);
    const maxX = Math.max(...xs, 520);
    const minY = Math.min(...ys, -1500);
    const maxY = Math.max(...ys, 950);
    const px = (x: number) => 60 + ((x - minX) / (maxX - minX || 1)) * (W - 120);
    const py = (y: number) => H - 55 - ((y - minY) / (maxY - minY || 1)) * (H - 110);
    // With the real map available, show the window of it that holds every node, undistorted.
    const side = Math.max(maxX - minX, maxY - minY) * 1.18;
    const scale = Math.min(W, H) / side;
    const midX = (Math.min(...xs) + Math.max(...xs)) / 2;
    const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
    const real = {
      x: (x: number) => W / 2 + (x - midX) * scale,
      y: (y: number) => H / 2 - (y - midY) * scale,
    };
    const toScreen = (p: Vec3) => ({
      cx: deps.assets ? real.x(p.x) : px(p.x),
      cy: deps.assets ? real.y(p.y) : py(p.y),
    });
    const backdrop = deps.assets
      ? `<image href="${deps.assets}vc-map.jpg" x="${real.x(-2000)}" y="${real.y(2000)}" width="${4000 * scale}" height="${4000 * scale}" opacity=".45"/>`
      : "";

    // Subtle tactical radar grid
    const gridLines: string[] = [];
    for (let gx = 80; gx < W; gx += 80) {
      gridLines.push(`<line x1="${gx}" y1="0" x2="${gx}" y2="${H}" stroke="rgba(53,224,216,.08)" stroke-width="1"/>`);
    }
    for (let gy = 65; gy < H; gy += 65) {
      gridLines.push(`<line x1="0" y1="${gy}" x2="${W}" y2="${gy}" stroke="rgba(53,224,216,.08)" stroke-width="1"/>`);
    }

    const proj = pts.map((p) => ({ ...p, ...toScreen(p.pos) }));
    const meshProj = extras.map((n) => ({ ...n, ...toScreen(n.pos) }));

    // Connect nearby nodes with faint dashed mesh lines to show the city-wide network
    const allNodes = [...proj.map((p) => ({ cx: p.cx, cy: p.cy })), ...meshProj.map((m) => ({ cx: m.cx, cy: m.cy }))];
    const meshLinks: string[] = [];
    for (let i = 0; i < allNodes.length; i++) {
      for (let j = i + 1; j < allNodes.length; j++) {
        const dx = allNodes[i].cx - allNodes[j].cx;
        const dy = allNodes[i].cy - allNodes[j].cy;
        const d = Math.hypot(dx, dy);
        if (d > 24 && d < 165) {
          meshLinks.push(
            `<line x1="${allNodes[i].cx.toFixed(0)}" y1="${allNodes[i].cy.toFixed(0)}" x2="${allNodes[j].cx.toFixed(0)}" y2="${allNodes[j].cy.toFixed(0)}" stroke="rgba(53,224,216,.18)" stroke-width="1" stroke-dasharray="3 4"/>`
          );
        }
      }
    }

    // Dashed final hop from last waypoint to Smart City Core (if present)
    const coreNode = meshProj.find((n) => n.kind === "core");
    const lastWp = proj[proj.length - 1];
    const coreLink =
      coreNode && lastWp
        ? `<line x1="${lastWp.cx.toFixed(0)}" y1="${lastWp.cy.toFixed(0)}" x2="${coreNode.cx.toFixed(0)}" y2="${coreNode.cy.toFixed(0)}" stroke="#e5243b" stroke-width="1.6" stroke-dasharray="5 5" opacity=".75"/>`
        : "";

    const meshMarkup = meshProj
      .map((n) => {
        const isCore = n.kind === "core";
        const color = isCore ? "#e5243b" : "#35e0d8";
        return `
        <g class="mesh-node">
          ${isCore ? `<circle class="pulse-ring" cx="${n.cx.toFixed(0)}" cy="${n.cy.toFixed(0)}" r="16" fill="none" stroke="${color}" stroke-width="1.5"/>` : ""}
          <circle cx="${n.cx.toFixed(0)}" cy="${n.cy.toFixed(0)}" r="${isCore ? 5.5 : 3.2}" fill="${color}" opacity="${isCore ? 0.95 : 0.72}"/>
          <text x="${n.cx.toFixed(0)}" y="${(n.cy - (isCore ? 13 : 9)).toFixed(0)}" fill="${isCore ? "#ffb152" : "#89b7be"}" font-size="${isCore ? 11 : 9.5}" font-weight="${isCore ? 700 : 400}" text-anchor="middle">${n.name}</text>
        </g>`;
      })
      .join("");

    const line = proj.map((p, i) => `${i ? "L" : "M"}${p.cx.toFixed(0)},${p.cy.toFixed(0)}`).join(" ");
    const pins = proj
      .map(
        (p, i) => `
        <g class="pin" data-i="${i}">
          <circle class="pulse-ring" cx="${p.cx.toFixed(0)}" cy="${p.cy.toFixed(0)}" r="16" fill="none" stroke="#35e0d8" stroke-width="1.4"/>
          <circle cx="${p.cx.toFixed(0)}" cy="${p.cy.toFixed(0)}" r="7" fill="#ffb152" stroke="#02060b" stroke-width="1.5"/>
          <text x="${p.cx.toFixed(0)}" y="${(p.cy + (i % 2 ? 28 : -20)).toFixed(0)}" fill="#e8fbff" font-size="12" font-weight="700" text-anchor="middle">0${i + 1} · ${p.name}</text>
        </g>`
      )
      .join("");
    const totalNodes = proj.length + meshProj.length;
    const stage = q(".s-map");
    stage.innerHTML = `
      <div class="map">
        <div class="cap"><b>خريطة الاختراق — شبكة فايس سيتي</b><span>كلّ نظامٍ في المدينة يثق في الآخر... وتلك هي الثغرة التي ستفتح الطريق.</span></div>
        <div class="hud"><span>VICE CITY // MESH TOPOLOGY</span><span>ACTIVE NODES: ${totalNodes}</span></div>
        <svg viewBox="0 0 ${W} ${H}">
          <rect x="0" y="0" width="${W}" height="${H}" fill="rgba(3,10,16,.55)"/>
          ${backdrop}
          ${gridLines.join("")}
          ${meshLinks.join("")}
          ${coreLink}
          ${meshMarkup}
          <path d="${line}" class="thread" fill="none" stroke="#35e0d8" stroke-width="2.5" opacity=".9"/>
          ${pins}
        </svg>
      </div>`;
    return {
      thread: stage.querySelector(".thread") as SVGPathElement,
      pinEls: Array.from(stage.querySelectorAll(".pin")) as SVGGElement[],
      meshEls: Array.from(stage.querySelectorAll(".mesh-node")) as SVGGElement[],
    };
  };

  // ---------------------------------------------------------------- the sequence
  const run = async () => {
    const wrap = buildDom();
    // Skip ONLY on Esc. Deliberately NOT Enter, click, or a hidden tab: the player mashes Enter and
    // clicks to skip the game's own intro cutscenes right before this plays, and the embedded game
    // canvas flickers the page's visibility — any of those would wrongly kill the cold-open. Esc is
    // the one unambiguous "I want to skip the promo" signal.
    onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation(); // or the game opens its pause menu underneath
      requestSkip();
    };
    window.addEventListener("keydown", onKey, true);

    deps.engine.setCinematic(true);
    startPos = null;

    // Act 1 — black at once (no fade), so none of the game's own intro shows underneath.
    wrap.style.transition = "none";
    wrap.classList.add("show");
    q(".dim").style.transition = "none";
    q(".dim").style.opacity = "1";
    await beat(600);
    q(".dim").style.transition = "";

    startBed();

    // Act 2 — title cards (paced across the 16.6s narration).
    if (!skipped) {
      const line = say("title");
      show(".s-title", true);
      const ps = Array.from(root!.querySelectorAll(".s-title .lines p")) as HTMLElement[];
      q(".city").animate([{ opacity: 0, transform: "scale(.92)" }, { opacity: 1, transform: "scale(1)" }], { duration: 1000, fill: "forwards" });
      await beat(1500);
      const lineDelays = [3700, 4200, 800];
      for (let i = 0; i < ps.length; i++) {
        if (skipped) break;
        ps[i].animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 650, fill: "forwards" });
        await beat(lineDelays[i] ?? 1000);
      }
      await until(line, 25_000, undefined);
      await beat(400);
      show(".s-title", false);
    }

    // Act 3 — the redacted dossier (paced to vo-file.wav).
    if (!skipped) {
      const line = say("file");
      show(".s-file", true);
      q(".file").animate([{ opacity: 0, transform: "translateY(18px) scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 700, fill: "forwards" });
      const rows = Array.from(root!.querySelectorAll(".file .row")) as HTMLElement[];
      const quote = root!.querySelector(".file .quote") as HTMLElement | null;
      rows.forEach((r, idx) => {
        r.style.opacity = "0";
        setTimeout(() => {
          if (!skipped) r.animate([{ opacity: 0, transform: "translateX(8px)" }, { opacity: 1, transform: "none" }], { duration: 450, fill: "forwards" });
        }, 700 + idx * 950);
      });
      if (quote) {
        quote.style.opacity = "0";
        setTimeout(() => {
          if (!skipped) quote.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 700, fill: "forwards" });
        }, 5600);
      }
      await Promise.all([beat(3600), until(line, 25_000, undefined)]);
      await beat(400);
      show(".s-file", false);
    }

    // Act 4 — the map draws the thread across the city mesh (paced across the 20.3s narration).
    if (!skipped && deps.waypoints.length) {
      const line = say("map");
      show(".s-map", true);
      const { thread, pinEls, meshEls } = buildMap(deps.waypoints);
      const len = thread.getTotalLength ? thread.getTotalLength() : 600;
      thread.style.strokeDasharray = String(len);
      thread.style.strokeDashoffset = String(len);
      q(".s-map .map").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: "forwards" });
      // Sentence 1 (0..5.7s): map + first pin appear
      await beat(2200);
      if (!skipped && pinEls[0]) pinEls[0].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: "forwards" });
      await beat(3400);
      // Sentence 2 (5.7s..12.9s): city-wide mesh nodes illuminate one by one
      meshEls.forEach((m, idx) => setTimeout(() => { if (!skipped) m.classList.add("on"); }, idx * 420));
      await beat(6800);
      // Sentence 3 (12.9s..20.3s): primary infiltration path draws from node to node
      for (let i = 0; i < pinEls.length; i++) {
        if (skipped) break;
        if (i > 0) pinEls[i].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, fill: "forwards" });
        thread.animate(
          [
            { strokeDashoffset: String((len * (pinEls.length - i)) / pinEls.length) },
            { strokeDashoffset: String((len * (pinEls.length - i - 1)) / pinEls.length) },
          ],
          { duration: 900, fill: "forwards" }
        );
        await beat(1350);
      }
      await until(line, 25_000, undefined);
      await beat(500);
    }

    // The map stays up while the game's own intro finishes underneath.
    let inControl = true;
    if (!skipped && deps.awaitControl) inControl = await until(deps.awaitControl(), 90_000, false);
    show(".s-map", false);

    // Act 5 — the live flyby (or a frontend fallback montage if the engine is not ready).
    if (!skipped) await flyby(inControl);

    // Act 6 — close card, then restore + fade out.
    if (!skipped) {
      q(".veil").style.opacity = "1";
      await beat(500);
      wrap.classList.remove("cine");
      q(".scan").classList.add("hidden");
      q(".lower").classList.remove("on");
      show(".s-end", true);
      sfx("hit", 0.8);
      const line = say("end");
      q(".end").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: "forwards" });
      q(".veil").style.opacity = "0";
      await Promise.all([beat(2600), until(line, 25_000, undefined)]);
      await beat(600);
    }
  };

  const flyby = async (inControl: boolean) => {
    const wrap = q(".wrap");
    const lower = q(".lower");
    const live = inControl && deps.engine.ready() && deps.waypoints.length > 0;
    // Where to put the player back: read here, once in control, never during the game's intro.
    if (live) startPos = deps.engine.readPosition();
    wrap.classList.add("cine"); // slide the letterbox bars in
    sfx("riser", 0.55);
    q(".scan").classList.remove("hidden");
    // For the real flyby the game must be visible behind the letterbox, so lift the black dim; the
    // per-cut veil still blacks out the streaming pop-in. The card fallback keeps the dim dark.
    if (live) q(".dim").style.opacity = ".15";
    await beat(500);

    for (let i = 0; i < deps.waypoints.length; i++) {
      if (skipped) break;
      const wp = deps.waypoints[i];
      // Cut to black so the teleport pop-in is hidden, pin the ped, hold ~0.9s to stream the area in.
      q(".veil").style.opacity = "1";
      sfx("whoosh", 0.5);
      await beat(460);
      if (skipped) break;
      // Pin continuously for the whole beat (black hold + reveal) or the ped free-falls on reveal.
      const stopPin = live ? safeStartPin(wp.pos, wp.view) : null;
      try {
        await beat(wp.streamMs ?? 1400); // stream in under black
        if (!skipped) {
          q(".lower .idx").textContent = `0${i + 1} / 0${deps.waypoints.length}`;
          q(".lower .nm").textContent = wp.name.toUpperCase();
          q(".lower .lb").textContent = wp.label;
          q(".veil").style.opacity = "0";
          lower.classList.add("on");
          const line = say(wp.id);
          await beat(700); // look at the place first, then stamp it on the map
          if (!skipped) stamp(i);
          await Promise.all([beat(3200), until(line, 12_000, undefined)]); // ped stays pinned with slow camera sweep
          lower.classList.remove("on");
          q(".stamp-card").classList.add("hidden");
          await beat(260);
        }
      } finally {
        stopPin?.();
      }
    }
    if (live) {
      q(".dim").style.opacity = "1"; // dim again for the closing card
      // Put the player back now, or he free-falls at the last stop while the card is up.
      if (startPos) void deps.engine.teleportHold(startPos, 2500);
    }
  };

  const safeStartPin = (pos: Vec3, view?: CameraView): (() => void) | null => {
    try {
      return deps.engine.startPin(pos, view);
    } catch {
      return null;
    }
  };

  const cleanup = async () => {
    // Restore the starting position under black so Core never resumes the player at a montage stop.
    try {
      if (startPos && (startPos.x !== 0 || startPos.y !== 0)) {
        // Hold long enough for the start area's collision to stream back, or the ped free-falls the
        // moment the write stops (the same reason the flyby pins each beat).
        await deps.engine.teleportHold(startPos, 2500);
      }
    } catch {
      /* best effort */
    }
    deps.engine.setCinematic(false);
    if (onKey) window.removeEventListener("keydown", onKey, true);
    hush();
    if (host) {
      host.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" });
      await sleep(420);
      host.remove();
    }
    host = null;
    root = null;
    playing = false;
  };

  return {
    isPlaying: () => playing,
    skip: requestSkip,
    async play() {
      if (playing) return;
      playing = true;
      skipped = false;
      try {
        await run();
      } catch {
        /* never let the cinematic wedge the game */
      } finally {
        await cleanup();
      }
    },
  };
}
