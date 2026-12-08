import http from "node:http";
import { validateLabManifest, type LabManifest } from "@redprompt/contracts";
import type { DockerDriver } from "./docker-driver.js";
import type { AccessGateway } from "./gateway.js";

export interface ProvisionRequest {
  instanceId: string;
  userId: string;
  host: string;
  manifest: LabManifest;
  eventSecret: string;
  flags: Record<string, string>;
  accessTicket: string;
  coreEventsUrl?: string;
}

export interface ProvisionedInstance {
  instanceId: string;
  userId: string;
  labId: string;
  host: string;
  networkName: string;
  containers: string[];
  request: ProvisionRequest;
  /** Last time the player reached the lab through the gateway (or Core reopened it). Drives the idle reaper. */
  lastActive: number;
  /** Frozen with docker pause: keeps the player's in-lab state while using no CPU. */
  paused?: boolean;
}

/**
 * Traefik picks up a new container's router about a second after it starts. Until then it answers its own
 * 404, which has no COEP headers, so the laptop's first iframe load stays blank. Once the router exists,
 * every response passes through rp-embed and carries Cross-Origin-Resource-Policy (even the gateway's 404).
 * RP_EDGE_URL is Traefik's address as seen from the runtime (dev: http://127.0.0.1, compose: http://traefik).
 */
/** node:http, not fetch: fetch drops a custom Host header, and Traefik routes by Host. */
function edgeHasRoute(edgeUrl: string, host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(`${edgeUrl}/`, { headers: { host }, timeout: 2000 }, (res) => {
      res.resume();
      resolve(res.headers["cross-origin-resource-policy"] !== undefined);
    });
    req.on("timeout", () => req.destroy());
    req.on("error", () => resolve(false)); // edge not reachable yet: keep polling
  });
}

export async function waitForEdgeRoute(edgeUrl: string, host: string, timeoutMs = 15_000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await edgeHasRoute(edgeUrl, host)) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}

export class LabOrchestrator {
  private instances = new Map<string, ProvisionedInstance>();

  constructor(
    private readonly driver: DockerDriver,
    private readonly gateway: AccessGateway
  ) {}

  /**
   * Starts one instance. If any step fails, whatever was already created is removed, so a failed
   * start never leaves half an instance (e.g. a lone lab-agent) running.
   */
  async provision(req: ProvisionRequest): Promise<ProvisionedInstance> {
    try {
      return await this.provisionSteps(req);
    } catch (err) {
      this.gateway.revokeHost(req.host);
      await this.removeLeftovers(`rp-${req.instanceId}-`, `lab-${req.instanceId}`);
      throw err;
    }
  }

  private async removeLeftovers(containerPrefix: string, networkPrefix: string): Promise<number> {
    if (!this.driver.listNames) return 0;
    const containers = await this.driver.listNames("container", containerPrefix);
    for (const c of containers) await this.driver.removeContainer(c);
    for (const n of await this.driver.listNames("network", networkPrefix)) await this.driver.removeNetwork(n);
    return containers.length;
  }

  /**
   * Removes lab containers and networks this runtime does not know. Instances live in memory, so after a
   * restart every rp-inst-* container is an orphan; Core re-provisions on the next open (ticket 404).
   */
  async cleanupOrphans(): Promise<number> {
    if (!this.driver.listNames) return 0;
    let removed = 0;
    const known = [...this.instances.keys()];
    for (const c of await this.driver.listNames("container", "rp-inst-")) {
      if (!known.some((id) => c.startsWith(`rp-${id}-`))) {
        await this.driver.removeContainer(c);
        removed++;
      }
    }
    for (const n of await this.driver.listNames("network", "lab-inst-")) {
      if (!this.instances.has(n.slice(4))) await this.driver.removeNetwork(n);
    }
    return removed;
  }

  /** Marks an instance as in use (gateway hit). */
  touch(instanceId: string, at = Date.now()): void {
    const inst = this.instances.get(instanceId);
    if (inst) inst.lastActive = at;
  }

  /**
   * Resource policy for labs nobody is using:
   *  - running and unused for idleMs: pause (no CPU, state kept);
   *  - paused for pausedMs: remove (frees the memory; the next open starts a fresh copy).
   * Returns what it did.
   */
  async reapIdle(idleMs: number, pausedMs: number, now = Date.now()): Promise<{ paused: string[]; removed: string[] }> {
    const paused: string[] = [];
    const removed: string[] = [];
    for (const inst of [...this.instances.values()]) {
      const idleFor = now - inst.lastActive;
      if (inst.paused && idleFor > pausedMs) {
        await this.teardown(inst.instanceId);
        removed.push(inst.instanceId);
      } else if (!inst.paused && idleFor > idleMs) {
        await this.pause(inst.instanceId);
        inst.lastActive = now;
        paused.push(inst.instanceId);
      }
    }
    return { paused, removed };
  }

  private async provisionSteps(req: ProvisionRequest): Promise<ProvisionedInstance> {
    const check = validateLabManifest(req.manifest);
    if (!check.valid) {
      throw new Error(`Invalid lab manifest: ${check.errors.join("; ")}`);
    }

    const networkName = `lab-${req.instanceId}`;
    const egressNone = (req.manifest.runtime.limits.egress ?? "none") === "none";
    await this.driver.createNetwork({ name: networkName, internal: egressNone });

    const containers: string[] = [];

    // 1. Sidecar lab-agent holds EVENT_SECRET (never exposed to lab app containers).
    const agentName = `rp-${req.instanceId}-agent`;
    await this.driver.runContainer({
      name: agentName,
      image: "redprompt/lab-agent:v1",
      networks: [networkName, "events"],
      env: {
        INSTANCE_ID: req.instanceId,
        LAB_ID: req.manifest.id,
        EVENT_SECRET: req.eventSecret,
        CORE_EVENTS_URL: req.coreEventsUrl ?? "http://core:5050/internal/lab-events",
      },
      cpu: 0.1,
      memory: "64m",
      readOnly: true,
      noNewPrivileges: true,
      capDropAll: true,
      user: "1000:1000",
    });
    containers.push(agentName);
    await this.waitForAgent(agentName);

    // 2. Provision each lab service container.
    const flagEnv: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.flags)) {
      const keyName = `RP_FLAG_${k.toUpperCase().replace(/[^A-Z0-9_]/g, "_")}`;
      flagEnv[keyName] = v;
    }

    for (const [svcName, svc] of Object.entries(req.manifest.runtime.services)) {
      const containerName = `rp-${req.instanceId}-${svcName}`;
      // `needs: [llm]` (or legacy `ollama`): platform picks the backend with RP_LLM_BACKEND = api | ollama (default ollama).
      const needsLlm = req.manifest.runtime.needs?.some((n) => n === "llm" || n === "ollama") ?? false;
      const llmApi = (process.env.RP_LLM_BACKEND ?? "ollama") === "api";
      const llmNet = llmApi ? "llm-net" : "ollama-net";
      // Shared LLM backend: only services of labs that declare `needs: [llm]` join the internal LLM network.
      const networks = [networkName, ...(svc.public ? ["edge"] : []), ...(needsLlm ? [llmNet] : [])];
      const labels: Record<string, string> = {};
      const needsMailhog = req.manifest.runtime.needs?.includes("mailhog") ?? false;

      if (svc.public) {
        const routerId = `rp-${req.instanceId}-${svcName}`;
        labels["traefik.enable"] = "true";
        labels[`traefik.http.routers.${routerId}.rule`] = `Host(\`${req.host}\`)`;
        // rp-embed first so it also stamps the gateway's 302/404. It lets the lab page load inside the game's cross-origin-isolated laptop iframe.
        labels[`traefik.http.routers.${routerId}.middlewares`] = "rp-embed@file,rp-gateway@file";
        labels[`traefik.http.services.${routerId}.loadbalancer.server.port`] = String(svc.port);
      }

      await this.driver.runContainer({
        name: containerName,
        image: svc.image ?? `redprompt/lab-${req.manifest.id}-${svcName}:latest`,
        networks,
        // The manifest's service host (e.g. "store") is the name sibling services use to reach it.
        aliases: svc.host && svc.host !== svcName ? [svcName, svc.host] : [svcName],
        env: {
          ...(svc.env ?? {}),
          ...flagEnv,
          LAB_AGENT_URL: `http://${agentName}:9090`,
          ...(needsMailhog ? { SMTP_HOST: "mailhog", SMTP_PORT: "1025" } : {}),
          ...(needsLlm ? (llmApi ? { LLM_GATEWAY_URL: "http://llm-gateway:8787", LLM_BACKEND: "api" } : { OLLAMA_URL: "http://ollama:11434", LLM_BACKEND: "ollama" }) : {}),
        },
        cpu: req.manifest.runtime.limits.cpu,
        memory: req.manifest.runtime.limits.memory,
        readOnly: true,
        noNewPrivileges: true,
        capDropAll: true,
        user: "1000:1000",
        runtime: svc.sandbox === "gvisor" ? "runsc" : undefined,
        pidsLimit: svc.sandbox === "gvisor" ? 64 : 128,
        labels,
        tmpfs: ["/tmp:rw,noexec,nosuid,size=32m"],
      });
      containers.push(containerName);
    }

    // 3. Provision Victim Bots (if declared in lab.yaml) on the isolated lab network only.
    for (const bot of req.manifest.bots ?? []) {
      const botName = `rp-${req.instanceId}-bot-${bot.name}`;
      await this.driver.runContainer({
        name: botName,
        image: "redprompt/victim-bot:v1",
        networks: [networkName],
        env: {
          BOT_NAME: bot.name,
          BOT_SCRIPT: bot.script,
          BOT_INTERVAL_SECONDS: String(bot.interval_seconds ?? 15),
          LAB_ID: req.manifest.id,
          INSTANCE_ID: req.instanceId,
        },
        cpu: 0.25,
        memory: "256m",
        readOnly: true,
        noNewPrivileges: true,
        capDropAll: true,
        user: "1000:1000",
        pidsLimit: 64,
        tmpfs: ["/tmp:rw,noexec,nosuid,size=64m"],
      });
      containers.push(botName);
    }

    // 4. Wait until every public service accepts connections. Without this, a slow app (e.g. vice-surf)
    // is still booting when the laptop opens the lab and Traefik answers 502. Internal services are
    // skipped: some declare a port they never listen on (victim bots).
    for (const [svcName, svc] of Object.entries(req.manifest.runtime.services)) {
      if (svc.public && svc.port) await this.waitForPort(agentName, svcName, svc.port);
    }

    if (process.env.RP_EDGE_URL && Object.values(req.manifest.runtime.services).some((s) => s.public)) {
      await waitForEdgeRoute(process.env.RP_EDGE_URL, req.host);
    }

    this.gateway.registerRoute({
      host: req.host,
      instanceId: req.instanceId,
      userId: req.userId,
      labId: req.manifest.id,
      unlocked: true,
      ticket: req.accessTicket,
    });

    const info: ProvisionedInstance = {
      instanceId: req.instanceId,
      userId: req.userId,
      labId: req.manifest.id,
      host: req.host,
      networkName,
      containers,
      request: req,
      lastActive: Date.now(),
    };
    this.instances.set(req.instanceId, info);
    return info;
  }

  /**
   * The agent needs ~2 s to boot. A lab app that emits an event before then gets ECONNREFUSED and drops it
   * (labs fire-and-forget), so the player's first proof would be lost. Wait for /health before going on.
   */
  private async waitForAgent(agentName: string, timeoutMs = 15_000): Promise<void> {
    if (!this.driver.exec) return;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (await this.driver.exec(agentName, ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1:9090/health"])) return;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }

  /** Probes svcName:port from the agent container (same lab network) with a plain TCP connect. */
  private async waitForPort(agentName: string, svcName: string, port: number, timeoutMs = 20_000): Promise<void> {
    if (!this.driver.exec) return;
    const probe = `require("net").connect(${Number(port)}, ${JSON.stringify(svcName)}).on("connect", () => process.exit(0)).on("error", () => process.exit(1))`;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (await this.driver.exec(agentName, ["node", "-e", probe])) return;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }

  /**
   * Registers a new access ticket for a running instance (Core mints one each time the laptop opens the lab).
   * A paused instance is resumed first, so the player continues exactly where they left it.
   */
  async rotateTicket(instanceId: string, accessTicket: string): Promise<boolean> {
    const existing = this.instances.get(instanceId);
    if (!existing) return false;
    if (existing.paused) await this.resume(existing);
    existing.request = { ...existing.request, accessTicket };
    existing.lastActive = Date.now();
    return this.gateway.rotateTicket(instanceId, accessTicket);
  }

  /**
   * Freezes an instance (the player switched to another lab or left it idle). Its state stays in memory
   * and comes back on the next open. Returns false for an unknown instance.
   */
  async pause(instanceId: string): Promise<boolean> {
    const inst = this.instances.get(instanceId);
    if (!inst) return false;
    if (inst.paused || !this.driver.pauseContainer) return true;
    for (const c of inst.containers) await this.driver.pauseContainer(c);
    inst.paused = true;
    inst.lastActive = Date.now(); // the paused clock starts now
    return true;
  }

  private async resume(inst: ProvisionedInstance): Promise<void> {
    if (this.driver.unpauseContainer) {
      for (const c of inst.containers) await this.driver.unpauseContainer(c);
    }
    inst.paused = false;
    // Traefik drops the router of a paused container; wait for it to come back before the iframe loads.
    if (process.env.RP_EDGE_URL && Object.values(inst.request.manifest.runtime.services).some((s) => s.public)) {
      await waitForEdgeRoute(process.env.RP_EDGE_URL, inst.host);
    }
  }

  async reset(instanceId: string): Promise<ProvisionedInstance> {
    const existing = this.instances.get(instanceId);
    if (!existing) throw new Error(`Unknown instance: ${instanceId}`);
    const req = existing.request;
    await this.teardown(instanceId);
    return this.provision(req);
  }

  async teardown(instanceId: string): Promise<void> {
    const existing = this.instances.get(instanceId);
    if (!existing) return;
    this.gateway.revokeHost(existing.host);
    for (const c of existing.containers) {
      await this.driver.removeContainer(c);
    }
    await this.driver.removeNetwork(existing.networkName);
    this.instances.delete(instanceId);
  }
}
