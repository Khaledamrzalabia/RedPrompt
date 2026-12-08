import type { CoreEventBus } from "../events/bus.js";
import type { CoreStore, LabRecord, ProgressRecord } from "../store/types.js";

export class ProgressModule {
  constructor(private readonly store: CoreStore, private readonly bus: CoreEventBus) {
    bus.on("key.accepted", async (p) => {
      const lab = await this.store.getLab(p.labId);
      if (!lab) return;

      const existing = await this.store.getProgress(p.userId, p.labId);
      const keysFound = (existing?.keys_found ?? 0) + 1;
      const totalKeys = lab.manifest_json.keys.length;
      const requiredToComplete = Math.min(3, totalKeys);
      const isNowCompleted = keysFound >= requiredToComplete || p.source === "event";

      const nextStatus: ProgressRecord["status"] = isNowCompleted ? "completed" : "in_progress";
      const wasCompleted = existing?.status === "completed";

      await this.store.upsertProgress({
        user_id: p.userId,
        lab_id: p.labId,
        status: nextStatus,
        keys_found: keysFound,
        completed_at: isNowCompleted ? existing?.completed_at ?? new Date() : null,
      });

      if (isNowCompleted && !wasCompleted) {
        await this.bus.emit("lab.completed", { userId: p.userId, labId: p.labId });
      }
    });
  }

  async isLabUnlocked(userId: string, lab: LabRecord): Promise<boolean> {
    const unlock = lab.manifest_json.unlock;
    if (!unlock) return true;

    const userProgress = await this.store.listUserProgress(userId);
    const byLab = new Map(userProgress.map((p) => [p.lab_id, p]));

    if (unlock.after && unlock.after.length > 0) {
      for (const depId of unlock.after) {
        const dep = byLab.get(depId);
        if (!dep || dep.status !== "completed") return false;
      }
    }

    if (unlock.keys_required && unlock.keys_required > 0) {
      const totalKeys = userProgress.reduce((sum, p) => sum + p.keys_found, 0);
      if (totalKeys < unlock.keys_required) return false;
    }

    return true;
  }
}
