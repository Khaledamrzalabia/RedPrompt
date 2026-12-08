import crypto from "node:crypto";
import type { LabEvent } from "@redprompt/contracts";
import type { CoreEventBus } from "../events/bus.js";
import type { CoreStore } from "../store/types.js";

export function hashFlag(flag: string): string {
  return crypto.createHash("sha256").update(flag.trim()).digest("hex");
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

export class KeysModule {
  private attempts = new Map<string, number[]>();
  private instanceSecrets = new Map<string, string>();

  constructor(private readonly store: CoreStore, private readonly bus: CoreEventBus) {}

  registerInstanceSecret(instanceId: string, secret: string): void {
    this.instanceSecrets.set(instanceId, secret);
  }

  private checkRateLimit(userId: string, labId: string, maxAttempts = 10, windowMs = 60_000): boolean {
    const key = `${userId}:${labId}`;
    const now = Date.now();
    const recent = (this.attempts.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= maxAttempts) {
      this.attempts.set(key, recent);
      return false;
    }
    recent.push(now);
    this.attempts.set(key, recent);
    return true;
  }

  async submitFlag(input: {
    userId: string;
    labId: string;
    keyId: string;
    flag: string;
  }): Promise<{ accepted: boolean; reason?: string; points?: number }> {
    if (!this.checkRateLimit(input.userId, input.labId)) {
      return { accepted: false, reason: "Rate limit exceeded" };
    }

    const lab = await this.store.getLab(input.labId);
    if (!lab) return { accepted: false, reason: "Unknown lab" };

    const keys = await this.store.getLabKeys(input.labId);
    const keySpec = keys.find((k) => k.key_id === input.keyId);
    if (!keySpec) return { accepted: false, reason: "Unknown key" };
    if (keySpec.kind !== "flag") return { accepted: false, reason: "Key is event-driven, not flag-based" };

    if (await this.store.hasKeyClaim(input.userId, keySpec.id)) {
      return { accepted: false, reason: "Key already claimed" };
    }

    const instance = await this.store.findActiveInstance(input.userId, input.labId);
    if (!instance) return { accepted: false, reason: "No active lab instance" };

    const expectedHash = await this.store.getInstanceFlagHash(instance.id, input.keyId);
    if (!expectedHash) return { accepted: false, reason: "Flag not provisioned for instance" };

    const submittedHash = hashFlag(input.flag);
    if (!constantTimeEqualHex(submittedHash, expectedHash)) {
      return { accepted: false, reason: "Invalid flag" };
    }

    await this.store.createKeyClaim({
      id: crypto.randomUUID(),
      user_id: input.userId,
      lab_key_id: keySpec.id,
      instance_id: instance.id,
      source: "flag",
      evidence_json: { method: "flag_submit" },
    });

    await this.bus.emit("key.accepted", {
      userId: input.userId,
      labId: input.labId,
      labKeyId: keySpec.id,
      keyId: keySpec.key_id,
      points: keySpec.points,
      source: "flag",
      instanceId: instance.id,
      evidence: { method: "flag_submit" },
    });

    return { accepted: true, points: keySpec.points };
  }

  async handleLabEvent(event: LabEvent, signatureHeader?: string): Promise<{ accepted: boolean; reason?: string }> {
    const instance = await this.store.getLabInstance(event.instance_id);
    if (!instance || instance.lab_id !== event.lab_id) {
      return { accepted: false, reason: "Unknown lab instance" };
    }

    const secret = this.instanceSecrets.get(instance.id);
    if (!secret) {
      return { accepted: false, reason: "Instance secret unavailable" };
    }

    // Timestamp replay window: +/- 5 minutes
    const now = Date.now();
    if (Math.abs(now - event.timestamp) > 5 * 60 * 1000) {
      return { accepted: false, reason: "Stale event timestamp" };
    }

    const sig = signatureHeader ?? event.signature;
    if (!sig) {
      return { accepted: false, reason: "Missing HMAC signature" };
    }

    const canonical = JSON.stringify({
      instance_id: event.instance_id,
      lab_id: event.lab_id,
      event: event.event,
      timestamp: event.timestamp,
      nonce: event.nonce,
      evidence: event.evidence ?? {},
    });
    const expectedSig = crypto.createHmac("sha256", secret).update(canonical).digest("hex");
    if (!constantTimeEqualHex(sig.toLowerCase(), expectedSig)) {
      return { accepted: false, reason: "Invalid HMAC signature" };
    }

    const freshNonce = await this.store.consumeNonce(event.instance_id, event.nonce);
    if (!freshNonce) {
      return { accepted: false, reason: "Replayed nonce" };
    }

    await this.bus.emit("lab.event", { event, userId: instance.user_id });

    const lab = await this.store.getLab(event.lab_id);
    if (!lab) return { accepted: false, reason: "Lab not found" };

    const matchingKeySpecs = lab.manifest_json.keys.filter(
      (k) => k.kind === "event" && k.event === event.event
    );
    const dbKeys = await this.store.getLabKeys(event.lab_id);

    for (const spec of matchingKeySpecs) {
      const dbKey = dbKeys.find((k) => k.key_id === spec.id);
      if (!dbKey) continue;
      if (await this.store.hasKeyClaim(instance.user_id, dbKey.id)) continue;

      await this.store.createKeyClaim({
        id: crypto.randomUUID(),
        user_id: instance.user_id,
        lab_key_id: dbKey.id,
        instance_id: instance.id,
        source: "event",
        evidence_json: event.evidence ?? {},
      });

      await this.bus.emit("key.accepted", {
        userId: instance.user_id,
        labId: event.lab_id,
        labKeyId: dbKey.id,
        keyId: dbKey.key_id,
        points: dbKey.points,
        source: "event",
        instanceId: instance.id,
        evidence: event.evidence ?? {},
      });
    }

    return { accepted: true };
  }
}
