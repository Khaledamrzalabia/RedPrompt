import cookie from "@fastify/cookie";
import Fastify, { type FastifyInstance } from "fastify";
import { AccessGateway } from "./gateway.js";
import { LabOrchestrator, type ProvisionRequest } from "./orchestrator.js";
import type { DockerDriver } from "./docker-driver.js";

export interface RuntimeAppContext {
  app: FastifyInstance;
  gateway: AccessGateway;
  orchestrator: LabOrchestrator;
}

export async function createRuntimeApp(driver: DockerDriver): Promise<RuntimeAppContext> {
  const app = Fastify({ logger: false });
  await app.register(cookie);

  const gateway = new AccessGateway();
  const orchestrator = new LabOrchestrator(driver, gateway);

  app.get("/health", async () => ({ ok: true, service: "redprompt-runtime" }));

  app.post("/runtime/provision", async (req, reply) => {
    const body = req.body as ProvisionRequest;
    const provisioned = await orchestrator.provision(body);
    return reply.status(201).send({
      instanceId: provisioned.instanceId,
      host: provisioned.host,
      networkName: provisioned.networkName,
      containers: provisioned.containers,
    });
  });

  app.post("/runtime/reset/:instanceId", async (req) => {
    const { instanceId } = req.params as { instanceId: string };
    const reset = await orchestrator.reset(instanceId);
    return { ok: true, instanceId: reset.instanceId, containers: reset.containers };
  });

  app.post("/runtime/instances/:instanceId/ticket", async (req, reply) => {
    const { instanceId } = req.params as { instanceId: string };
    const body = req.body as { accessTicket?: string };
    if (!body?.accessTicket) return reply.status(400).send({ error: "accessTicket is required" });
    if (!(await orchestrator.rotateTicket(instanceId, body.accessTicket))) {
      return reply.status(404).send({ error: "Unknown instance" });
    }
    return { ok: true };
  });

  app.post("/runtime/instances/:instanceId/pause", async (req, reply) => {
    const { instanceId } = req.params as { instanceId: string };
    if (!(await orchestrator.pause(instanceId))) return reply.status(404).send({ error: "Unknown instance" });
    return { ok: true };
  });

  app.delete("/runtime/instances/:instanceId", async (req) => {
    const { instanceId } = req.params as { instanceId: string };
    await orchestrator.teardown(instanceId);
    return { ok: true };
  });

  // Traefik ForwardAuth endpoint
  app.get("/gateway/verify", async (req, reply) => {
    const host = (req.headers["x-forwarded-host"] as string | undefined) ?? req.headers.host;
    const userId = req.headers["x-redprompt-user"] as string | undefined;

    // First load from the laptop iframe: the ticket arrives as ?rp_ticket=. Swap it for a host-only
    // cookie and redirect to the same URL without it, so the ticket leaves the address bar and history.
    const forwardedUri = (req.headers["x-forwarded-uri"] as string | undefined) ?? "/";
    const uri = new URL(forwardedUri, "http://lab.invalid");
    const queryTicket = uri.searchParams.get("rp_ticket") ?? undefined;
    if (queryTicket) {
      if (!gateway.verify({ host, userId, ticket: queryTicket }).allowed) {
        return reply.status(404).send({ error: "Not Found" });
      }
      uri.searchParams.delete("rp_ticket");
      // The lab runs in the game's iframe. When the game and the lab are different sites (game on localhost,
      // lab on *.localhost) the cookie is third-party: it must be SameSite=None + Secure, and Partitioned
      // (CHIPS) so it still works where third-party cookies are blocked. Secure is allowed over plain HTTP
      // only on secure contexts such as *.localhost; elsewhere over HTTP fall back to Lax (same-site setups).
      const proto = (req.headers["x-forwarded-proto"] as string | undefined) ?? "http";
      const hostName = (host ?? "").split(":")[0].toLowerCase();
      const secureContext = proto === "https" || hostName === "localhost" || hostName.endsWith(".localhost");
      const sameSite = secureContext ? "SameSite=None; Secure; Partitioned" : "SameSite=Lax";
      reply.header("set-cookie", `rp_ticket=${queryTicket}; Path=/; HttpOnly; ${sameSite}; Max-Age=3600`);
      // Absolute: Traefik resolves a relative Location against the forwardAuth address, not the lab host.
      return reply.redirect(`${proto}://${host}${uri.pathname}${uri.search}`, 302);
    }

    const ticket =
      (req.headers["x-redprompt-ticket"] as string | undefined) ?? req.cookies["rp_ticket"];

    const result = gateway.verify({ host, userId, ticket });
    if (!result.allowed) {
      return reply.status(404).send({ error: "Not Found" });
    }
    const instanceId = result.headers?.["x-redprompt-instance"];
    if (instanceId) orchestrator.touch(instanceId);
    for (const [k, v] of Object.entries(result.headers ?? {})) {
      reply.header(k, v);
    }
    return reply.status(200).send({ ok: true });
  });

  return { app, gateway, orchestrator };
}
