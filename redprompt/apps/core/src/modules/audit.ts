import crypto from "node:crypto";
import type { CoreEventBus } from "../events/bus.js";
import type { CoreStore } from "../store/types.js";

export class AuditModule {
  constructor(private readonly store: CoreStore, bus: CoreEventBus) {
    bus.on("user.registered", (p) => this.log(p.userId, "user.registered", p.userId, { username: p.username }));
    bus.on("user.logged_in", (p) => this.log(p.userId, "user.logged_in", p.userId, {}));
    bus.on("lab.started", (p) => this.log(p.userId, "lab.started", p.labId, { instanceId: p.instanceId }));
    bus.on("key.accepted", (p) =>
      this.log(p.userId, "key.accepted", `${p.labId}:${p.keyId}`, {
        source: p.source,
        points: p.points,
        instanceId: p.instanceId,
        evidence: p.evidence,
      })
    );
    bus.on("lab.completed", (p) => this.log(p.userId, "lab.completed", p.labId, {}));
    bus.on("effect.queued", (p) =>
      this.log("core", "effect.queued", p.userId, { effectId: p.effectId, effect: p.effect })
    );
  }

  async log(
    actor: string,
    action: string,
    target: string,
    data: Record<string, unknown>
  ): Promise<void> {
    await this.store.appendAudit({
      id: crypto.randomUUID(),
      actor,
      action,
      target,
      data_json: data,
    });
  }
}
