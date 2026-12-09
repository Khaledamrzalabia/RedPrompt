/**
 * RedPrompt in-game client (browser bundle).
 * Wires @redprompt/bridge (RAM <-> Core) + @redprompt/overlay (laptop UI)
 * into the live GTA Vice City WASM page.
 *
 * Load as a plain <script src="/redprompt-client.js"></script> (IIFE).
 * Config override (optional), set BEFORE this script:
 *   window.REDPROMPT_CONFIG = { coreBaseUrl: "http://localhost", wsUrl: "ws://localhost/ws" }
 */
import {
  GameBridge,
  WasmMemoryAdapter,
  parseAddressBook,
  type AddressBook,
  type BridgeTransport,
} from "@redprompt/bridge/browser";
import type { CheatAdapter } from "@redprompt/bridge/browser";
import {
  CoreApiClient,
  RedPromptLaptopElement,
  registerOverlayElement,
  createColdOpen,
  type ColdOpenEngine,
  type ColdOpenMapNode,
  type ColdOpenWaypoint,
  type CameraView,
} from "@redprompt/overlay";
import type { BridgeInboundMessage } from "@redprompt/contracts";
import rawAddresses from "@redprompt/bridge/addresses.json";

type WinModule = { HEAP32?: Int32Array; HEAPF32?: Float32Array; HEAPU8?: Uint8Array };
declare global {
  interface Window {
    Module?: WinModule;
    REDPROMPT_CONFIG?: { coreBaseUrl?: string; wsUrl?: string };
    RedPrompt?: Record<string, unknown>;
  }
}

/** Intro media next to this script (game/public/intro/), resolved while currentScript is set. */
const INTRO_ASSETS = new URL("intro/", (document.currentScript as HTMLScriptElement | null)?.src ?? document.baseURI).href;
/** World-template saves (game/public/saves/<template>.b), same resolution as INTRO_ASSETS. */
const WORLD_SAVE_ASSETS = new URL("saves/", (document.currentScript as HTMLScriptElement | null)?.src ?? document.baseURI).href;

function resolveConfig() {
  const loc = window.location;
  const cfg = window.REDPROMPT_CONFIG ?? {};
  const coreBaseUrl = cfg.coreBaseUrl ?? `${loc.protocol}//${loc.host}`;
  const wsProto = loc.protocol === "https:" ? "wss:" : "ws:";
  const wsUrl = cfg.wsUrl ?? `${wsProto}//${new URL(coreBaseUrl).host}/ws`;
  return { coreBaseUrl, wsUrl };
}

// This build exposes the heaps as page globals, not on window.Module.
function wasmHeaps(): WinModule | undefined {
  if (window.Module?.HEAP32) return window.Module;
  const g = globalThis as unknown as WinModule;
  return g.HEAP32 ? { HEAP32: g.HEAP32, HEAPF32: g.HEAPF32, HEAPU8: g.HEAPU8 } : undefined;
}

/**
 * Blocks cheats typed by the player: the engine appends every keydown to
 * CPad::KeyBoardCheatString, so clearing it before each key means no cheat
 * ever matches. The bridge lifts the guard while it types a reward cheat.
 */
function installCheatGuard(addresses: AddressBook) {
  let allowed = 0;
  const cs = addresses.cheatString;
  const clear = () => {
    const heap = wasmHeaps()?.HEAPU8;
    if (cs && heap && cs.addr + cs.length <= heap.length) heap.fill(0, cs.addr, cs.addr + cs.length);
  };
  window.addEventListener("keydown", () => { if (!allowed) clear(); }, { capture: true });
  return {
    async allow(fn: () => void) {
      allowed++;
      try {
        clear();
        fn();
        // Key events are queued and consumed by the game loop on its next frames.
        await new Promise((r) => setTimeout(r, 150));
      } finally {
        allowed--;
      }
    },
  };
}

/** Types a reward cheat through the engine's own keyboard handlers. */
function makeCheatAdapter(guard: ReturnType<typeof installCheatGuard>): CheatAdapter {
  const typeKeys = (code: string) => {
    for (const raw of code.toUpperCase()) {
      const init = { key: raw.toLowerCase(), code: `Key${raw}`, keyCode: raw.charCodeAt(0), which: raw.charCodeAt(0), bubbles: true };
      window.dispatchEvent(new KeyboardEvent("keydown", init));
      window.dispatchEvent(new KeyboardEvent("keyup", init));
    }
  };
  return {
    async typeCheat(code: string) {
      await guard.allow(() => typeKeys(code));
    },
  };
}

/** Reconnecting WebSocket transport + inbound message pump. */
class WsBridgeTransport implements BridgeTransport {
  private ws: WebSocket | null = null;
  private queue: BridgeInboundMessage[] = [];
  private closed = false;
  /** While true, position telemetry is dropped so the new-game spawn point cannot overwrite the resume point. */
  holdTelemetry = false;
  /**
   * While true, the cold-open cinematic is driving the ped, so its montage positions must NOT reach
   * Core (otherwise last_position becomes a locked mainland zone and the next resume drops the player
   * there). Separate from holdTelemetry so setupResume's release() cannot lift the cinematic's hold.
   */
  cinematicActive = false;
  /** Set by demo helpers (e.g. tpToLab) so setupResume does not pull the player back after a deliberate jump. */
  resumeCancelled = false;
  constructor(
    private readonly url: string,
    private readonly onInbound: (data: unknown) => void,
    private readonly onOpen?: () => void
  ) {}
  connect() {
    this.ws = new WebSocket(this.url);
    this.ws.addEventListener("open", () => {
      for (const m of this.queue.splice(0)) this.ws!.send(JSON.stringify(m));
      this.onOpen?.();
    });
    this.ws.addEventListener("message", (ev) => {
      try {
        this.onInbound(JSON.parse(String((ev as MessageEvent).data)));
      } catch {
        /* ignore malformed */
      }
    });
    this.ws.addEventListener("close", () => {
      if (!this.closed) setTimeout(() => this.connect(), 2000);
    });
    this.ws.addEventListener("error", () => this.ws?.close());
  }
  send(message: BridgeInboundMessage) {
    if ((this.holdTelemetry || this.cinematicActive) && message.type === "telemetry.position") return;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      this.queue.push(message);
      if (this.queue.length > 50) this.queue.shift();
    }
  }
  close() {
    this.closed = true;
    this.ws?.close();
  }
}

function mountLaptop(api: CoreApiClient, labProtocol: "http" | "https"): RedPromptLaptopElement {
  registerOverlayElement();
  let el = document.querySelector("redprompt-laptop") as RedPromptLaptopElement | null;
  if (!el) {
    el = document.createElement("redprompt-laptop") as RedPromptLaptopElement;
    document.body.appendChild(el);
  }
  el.configure({
    api,
    labProtocol,
    onOpenLabUrl: (url: string) => window.open(url, "_blank", "noopener"),
  });
  return el;
}

/**
 * Hold a key down across several frames, then release it. The engine (both gameplay and the
 * frontend menu) only registers a press that survives multiple polls — a plain keydown+keyup
 * pulse is invisible to it, as `skipGameIntro`'s jump probe found for gameplay and this function's
 * use in `setupAutoLoadGame` confirmed for the frontend menu too.
 */
async function pressHeld(key: string, code: string, keyCode: number, ms = 800): Promise<void> {
  const init = { key, code, keyCode, which: keyCode, bubbles: true, cancelable: true };
  window.dispatchEvent(new KeyboardEvent("keydown", init));
  await sleep(ms);
  window.dispatchEvent(new KeyboardEvent("keyup", init));
  await sleep(350); // let the engine's menu animation/transition settle before the next press
}
const pressEnter = () => pressHeld("Enter", "Enter", 13, 900);
const pressDown = () => pressHeld("ArrowDown", "ArrowDown", 40, 600);

/**
 * The reserved save slot RedPrompt uses for world-template swaps (D56). Slots 1-7 stay free for a
 * player's own imported save; this one is ours alone and never offered on the Setup page's import UI.
 */
const WORLD_SAVE_SLOT = 8;
/** Must match game/public/saves.js exactly, or the engine won't recognize the write as a save. */
const SAVE_IDBFS = { dir: "/vc-assets/local/userfiles", version: 21, store: "FILE_DATA" };

/** Write a GTA VC save (.b) into the engine's own save slot storage, pre-boot. */
async function installWorldSave(url: string, slot: number): Promise<void> {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  const key = `${SAVE_IDBFS.dir}/GTAVCsf${slot}.b`;
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(SAVE_IDBFS.dir, SAVE_IDBFS.version);
    req.onupgradeneeded = (e) => {
      const target = req.result;
      const tx = (e.target as IDBOpenDBRequest).transaction!;
      const store = target.objectStoreNames.contains(SAVE_IDBFS.store) ? tx.objectStore(SAVE_IDBFS.store) : target.createObjectStore(SAVE_IDBFS.store);
      if (!store.indexNames.contains("timestamp")) store.createIndex("timestamp", "timestamp", { unique: false });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("world-save IDBFS open blocked"));
  });
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(SAVE_IDBFS.store, "readwrite");
    tx.objectStore(SAVE_IDBFS.store).put({ timestamp: new Date(), mode: 0o100666, contents: bytes }, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

/** Reload into the frontend menu so `setupAutoLoadGame` can drive it to `slot`, instead of our own
 *  new-game auto-skip (`?menu=1`) or the last-position resume (`?fresh=1`) fighting the loaded save. */
function triggerWorldLoad(): void {
  sessionStorage.setItem("rp-load-world-slot", String(WORLD_SAVE_SLOT));
  const url = new URL(window.location.href);
  url.searchParams.set("menu", "1");
  url.searchParams.set("fresh", "1");
  window.location.href = url.toString();
}

/**
 * Drive the frontend menu to Load Game -> `slot` -> Yes, the moment the engine reaches the menu.
 * Verified live (D56): Start Game -> Down -> Load Game -> Down x(slot-1) from the top -> Enter ->
 * Down (to "Yes") -> Enter. Each press must be held (see `pressHeld`) or the engine never sees it.
 */
function setupAutoLoadGame(memory: WasmMemoryAdapter, addresses: AddressBook, slot: number): void {
  const fe = addresses.frontend;
  if (!fe) return;
  let started = false;
  const timer = setInterval(() => {
    if (started) return;
    const heaps = wasmHeaps();
    if (!memory.isReady() || !heaps?.HEAPU8) return;
    if (memory.readI32(fe.gameState) !== fe.stateFrontend || heaps.HEAPU8[fe.gameNotLoaded] !== 1) return;
    started = true;
    clearInterval(timer);
    void (async () => {
      await sleep(600); // let the menu finish its own entrance animation first
      await pressEnter(); // Start Game -> New/Load/Delete/Back
      await pressDown(); // -> Load Game
      await pressEnter(); // -> file list
      for (let i = 1; i < slot; i++) await pressDown(); // list starts on slot 1; walk down to ours
      await pressEnter(); // select our slot -> "Load the game and continue playing? No/Yes"
      await pressDown(); // -> Yes
      await pressEnter(); // confirm
    })();
  }, 250);
}

/**
 * Skip the start menu: the moment the engine reaches it (gGameState == frontend, game not loaded yet),
 * set FrontEndMenuManager.m_bShutDownFrontEndRequested, which is exactly what New Game does. The engine
 * then closes the menu and starts playing; setupResume puts the player back where they stood.
 * Add ?menu=1 to the URL to get the normal menu (options, or a real GTA save).
 */
function setupAutoStart(memory: WasmMemoryAdapter, addresses: AddressBook): void {
  const fe = addresses.frontend;
  if (!fe || new URLSearchParams(window.location.search).has("menu")) return;
  const started = Date.now();
  const timer = setInterval(() => {
    if (Date.now() - started > 10 * 60_000) return clearInterval(timer); // engine never reached the menu
    const heaps = wasmHeaps();
    if (!memory.isReady() || !heaps?.HEAPU8) return;
    const state = memory.readI32(fe.gameState);
    if (state === fe.statePlaying) {
      // In the game: drop our request so it cannot close the pause menu (ESC) later.
      heaps.HEAPU8[fe.shutDownRequested] = 0;
      return clearInterval(timer);
    }
    // Keep re-asserting the request: the menu's own init clears it if we write too early.
    if (state === fe.stateFrontend && heaps.HEAPU8[fe.gameNotLoaded] === 1) {
      heaps.HEAPU8[fe.shutDownRequested] = 1;
    }
  }, 250);
}

/**
 * Arrow keys move the player like WASD. The engine's default layout leaves the arrows unbound on
 * foot, so each arrow press/release also sends the matching WASD key to the same target. The arrow
 * event itself still goes through, so menus that navigate with arrows keep working. Typing in a
 * text field (e.g. the laptop's address bar) is left alone.
 */
function setupArrowMovement(): void {
  const map: Record<string, { key: string; code: string; keyCode: number }> = {
    ArrowUp: { key: "w", code: "KeyW", keyCode: 87 },
    ArrowDown: { key: "s", code: "KeyS", keyCode: 83 },
    ArrowLeft: { key: "a", code: "KeyA", keyCode: 65 },
    ArrowRight: { key: "d", code: "KeyD", keyCode: 68 },
  };
  const forward = (e: KeyboardEvent) => {
    const m = map[e.code];
    if (!m || !e.isTrusted) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    (t ?? window).dispatchEvent(
      new KeyboardEvent(e.type, { ...m, which: m.keyCode, repeat: e.repeat, bubbles: true, cancelable: true })
    );
  };
  window.addEventListener("keydown", forward, true);
  window.addEventListener("keyup", forward, true);
  // A released arrow must also release its WASD twin if focus leaves mid-press.
  window.addEventListener("blur", () => {
    for (const m of Object.values(map)) {
      (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keyup", { ...m, which: m.keyCode, bubbles: true }));
    }
  });
}

type Vec3 = { x: number; y: number; z: number };
type Ped = { ptr: number; pos: Vec3; health: number };

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const dist = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/**
 * The follow camera's angles (TheCamera's active CCam in this WASM build, found live): Alpha is the
 * tilt, Beta the heading, where Beta = direction-to-target + PI. Used only to frame the cold-open.
 */
const CAMERA = { alpha: 0x2de598, beta: [0x2de58c, 0x2de5a8] };

/** CPhysical::m_vecMoveSpeed on the ped (x, y, z), found live: z grows more negative while falling. */
const PED_VELOCITY = [0x70, 0x74, 0x78];

/**
 * Shared engine control over the player's ped: read position, tell whether the player is actually
 * in control, teleport-and-hold (a raw RAM write does not stream collision in, so the spot is
 * re-written every frame for a while), and toggle the transport's cinematic telemetry hold. Both
 * setupResume and the cold-open cinematic drive the ped through this one helper.
 */
interface GameEngine extends ColdOpenEngine {
  readPed(): Ped | null;
  isPlaying(): boolean;
  waitSettled(deadlineMs: number): Promise<Vec3 | null>;
  freezeMomentarily(ms: number): Promise<void>;
}
function makeEngine(memory: WasmMemoryAdapter, addresses: AddressBook, transport: WsBridgeTransport): GameEngine {
  const o = addresses.posOffsets;
  const readPed = (): Ped | null => {
    if (!memory.isReady()) return null;
    const ptr = memory.readI32(addresses.pedPtrAddr);
    if (ptr <= 0) return null;
    return {
      ptr,
      pos: { x: memory.readF32(ptr + o.x), y: memory.readF32(ptr + o.y), z: memory.readF32(ptr + o.z) },
      health: memory.readF32(ptr + addresses.healthOffset),
    };
  };
  const isPlaying = (): boolean => {
    const fe = addresses.frontend;
    return !!fe && memory.isReady() && memory.readI32(fe.gameState) === fe.statePlaying;
  };
  const ready = (): boolean => {
    const p = readPed();
    return isPlaying() && !!p && p.health > 0 && (p.pos.x !== 0 || p.pos.y !== 0);
  };
  const readPosition = (): Vec3 | null => readPed()?.pos ?? null;
  // Health at the start of a cinematic. The raw teleports let the ped build up fall speed, so every
  // write also puts the health back, or the flyby drains it.
  let keepHealth = 0;
  const writeSpot = (spot: Vec3) => {
    const ped = readPed();
    if (ped) {
      if (keepHealth > 0) memory.writeF32(ped.ptr + addresses.healthOffset, keepHealth);
      memory.writeF32(ped.ptr + o.x, spot.x);
      memory.writeF32(ped.ptr + o.y, spot.y);
      memory.writeF32(ped.ptr + o.z, spot.z);
      for (const vOff of PED_VELOCITY) memory.writeF32(ped.ptr + vOff, 0);
      // Without this gravity piles up speed between writes and the ped jitters, sinks and bounces.
      for (const off of PED_VELOCITY) memory.writeF32(ped.ptr + off, 0);
    }
  };
  // Hold the write for `ms` so the area streams in and the value survives the physics tick.
  const teleportHold = async (pos: Vec3, ms: number): Promise<void> => {
    const spot = { x: pos.x, y: pos.y, z: pos.z + 0.5 };
    const until = Date.now() + ms;
    while (Date.now() < until) {
      writeSpot(spot);
      await sleep(50);
    }
  };
  // Re-pin the ped on every frame, exactly at `pos` (its standing height there), so it just stands:
  // collision at a raw-written spot is not streamed in yet. Returns a stop function. Used by the cold-open flyby to hold each camera beat.
  let keepCamera: { alpha: number; beta: number } | null = null;
  const writeCamera = (alpha: number, beta: number) => {
    memory.writeF32(CAMERA.alpha, alpha);
    for (const a of CAMERA.beta) memory.writeF32(a, beta);
  };
  const startPin = (pos: Vec3, view?: CameraView): (() => void) => {
    const spot = { x: pos.x, y: pos.y, z: pos.z };
    let frame = () => writeSpot(spot);
    if (view) {
      keepCamera ??= { alpha: memory.readF32(CAMERA.alpha), beta: memory.readF32(CAMERA.beta[1]) };
      const normalize = (a: number) => {
        let x = a;
        while (x > Math.PI) x -= 2 * Math.PI;
        while (x < -Math.PI) x += 2 * Math.PI;
        return x;
      };
      const baseBeta = normalize(Math.atan2(view.look.y - pos.y, view.look.x - pos.x) + Math.PI);
      const sweepYaw = view.sweep?.yaw ?? 0;
      const sweepPitch = view.sweep?.pitch ?? 0;
      const sweepMs = Math.max(1000, view.sweep?.durationMs ?? 4200);
      const startedAt = Date.now();
      frame = () => {
        writeSpot(spot);
        const t = Math.min(1, (Date.now() - startedAt) / sweepMs);
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * t);
        const beta = normalize(baseBeta + sweepYaw * (ease - 0.5));
        const alpha = view.pitch + sweepPitch * ease;
        writeCamera(alpha, beta);
      };
    }
    let live = true;
    const loop = () => {
      if (!live) return;
      frame();
      requestAnimationFrame(loop);
    };
    loop();
    return () => {
      live = false;
    };
  };
  // Wait until the ped exists, is alive and has stood still ~2 s.
  const waitSettled = async (deadline: number): Promise<Vec3 | null> => {
    let last: Vec3 | null = null;
    let stableSince = 0;
    while (Date.now() < deadline) {
      const ped = readPed();
      if (ped && ped.health > 0 && (ped.pos.x !== 0 || ped.pos.y !== 0)) {
        if (last && dist(last, ped.pos) < 0.5) {
          if (!stableSince) stableSince = Date.now();
          if (Date.now() - stableSince > 2000) return ped.pos;
        } else {
          stableSince = 0;
        }
        last = ped.pos;
      }
      await sleep(250);
    }
    return null;
  };
  const setCinematic = (active: boolean): void => {
    const ped = readPed();
    if (!active && keepCamera) {
      writeCamera(keepCamera.alpha, keepCamera.beta);
      keepCamera = null;
    }
    if (!active && ped && keepHealth > 0) memory.writeF32(ped.ptr + addresses.healthOffset, keepHealth);
    // 100 when the cinematic starts before there is a living ped to read (during the game's intro).
    keepHealth = active ? (ped && ped.health > 0 ? ped.health : 100) : 0;
    transport.cinematicActive = active;
  };
  const freezeMomentarily = async (ms: number): Promise<void> => {
    const until = Date.now() + ms;
    while (Date.now() < until) {
      const ped = readPed();
      if (ped) {
        for (const off of PED_VELOCITY) memory.writeF32(ped.ptr + off, 0);
      }
      await sleep(40);
    }
  };
  return { readPed, isPlaying, ready, readPosition, teleportHold, startPin, waitSettled, setCinematic, freezeMomentarily };
}

/** Where a new game puts Tommy once its cutscenes end: on foot beside the car (observed live). */
const NEW_GAME_SPAWN: Vec3 = { x: 136.5, y: -817.3, z: 10.45 };

/**
 * Skip the game's own intro cutscenes by tapping Space until the player really has control. Position
 * is not enough: the script walks Tommy to the car and a last cutscene still owns the camera. The
 * proof of control is that Space makes him jump (z rises); in a cutscene it only skips. The key must
 * stay down across a frame or the engine never sees it. Space, not Enter: Enter is enter-vehicle and
 * would put Tommy in the car beside him. Resolves false on timeout.
 */
async function skipGameIntro(engine: GameEngine, timeoutMs = 5 * 60_000): Promise<boolean> {
  const space = { key: " ", code: "Space", keyCode: 32, which: 32, bubbles: true };
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const before = engine.readPosition();
    const nearCar = !!before && dist(before, NEW_GAME_SPAWN) < 8;
    let rise = 0;
    window.dispatchEvent(new KeyboardEvent("keydown", space));
    for (let i = 0; i < 25; i++) {
      await sleep(100);
      // Held a full second: at very low frame rates a shorter press falls between two frames.
      if (i === 9) window.dispatchEvent(new KeyboardEvent("keyup", space));
      const p = engine.readPosition();
      if (before && p) rise = Math.max(rise, p.z - before.z);
    }
    // 0.25, not higher: at very low frame rates the sampled top of the jump is small.
    if (nearCar && rise > 0.25) return true; // the jump has landed by now
  }
  return false;
}

/** The engine's master volume (OpenAL emulation), when it exists. */
type AlGlobal = { AL?: { currentCtx?: { gain?: { gain: { value: number } } } } };

/** Silence the game until the returned function is called. The engine keeps playing underneath, so
 *  cutscene timing is unaffected; re-applied because the engine may set its volume again. */
function muteGame(): () => void {
  let saved: number | null = null;
  const apply = () => {
    const g = (globalThis as unknown as AlGlobal).AL?.currentCtx?.gain?.gain;
    if (!g) return;
    saved ??= g.value;
    g.value = 0;
  };
  apply();
  const timer = setInterval(apply, 100);
  return () => {
    clearInterval(timer);
    const g = (globalThis as unknown as AlGlobal).AL?.currentCtx?.gain?.gain;
    if (g && saved !== null) g.value = saved;
  };
}

/**
 * Continue where the player stood last session. The engine always starts a new game and its save
 * function is not reachable from JS, so the resume point is the last position Core recorded from
 * telemetry. Once the player is in control (ped alive, position settled), write it back into RAM.
 * Add ?fresh=1 to the URL to skip this and keep the new-game start.
 */
function setupResume(
  coreBaseUrl: string,
  engine: GameEngine,
  transport: WsBridgeTransport,
  notify: (msg: string) => void,
  introFinished: Promise<void>
): void {
  if (new URLSearchParams(window.location.search).has("fresh")) {
    notify("Fresh start: not resuming your last position");
    return;
  }
  transport.holdTelemetry = true;
  const release = (msg?: string) => {
    transport.holdTelemetry = false;
    if (msg) notify(msg);
  };

  const fetchTarget = async (): Promise<Vec3 | null | undefined> => {
    try {
      const res = await fetch(`${coreBaseUrl}/api/me/resume`, { credentials: "include" });
      if (!res.ok) return undefined; // not logged in yet: keep asking
      const body = (await res.json()) as { position: Vec3 | null };
      return body.position;
    } catch {
      return undefined;
    }
  };

  void (async () => {
    let target: Vec3 | null | undefined;
    while ((target = await fetchTarget()) === undefined) {
      await sleep(3000);
    }
    if (!target || (target.x === 0 && target.y === 0)) return release();
    const dest: Vec3 = { x: target.x, y: target.y, z: target.z };

    // Every launch is a new game, so the intro cutscenes play first and their script places the
    // player at the end (a sudden jump). The ped also stands still during cutscenes, so stillness
    // alone does not mean the player is in control. Strategy: teleport once settled, then keep
    // watching. A jump of more than 50 m in one tick is a script move: settle and teleport again.
    // A gradual walk away from the spot means the player is playing: stop. While the cold-open
    // cinematic is driving the ped, stand down so the two never fight.
    // A ped frozen in a cutscene looks settled, and the intro owns the ped: wait for it to finish.
    await introFinished;
    if (transport.resumeCancelled) return release();
    const watchUntil = Date.now() + 15 * 60_000;
    const first = await engine.waitSettled(watchUntil);
    if (!first || transport.resumeCancelled) return release();
    if (dist(first, dest) >= 5) await engine.teleportHold(dest, 3000);
    let announced = false;
    let prev = engine.readPed()?.pos ?? null;
    while (Date.now() < watchUntil) {
      await sleep(250);
      if (transport.resumeCancelled) return release();
      if (transport.cinematicActive) {
        prev = engine.readPed()?.pos ?? null; // let the cinematic move freely; don't react to it
        continue;
      }
      const ped = engine.readPed();
      if (!ped) continue;
      const jumped = prev !== null && dist(prev, ped.pos) > 50;
      prev = ped.pos;
      if (jumped) {
        const settled = await engine.waitSettled(watchUntil);
        if (!settled) break;
        if (dist(settled, dest) >= 5) await engine.teleportHold(dest, 3000);
        prev = engine.readPed()?.pos ?? null;
        continue;
      }
      const away = dist(ped.pos, dest);
      if (!announced && away < 30) {
        notify("Back where you left off");
        announced = true;
      }
      if (away > 15) return release(announced ? undefined : "Could not restore your last position");
    }
    release();
  })();
}

/**
 * Physical lab access (M01–M25). Every lab has a real building/door placement extracted from
 * `assets-dos/vc-assets/local/data/maps/*.ipl` with >= 58m separation so approach radii never overlap.
 */
interface LabLocation {
  num: string;
  title: string;
  pos: Vec3;
  /** Below this distance: the warning/status banner shows, naming the lab. */
  approach: number;
  /** Below this distance: the breach actually fires (cinematic veil + fullscreen lab). */
  trigger: number;
}
const LAB_LOCATIONS: Record<string, LabLocation> = {
  "ocean-view-hotel":      { num: "01", title: "Ocean View Hotel",           pos: { x: 238.0,   y: -1276.0, z: 11.0 }, approach: 28, trigger: 9 },
  "beach-scooter-rental":  { num: "02", title: "Beach Scooter Rental",       pos: { x: 214.7,   y: -1329.5, z: 11.2 }, approach: 28, trigger: 9 },
  "washington-beach-store":{ num: "03", title: "Washington Beach Store",     pos: { x: 116.9,   y: -934.4,  z: 11.7 }, approach: 28, trigger: 9 },
  "lifeguard-hq":          { num: "04", title: "Lifeguard HQ",               pos: { x: 150.1,   y: -1511.8, z: 10.0 }, approach: 28, trigger: 9 },
  "pole-position":         { num: "05", title: "Pole Position Club",         pos: { x: 96.8,    y: -1470.6, z: 11.2 }, approach: 28, trigger: 9 },
  "vice-tourism":          { num: "06", title: "Vice City Tourism Board",    pos: { x: 483.6,   y: -436.0,  z: 11.5 }, approach: 28, trigger: 9 },
  "beach-camera-archive":  { num: "07", title: "Beach Camera Archive",       pos: { x: 417.6,   y: 981.7,   z: 14.0 }, approach: 28, trigger: 9 },
  "pizza-stack":           { num: "08", title: "Pizza Stack Online",         pos: { x: 99.8,    y: -991.3,  z: 11.5 }, approach: 28, trigger: 9 },
  "vice-surf":             { num: "09", title: "Vice Surf Store",            pos: { x: 382.8,   y: 207.6,   z: 12.3 }, approach: 28, trigger: 9 },
  "beach-blog":            { num: "10", title: "Beach Blog & Comments",      pos: { x: 466.0,   y: 292.9,   z: 12.2 }, approach: 28, trigger: 9 },
  "ai-gatekeeper":         { num: "11", title: "WARDEN AI Gatekeeper",       pos: { x: -181.5,  y: -472.8,  z: 11.4 }, approach: 30, trigger: 9 },
  "starfish-gate":         { num: "12", title: "Starfish Bridge Control",    pos: { x: -372.6,  y: -463.3,  z: 11.3 }, approach: 30, trigger: 9 },
  "vcpd-records":          { num: "13", title: "VCPD Records Portal",        pos: { x: 390.5,   y: -474.4,  z: 10.7 }, approach: 28, trigger: 9 },
  "malibu-sso":            { num: "14", title: "Malibu Club SSO",            pos: { x: 477.0,   y: -65.5,   z: 11.5 }, approach: 28, trigger: 9 },
  "kaufman-cabs":          { num: "15", title: "Kaufman Cabs Dispatch",      pos: { x: -1010.4, y: 199.1,   z: 11.4 }, approach: 28, trigger: 9 },
  "vcpr-radio":            { num: "16", title: "VCPR Radio API",             pos: { x: -871.1,  y: 744.2,   z: 12.9 }, approach: 28, trigger: 9 },
  "interglobal-pipeline":  { num: "17", title: "InterGlobal Pipeline",       pos: { x: -37.7,   y: 918.6,   z: 11.5 }, approach: 30, trigger: 9 },
  "vcpd-dispatch":         { num: "18", title: "VCPD Dispatch Channel",      pos: { x: -637.3,  y: 834.3,   z: 12.4 }, approach: 28, trigger: 9 },
  "ai-bank-assistant":     { num: "19", title: "Vice City Bank AI",          pos: { x: -899.0,  y: -336.0,  z: 11.2 }, approach: 30, trigger: 9 },
  "cherry-popper-freight": { num: "20", title: "Cherry Popper Freight",      pos: { x: -880.6,  y: -575.7,  z: 11.3 }, approach: 30, trigger: 9 },
  "boatyard-logistics":    { num: "21", title: "Boatyard Logistics",         pos: { x: -627.9,  y: -1488.7, z: 11.0 }, approach: 30, trigger: 9 },
  "customs-clearance":     { num: "22", title: "Customs Clearance",          pos: { x: -833.0,  y: -1484.4, z: 12.9 }, approach: 30, trigger: 9 },
  "print-works":           { num: "23", title: "Print Works",                pos: { x: -1059.6, y: -261.6,  z: 11.4 }, approach: 30, trigger: 9 },
  "sunshine-autos-auction":{ num: "24", title: "Sunshine Autos Auction",     pos: { x: -975.5,  y: -841.8,  z: 8.2  }, approach: 30, trigger: 9 },
  "core-memory":           { num: "25", title: "Smart City Core (AI-3)",     pos: { x: -567.8,  y: 794.7,   z: 11.5 }, approach: 32, trigger: 9 },
};

type LabStatus = "locked" | "unlocked" | "in_progress" | "completed";

/** Cinematic 3-stage breach transition veil outside the laptop's shadow DOM (~900ms total). */
function createVeil(): { show: (num: string, title: string) => Promise<void>; hide: () => Promise<void> } {
  const el = document.createElement("div");
  el.style.cssText = [
    "position:fixed", "inset:0", "z-index:2147483000",
    "background:radial-gradient(circle at center,rgba(12,18,28,.96) 0%,#06090f 80%)",
    "display:flex", "flex-direction:column", "align-items:center", "justify-content:center", "gap:14px",
    "font-family:'SF Mono',ui-monospace,Menlo,Consolas,monospace", "color:#35e0d0",
    "opacity:0", "pointer-events:none", "transition:opacity .28s ease",
  ].join(";");
  const scan = document.createElement("div");
  scan.style.cssText =
    "position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(53,224,208,.04) 0 1px,transparent 1px 3px);";
  const label = document.createElement("div");
  label.style.cssText = "font-size:15px;letter-spacing:.22em;color:#ffb740;text-shadow:0 0 16px rgba(255,183,64,.55);z-index:1;";
  const sub = document.createElement("div");
  sub.style.cssText = "font-size:12px;letter-spacing:.14em;color:#35e0d0;opacity:.85;z-index:1;";
  const barWrap = document.createElement("div");
  barWrap.style.cssText = "width:280px;height:4px;background:rgba(53,224,208,.15);border:1px solid rgba(53,224,208,.4);overflow:hidden;z-index:1;";
  const bar = document.createElement("div");
  bar.style.cssText = "width:0%;height:100%;background:linear-gradient(90deg,#ffb740,#35e0d0);transition:width .55s cubic-bezier(.22,1,.36,1);";
  barWrap.appendChild(bar);
  el.append(scan, label, sub, barWrap);
  document.body.appendChild(el);
  return {
    show: async (num: string, title: string) => {
      label.textContent = `BREACHING NODE // LAB ${num}`;
      sub.textContent = title.toUpperCase();
      bar.style.transition = "none";
      bar.style.width = "0%";
      el.style.opacity = "1";
      await sleep(60);
      bar.style.transition = "width .55s cubic-bezier(.22,1,.36,1)";
      bar.style.width = "100%";
      await sleep(620);
    },
    hide: async () => {
      el.style.opacity = "0";
      await sleep(260);
    },
  };
}

/**
 * RedPrompt Breach Noir proximity banner with pulsing lab badge and status-aware styling:
 * - unlocked/in_progress: Amber/Crimson pulse (ready to breach)
 * - completed: Teal calm badge (re-openable for review/demo)
 * - locked: Dimmed badge (blocked until prerequisite is solved)
 */
function createLabBanner(): { show: (loc: LabLocation, status: LabStatus) => void; hide: () => void } {
  if (!document.getElementById("rp-banner-styles")) {
    const st = document.createElement("style");
    st.id = "rp-banner-styles";
    st.textContent = `
      @keyframes rp-lab-pulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(255,183,64,.55); transform: scale(1); }
        50%      { box-shadow: 0 0 14px 3px rgba(255,71,87,.55); transform: scale(1.04); }
      }
      @keyframes rp-teal-pulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(53,224,208,.4); }
        50%      { box-shadow: 0 0 12px 2px rgba(53,224,208,.45); }
      }
    `;
    document.head.appendChild(st);
  }
  const el = document.createElement("div");
  el.style.cssText = [
    "position:fixed", "top:12%", "left:50%", "transform:translateX(-50%)", "z-index:2147482000",
    "display:flex", "align-items:center", "gap:12px",
    "font-family:'Segoe UI',Tahoma,'SF Mono',ui-monospace,monospace",
    "background:rgba(6,9,15,.88)", "padding:10px 20px", "border-radius:4px",
    "font-size:13px", "opacity:0", "transition:opacity .25s ease", "pointer-events:none",
    "backdrop-filter:blur(4px)", "max-width:90vw",
  ].join(";");
  const badge = document.createElement("span");
  badge.style.cssText = "font-family:ui-monospace,Consolas,monospace;font-weight:700;font-size:12px;letter-spacing:.12em;padding:4px 9px;border-radius:3px;";
  const msg = document.createElement("span");
  msg.style.cssText = "letter-spacing:.03em;direction:rtl;unicode-bidi:plaintext;";
  el.append(badge, msg);
  document.body.appendChild(el);
  let shown = false;
  return {
    show: (loc: LabLocation, status: LabStatus) => {
      badge.textContent = `LAB ${loc.num}`;
      if (status === "locked") {
        el.style.border = "1px solid rgba(255,71,87,.35)";
        el.style.color = "rgba(255,255,255,.55)";
        badge.style.background = "rgba(255,71,87,.16)";
        badge.style.color = "#ff4757";
        badge.style.border = "1px solid rgba(255,71,87,.4)";
        badge.style.animation = "none";
        msg.textContent = `🔒 عقدة مقفولة — ${loc.title} (أكمل المهمة السابقة أولاً)`;
      } else if (status === "completed") {
        el.style.border = "1px solid rgba(53,224,208,.7)";
        el.style.color = "#35e0d0";
        badge.style.background = "rgba(53,224,208,.16)";
        badge.style.color = "#35e0d0";
        badge.style.border = "1px solid #35e0d0";
        badge.style.animation = "rp-teal-pulse 2.2s infinite";
        msg.textContent = `✓ تم اختراق العقدة — ${loc.title} (اقترب لإعادة الفتح)`;
      } else {
        el.style.border = "1px solid #ffb740";
        el.style.color = "#ffb740";
        badge.style.background = "rgba(255,71,87,.22)";
        badge.style.color = "#ffb740";
        badge.style.border = "1px solid #ff4757";
        badge.style.animation = "rp-lab-pulse 1.35s infinite";
        msg.textContent = `⚠ غير مصرح لك — ${loc.title} (اقترب للاقتحام)`;
      }
      if (!shown) {
        shown = true;
        requestAnimationFrame(() => (el.style.opacity = "1"));
      }
    },
    hide: () => {
      shown = false;
      el.style.opacity = "0";
    },
  };
}

    const DROP_OFF_LOCATION: LabLocation = {
  num: "DROP",
  title: "نقطة تسليم الفلاج — Whistler Dead-Drop",
  pos: { x: 245.0, y: -1245.0, z: 11.0 },
  approach: 22,
  trigger: 7,
};

/**
 * Poll the ped's position against all 25 lab locations (M01–M25) + the physical Flag Drop-Off Station.
 * Reads live level statuses from `api.listLevels()` so locked labs show a lock notice and never
 * trigger breach, while unlocked/in_progress/completed labs trigger the 3-stage cinematic breach.
 */
function setupLabProximity(
  engine: GameEngine,
  laptop: RedPromptLaptopElement,
  api: CoreApiClient
): { refreshStatuses: () => Promise<void>; getStatus: (labId: string) => LabStatus } {
  const veil = createVeil();
  const banner = createLabBanner();
  const armed = new Set([...Object.keys(LAB_LOCATIONS), "__dropoff__"]); // ready to fire; re-armed on leaving approach range
  const statusMap = new Map<string, LabStatus>();
  let breaching = false;

  const refreshStatuses = async () => {
    try {
      const levels = await api.listLevels();
      for (const lv of levels) statusMap.set(lv.id, lv.status);
    } catch {
      /* not logged in yet or transient error */
    }
  };
  void refreshStatuses();
  setInterval(() => { void refreshStatuses(); }, 6000);

  const getStatus = (labId: string): LabStatus => {
    const s = statusMap.get(labId);
    if (s) return s;
    // Before login/first fetch, allow Lab 01 as unlocked and treat others as locked until Core responds.
    return labId === "ocean-view-hotel" ? "unlocked" : "locked";
  };

  setInterval(() => {
    if (laptop.isBreaching() || laptop.isOpen()) {
      banner.hide();
      return;
    }
    if (breaching || !engine.isPlaying()) return;
    const pos = engine.readPosition();
    if (!pos) return;

    // Check physical Flag Drop-Off Station first
    const dropDist = dist(pos, DROP_OFF_LOCATION.pos);
    if (dropDist > DROP_OFF_LOCATION.approach) {
      armed.add("__dropoff__");
    }

    let nearest: { id: string; loc: LabLocation; d: number; status: LabStatus; isDropOff?: boolean } | null = null;
    for (const [labId, loc] of Object.entries(LAB_LOCATIONS)) {
      const st = getStatus(labId);
      if (st === "locked") continue; // Hide locked labs completely so only active/unlocked labs exist on the map.
      const d = dist(pos, loc.pos);
      if (d > loc.approach) {
        armed.add(labId);
        continue;
      }
      if (!nearest || d < nearest.d) {
        nearest = { id: labId, loc, d, status: st };
      }
    }
    if (dropDist <= DROP_OFF_LOCATION.approach && (!nearest || dropDist < nearest.d)) {
      nearest = { id: "__dropoff__", loc: DROP_OFF_LOCATION, d: dropDist, status: "unlocked", isDropOff: true };
    }

    if (!nearest) {
      banner.hide();
      return;
    }

    banner.show(nearest.loc, nearest.status);
    if (nearest.status !== "locked" && nearest.d <= nearest.loc.trigger && armed.has(nearest.id)) {
      armed.delete(nearest.id);
      breaching = true;
      const { id, loc, isDropOff } = nearest;
      void (async () => {
        try {
          await Promise.all([engine.freezeMomentarily(700), veil.show(loc.num, loc.title)]);
          banner.hide();
          if (isDropOff) {
            await laptop.openDropOff();
          } else {
            await laptop.breachLab(id);
          }
        } catch (err) {
          console.error("RedPrompt breach/dropoff failed:", err);
          laptop.notify(err instanceof Error ? err.message : "Failed to open terminal");
        } finally {
          await veil.hide();
          breaching = false;
          void refreshStatuses();
        }
      })();
    }
  }, 400);

  return { refreshStatuses, getStatus };
}

/**
 * Floating directional compass arrow at top-center of the screen while playing.
 * Points toward the next available lab (e.g. LAB 01: Ocean View Hotel) or the Flag Drop-Off Station.
 */
function setupNavCompass(
  engine: GameEngine,
  memory: WasmMemoryAdapter,
  laptop: RedPromptLaptopElement,
  transport: WsBridgeTransport,
  getStatus: (labId: string) => LabStatus
): void {
  const wrap = document.createElement("div");
  wrap.id = "rp-nav-compass";
  wrap.style.cssText = [
    "position:fixed", "top:15%", "left:50%", "transform:translateX(-50%)",
    "z-index:99990", "display:none", "flex-direction:column", "align-items:center", "gap:8px",
    "pointer-events:none", "user-select:none", "font-family:'Segoe UI',Tahoma,sans-serif",
  ].join(";");

  const arrowRing = document.createElement("div");
  arrowRing.style.cssText = [
    "width:96px", "height:72px",
    "perspective:240px",
    "display:flex", "align-items:center", "justify-content:center",
  ].join(";");

  const arrow = document.createElement("div");
  arrow.style.cssText = "width:76px;height:76px;display:flex;align-items:center;justify-content:center;transform-style:preserve-3d;transition:transform .1s linear;";
  arrow.innerHTML = `<svg width="74" height="74" viewBox="0 0 24 24" fill="none" style="filter:drop-shadow(0 10px 10px rgba(0,0,0,0.85)) drop-shadow(0 0 14px rgba(53,224,208,0.75));"><path d="M12 1.5L21 21L12 16L3 21L12 1.5Z" fill="#35e0d0" stroke="#06090f" stroke-width="0.9"/></svg>`;
  arrowRing.appendChild(arrow);

  const pill = document.createElement("div");
  pill.style.cssText = [
    "pointer-events:auto", "cursor:pointer",
    "display:flex", "align-items:center", "gap:10px",
    "background:rgba(6,9,15,0.88)", "backdrop-filter:blur(8px)",
    "border:1px solid rgba(53,224,208,0.45)", "border-radius:999px",
    "padding:6px 14px", "color:#e6f1ff", "box-shadow:0 8px 24px rgba(0,0,0,0.65)",
    "direction:rtl",
  ].join(";");

  const text = document.createElement("div");
  text.style.cssText = "font-size:12.5px;font-weight:700;white-space:nowrap;";

  const toggleTag = document.createElement("span");
  toggleTag.style.cssText = "font-size:10.5px;color:#9fb2c9;border-right:1px solid rgba(255,255,255,0.16);padding-right:8px;";
  toggleTag.textContent = "اضغط للتبديل لنقطة التسليم";

  pill.append(text, toggleTag);
  wrap.append(arrowRing, pill);
  document.body.appendChild(wrap);

  let mode: "lab" | "dropoff" = "lab";
  pill.addEventListener("click", () => {
    mode = mode === "lab" ? "dropoff" : "lab";
  });

  setInterval(() => {
    if (!engine.isPlaying() || laptop.isOpen() || laptop.isBreaching() || transport.cinematicActive) {
      wrap.style.display = "none";
      return;
    }
    const pos = engine.readPosition();
    if (!pos) {
      wrap.style.display = "none";
      return;
    }

    let target: LabLocation | null = null;
    if (mode === "dropoff") {
      target = DROP_OFF_LOCATION;
      toggleTag.textContent = "اضغط للتبديل للّاب التالي";
      pill.style.borderColor = "rgba(255,179,71,0.55)";
    } else {
      for (const [id, loc] of Object.entries(LAB_LOCATIONS)) {
        const st = getStatus(id);
        if (st === "unlocked" || st === "in_progress") {
          target = loc;
          break;
        }
      }
      toggleTag.textContent = "اضغط للتبديل لنقطة التسليم";
      pill.style.borderColor = "rgba(53,224,208,0.45)";
    }

    if (!target) {
      wrap.style.display = "none";
      return;
    }

    const dx = target.pos.x - pos.x;
    const dy = target.pos.y - pos.y;
    const d2 = Math.round(Math.hypot(dx, dy));

    // Camera Beta = direction-to-target + PI in GTA VC's XY plane; wrap to [-180, 180] for smooth rotation.
    const beta = memory.isReady() ? memory.readF32(CAMERA.beta[0]) : 0;
    const worldAngle = Math.atan2(dy, dx);
    const camForward = beta - Math.PI;
    let relDeg = (((camForward - worldAngle) * 180) / Math.PI) % 360;
    if (relDeg > 180) relDeg -= 360;
    if (relDeg < -180) relDeg += 360;

    arrow.style.transform = `rotateX(56deg) rotateZ(${relDeg.toFixed(1)}deg)`;
    const color = mode === "dropoff" ? "#ffb347" : "#35e0d0";
    const pathEl = arrow.querySelector("path");
    if (pathEl) pathEl.setAttribute("fill", color);
    const distBadge = d2 <= 18 ? `<span style="color:#ffb347;">وصلت! ادخل الباب</span>` : `${d2}m`;
    text.innerHTML = `<span style="color:${color};">${target.num === "DROP" ? "DEAD-DROP" : `LAB ${target.num}`}</span> · ${target.title} <span style="color:#9fb2c9;font-weight:400;">(${distBadge})</span>`;
    wrap.style.display = "flex";
  }, 150);
}

/**
 * Startup choice when a saved session exists: let the player either resume from their exact
 * last position & state (skipping the cold-open promo) or start completely fresh from the beginning
 * (clearing the active session and playing the full opening cinematic).
 */
type SessionStartMode = "continue" | "fresh";

async function promptSessionChoice(
  coreBaseUrl: string,
  api: CoreApiClient
): Promise<SessionStartMode> {
  try {
    const me = await api.me();
    if (!me?.user) return "fresh";
    let completed = 0;
    let total = 25;
    try {
      const levels = await api.listLevels();
      if (levels.length > 0) {
        total = levels.length;
        completed = levels.filter((l) => l.status === "completed").length;
      }
    } catch {
      /* optional count */
    }
    const money = typeof me.state?.money === "number" ? `$${me.state.money.toLocaleString()}` : "$0";
    const rank = me.state?.rank ?? "Street Hacker";

    return await new Promise<SessionStartMode>((resolve) => {
      const overlay = document.createElement("div");
      overlay.id = "rp-session-choice";
      overlay.style.cssText = [
        "position:fixed", "inset:0", "z-index:2147483100",
        "background:rgba(6,9,15,0.88)", "backdrop-filter:blur(8px)",
        "display:flex", "align-items:center", "justify-content:center", "padding:20px",
        "font-family:'Segoe UI',Tahoma,sans-serif", "color:#e6f1ff", "direction:rtl",
      ].join(";");

      const card = document.createElement("div");
      card.style.cssText = [
        "width:min(460px,100%)", "background:#0c121c",
        "border:1px solid rgba(53,224,208,0.45)", "border-radius:12px",
        "padding:24px", "box-shadow:0 24px 60px rgba(0,0,0,0.75)",
      ].join(";");

      card.innerHTML = `
        <div style="font-family:'SF Mono',ui-monospace,monospace;font-size:11px;letter-spacing:.18em;color:#35e0d0;margin-bottom:8px;">
          REDPROMPT // SAVED SESSION DETECTED
        </div>
        <h2 style="margin:0 0 8px;font-size:20px;color:#ffffff;">عايز تكمل ولا تبدأ من الأول؟</h2>
        <p style="margin:0 0 16px;font-size:13px;color:#9fb2c9;line-height:1.6;">
          في جلسة محفوظة للحساب <strong style="color:#ffb347;">${me.user.username}</strong>
          (${completed}/${total} لابات مكتملة · ${money} · ${rank}).
        </p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button id="rp-choice-continue" type="button" style="cursor:pointer;padding:12px 16px;border-radius:8px;border:1px solid #35e0d0;background:rgba(53,224,208,0.14);color:#35e0d0;font-size:14px;font-weight:700;text-align:right;">
            ▶ كمّل من آخر نقطة وقفت عندها (استعادة الحالة والموقع واللابات)
          </button>
          <button id="rp-choice-fresh" type="button" style="cursor:pointer;padding:12px 16px;border-radius:8px;border:1px solid rgba(255,179,71,0.5);background:rgba(255,179,71,0.08);color:#ffb347;font-size:14px;font-weight:600;text-align:right;">
            ↺ ابدأ من الأول خالص (من المشهد الافتتاحي وجلسة جديدة)
          </button>
        </div>
      `;

      overlay.appendChild(card);
      document.body.appendChild(overlay);

      const finish = async (mode: SessionStartMode) => {
        if (mode === "fresh") {
          try {
            await fetch(`${coreBaseUrl}/api/auth/logout`, { method: "POST", credentials: "include" });
          } catch {
            /* ignore */
          }
        }
        overlay.remove();
        setupAutoClickStart();
        resolve(mode);
      };

      card.querySelector("#rp-choice-continue")?.addEventListener("click", () => { void finish("continue"); });
      card.querySelector("#rp-choice-fresh")?.addEventListener("click", () => { void finish("fresh"); });
    });
  } catch {
    return "fresh";
  }
}

/**
 * After `triggerWorldLoad()` reloads with `?menu=1&fresh=1`, automatically click `#click-to-play-button`
 * the moment it becomes enabled (`!disabled`), completing the 100% world-unlock swap hands-free.
 */
function setupAutoClickStart(): void {
  const tryClick = (): boolean => {
    const btn = document.getElementById("click-to-play-button") as HTMLButtonElement | null;
    if (!btn || btn.disabled) return false;
    btn.click();
    return true;
  };
  if (tryClick()) return;
  const timer = setInterval(() => {
    if (tryClick()) clearInterval(timer);
  }, 200);
  setTimeout(() => clearInterval(timer), 120_000);
}

/**
 * The cold-open's four stops, in island order beach -> starfish -> mainland. Each was framed live in
 * the game from the real placements in data/maps/*.ipl (world/zones.yaml is only approximate).
 */
const COLD_OPEN_WAYPOINTS: ColdOpenWaypoint[] = [
  {
    id: "ocean-beach",
    name: "أوشن بيتش",
    label: "فندقٌ صغيرٌ على الشاطئ — ومنهُ تبدأُ أولى الثغرات.",
    pos: { x: 252, y: -1275, z: 11.1 },
    view: { look: { x: 225, y: -1275 }, pitch: -0.26, sweep: { yaw: 0.28, pitch: -0.04, durationMs: 4400 } },
    streamMs: 2400,
  },
  {
    id: "vcpd-hq",
    name: "مقر الشرطة",
    label: "سجلّاتٌ مغلقة، وحقائقُ لم يكن لها أن تظهر.",
    pos: { x: 400, y: -465, z: 10.7 },
    view: { look: { x: 385, y: -478 }, pitch: -0.28, sweep: { yaw: -0.26, pitch: -0.04, durationMs: 4400 } },
    streamMs: 2800,
  },
  {
    id: "starfish-bridge",
    name: "بوابة ستارفيش",
    label: "الحاجزُ الفاصلُ نحوَ أصحابِ النفوذ في المدينة.",
    pos: { x: -150, y: -470, z: 11.4 },
    view: { look: { x: -181, y: -471 }, pitch: -0.26, sweep: { yaw: 0.24, pitch: -0.04, durationMs: 4400 } },
    streamMs: 3200,
  },
  {
    id: "downtown-bank",
    name: "بنك فايس سيتي",
    label: "اتبعْ مسارَ الأموالِ لتصلَ إلى قلبِ الشبكة.",
    pos: { x: -869, y: -340, z: 11.2 },
    view: { look: { x: -899, y: -336 }, pitch: -0.22, sweep: { yaw: -0.28, pitch: -0.04, durationMs: 4800 } },
    streamMs: 3500,
  },
];

/** Additional calibrated network nodes shown on the Act 4 tactical map. */
const COLD_OPEN_NETWORK_NODES: ColdOpenMapNode[] = [
  { id: "lifeguard-hq", name: "نقطة الشاطئ", pos: { x: 150.1, y: -1511.8, z: 10.0 } },
  { id: "washington-beach-store", name: "واشنطن بيتش", pos: { x: 116.9, y: -934.4, z: 11.7 } },
  { id: "malibu-sso", name: "نادي ماليبو", pos: { x: 477.0, y: -65.5, z: 11.5 } },
  { id: "vice-surf", name: "فايس بوينت", pos: { x: 382.8, y: 207.6, z: 12.3 } },
  { id: "beach-camera-archive", name: "أرشيف الكاميرات", pos: { x: 417.6, y: 981.7, z: 14.0 } },
  { id: "starfish-gate", name: "تحكم الكوبري", pos: { x: -372.6, y: -463.3, z: 11.3 } },
  { id: "boatyard-logistics", name: "الميناء", pos: { x: -627.9, y: -1488.7, z: 11.0 } },
  { id: "sunshine-autos-auction", name: "صن شاين أوتوز", pos: { x: -975.5, y: -841.8, z: 8.2 } },
  { id: "print-works", name: "المطبعة", pos: { x: -1059.6, y: -261.6, z: 11.4 } },
  { id: "kaufman-cabs", name: "كوفمان كابز", pos: { x: -1010.4, y: 199.1, z: 11.4 } },
  { id: "vcpr-radio", name: "إذاعة VCPR", pos: { x: -871.1, y: 744.2, z: 12.9 } },
  { id: "interglobal-pipeline", name: "إنترجلوبال", pos: { x: -37.7, y: 918.6, z: 11.5 } },
  { id: "core-memory", name: "CORE // النواة", pos: { x: -567.8, y: 794.7, z: 11.5 }, kind: "core" },
];

function start() {
  const { coreBaseUrl, wsUrl } = resolveConfig();
  const addresses: AddressBook = parseAddressBook(rawAddresses as never);
  const memory = new WasmMemoryAdapter(() => wasmHeaps() as never);
  const cheats = makeCheatAdapter(installCheatGuard(addresses));

  const api = new CoreApiClient(coreBaseUrl);
  const labProtocol = coreBaseUrl.startsWith("https") ? "https" : "http";
  const laptop = mountLaptop(api, labProtocol);

  const transport = new WsBridgeTransport(
    wsUrl,
    (data) => {
      // Feed state into the laptop HUD too, then let the bridge reconcile.
      const msg = data as { type?: string; payload?: unknown };
      if (msg.type === "state" && msg.payload) {
        laptop.setPlayerState(msg.payload as never);
        // A state push often follows a story delivery (registration, lab completion);
        // refetch the inbox so Whistler/OceanBay messages appear without reopening.
        void laptop.refreshInbox();
      }
      void bridge.handleServerMessage(data);
    },
    () => laptop.notify("Connected to RedPrompt")
  );

  const bridge = new GameBridge({
    memory,
    cheats,
    addresses,
    transport,
    hooks: {
      onNotify: (message) => laptop.notify(message),
      onUnlockZone: (zone) => laptop.notify(`Zone unlocked: ${zone}`),
      onMoneyUpdated: () => {
        /* HUD refreshes from next state push */
      },
      // D56: physically opens the world by installing a real GTA VC save (the engine's own mission
      // flags gate bridges/islands, which this platform otherwise never advances) and reloading into
      // it. Money/stats from the save are stale the instant it loads; Core's own reconciliation loop
      // (bridge.reconcileMoney, already running) overwrites them within a couple of seconds.
      onLoadWorldTemplate: async (template) => {
        try {
          laptop.notify("The city is shifting — hold on.");
          await installWorldSave(`${WORLD_SAVE_ASSETS}${template}.b`, WORLD_SAVE_SLOT);
          triggerWorldLoad();
        } catch (err) {
          console.error("world template load failed:", err);
        }
      },
    },
  });

  const engine = makeEngine(memory, addresses, transport);

  // The intro: as soon as the engine starts the new game, our cold-open covers the screen while the
  // game's own cutscenes are skipped underneath, then flies the camera and hands Tommy back standing
  // by the car. Esc skips our promo. ?nointro leaves the game's intro alone; ?menu=1 (loading a save)
  // does too. window.RedPrompt.playIntro() replays it.
  const params = new URLSearchParams(window.location.search);
  const tpTarget = params.get("tp")?.trim() ?? "";
  const pendingWorldLoadSlot = sessionStorage.getItem("rp-load-world-slot");
  sessionStorage.removeItem("rp-load-world-slot");

  // If the player has an active saved session (and we aren't reloading for world-unlock, ?menu=1, or ?tp=),
  // ask whether to resume from their exact last state/position or start fresh from the beginning.
  const sessionModePromise: Promise<SessionStartMode> =
    pendingWorldLoadSlot || tpTarget || params.has("menu") || params.has("nointro")
      ? Promise.resolve("continue")
      : promptSessionChoice(coreBaseUrl, api).then((mode) => {
          if (mode === "fresh") transport.resumeCancelled = true;
          return mode;
        });

  let control: Promise<boolean> = Promise.resolve(true);
  const coldOpen = createColdOpen({
    engine,
    waypoints: COLD_OPEN_WAYPOINTS,
    networkNodes: COLD_OPEN_NETWORK_NODES,
    awaitControl: () => control,
    assets: INTRO_ASSETS,
  });
  // A replay happens with the player already in control, whatever the first run concluded.
  const playIntro = () => {
    if (coldOpen.isPlaying()) return Promise.resolve();
    control = Promise.resolve(true);
    return coldOpen.play();
  };
  const introFinished = new Promise<void>((resolve) => {
    if (params.has("nointro") || params.has("menu")) return resolve();
    const watch = setInterval(() => {
      if (!engine.isPlaying()) return;
      clearInterval(watch);
      void sessionModePromise.then((mode) => {
        // When continuing a saved session, skip the cold-open promo and go straight to last_position.
        if (mode === "continue") {
          control = skipGameIntro(engine);
          void control.then(() => resolve());
          return;
        }
        // Our narration replaces the game's own intro sound (the argument in the opening cutscene).
        const unmute = muteGame();
        control = skipGameIntro(engine);
        void Promise.all([control, coldOpen.play()]).then(() => {
          unmute();
          resolve();
        });
      });
    }, 250);
  });
  // A signed-out player meets the boot screen once the intro is over, never on top of it.
  void introFinished.then(() => {
    const show = () => {
      void laptop.waitSignedOut().then((signedOut) => {
        if (signedOut) laptop.open();
      });
    };
    if (engine.isPlaying()) return show();
    const wait = setInterval(() => {
      if (!engine.isPlaying()) return;
      clearInterval(wait);
      show();
    }, 1000);
  });

  transport.connect();
  // A reload from triggerWorldLoad() carries ?menu=1 (setupAutoStart no-ops on it) and our own flag
  // naming the slot to drive the Load-Game menu into; any other ?menu=1 visit (a player exploring the
  // normal menu) must NOT auto-load anything.
  if (pendingWorldLoadSlot) {
    setupAutoClickStart();
    setupAutoLoadGame(memory, addresses, Number(pendingWorldLoadSlot));
  } else {
    if (tpTarget) setupAutoClickStart();
    setupAutoStart(memory, addresses);
  }
  setupArrowMovement();
  const proximity = setupLabProximity(engine, laptop, api);
  setupNavCompass(engine, memory, laptop, transport, proximity.getStatus);
  setupResume(coreBaseUrl, engine, transport, (m) => laptop.notify(m), introFinished);

  // Direct-level jump for testing (?tp=M05 or ?tp=5 or ?tp=pole-position):
  // ensures dev login, unlocks all prerequisite labs in Core, waits for control, and teleports right to the lab.
  if (tpTarget) {
    transport.resumeCancelled = true;
    void (async () => {
      const normalized = /^\d+$/.test(tpTarget) ? tpTarget.padStart(2, "0") : tpTarget;
      const match = Object.entries(LAB_LOCATIONS).find(
        ([id, loc]) => id === normalized || `M${loc.num}` === normalized.toUpperCase() || loc.num === normalized
      );
      if (!match) {
        laptop.notify(`Unknown ?tp target: ${tpTarget}`);
        return;
      }
      const [labId] = match;
      // Ensure authenticated session (auto-login/register dev tester if signed out).
      try {
        await api.me();
      } catch {
        try {
          await api.login("tester", "tester123");
        } catch {
          try {
            await api.register("tester", "tester@redprompt.local", "tester123");
          } catch {
            /* ignore */
          }
        }
        await laptop.checkAuth();
      }
      try {
        await fetch(`${coreBaseUrl}/api/dev/unlock-through`, {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ labId }),
        });
      } catch {
        /* ignore */
      }
      while (!engine.isPlaying()) await sleep(250);
      await skipGameIntro(engine);
      await proximity.refreshStatuses();
      await laptop.refreshLevels();
      await window.RedPrompt.tpToLab(labId);
    })();
  }

  // Start RAM loops once the WASM heap is ready.
  const waitForModule = setInterval(() => {
    if (memory.isReady()) {
      clearInterval(waitForModule);
      bridge.startLoops(1000, 2000);
      laptop.notify("RedPrompt linked to game memory");
    }
  }, 1000);

  // Pull initial level list (no-op if not logged in yet).
  void laptop.refreshLevels().catch(() => {});

  window.RedPrompt = {
    bridge,
    laptop,
    api,
    transport,
    addresses,
    engine,
    coldOpen,
    playIntro,
    // D56 testing helpers: window.RedPrompt.loadWorld("world_unlocked") installs + reloads exactly
    // like the real onLoadWorldTemplate effect would.
    loadWorld: async (template: string) => {
      await installWorldSave(`${WORLD_SAVE_ASSETS}${template}.b`, WORLD_SAVE_SLOT);
      triggerWorldLoad();
    },
    // Demo / judging helpers: teleport right outside any lab (by id or number e.g. "01", "M20")
    // or list all 25 labs with their current unlock status and coordinates.
    tpToLab: async (labIdOrNum: string) => {
      const needle = labIdOrNum.trim().toLowerCase().replace(/^m/, "").replace(/^lab\s*/, "");
      const match = Object.entries(LAB_LOCATIONS).find(
        ([id, loc]) => id === labIdOrNum.trim() || loc.num === needle.padStart(2, "0")
      );
      if (!match) {
        console.warn("Unknown lab:", labIdOrNum);
        return false;
      }
      const [id, loc] = match;
      transport.resumeCancelled = true;
      await proximity.refreshStatuses();
      // Land inside approach range, just outside trigger range, so the pulsing banner appears immediately.
      await engine.teleportHold({ x: loc.pos.x + loc.trigger + 3, y: loc.pos.y, z: loc.pos.z }, 1500);
      laptop.notify(`Teleported to LAB ${loc.num}: ${loc.title} (${id})`);
      return true;
    },
    listLabs: async () => {
      await proximity.refreshStatuses();
      const rows = Object.entries(LAB_LOCATIONS).map(([id, loc]) => ({
        num: `M${loc.num}`,
        id,
        title: loc.title,
        status: proximity.getStatus(id),
        pos: `${loc.pos.x}, ${loc.pos.y}, ${loc.pos.z}`,
      }));
      console.table(rows);
      return rows;
    },
  };
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}
