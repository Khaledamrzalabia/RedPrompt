import crypto from "node:crypto";
import type { Effect } from "@redprompt/contracts";
import type { CoreEventBus } from "../events/bus.js";
import type { CoreStore } from "../store/types.js";

export class EffectsModule {
  constructor(private readonly store: CoreStore, private readonly bus: CoreEventBus) {
    bus.on("key.accepted", async (p) => {
      const lab = await this.store.getLab(p.labId);
      const keyEffects = lab?.manifest_json.effects?.on_key?.[p.keyId];
      if (keyEffects) {
        for (const eff of keyEffects) {
          await this.applyAndQueue(p.userId, eff, `${p.labId}:${p.keyId}`);
        }
      }
    });

    bus.on("lab.completed", async (p) => {
      const lab = await this.store.getLab(p.labId);
      const completeEffects = lab?.manifest_json.effects?.on_complete;
      if (completeEffects) {
        for (const eff of completeEffects) {
          await this.applyAndQueue(p.userId, eff, `complete:${p.labId}`);
        }
      }
    });
  }

  async applyAndQueue(userId: string, effect: Effect, reason: string): Promise<string> {
    const effectId = crypto.randomUUID();

    // Update authoritative DB state first (DB is single source of truth; DB -> RAM only).
    switch (effect.type) {
      case "add_money":
        await this.store.addWalletTransaction(userId, effect.amount, reason, effectId);
        break;
      case "set_money": {
        const current = await this.store.getWalletBalance(userId);
        await this.store.addWalletTransaction(userId, effect.amount - current, reason, effectId);
        break;
      }
      case "set_wanted":
        await this.store.updatePlayerState(userId, { wanted: effect.level });
        break;
      case "clear_wanted":
        await this.store.updatePlayerState(userId, { wanted: 0 });
        break;
      case "unlock_zone": {
        const st = await this.store.getOrInitPlayerState(userId);
        if (!st.unlocked_zones.includes(effect.zone)) {
          await this.store.updatePlayerState(userId, {
            unlocked_zones: [...st.unlocked_zones, effect.zone],
          });
        }
        break;
      }
      default:
        break;
    }

    await this.store.enqueueEffect({
      id: effectId,
      user_id: userId,
      type: effect.type,
      payload: effect,
    });

    await this.bus.emit("effect.queued", { userId, effectId, effect });
    await this.bus.emit("state.changed", { userId });
    return effectId;
  }
}
