import type { CoreEventBus } from "../events/bus.js";
import type { CoreStore } from "../store/types.js";

export class HintsModule {
  constructor(private readonly store: CoreStore, private readonly bus: CoreEventBus) {}

  async revealHint(input: {
    userId: string;
    labId: string;
    hintNo: number;
  }): Promise<{ text: string; cost: number; alreadyRevealed: boolean }> {
    const lab = await this.store.getLab(input.labId);
    if (!lab) throw new Error("Lab not found");

    const hints = lab.manifest_json.hints;
    if (!Array.isArray(hints) || input.hintNo < 1 || input.hintNo > hints.length) {
      throw new Error("Hint not available");
    }

    const hint = hints[input.hintNo - 1];
    const cost = hint.cost ?? 25;
    const already = await this.store.hasHintRevealed(input.userId, input.labId, input.hintNo);
    if (already) {
      return { text: hint.text, cost: 0, alreadyRevealed: true };
    }

    await this.store.recordHintRevealed(input.userId, input.labId, input.hintNo, cost);
    if (cost > 0) {
      await this.store.addXpTransaction(input.userId, -cost, `hint:${input.labId}:${input.hintNo}`);
      await this.bus.emit("state.changed", { userId: input.userId });
    }

    return { text: hint.text, cost, alreadyRevealed: false };
  }
}
