import type {
  CoreApiClient,
  InboxMessage,
  LevelSummary,
  PlayerState,
  StartLabResult,
} from "./api-client.js";

export type LaptopTab = "missions" | "brief" | "browser" | "keys" | "inbox";

/** Everything rendered via innerHTML goes through this (titles and briefs come from lab content). */
function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Minimal Markdown for briefs and story messages: headings, **bold**, `code`, paragraphs. Escapes first. */
function briefHtml(markdown: string): string {
  return markdown
    .split(/\n{2,}/)
    .map((block) => {
      let html = esc(block.trim())
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\n/g, "<br/>");
      const h = /^(#{1,3}) (.*)$/.exec(html);
      if (h) return `<h${h[1].length + 1}>${h[2]}</h${h[1].length + 1}>`;
      return `<p>${html}</p>`;
    })
    .join("");
}

const STATUS_LABEL: Record<string, string> = {
  locked: "LOCKED",
  unlocked: "OPEN",
  in_progress: "ACTIVE",
  completed: "CLEARED",
};

/** Chapter/act labels shown in the inbox and story header (chapter 0 = the prologue). */
const CHAPTER_LABEL: Record<number, string> = {
  0: "PROLOGUE",
  1: "CH.1 · THE BEACH",
  2: "CH.2 · STARFISH",
  3: "CH.3 · THE MAINLAND",
  4: "CH.4 · CORE",
};

/** Senders rendered as an incoming "signal" (the contact thread), not an official OceanBay notice. */
const SIGNAL_SENDERS = new Set(["whistler"]);

export interface LaptopControllerOptions {
  api: CoreApiClient;
  labProtocol?: "http" | "https";
  onOpenLabUrl?: (url: string) => void;
}

export class RedPromptLaptopElement extends HTMLElement {
  private openState = false;
  private activeTab: LaptopTab = "missions";
  private playerState: PlayerState | null = null;
  private levels: LevelSummary[] = [];
  private activeLab: StartLabResult | null = null;
  private activeLabId: string | null = null;
  private briefText: string | null = null;
  /** Path shown in the Lab Browser address bar; the iframe navigates to it on the lab host. */
  private browserPath = "/";
  /** True once the first (ticket) load happened; later navigations ride on the gateway cookie. */
  private ticketUsed = false;
  /** Bumped on every address-bar Go, so pressing Go on the same path still reloads the page. */
  private navSeq = 0;
  private inbox: InboxMessage[] = [];
  private statusMessage = "Press P to open your laptop";
  private api: CoreApiClient | null = null;
  private labProtocol: "http" | "https" = "http";
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  /** True when the laptop was opened by walking up to a lab's real location in the city (D58),
   *  not by the player pressing P — renders fullscreen, no tab bar, framed as "you're inside their
   *  system now" rather than "you opened your laptop". */
  private breach = false;
  private breachInfoOpen = false;
  /** null = not yet checked, true = session live, false = show the boot/sign-in gate. */
  private authed: boolean | null = null;
  private authCheckPromise: Promise<void> | null = null;
  private authMode: "login" | "register" = "login";
  private authBusy = false;
  private authError: string | null = null;
  /** Guards the one-shot mark-read sweep when the Inbox tab opens. */
  private inboxSweeping = false;

  configure(opts: LaptopControllerOptions): void {
    this.api = opts.api;
    this.labProtocol = opts.labProtocol ?? "http";
    void this.checkAuth();
    this.render();
  }

  connectedCallback(): void {
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
    }
    this.keydownHandler = (e: KeyboardEvent) => {
      // composedPath: the window sees events from our shadow inputs retargeted to the host element.
      const target = e.composedPath()[0] as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key === "p" || e.key === "P" || e.key === "b" || e.key === "B") {
        this.toggle();
      } else if (e.key === "Escape" && this.openState) {
        this.close();
      }
    };
    window.addEventListener("keydown", this.keydownHandler);
    // Prevent WASM/SDL2 global keyboard listeners from swallowing characters typed into shadow inputs.
    for (const ev of ["keydown", "keypress", "keyup"] as const) {
      this.shadowRoot?.addEventListener(ev, (e) => {
        const target = e.composedPath()[0] as HTMLElement | null;
        if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
          if ((e as KeyboardEvent).key !== "Escape") e.stopPropagation();
        }
      });
    }
    this.render();
  }

  disconnectedCallback(): void {
    if (this.keydownHandler) {
      window.removeEventListener("keydown", this.keydownHandler);
      this.keydownHandler = null;
    }
  }

  /** True once Core has told us there is no session (null while still unknown). */
  isSignedOut(): boolean {
    return this.authed === false;
  }

  isOpen(): boolean {
    return this.openState;
  }

  open(tab?: LaptopTab): void {
    this.openState = true;
    if (tab) this.activeTab = tab;
    this.render();
  }

  close(): void {
    this.openState = false;
    this.breach = false;
    this.breachInfoOpen = false;
    this.render();
  }

  toggle(): void {
    this.openState = !this.openState;
    this.render();
  }

  /** Opened by walking up to the lab's real location in the city (D58), not by pressing P.
   *  Renders fullscreen: shows bilingual Mission Briefing first, then the live target web app. */
  async breachLab(labId: string): Promise<void> {
    if (this.authed === false) {
      this.breach = false;
      this.breachInfoOpen = false;
      this.openState = true;
      this.statusMessage = "Sign in or register first to breach targets";
      this.render();
      return;
    }
    this.breach = true;
    this.breachInfoOpen = true;
    this.openState = true;
    this.activeTab = "browser";
    this.render();
    await this.launchLab(labId);
  }

  /** Opened by walking up to the physical Flag Drop-Off Station on the map. */
  async openDropOff(labId?: string): Promise<void> {
    this.breach = false;
    this.breachInfoOpen = false;
    this.openState = true;
    this.activeTab = "keys";
    try {
      await this.refreshLevels();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/401|unauthor/i.test(msg)) this.authed = false;
      this.statusMessage = this.authed === false ? "Sign in or register first to submit flags" : msg;
      this.render();
      return;
    }
    if (labId) {
      this.activeLabId = labId;
    } else if (!this.activeLabId) {
      const candidate =
        this.levels.find((l) => l.status === "in_progress") ??
        this.levels.find((l) => l.status === "unlocked");
      if (candidate) this.activeLabId = candidate.id;
    }
    this.statusMessage = "Whistler Dead-Drop: Submit captured flag";
    this.render();
  }

  isBreaching(): boolean {
    return this.breach;
  }

  setPlayerState(state: PlayerState): void {
    this.playerState = state;
    this.render();
  }

  setInbox(messages: InboxMessage[]): void {
    this.inbox = messages;
    this.render();
  }

  notify(message: string): void {
    this.statusMessage = message;
    this.render();
  }

  /** Check for a live Core session. Drives the boot/sign-in gate without blocking the tab UI. */
  private checkAuth(): Promise<void> {
    if (!this.api) return Promise.resolve();
    this.authCheckPromise = (async () => {
      try {
        await this.api!.me();
        this.authed = true;
        void this.refreshLevels();
        void this.refreshInbox();
      } catch {
        this.authed = false;
      }
      this.render();
    })();
    return this.authCheckPromise;
  }

  /** Wait for initial auth check to settle, then return true if signed out. */
  async waitSignedOut(): Promise<boolean> {
    if (this.authCheckPromise) await this.authCheckPromise;
    return this.authed === false;
  }

  private async submitAuth(username: string, email: string, password: string): Promise<void> {
    if (!this.api || this.authBusy) return;
    this.authBusy = true;
    this.authError = null;
    this.render();
    try {
      if (this.authMode === "register") {
        await this.api.register(username, email || `${username}@vice.local`, password);
      } else {
        await this.api.login(username, password);
      }
      this.authed = true;
      this.authBusy = false;
      this.activeTab = "inbox"; // the opening lands in the inbox (Whistler's last message)
      await this.refreshLevels();
      await this.refreshInbox();
      this.statusMessage = "Session established. Welcome to Vice City.";
      this.render();
    } catch (err) {
      this.authBusy = false;
      this.authError = err instanceof Error ? err.message : "Authentication failed";
      this.render();
    }
  }

  async refreshInbox(): Promise<void> {
    if (!this.api) return;
    try {
      this.inbox = await this.api.getInbox();
      this.render();
    } catch {
      /* not signed in yet or transient */
    }
  }

  private unreadCount(): number {
    return this.inbox.filter((m) => m.read === false).length;
  }

  /** Mark every delivered message read once the player opens the Inbox (one sweep). */
  private async sweepInboxRead(): Promise<void> {
    if (!this.api || this.inboxSweeping) return;
    const unread = this.inbox.filter((m) => m.read === false);
    if (unread.length === 0) return;
    this.inboxSweeping = true;
    try {
      await Promise.all(unread.map((m) => this.api!.markInboxRead(m.id).catch(() => {})));
      this.inbox = this.inbox.map((m) => (m.read === false ? { ...m, read: true } : m));
      this.render();
    } finally {
      this.inboxSweeping = false;
    }
  }

  async refreshLevels(): Promise<void> {
    if (!this.api) return;
    this.levels = await this.api.listLevels();
    this.render();
  }

  async launchLab(labId: string): Promise<StartLabResult | null> {
    if (!this.api) return null;
    this.statusMessage = "Spinning up isolated target… (~10s)";
    this.render();
    let started: StartLabResult;
    try {
      started = await this.api.startLab(labId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Lab failed to start";
      if (/401|unauthor/i.test(msg)) {
        this.authed = false;
        this.breach = false;
        this.statusMessage = "Session missing or expired — please sign in";
      } else {
        this.statusMessage = msg;
      }
      this.render();
      return null;
    }
    this.activeLab = started;
    this.activeLabId = labId;
    this.browserPath = "/";
    this.ticketUsed = false;
    this.navSeq++; // a reopened lab has a new ticket: force the iframe to reload with it
    this.briefText = null;
    const level = this.levels.find((l) => l.id === labId);
    if (level?.has_brief !== false) {
      this.api.getBrief(labId).then(
        (text) => {
          this.briefText = text;
          if (this.activeTab === "brief" || (this.breach && this.breachInfoOpen)) this.render();
        },
        () => {}
      );
    }
    this.activeTab = "browser";
    this.statusMessage = `Connected to ${started.host}`;
    this.render();
    return started;
  }

  async submitFlag(labId: string, keyId: string, flag: string): Promise<boolean> {
    if (!this.api) return false;
    try {
      const res = await this.api.submitKey(labId, keyId, flag);
      this.statusMessage = res.accepted
        ? `Key ${keyId} accepted (+${res.points ?? 0} XP)`
        : res.reason ?? "Rejected";
      await this.refreshLevels();
      return res.accepted;
    } catch (err) {
      this.statusMessage = err instanceof Error ? err.message : "Submit failed";
      this.render();
      return false;
    }
  }

  async revealHint(labId: string, hintNo: number): Promise<string | null> {
    if (!this.api) return null;
    try {
      const res = await this.api.revealHint(labId, hintNo);
      this.statusMessage = `Hint #${hintNo}: ${res.text}`;
      this.render();
      return res.text;
    } catch (err) {
      this.statusMessage = err instanceof Error ? err.message : "Hint unavailable";
      this.render();
      return null;
    }
  }

  private getExternalLabUrl(): string | null {
    if (!this.activeLab) return null;
    const origin = `${this.labProtocol}://${this.activeLab.host}`;
    const path = this.browserPath.startsWith("/") ? this.browserPath : `/${this.browserPath}`;
    const sep = path.includes("?") ? "&" : "?";
    return `${origin}${path}${sep}rp_ticket=${encodeURIComponent(this.activeLab.access_ticket)}`;
  }

  private getLabUrl(): string | null {
    if (!this.activeLab) return null;
    const origin = `${this.labProtocol}://${this.activeLab.host}`;
    const path = this.browserPath.startsWith("/") ? this.browserPath : `/${this.browserPath}`;
    if (this.ticketUsed) return `${origin}${path}`;
    // The gateway swaps this one-time query ticket for a host-only cookie and redirects without it.
    const sep = path.includes("?") ? "&" : "?";
    return `${origin}${path}${sep}rp_ticket=${encodeURIComponent(this.activeLab.access_ticket)}`;
  }

  /** Navigates the lab iframe to a path typed in the address bar (e.g. /robots.txt). */
  navigateLab(path: string): void {
    this.browserPath = path.trim() || "/";
    this.navSeq++;
    this.activeTab = "browser";
    this.render();
  }

  /** The current story chapter = the highest chapter the player has received mail from. */
  private currentChapter(): number {
    return this.inbox.reduce((max, m) => Math.max(max, m.chapter ?? 0), 0);
  }

  private render(): void {
    const root = this.shadowRoot;
    if (!root) return;

    const xp = this.playerState?.xp ?? 0;
    const rank = this.playerState?.rank ?? "Nobody";
    const money = this.playerState?.money ?? 0;
    const wanted = this.playerState?.wanted ?? 0;
    const labUrl = this.getLabUrl();
    const unread = this.unreadCount();
    const chapterLabel = CHAPTER_LABEL[this.currentChapter()] ?? "";
    const clearedCount = this.levels.filter((l) => l.status === "completed").length;
    const progressLabel = this.levels.length > 0 ? `${clearedCount}/${this.levels.length} NODES` : "";

    const html = `
      <style>
        :host {
          all: initial;
          --os-bg: #060a12;
          --os-panel: #0b121d;
          --os-panel-2: #101a28;
          --os-line: #1c2a3e;
          --os-teal: #35e0d0;      /* OceanBay official accent */
          --os-teal-dim: #1b6f6a;
          --os-amber: #ffb347;     /* the intrusion / the contact thread */
          --os-red: #ff5d6c;
          --os-ink: #dfe9f5;
          --os-muted: #7f93ad;
          font-family: "Segoe UI", system-ui, sans-serif;
          color: var(--os-ink);
        }
        .mono { font-family: "Consolas", "SF Mono", ui-monospace, monospace; }

        .hud-pill {
          position: fixed; top: 14px; right: 14px; z-index: 99990;
          background: rgba(6, 10, 18, 0.92); border: 1px solid var(--os-teal-dim);
          border-radius: 8px; padding: 9px 13px; font-size: 12px;
          display: flex; gap: 14px; align-items: center; letter-spacing: 0.3px;
          box-shadow: 0 0 0 1px rgba(53,224,208,0.08), 0 8px 24px rgba(0,0,0,0.5);
        }
        .hud-pill .brand { font-weight: 800; color: var(--os-teal); letter-spacing: 2px; font-size: 11px; display: inline-flex; align-items: center; gap: 6px; }
        .hud-pill .brand-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--os-teal); box-shadow: 0 0 8px var(--os-teal); animation: rp-blink 2s ease-in-out infinite; }
        @keyframes rp-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        .hud-pill .sep { width: 1px; height: 16px; background: var(--os-line); }
        .hud-pill .wanted { color: ${wanted > 0 ? "var(--os-red)" : "var(--os-muted)"}; }
        .hud-pill .badge { background: var(--os-amber); color: #1a1205; border-radius: 10px; padding: 0 7px; font-weight: 800; font-size: 11px; }

        .laptop {
          display: ${this.openState ? "flex" : "none"};
          flex-direction: column; position: fixed; inset: 0;
          z-index: 99995; background: var(--os-bg);
          border: none; border-radius: 0; overflow: hidden;
          box-shadow: inset 0 0 120px rgba(0,0,0,0.5);
          transition: opacity .25s ease;
        }
        .breach-info-card {
          display: flex; flex-direction: column; gap: 14px; max-width: 860px; margin: 0 auto;
          background: var(--os-panel); border: 1px solid var(--os-teal-dim); border-radius: 10px;
          padding: 20px 24px;
        }
        .breach-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        @media (max-width: 720px) { .breach-info-grid { grid-template-columns: 1fr; } }
        .breach-info-box {
          background: var(--os-panel-2); border: 1px solid var(--os-line); border-radius: 8px;
          padding: 13px 15px; font-size: 13px; line-height: 1.65;
        }
        .breach-info-box h4 { margin: 0 0 6px; color: var(--os-teal); font-size: 12px; letter-spacing: .08em; }
        .enter-target-btn {
          align-self: flex-start; padding: 11px 22px; font-size: 14px; font-weight: 700;
          background: rgba(53,224,208,0.16); border: 1px solid var(--os-teal); color: var(--os-teal);
          border-radius: 8px; cursor: pointer;
        }
        .enter-target-btn:hover { background: rgba(53,224,208,0.28); color: #fff; }
        /* Walked up to the lab's real location: full-viewport takeover, not "you opened your laptop". */
        .laptop.breach { inset: 0; border-radius: 0; border: none; z-index: 99998; }
        .breach-tag {
          display: flex; align-items: center; gap: 10px; flex: 1; justify-content: center;
          color: var(--os-amber); letter-spacing: .2em; font-size: 12px;
        }
        .breach-tag b { color: var(--os-teal); }
        .disconnect-btn {
          background: rgba(255,80,80,0.12); border: 1px solid #ff5050; color: #ff8080;
          padding: 6px 14px; border-radius: 4px; cursor: pointer; font: inherit; letter-spacing: .08em;
          transition: background .15s, color .15s;
        }
        .disconnect-btn:hover { background: rgba(255,80,80,0.24); color: #fff; }
        /* CRT scanline wash — the city's system seen through a tapped terminal. */
        .laptop::after {
          content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 5;
          background: repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0, rgba(0,0,0,0.12) 1px, transparent 2px, transparent 3px);
          mix-blend-mode: overlay; opacity: 0.35;
        }
        .topbar {
          display: flex; justify-content: space-between; align-items: center;
          padding: 9px 16px; background: linear-gradient(180deg, #0e1826, #0a1018);
          border-bottom: 1px solid var(--os-line);
        }
        .os-id { display: flex; align-items: center; gap: 10px; }
        .os-id .os-name { font-weight: 800; letter-spacing: 3px; color: var(--os-teal); font-size: 13px; }
        .os-id .os-tag { font-size: 10px; color: var(--os-amber); border: 1px solid var(--os-amber);
          border-radius: 4px; padding: 1px 6px; letter-spacing: 1px; opacity: 0.9; }
        .os-id .chapter { font-size: 10px; color: var(--os-muted); letter-spacing: 1.5px; }
        .tabs { display: flex; gap: 6px; }
        .tab-btn {
          background: transparent; color: var(--os-muted); border: 1px solid transparent;
          border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; letter-spacing: 0.5px;
        }
        .tab-btn:hover { color: var(--os-ink); }
        .tab-btn.active { background: var(--os-panel-2); border-color: var(--os-teal-dim); color: var(--os-teal); font-weight: 700; }
        .tab-btn .pip { background: var(--os-amber); color: #1a1205; border-radius: 9px; padding: 0 6px; margin-left: 6px; font-size: 10px; font-weight: 800; }
        .content { flex: 1; padding: 18px; overflow: auto; position: relative; z-index: 6; }
        .content.browser-mode { display: flex; flex-direction: column; min-height: 0; padding: 10px; overflow: hidden; }

        .level-card {
          display: flex; justify-content: space-between; align-items: center;
          padding: 11px 13px; margin-bottom: 9px; border-radius: 8px;
          background: var(--os-panel); border: 1px solid var(--os-line);
        }
        .level-card.locked { opacity: 0.5; }
        .level-card.current { border-color: var(--os-teal); box-shadow: inset 0 0 0 1px rgba(53,224,208,0.2); }
        .level-card .meta { font-size: 11px; color: var(--os-muted); letter-spacing: 0.4px; }
        .pill-status { font-size: 10px; letter-spacing: 1px; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--os-line); color: var(--os-muted); }
        .pill-status.completed { color: var(--os-teal); border-color: var(--os-teal-dim); }
        .pill-status.in_progress { color: var(--os-amber); border-color: var(--os-amber); }

        .btn {
          background: var(--os-teal); color: #04110f;
          border: 0; border-radius: 6px; padding: 7px 14px; cursor: pointer; font-weight: 700; letter-spacing: 0.5px;
        }
        .btn:hover { filter: brightness(1.08); }
        .btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .btn.ghost { background: transparent; border: 1px solid var(--os-teal-dim); color: var(--os-teal); }

        iframe.lab-frame { width: 100%; height: 100%; min-height: 360px; border: 1px solid var(--os-teal-dim); border-radius: 8px; background: #fff; }
        .breach-session { display: flex; flex-direction: column; height: 100%; gap: 10px; }
        .breach-session .lab-frame { flex: 1; min-height: 200px; }
        .breach-keys { max-height: 26vh; overflow: auto; border-top: 1px solid var(--os-line); padding-top: 10px; flex-shrink: 0; }
        .status-bar { padding: 8px 16px; font-size: 12px; background: #04080e; border-top: 1px solid var(--os-line); color: var(--os-teal); position: relative; z-index: 6; }
        .muted { color: var(--os-muted); }

        .key-row { padding: 11px 13px; margin-bottom: 9px; border-radius: 8px; background: var(--os-panel); border: 1px solid var(--os-line); }
        .key-row.done { border-color: var(--os-teal-dim); color: var(--os-teal); }
        .key-form { display: flex; gap: 8px; margin-top: 8px; }
        .key-form input { flex: 1; }
        .browser-shell { display: flex; flex-direction: column; flex: 1; width: 100%; height: 100%; min-height: 0; border: 1px solid #22324d; border-radius: 10px; overflow: hidden; background: #0c1424; box-shadow: 0 12px 32px rgba(0,0,0,.45); }
        .browser-tabbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 7px 10px 0; background: #09101d; border-bottom: 1px solid #1b2942; }
        .browser-tabs-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .win-dots { display: flex; gap: 5px; padding: 0 4px 7px; }
        .win-dots span { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
        .win-dots .r { background: #ff5f56; } .win-dots .y { background: #ffbd2e; } .win-dots .g { background: #27c93f; }
        .browser-tab { display: inline-flex; align-items: center; gap: 7px; background: #131f35; color: #e6f2ff; border: 1px solid #22324d; border-bottom: none; border-radius: 7px 7px 0 0; padding: 6px 12px; font-size: 12px; max-width: 280px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .browser-tab .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--os-teal); flex-shrink: 0; }
        .open-ext-btn { display: inline-flex; align-items: center; gap: 5px; background: rgba(53,224,216,.12); border: 1px solid var(--os-teal-dim); color: var(--os-teal); border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 600; text-decoration: none; margin-bottom: 6px; cursor: pointer; }
        .open-ext-btn:hover { background: rgba(53,224,216,.22); }
        .address-bar { display: flex; gap: 6px; align-items: center; padding: 7px 10px; background: #131f35; border-bottom: 1px solid #1b2942; }
        .nav-btn { background: #0b1322; border: 1px solid #22324d; color: #9ab3cf; border-radius: 6px; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-size: 13px; }
        .nav-btn:hover { border-color: var(--os-teal-dim); color: #fff; }
        .omnibox { display: flex; align-items: center; flex: 1; gap: 6px; background: #080f1c; border: 1px solid #22324d; border-radius: 999px; padding: 3px 10px 3px 12px; }
        .omnibox:focus-within { border-color: var(--os-teal); }
        .omnibox .ssl { color: #3cd070; font-size: 11px; white-space: nowrap; }
        .omnibox .origin { color: #7e97b8; font-size: 12px; white-space: nowrap; }
        .omnibox input { flex: 1; background: transparent; border: none; padding: 4px 2px; font-size: 12.5px; color: #eef6ff; }
        .omnibox input:focus { outline: none; }
        .browser-shell .lab-frame { flex: 1; width: 100%; height: 100%; min-height: 0; border: none; background: #fff; }
        .brief { line-height: 1.7; max-width: 760px; }
        .brief h2, .brief h3 { color: var(--os-teal); letter-spacing: 0.5px; }
        .brief code, code { background: var(--os-panel-2); color: var(--os-amber); padding: 1px 5px; border-radius: 4px; }
        input { background: #091220; border: 1px solid var(--os-line); color: var(--os-ink); border-radius: 6px; padding: 8px 11px; font-size: 13px; }
        input:focus { outline: none; border-color: var(--os-teal); }

        /* Inbox — the story thread. */
        .mail { border: 1px solid var(--os-line); border-radius: 9px; margin-bottom: 11px; overflow: hidden; background: var(--os-panel); }
        .mail.unread { border-color: var(--os-amber); }
        .mail.signal { background: linear-gradient(180deg, #16120a, #0c0a06); border-color: var(--os-amber); }
        .mail .mail-head { display: flex; justify-content: space-between; align-items: center; padding: 10px 13px; border-bottom: 1px solid var(--os-line); }
        .mail .from { font-weight: 700; }
        .mail.signal .from { color: var(--os-amber); }
        .mail .subject { font-size: 13px; }
        .mail .tag { font-size: 9px; letter-spacing: 1px; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--os-line); color: var(--os-muted); }
        .mail .mail-body { padding: 12px 14px; line-height: 1.65; font-size: 13px; }
        .mail .mail-body p { margin: 0 0 8px 0; }
        .chapter-head { font-size: 10px; letter-spacing: 2px; color: var(--os-muted); margin: 4px 0 10px; border-bottom: 1px dashed var(--os-line); padding-bottom: 5px; }

        /* Boot / sign-in gate — OceanBay OS lock screen the player has tapped into. */
        .boot { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; text-align: center; gap: 4px; }
        .boot .os-logo { font-weight: 800; letter-spacing: 6px; color: var(--os-teal); font-size: 20px; }
        .boot .os-sub { color: var(--os-muted); font-size: 12px; letter-spacing: 1px; margin-bottom: 4px; }
        .boot .intrusion { color: var(--os-amber); font-size: 11px; letter-spacing: 2px; border: 1px solid var(--os-amber); border-radius: 4px; padding: 3px 9px; margin: 10px 0 18px; }
        .boot form { display: flex; flex-direction: column; gap: 10px; width: 300px; }
        .boot .row { display: flex; flex-direction: column; gap: 4px; text-align: left; }
        .boot label { font-size: 10px; letter-spacing: 1.5px; color: var(--os-muted); }
        .boot .switch { font-size: 12px; color: var(--os-muted); margin-top: 6px; }
        .boot .switch a { color: var(--os-teal); cursor: pointer; text-decoration: underline; }
        .boot .err { color: var(--os-red); font-size: 12px; min-height: 16px; }
      </style>

      <div class="hud-pill" data-testid="hud-pill">
        <span class="brand"><span class="brand-dot"></span>REDPROMPT</span>
        <span class="sep"></span>
        <span class="mono" data-testid="hud-rank">${esc(rank)} · ${xp} XP</span>
        <span class="mono" data-testid="hud-money">$${money.toLocaleString("en-US")}</span>
        <span class="mono wanted" data-testid="hud-wanted">${wanted > 0 ? "★".repeat(wanted) : "CLEAN"}</span>
        ${unread > 0 ? `<span class="badge">${unread} new</span>` : ""}
        <button class="tab-btn" id="toggle-laptop-btn">${this.openState ? "Close (P)" : "Terminal (P)"}</button>
      </div>

      <div class="laptop ${this.breach ? "breach" : ""}" data-testid="laptop-shell">
        <div class="topbar">
          <div class="os-id">
            <span class="os-name">RP-TERM</span>
            <span class="os-tag">UNAUTHORIZED SESSION</span>
            ${chapterLabel ? `<span class="chapter mono">${esc(chapterLabel)}</span>` : ""}
            ${progressLabel ? `<span class="chapter mono">${esc(progressLabel)}</span>` : ""}
          </div>
          ${this.breach
            ? `<div class="breach-tag mono">BREACHED — <b>${esc(this.levels.find((l) => l.id === this.activeLabId)?.title ?? this.activeLabId ?? "")}</b></div>
               <button class="tab-btn ${this.breachInfoOpen ? "active" : ""}" id="toggle-breach-info-btn">${this.breachInfoOpen ? "Target App" : "Mission Info / التعليمات"}</button>
               <button class="disconnect-btn" id="close-laptop-btn">DISCONNECT (ESC)</button>`
            : `<div class="tabs">
            <button class="tab-btn ${this.activeTab === "missions" ? "active" : ""}" data-tab="missions">Targets</button>
            <button class="tab-btn ${this.activeTab === "brief" ? "active" : ""}" data-tab="brief">Brief</button>
            <button class="tab-btn ${this.activeTab === "browser" ? "active" : ""}" data-tab="browser">Session</button>
            <button class="tab-btn ${this.activeTab === "keys" ? "active" : ""}" data-tab="keys">Keys</button>
            <button class="tab-btn ${this.activeTab === "inbox" ? "active" : ""}" data-tab="inbox">Signal${unread > 0 ? `<span class="pip">${unread}</span>` : ""}</button>
          </div>
          <button class="tab-btn" id="close-laptop-btn">ESC</button>`}
        </div>

        <div class="content${this.authed !== false && this.activeTab === "browser" && !this.breachInfoOpen && this.activeLab ? " browser-mode" : ""}">
          ${this.authed === false ? this.renderBoot() : this.renderTabBody(labUrl)}
        </div>

        <div class="status-bar mono" data-testid="status-bar">${esc(this.statusMessage)}</div>
      </div>
    `;

    // Rebuilding the iframe reloads the lab page and throws away what the player was doing there.
    // While the same page is showing, swap everything around it and keep the iframe node itself.
    const frameKey = this.activeTab === "browser" && this.activeLab && this.authed !== false
      ? `${this.activeLab.host}|${this.browserPath}|${this.navSeq}`
      : null;
    const oldFrame = root.querySelector<HTMLIFrameElement>('[data-testid="lab-iframe"]');
    const oldAuthForm = root.querySelector<HTMLFormElement>("#auth-form");
    const activeInput = root.activeElement instanceof HTMLInputElement ? root.activeElement : null;
    const savedInput = activeInput
      ? {
          id: activeInput.id,
          keyForm: activeInput.closest("form")?.getAttribute("data-key-form"),
          value: activeInput.value,
          start: activeInput.selectionStart,
          end: activeInput.selectionEnd,
        }
      : null;

    if (this.authed === false && oldAuthForm && oldAuthForm.dataset.mode === this.authMode) {
      const next = document.createElement("template");
      next.innerHTML = html;
      for (const sel of ["style", ".hud-pill", ".status-bar", "#auth-form .err"]) {
        const fresh = next.content.querySelector(sel);
        const current = root.querySelector(sel);
        if (fresh && current) current.replaceWith(fresh);
      }
      const nextBtn = next.content.querySelector<HTMLButtonElement>('#auth-form button[type="submit"]');
      const curBtn = root.querySelector<HTMLButtonElement>('#auth-form button[type="submit"]');
      if (nextBtn && curBtn) {
        curBtn.disabled = nextBtn.disabled;
        curBtn.textContent = nextBtn.textContent;
      }
      return;
    }

    if (frameKey && oldFrame && oldFrame.dataset.key === frameKey) {
      const next = document.createElement("template");
      next.innerHTML = html;
      for (const sel of ["style", ".hud-pill", ".topbar", ".status-bar", "#lab-address-form", ".breach-keys"]) {
        const fresh = next.content.querySelector(sel);
        const current = root.querySelector(sel);
        if (fresh && current) current.replaceWith(fresh);
      }
    } else {
      root.innerHTML = html;
      const frame = root.querySelector<HTMLIFrameElement>('[data-testid="lab-iframe"]');
      if (frame && frameKey) frame.dataset.key = frameKey;
    }

    if (savedInput) {
      const restored = savedInput.id
        ? root.getElementById(savedInput.id)
        : savedInput.keyForm
          ? root.querySelector(`form[data-key-form="${savedInput.keyForm}"] input`)
          : null;
      if (restored instanceof HTMLInputElement) {
        restored.value = savedInput.value;
        restored.focus();
        if (savedInput.start !== null && savedInput.end !== null) {
          restored.setSelectionRange(savedInput.start, savedInput.end);
        }
      }
    }

    root.getElementById("toggle-laptop-btn")?.addEventListener("click", () => this.toggle());
    root.getElementById("close-laptop-btn")?.addEventListener("click", () => this.close());
    root.getElementById("toggle-breach-info-btn")?.addEventListener("click", () => {
      this.breachInfoOpen = !this.breachInfoOpen;
      this.render();
    });
    root.getElementById("enter-target-btn")?.addEventListener("click", () => {
      this.breachInfoOpen = false;
      this.render();
    });
    root.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.activeTab = btn.dataset.tab as LaptopTab;
        this.render();
        // Event keys are earned inside the lab, so progress can change without a laptop action.
        if (this.activeTab === "missions" || this.activeTab === "keys") void this.refreshLevels();
        if (this.activeTab === "inbox") void this.sweepInboxRead();
      });
    });

    root.querySelectorAll<HTMLButtonElement>("[data-start-lab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const labId = btn.dataset.startLab;
        if (labId) void this.launchLab(labId);
      });
    });

    root.querySelectorAll<HTMLFormElement>("form[data-key-form]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const keyId = form.dataset.keyForm;
        const flag = (form.querySelector("input") as HTMLInputElement).value.trim();
        if (this.activeLabId && keyId && flag) void this.submitFlag(this.activeLabId, keyId, flag);
      });
    });

    root.querySelectorAll<HTMLButtonElement>("[data-hint]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const n = Number(btn.dataset.hint);
        if (this.activeLabId && n > 0) void this.revealHint(this.activeLabId, n);
      });
    });

    const addressForm = root.getElementById("lab-address-form") as HTMLFormElement | null;
    addressForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.navigateLab((root.getElementById("lab-address") as HTMLInputElement).value);
    });
    root.getElementById("browser-reload-btn")?.addEventListener("click", () => {
      this.navigateLab(this.browserPath);
    });
    root.getElementById("browser-home-btn")?.addEventListener("click", () => {
      this.navigateLab("/");
    });
    const frame = root.querySelector<HTMLIFrameElement>('[data-testid="lab-iframe"]');
    if (frame && !frame.dataset.bound) {
      frame.dataset.bound = "1";
      frame.addEventListener("load", () => {
        this.ticketUsed = true;
      });
    }

    // Boot/sign-in gate wiring.
    const authForm = root.getElementById("auth-form") as HTMLFormElement | null;
    authForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const u = (root.getElementById("auth-username") as HTMLInputElement | null)?.value.trim() ?? "";
      const em = (root.getElementById("auth-email") as HTMLInputElement | null)?.value.trim() ?? "";
      const pw = (root.getElementById("auth-password") as HTMLInputElement | null)?.value ?? "";
      if (u && pw) void this.submitAuth(u, em, pw);
    });
    root.getElementById("auth-switch")?.addEventListener("click", () => {
      this.authMode = this.authMode === "login" ? "register" : "login";
      this.authError = null;
      this.render();
    });
  }

  private renderBoot(): string {
    const isReg = this.authMode === "register";
    return `
      <div class="boot">
        <div class="os-logo">REDPROMPT</div>
        <div class="os-sub mono">PLAYER ACCOUNT // حساب اللاعب الشخصي</div>
        <div class="intrusion" dir="rtl" style="letter-spacing:0;font-size:12.5px;line-height:1.5;max-width:340px;">
          أنشئ حسابًا جديدًا أو سجّل دخولك لحفظ تقدمك، اللابات المكتملة، والرصيد داخل المدينة.
        </div>
        <form id="auth-form" data-mode="${this.authMode}">
          <div class="row">
            <label>اسم المستخدم / USERNAME</label>
            <input id="auth-username" autocomplete="username" spellcheck="false" placeholder="tommy" />
          </div>
          ${isReg ? `<div class="row"><label>البريد الإلكتروني (اختياري) / EMAIL</label><input id="auth-email" autocomplete="email" spellcheck="false" placeholder="you@vice.local" /></div>` : ""}
          <div class="row">
            <label>كلمة المرور / PASSWORD</label>
            <input id="auth-password" type="password" autocomplete="${isReg ? "new-password" : "current-password"}" placeholder="••••••••" />
          </div>
          <button class="btn" type="submit" ${this.authBusy ? "disabled" : ""}>
            ${this.authBusy ? "…" : isReg ? "إنشاء حساب وبدء اللعب / Create Account" : "تسجيل الدخول / Sign In"}
          </button>
          <div class="err mono">${this.authError ? esc(this.authError) : ""}</div>
          <div class="switch">
            ${isReg ? "عندك حساب بالفعل؟" : "أول مرة تلعب؟"}
            <a id="auth-switch">${isReg ? "سجّل دخولك" : "أنشئ حساب جديد"}</a>
          </div>
        </form>
      </div>`;
  }

  private renderKeysPanel(active: LevelSummary | null): string {
    if (!active) return `<p class="muted">Open a target to see its keys.</p>`;
    const keys = (active.keys ?? [])
      .map((k) => {
        if (k.found) {
          return `<div class="key-row done"><strong>✓ ${esc(k.title)}</strong> <small>(${esc(k.id)})</small></div>`;
        }
        if (k.kind === "event") {
          return `<div class="key-row"><strong>${esc(k.title)}</strong> <small>(${esc(k.id)} · action)</small><br/>
            <small class="muted">No flag to type: this key counts the moment you pull it off inside the lab.</small></div>`;
        }
        return `<div class="key-row"><strong>${esc(k.title)}</strong> <small>(${esc(k.id)} · flag)</small>
          <form data-key-form="${esc(k.id)}" class="key-form">
            <input placeholder="RP{...}" spellcheck="false" />
            <button class="btn" type="submit">Submit</button>
          </form></div>`;
      })
      .join("");
    const hints = (active.hint_costs ?? [])
      .map((cost, i) => `<button class="tab-btn" data-hint="${i + 1}" style="border:1px solid var(--os-line)">Hint ${i + 1} (−${cost} XP)</button>`)
      .join(" ");
    return `
      <h3 style="margin-top:0">${esc(active.title)} · ${active.keys_found}/${active.total_keys} keys</h3>
      ${keys}
      ${hints ? `<div style="margin-top:12px">${hints}</div>` : ""}
    `;
  }

  private renderTabBody(labUrl: string | null): string {
    const active = this.levels.find((l) => l.id === this.activeLabId) ?? null;

    if (this.activeTab === "missions") {
      if (this.levels.length === 0) {
        return `<p class="muted">No targets loaded yet.</p>`;
      }
      // Core already returns labs in play order (unlock chain, then tier).
      return this.levels
        .map((lvl) => {
          const locked = lvl.status === "locked";
          const needs: string[] = [];
          if (lvl.requires?.length) needs.push(`finish ${lvl.requires.map((r) => esc(r.title)).join(" + ")}`);
          if (lvl.keys_required) needs.push(`collect ${lvl.keys_required} keys in total`);
          const why = locked && needs.length ? `<br/><small class="muted">Opens when you ${needs.join(" and ")}</small>` : "";
          const st = lvl.status;
          return `
          <div class="level-card ${locked ? "locked" : ""} ${lvl.id === this.activeLabId ? "current" : ""}" data-lab-id="${esc(lvl.id)}">
            <div>
              <strong>${esc(lvl.title)}</strong>
              <span class="pill-status ${esc(st)}">${STATUS_LABEL[st] ?? esc(st)}</span><br/>
              <span class="meta">${esc(lvl.difficulty)} · ${esc(lvl.zone)} · keys ${lvl.keys_found}/${lvl.total_keys}</span>${why}
            </div>
            <button class="btn" data-start-lab="${esc(lvl.id)}" ${locked ? "disabled" : ""}>
              ${locked ? "Locked" : lvl.id === this.activeLabId ? "Reopen" : "Open"}
            </button>
          </div>`;
        })
        .join("");
    }

    if (this.activeTab === "brief") {
      if (!this.activeLabId) return `<p class="muted">Open a target to read its brief.</p>`;
      if (this.briefText === null) return `<p class="muted">No brief for this target yet.</p>`;
      return `<div class="brief" dir="auto">${briefHtml(this.briefText)}</div>`;
    }

    if (this.activeTab === "browser") {
      if (!labUrl) {
        return `<p class="muted">Open a target from Targets to start its isolated session.</p>`;
      }
      const origin = `${this.labProtocol}://${this.activeLab!.host}`;
      const extUrl = this.getExternalLabUrl() ?? labUrl;
      const tabTitle = esc(active?.title ?? this.activeLabId ?? "Target Node");
      const addressBar = `
        <div class="browser-tabbar">
          <div class="browser-tabs-left">
            <div class="win-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
            <div class="browser-tab"><span class="dot"></span><span>${tabTitle}</span></div>
          </div>
          <a href="${esc(extUrl)}" target="_blank" rel="noopener" class="open-ext-btn">فتح في تبويب جديد ↗</a>
        </div>
        <form id="lab-address-form" class="address-bar">
          <button class="nav-btn" id="browser-home-btn" type="button" title="Home">⌂</button>
          <button class="nav-btn" id="browser-reload-btn" type="button" title="Reload">↻</button>
          <div class="omnibox">
            <span class="ssl">🔒</span>
            <span class="origin mono">${esc(origin)}</span>
            <input id="lab-address" value="${esc(this.browserPath)}" placeholder="/robots.txt أو /path?query" spellcheck="false" />
          </div>
          <button class="btn" type="submit">Go</button>
        </form>`;
      const frame = `<iframe class="lab-frame" data-testid="lab-iframe" src="${esc(labUrl)}" sandbox="allow-forms allow-scripts allow-same-origin"></iframe>`;
      const browserShell = `<div class="browser-shell">${addressBar}${frame}</div>`;
      // Breach mode: show bilingual Mission Briefing & Game Guide first (when breachInfoOpen),
      // then the live isolated target app + key-submit panel underneath.
      if (this.breach && this.breachInfoOpen) {
        const title = active?.title ?? this.activeLabId ?? "Target Node";
        const briefSection = this.briefText
          ? `<div class="brief" dir="auto" style="border-top:1px solid var(--os-line);padding-top:12px;">${briefHtml(this.briefText)}</div>`
          : `<p class="muted">Loading mission brief...</p>`;
        return `
          <div class="breach-info-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
              <div>
                <div class="mono" style="font-size:11px;color:var(--os-amber);letter-spacing:.14em;">MISSION BRIEFING // ${esc(this.activeLabId ?? "")}</div>
                <h2 style="margin:4px 0 0;font-size:18px;color:#fff;">${esc(title)}</h2>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <a href="${esc(extUrl)}" target="_blank" rel="noopener" class="open-ext-btn" style="margin:0;padding:8px 12px;font-size:12px;">فتح في متصفح جديد ↗</a>
                <button class="enter-target-btn" id="enter-target-btn">دخول النظام المستهدف / Enter Target System →</button>
              </div>
            </div>
            <div class="breach-info-grid">
              <div class="breach-info-box" dir="rtl">
                <h4>فكرة المهمة والمطلوب (العربية)</h4>
                المدينة عبارة عن شبكة مترابطة — كل مبنى يمثّل هدفاً حقيقياً. أنت الآن داخل نظام معزول لـ <strong>${esc(title)}</strong>.
                افحص الموقع أو واجهة الـ API واكتشف الثغرة بنفسك، استخرج المفتاح (<code>RP{...}</code> أو نفّذ التأثير المطلوب)،
                ثم توجّه إلى <strong>نقطة تسليم البيانات (Whistler Dead-Drop)</strong> المحددة على الخريطة لتسليم المفتاح وفتح الهدف التالي.
              </div>
              <div class="breach-info-box" dir="ltr">
                <h4>HOW IT WORKS &amp; OBJECTIVE (ENGLISH)</h4>
                Vice City is an interconnected network — each building hosts a real isolated target. You are inside <strong>${esc(title)}</strong>.
                Inspect the app, find the vulnerability on your own, capture the key (<code>RP{...}</code> or trigger the required impact),
                and head to the <strong>Whistler Dead-Drop</strong> on the map to submit it and unlock the next node.
              </div>
            </div>
            ${briefSection}
          </div>`;
      }
      if (this.breach) {
        return `<div class="breach-session">${browserShell}</div>`;
      }
      return browserShell;
    }

    if (this.activeTab === "keys") {
      return this.renderKeysPanel(active);
    }

    // Inbox / Signal — the story thread, grouped by chapter, newest chapter last.
    if (this.inbox.length === 0) {
      return `<p class="muted">No signal yet. Stay in the city.</p>`;
    }
    const byChapter = new Map<number, InboxMessage[]>();
    for (const m of this.inbox) {
      const ch = m.chapter ?? 0;
      if (!byChapter.has(ch)) byChapter.set(ch, []);
      byChapter.get(ch)!.push(m);
    }
    return [...byChapter.keys()]
      .sort((a, b) => a - b)
      .map((ch) => {
        const head = `<div class="chapter-head mono">${esc(CHAPTER_LABEL[ch] ?? `CH.${ch}`)}</div>`;
        const items = byChapter
          .get(ch)!
          .map((m) => {
            const signal = SIGNAL_SENDERS.has(m.from.trim().toLowerCase());
            const cls = `mail ${m.read === false ? "unread" : ""} ${signal ? "signal" : ""}`;
            const tag = signal ? "INCOMING SIGNAL" : "SYSTEM NOTICE";
            return `
              <div class="${cls}">
                <div class="mail-head">
                  <span><span class="from">${esc(m.from)}</span> <span class="muted">· ${esc(m.subject)}</span></span>
                  <span class="tag mono">${tag}</span>
                </div>
                <div class="mail-body">${briefHtml(m.body)}</div>
              </div>`;
          })
          .join("");
        return head + items;
      })
      .join("");
  }
}

export function registerOverlayElement(tagName = "redprompt-laptop"): void {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, RedPromptLaptopElement);
  }
}
