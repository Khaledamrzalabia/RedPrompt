import type { CoreEventBus } from "../events/bus.js";
import type { CoreStore } from "../store/types.js";

const RANKS = [
  { minXp: 0, name: "Street Thug" },
  { minXp: 250, name: "Associate" },
  { minXp: 750, name: "Operator" },
  { minXp: 1500, name: "Enforcer" },
  { minXp: 3000, name: "Underboss" },
  { minXp: 6000, name: "Kingpin" },
];

export function computeRank(xp: number): string {
  let rank = RANKS[0].name;
  for (const r of RANKS) {
    if (xp >= r.minXp) rank = r.name;
  }
  return rank;
}

export class ScoringModule {
  constructor(private readonly store: CoreStore, private readonly bus: CoreEventBus) {
    bus.on("key.accepted", async (p) => {
      const lab = await this.store.getLab(p.labId);
      if (lab?.manifest_json.isolated) return; // Ghost level is isolated from real XP
      await this.store.addXpTransaction(p.userId, p.points, `key:${p.labId}:${p.keyId}`, p.labKeyId);
      await this.bus.emit("state.changed", { userId: p.userId });
    });
  }

  async getXpAndRank(userId: string): Promise<{ xp: number; rank: string }> {
    const xp = await this.store.getXpBalance(userId);
    return { xp, rank: computeRank(xp) };
  }
}
