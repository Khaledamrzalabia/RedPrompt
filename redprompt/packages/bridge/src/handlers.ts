import type { Effect } from "@redprompt/contracts";
import type { AddressBook } from "./addresses.js";
import type { CheatAdapter, MemoryAdapter } from "./memory.js";

export interface BridgeHooks {
  onNotify?: (message: string, level: string) => void;
  onUnlockZone?: (zone: string) => void;
  onLoadWorldTemplate?: (template: string) => Promise<void> | void;
  onMoneyUpdated?: (newOfficialMoney: number) => void;
}

export interface HandlerContext {
  memory: MemoryAdapter;
  cheats: CheatAdapter;
  addresses: AddressBook;
  hooks: BridgeHooks;
  getOfficialMoney: () => number;
}

type EffectHandler<T extends Effect["type"]> = (
  effect: Extract<Effect, { type: T }>,
  ctx: HandlerContext
) => Promise<void> | void;

const HANDLERS: { [K in Effect["type"]]: EffectHandler<K> } = {
  set_money(effect, ctx) {
    if (ctx.memory.isReady()) {
      ctx.memory.writeI32(ctx.addresses.moneyAddr, effect.amount);
    }
    ctx.hooks.onMoneyUpdated?.(effect.amount);
  },

  add_money(effect, ctx) {
    const next = ctx.getOfficialMoney() + effect.amount;
    if (ctx.memory.isReady()) {
      ctx.memory.writeI32(ctx.addresses.moneyAddr, next);
    }
    ctx.hooks.onMoneyUpdated?.(next);
  },

  async set_wanted(effect, ctx) {
    await ctx.cheats.typeCheat(ctx.addresses.cheats.clearWanted);
    const raises = Math.ceil(effect.level / 2);
    for (let i = 0; i < raises; i++) {
      await ctx.cheats.typeCheat(ctx.addresses.cheats.raiseWanted);
    }
  },

  async clear_wanted(_effect, ctx) {
    await ctx.cheats.typeCheat(ctx.addresses.cheats.clearWanted);
  },

  async give_weapon(effect, ctx) {
    const code = ctx.addresses.cheats.weapons[effect.weapon] ?? ctx.addresses.cheats.weapons.tier2;
    if (code) await ctx.cheats.typeCheat(code);
  },

  async spawn_vehicle(effect, ctx) {
    const code = ctx.addresses.cheats.vehicles[effect.model];
    if (code) await ctx.cheats.typeCheat(code);
    else ctx.hooks.onNotify?.(`Vehicle "${effect.model}" has no spawn code in this engine`, "warning");
  },

  set_health(effect, ctx) {
    if (!ctx.memory.isReady()) return;
    const pedPtr = ctx.memory.readI32(ctx.addresses.pedPtrAddr);
    if (pedPtr > 0) {
      ctx.memory.writeF32(pedPtr + ctx.addresses.healthOffset, effect.value);
    }
  },

  teleport(effect, ctx) {
    if (!ctx.memory.isReady()) return;
    const pedPtr = ctx.memory.readI32(ctx.addresses.pedPtrAddr);
    if (pedPtr > 0) {
      ctx.memory.writeF32(pedPtr + ctx.addresses.posOffsets.x, effect.x);
      ctx.memory.writeF32(pedPtr + ctx.addresses.posOffsets.y, effect.y);
      ctx.memory.writeF32(pedPtr + ctx.addresses.posOffsets.z, effect.z);
    }
  },

  notify(effect, ctx) {
    ctx.hooks.onNotify?.(effect.message, effect.level ?? "info");
  },

  unlock_zone(effect, ctx) {
    ctx.hooks.onUnlockZone?.(effect.zone);
  },

  async load_world_template(effect, ctx) {
    await ctx.hooks.onLoadWorldTemplate?.(effect.template);
  },
};

export async function applyEffect(effect: Effect, ctx: HandlerContext): Promise<void> {
  const handler = HANDLERS[effect.type] as EffectHandler<typeof effect.type>;
  await handler(effect as never, ctx);
}
