import crypto from "node:crypto";
import type { CoreEventBus } from "../events/bus.js";
import type { CoreStore, LabInstanceRecord } from "../store/types.js";
import { hashFlag, type KeysModule } from "./keys.js";
import type { ProgressModule } from "./progress.js";
import type { RuntimeClient } from "./runtime-client.js";

export class LabsModule {
  constructor(
    private readonly store: CoreStore,
    private readonly bus: CoreEventBus,
    private readonly progress: ProgressModule,
    private readonly keys: KeysModule,
    /** When set, Core asks the runtime to run the lab's containers. Unset keeps instances as DB records only (tests). */
    private readonly runtime?: RuntimeClient,
    /** URL the lab-agent sidecar posts signed events to, as seen from inside the lab network. */
    private readonly coreEventsUrl?: string,
    /** How long a finished lab keeps running so the player can read the result and grab leftover keys. */
    private readonly teardownGraceMs = Number(process.env.LAB_TEARDOWN_GRACE_MS ?? 120_000)
  ) {
    // A finished lab has no reason to keep its containers: stop them after the grace period.
    bus.on("lab.completed", async (p) => {
      const inst = await this.store.findActiveInstance(p.userId, p.labId);
      if (!inst) return;
      const timer = setTimeout(() => void this.stopInstance(inst.id).catch(() => {}), this.teardownGraceMs);
      timer.unref?.();
    });
  }

  private async pauseOthers(userId: string, labId: string): Promise<void> {
    if (!this.runtime) return;
    for (const other of await this.store.listActiveInstances(userId)) {
      if (other.lab_id !== labId) await this.runtime.pause(other.id).catch(() => {});
    }
  }

  /** Removes the instance's containers (if a runtime is wired) and marks it stopped. */
  async stopInstance(instanceId: string): Promise<void> {
    if (this.runtime) await this.runtime.teardown(instanceId);
    await this.store.setInstanceStatus(instanceId, "stopped");
  }

  async startLab(input: {
    userId: string;
    labId: string;
  }): Promise<{
    instance: LabInstanceRecord;
    accessTicket: string;
    provisionedFlags: Record<string, string>;
  }> {
    const lab = await this.store.getLab(input.labId);
    if (!lab || !lab.enabled) throw new Error("Lab not found");

    const unlocked = await this.progress.isLabUnlocked(input.userId, lab);
    if (!unlocked) throw new Error("Lab is locked");

    const existing = await this.store.findActiveInstance(input.userId, input.labId);
    if (existing) {
      await this.pauseOthers(input.userId, input.labId);
      const accessTicket = crypto.randomBytes(24).toString("hex");
      if (!this.runtime) return { instance: existing, accessTicket, provisionedFlags: {} };
      // The gateway only knows tickets the runtime registered, so a reopened laptop needs a fresh one.
      if (await this.runtime.rotateTicket(existing.id, accessTicket)) {
        return { instance: existing, accessTicket, provisionedFlags: {} };
      }
      // The runtime lost this instance (e.g. it restarted): retire the record and provision a new one.
      await this.store.setInstanceStatus(existing.id, "stopped");
    }

    // One running lab per player: starting a new one pauses the others (no CPU). Their state is kept,
    // and reopening one resumes it through rotateTicket. Long-paused ones are removed by the runtime reaper.
    await this.pauseOthers(input.userId, input.labId);

    const instanceId = `inst-${crypto.randomBytes(8).toString("hex")}`;
    const eventSecret = crypto.randomBytes(32).toString("hex");
    const eventSecretHash = crypto.createHash("sha256").update(eventSecret).digest("hex");
    const slug = crypto.randomBytes(4).toString("hex");
    // LAB_HOST_SUFFIX=localhost in dev: *.localhost is a secure context, so the game can stay on
    // http://localhost (it needs Service Workers + OPFS) and the lab cookie can be Secure + Partitioned.
    const host = `${lab.id}-${slug}.${process.env.LAB_HOST_SUFFIX ?? "lvh.me"}`;

    const instance = await this.store.createLabInstance({
      id: instanceId,
      lab_id: lab.id,
      user_id: input.userId,
      status: this.runtime ? "provisioning" : "ready",
      host,
      event_secret_hash: eventSecretHash,
    });

    this.keys.registerInstanceSecret(instance.id, eventSecret);

    // Generate unique per-instance flags and store only their SHA-256 hashes in Core DB.
    const provisionedFlags: Record<string, string> = {};
    for (const k of lab.manifest_json.keys) {
      if (k.kind === "flag") {
        const flagValue = `RP{${lab.id}_${k.id}_${crypto.randomBytes(6).toString("hex")}}`;
        provisionedFlags[k.id] = flagValue;
        await this.store.setInstanceFlag(instance.id, k.id, hashFlag(flagValue));
      }
    }

    const accessTicket = crypto.randomBytes(24).toString("hex");
    let ready = instance;
    if (this.runtime) {
      try {
        await this.runtime.provision({
          instanceId: instance.id,
          userId: input.userId,
          host,
          manifest: lab.manifest_json,
          eventSecret,
          flags: provisionedFlags,
          accessTicket,
          coreEventsUrl: this.coreEventsUrl,
        });
      } catch (err) {
        // Without this the next start would return an "existing" instance that has no containers.
        await this.store.setInstanceStatus(instance.id, "stopped");
        throw err;
      }
      await this.store.setInstanceStatus(instance.id, "ready");
      ready = { ...instance, status: "ready" };
    }

    const curProg = await this.store.getProgress(input.userId, lab.id);
    if (!curProg) {
      await this.store.upsertProgress({
        user_id: input.userId,
        lab_id: lab.id,
        status: "in_progress",
        keys_found: 0,
        completed_at: null,
      });
    }

    await this.bus.emit("lab.started", {
      userId: input.userId,
      labId: lab.id,
      instanceId: instance.id,
    });

    return { instance: ready, accessTicket, provisionedFlags };
  }
}
