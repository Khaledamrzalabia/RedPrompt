import crypto from "node:crypto";
import Fastify, { type FastifyInstance } from "fastify";
import { validateLabEvent, type LabEvent } from "@redprompt/contracts";

export interface LabAgentConfig {
  instanceId: string;
  labId: string;
  eventSecret: string;
  coreEventsUrl: string;
}

export function signLabEvent(event: Omit<LabEvent, "signature">, secret: string): string {
  const canonical = JSON.stringify({
    instance_id: event.instance_id,
    lab_id: event.lab_id,
    event: event.event,
    timestamp: event.timestamp,
    nonce: event.nonce,
    evidence: event.evidence ?? {},
  });
  return crypto.createHmac("sha256", secret).update(canonical).digest("hex");
}

export function createLabAgentApp(config: LabAgentConfig): FastifyInstance {
  const app = Fastify({ logger: false });

  app.get("/health", async () => ({ ok: true, instanceId: config.instanceId }));

  app.post("/emit", async (req, reply) => {
    const body = req.body as { event?: string; evidence?: Record<string, unknown> };
    if (!body?.event || typeof body.event !== "string") {
      return reply.status(400).send({ error: "event is required" });
    }

    const unsignedEvent: Omit<LabEvent, "signature"> = {
      instance_id: config.instanceId,
      lab_id: config.labId,
      event: body.event,
      timestamp: Date.now(),
      nonce: crypto.randomBytes(12).toString("hex"),
      evidence: body.evidence ?? {},
    };

    const check = validateLabEvent(unsignedEvent);
    if (!check.valid) {
      return reply.status(400).send({ error: "Invalid event format", details: check.errors });
    }

    const signature = signLabEvent(unsignedEvent, config.eventSecret);
    const forwardRes = await fetch(config.coreEventsUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-redprompt-signature": signature,
      },
      body: JSON.stringify(unsignedEvent),
    });

    const text = await forwardRes.text();
    return reply.status(forwardRes.status).send(text);
  });

  return app;
}
