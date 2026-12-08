import cookie from "@fastify/cookie";
import websocket from "@fastify/websocket";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import type { WebSocket } from "ws";
import {
  validateBridgeInbound,
  validateCoreOutbound,
  validateLabEvent,
  type CoreOutboundMessage,
} from "@redprompt/contracts";
import { CoreEventBus } from "./events/bus.js";
import { AuditModule } from "./modules/audit.js";
import { AuthModule, SESSION_COOKIE_NAME } from "./modules/auth.js";
import { CatalogModule } from "./modules/catalog.js";
import { EffectsModule } from "./modules/effects.js";
import { HintsModule } from "./modules/hints.js";
import { KeysModule } from "./modules/keys.js";
import { LabsModule } from "./modules/labs.js";
import { ProgressModule } from "./modules/progress.js";
import type { RuntimeClient } from "./modules/runtime-client.js";
import { ScoringModule } from "./modules/scoring.js";
import { StoryModule } from "./modules/story.js";
import { WorldModule } from "./modules/world.js";
import type { CoreStore, LabRecord } from "./store/types.js";

export interface CoreAppContext {
  app: FastifyInstance;
  store: CoreStore;
  bus: CoreEventBus;
  auth: AuthModule;
  audit: AuditModule;
  catalog: CatalogModule;
  world: WorldModule;
  progress: ProgressModule;
  scoring: ScoringModule;
  story: StoryModule;
  effects: EffectsModule;
  keys: KeysModule;
  hints: HintsModule;
  labs: LabsModule;
}

export interface CreateCoreAppOptions {
  store: CoreStore;
  cookieSecure?: boolean;
  /** Lab runtime to provision containers through. Omit to keep lab instances as DB records only. */
  runtime?: RuntimeClient;
  /** Core lab-events URL as reachable from lab networks (passed to the lab-agent sidecar). */
  coreEventsUrl?: string;
}

export async function createCoreApp(options: CreateCoreAppOptions): Promise<CoreAppContext> {
  const { store, cookieSecure = process.env.NODE_ENV === "production" } = options;
  const app = Fastify({ logger: false });

  await app.register(cookie);
  await app.register(websocket);

  const bus = new CoreEventBus();
  const audit = new AuditModule(store, bus);
  const auth = new AuthModule(store, bus);
  const catalog = new CatalogModule(store);
  const world = new WorldModule(store, bus);
  const scoring = new ScoringModule(store, bus);
  const story = new StoryModule(store, bus);
  const progress = new ProgressModule(store, bus);
  const effects = new EffectsModule(store, bus);
  const keys = new KeysModule(store, bus);
  const hints = new HintsModule(store, bus);
  const labs = new LabsModule(store, bus, progress, keys, options.runtime, options.coreEventsUrl);

  // Active WebSocket connections per userId
  const userSockets = new Map<string, Set<WebSocket>>();

  async function buildPlayerStateMessage(userId: string): Promise<CoreOutboundMessage> {
    const user = await store.findUserById(userId);
    const { xp, rank } = await scoring.getXpAndRank(userId);
    const money = await store.getWalletBalance(userId);
    const pState = await store.getOrInitPlayerState(userId);
    const userProg = await store.listUserProgress(userId);
    const activeProg = userProg.find((p) => p.status === "in_progress");

    return {
      type: "state",
      payload: {
        user_id: userId,
        username: user?.username,
        xp,
        rank,
        money,
        wanted: pState.wanted,
        unlocked_zones: pState.unlocked_zones,
        active_lab: activeProg?.lab_id ?? null,
      },
    };
  }

  function sendToUser(userId: string, msg: CoreOutboundMessage): void {
    const check = validateCoreOutbound(msg);
    if (!check.valid) return;
    const sockets = userSockets.get(userId);
    if (!sockets || sockets.size === 0) return;
    const serialized = JSON.stringify(msg);
    for (const ws of sockets) {
      if (ws.readyState === 1) {
        ws.send(serialized);
      }
    }
  }

  bus.on("state.changed", async ({ userId }) => {
    const stateMsg = await buildPlayerStateMessage(userId);
    sendToUser(userId, stateMsg);
  });

  bus.on("effect.queued", async ({ userId, effectId, effect }) => {
    const sockets = userSockets.get(userId);
    if (sockets && sockets.size > 0) {
      sendToUser(userId, { type: "effect", effect_id: effectId, payload: effect });
      await store.updateEffectStatus(effectId, "sent");
    }
  });

  async function requireUser(req: FastifyRequest) {
    const token = req.cookies[SESSION_COOKIE_NAME];
    const user = await auth.authenticateToken(token);
    if (!user) {
      throw { statusCode: 401, message: "Unauthorized" };
    }
    return user;
  }

  app.setErrorHandler((err: { statusCode?: number; message?: string }, _req, reply) => {
    const status = err.statusCode ?? 400;
    reply.status(status).send({ error: err.message ?? "Bad Request" });
  });

  // Health
  app.get("/api/health", async () => ({ ok: true, service: "redprompt-core" }));

  // Auth
  app.post("/api/auth/register", async (req, reply) => {
    const body = req.body as { username?: string; email?: string; password?: string };
    if (!body?.username || !body?.email || !body?.password) {
      return reply.status(400).send({ error: "username, email, and password are required" });
    }
    const { user, token } = await auth.register({
      username: body.username,
      email: body.email,
      password: body.password,
    });
    reply.setCookie(SESSION_COOKIE_NAME, token, {
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure: cookieSecure,
    });
    return reply.status(201).send({ user });
  });

  app.post("/api/auth/login", async (req, reply) => {
    const body = req.body as { username?: string; password?: string };
    if (!body?.username || !body?.password) {
      return reply.status(400).send({ error: "username and password are required" });
    }
    try {
      const { user, token } = await auth.login({
        username: body.username,
        password: body.password,
      });
      reply.setCookie(SESSION_COOKIE_NAME, token, {
        path: "/",
        httpOnly: true,
        sameSite: "strict",
        secure: cookieSecure,
      });
      return { user };
    } catch {
      return reply.status(401).send({ error: "Invalid credentials" });
    }
  });

  app.post("/api/auth/logout", async (req, reply) => {
    const token = req.cookies[SESSION_COOKIE_NAME];
    await auth.logout(token);
    reply.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
    return { ok: true };
  });

  // Player Profile & State
  app.get("/api/me", async (req) => {
    const user = await requireUser(req);
    const stateMsg = await buildPlayerStateMessage(user.id);
    return { user, state: stateMsg.type === "state" ? stateMsg.payload : null };
  });

  // Where the player last stood (from position telemetry). The client teleports back here on load,
  // so a new session continues from the same spot instead of the new-game start.
  app.get("/api/me/resume", async (req) => {
    const user = await requireUser(req);
    const state = await store.getOrInitPlayerState(user.id);
    return { position: state.last_position };
  });

  // Levels Catalog & Progress
  app.get("/api/levels", async (req) => {
    const user = await requireUser(req);
    const allLabs = await store.listLabs();
    const userProg = await store.listUserProgress(user.id);
    const progMap = new Map(userProg.map((p) => [p.lab_id, p]));

    const titles = new Map(allLabs.map((l) => [l.id, l.manifest_json.title]));
    const levels = await Promise.all(
      allLabs.map(async (lab) => {
        const p = progMap.get(lab.id);
        const unlocked = await progress.isLabUnlocked(user.id, lab);
        const m = lab.manifest_json;
        return {
          id: lab.id,
          title: m.title,
          zone: lab.zone,
          difficulty: lab.difficulty,
          status: p?.status ?? (unlocked ? "unlocked" : "locked"),
          keys_found: p?.keys_found ?? 0,
          total_keys: m.keys.length,
          // What the laptop needs to explain the lab without spoiling it.
          requires: (m.unlock?.after ?? []).map((id) => ({ id, title: titles.get(id) ?? id })),
          keys_required: m.unlock?.keys_required ?? 0,
          keys: await Promise.all(
            m.keys.map(async (k) => ({
              id: k.id,
              kind: k.kind,
              title: k.title ?? k.id,
              found: await store.hasKeyClaim(user.id, `${lab.id}:${k.id}`),
            }))
          ),
          has_brief: catalog.getBrief(lab.id) !== null,
          hint_costs: Array.isArray(m.hints) ? m.hints.map((h) => h.cost ?? 25) : [],
        };
      })
    );
    levels.sort((a, b) => progressionRank(allLabs, a.id, b.id));
    return { levels };
  });

  // Player-facing brief (story setup only; walkthrough sections are cut, see briefIntro)
  app.get("/api/levels/:id/brief", async (req, reply) => {
    await requireUser(req);
    const { id } = req.params as { id: string };
    const brief = catalog.getBrief(id);
    if (brief === null) return reply.status(404).send({ error: "No brief" });
    return { brief };
  });

  // Story inbox feed (delivered by StoryModule off registration + lab completion)
  app.get("/api/inbox", async (req) => {
    const user = await requireUser(req);
    const messages = await story.listInbox(user.id);
    return { messages };
  });

  app.post("/api/inbox/:id/read", async (req) => {
    const user = await requireUser(req);
    const { id } = req.params as { id: string };
    await story.markRead(user.id, id);
    return { ok: true };
  });

  // Dev/testing helper: unlock a target lab directly by marking all prerequisite labs completed.
  app.post("/api/dev/unlock-through", async (req, reply) => {
    if (process.env.NODE_ENV === "production") {
      return reply.status(403).send({ error: "Disabled in production" });
    }
    const user = await requireUser(req);
    const { labId } = (req.body as { labId?: string }) ?? {};
    if (!labId) return reply.status(400).send({ error: "labId is required" });
    const allLabs = await store.listLabs();
    const byId = new Map(allLabs.map((l) => [l.id, l]));
    if (!byId.has(labId)) return reply.status(404).send({ error: `Unknown lab: ${labId}` });

    const prereqs = new Set<string>();
    const visit = (id: string) => {
      const lab = byId.get(id);
      for (const dep of lab?.manifest_json.unlock?.after ?? []) {
        if (!prereqs.has(dep)) {
          prereqs.add(dep);
          visit(dep);
        }
      }
    };
    visit(labId);

    const existing = new Map((await store.listUserProgress(user.id)).map((p) => [p.lab_id, p]));
    const completedPrerequisites: string[] = [];
    for (const depId of prereqs) {
      const prev = existing.get(depId);
      if (prev?.status === "completed") continue;
      const depLab = byId.get(depId);
      await store.upsertProgress({
        user_id: user.id,
        lab_id: depId,
        status: "completed",
        keys_found: depLab?.manifest_json.keys.length ?? 2,
        completed_at: new Date(),
      });
      completedPrerequisites.push(depId);
    }

    return { ok: true, unlocked: labId, completedPrerequisites };
  });

  // Start Lab Instance
  app.post("/api/levels/:id/start", async (req) => {
    const user = await requireUser(req);
    const { id } = req.params as { id: string };
    const started = await labs.startLab({ userId: user.id, labId: id });
    return {
      instance_id: started.instance.id,
      host: started.instance.host,
      status: started.instance.status,
      access_ticket: started.accessTicket,
    };
  });

  // Submit Flag Key
  app.post("/api/keys/submit", async (req, reply) => {
    const user = await requireUser(req);
    const body = req.body as { lab_id?: string; key_id?: string; flag?: string };
    if (!body?.lab_id || !body?.key_id || !body?.flag) {
      return reply.status(400).send({ error: "lab_id, key_id, and flag are required" });
    }
    const res = await keys.submitFlag({
      userId: user.id,
      labId: body.lab_id,
      keyId: body.key_id,
      flag: body.flag,
    });
    if (!res.accepted) {
      const code = res.reason === "Rate limit exceeded" ? 429 : 400;
      return reply.status(code).send(res);
    }
    return res;
  });

  // Reveal Hint
  app.post("/api/hints/:id/reveal", async (req) => {
    const user = await requireUser(req);
    const { id } = req.params as { id: string };
    const body = req.body as { hint_no?: number };
    const hintNo = body?.hint_no ?? 1;
    return hints.revealHint({ userId: user.id, labId: id, hintNo });
  });

  // Audit log (instructor/admin)
  app.get("/api/audit", async (req, reply) => {
    const user = await requireUser(req);
    if (user.role === "player") {
      return reply.status(403).send({ error: "Forbidden" });
    }
    const logs = await store.listAudit(100);
    return { logs };
  });

  // Internal Lab Events API (signed HMAC from lab-agent sidecar)
  app.post("/internal/lab-events", async (req, reply) => {
    const check = validateLabEvent(req.body);
    if (!check.valid || !check.data) {
      return reply.status(400).send({ error: "Invalid lab event schema", details: check.errors });
    }
    const sigHeader = req.headers["x-redprompt-signature"];
    const res = await keys.handleLabEvent(
      check.data,
      typeof sigHeader === "string" ? sigHeader : undefined
    );
    if (!res.accepted) {
      return reply.status(401).send(res);
    }
    return res;
  });

  // Realtime WebSocket (/ws) for Bridge & Overlay
  app.get("/ws", { websocket: true }, async (socket, req) => {
    const token = req.cookies[SESSION_COOKIE_NAME];
    const user = await auth.authenticateToken(token);
    if (!user) {
      socket.close(4401, "Unauthorized");
      return;
    }

    let set = userSockets.get(user.id);
    if (!set) {
      set = new Set();
      userSockets.set(user.id, set);
    }
    set.add(socket);

    // Push initial authoritative state + any pending effects
    const initialState = await buildPlayerStateMessage(user.id);
    socket.send(JSON.stringify(initialState));

    const pendingEffects = await store.listPendingEffects(user.id);
    for (const eff of pendingEffects) {
      const msg: CoreOutboundMessage = {
        type: "effect",
        effect_id: eff.id,
        payload: eff.payload,
      };
      if (validateCoreOutbound(msg).valid) {
        socket.send(JSON.stringify(msg));
        await store.updateEffectStatus(eff.id, "sent");
      }
    }

    socket.on("message", async (raw: Buffer | string) => {
      try {
        const parsed = JSON.parse(raw.toString());
        const check = validateBridgeInbound(parsed);
        if (!check.valid || !check.data) {
          socket.send(
            JSON.stringify({
              type: "notify",
              message: "Rejected unauthorized or malformed message",
              level: "error",
            })
          );
          return;
        }

        if (check.data.type === "telemetry.position") {
          await world.updatePosition(user.id, check.data);
        } else if (check.data.type === "effect.ack") {
          await store.updateEffectStatus(check.data.effect_id, check.data.status);
        }
      } catch {
        socket.send(
          JSON.stringify({ type: "notify", message: "Invalid JSON payload", level: "error" })
        );
      }
    });

    socket.on("close", () => {
      const s = userSockets.get(user.id);
      if (s) {
        s.delete(socket);
        if (s.size === 0) userSockets.delete(user.id);
      }
    });
  });

  return {
    app,
    store,
    bus,
    auth,
    audit,
    catalog,
    world,
    progress,
    scoring,
    story,
    effects,
    keys,
    hints,
    labs,
  };
}

/**
 * Orders labs along the unlock chain: depth in the `unlock.after` graph first (roots on top, each lab
 * below what opens it), then manifest tier, then title. Keeps the laptop's Missions list in play order.
 */
function progressionRank(labs: LabRecord[], aId: string, bId: string): number {
  const byId = new Map(labs.map((l) => [l.id, l]));
  const depthCache = new Map<string, number>();
  const depth = (id: string, seen: Set<string> = new Set()): number => {
    if (depthCache.has(id)) return depthCache.get(id)!;
    if (seen.has(id)) return 0; // cycle guard
    seen.add(id);
    const after = byId.get(id)?.manifest_json.unlock?.after ?? [];
    const d = after.length === 0 ? 0 : 1 + Math.max(...after.map((dep) => depth(dep, seen)));
    depthCache.set(id, d);
    return d;
  };
  const tier = (id: string): number => {
    const t = byId.get(id)?.manifest_json.tier;
    return typeof t === "number" ? t : 99;
  };
  const a = byId.get(aId)!;
  const b = byId.get(bId)!;
  return (
    depth(aId) - depth(bId) ||
    tier(aId) - tier(bId) ||
    a.manifest_json.title.localeCompare(b.manifest_json.title)
  );
}
