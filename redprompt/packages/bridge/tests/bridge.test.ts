import { describe, expect, it } from "vitest";
import type { BridgeInboundMessage } from "@redprompt/contracts";
import { GameBridge, loadAddressBook, MockMemoryAdapter } from "../src/index.js";
import { applyEffect } from "../src/handlers.js";

describe("P2 Gate — Game Bridge (addresses.json, RAM, cheats, reconciliation)", () => {
  it("applies Core effects to RAM/cheats, sends telemetry, and reconciles tampered RAM", async () => {
    const addresses = loadAddressBook();
    expect(addresses.engine).toBe("vc-sky-en-v6");
    expect(addresses.moneyAddr).toBe(0x361c50);
    expect(addresses.pedPtrAddr).toBe(0x361bb0);

    const memory = new MockMemoryAdapter(8 * 1024 * 1024);
    const pedAddr = 0x500000;
    memory.writeI32(addresses.pedPtrAddr, pedAddr);
    memory.writeF32(pedAddr + addresses.posOffsets.x, 12.5);
    memory.writeF32(pedAddr + addresses.posOffsets.y, -44.25);
    memory.writeF32(pedAddr + addresses.posOffsets.z, 10.0);

    const typedCheats: string[] = [];
    const sentMessages: BridgeInboundMessage[] = [];

    const bridge = new GameBridge({
      memory,
      cheats: {
        typeCheat: async (code) => {
          typedCheats.push(code);
        },
      },
      addresses,
      transport: {
        send: (msg) => sentMessages.push(msg),
      },
    });

    // 1. Core sends initial state (money = 500)
    await bridge.handleServerMessage({
      type: "state",
      payload: {
        user_id: "u1",
        xp: 0,
        money: 500,
        wanted: 0,
        unlocked_zones: ["ocean-beach"],
      },
    });
    expect(memory.readI32(addresses.moneyAddr)).toBe(500);

    // 2. Player tampers with RAM money -> reconciliation restores officialMoney
    memory.writeI32(addresses.moneyAddr, 999999);
    expect(bridge.reconcileMoney()).toBe(true);
    expect(memory.readI32(addresses.moneyAddr)).toBe(500);

    // 3. Core sends add_money effect (+1000) -> RAM becomes 1500 & ack sent
    await bridge.handleServerMessage({
      type: "effect",
      effect_id: "eff-money",
      payload: { type: "add_money", amount: 1000 },
    });
    expect(memory.readI32(addresses.moneyAddr)).toBe(1500);
    expect(sentMessages.at(-1)).toMatchObject({
      type: "effect.ack",
      effect_id: "eff-money",
      status: "applied",
    });

    // 4. Core sends clear_wanted effect -> triggers LEAVEMEALONE cheat
    await bridge.handleServerMessage({
      type: "effect",
      effect_id: "eff-wanted",
      payload: { type: "clear_wanted" },
    });
    expect(typedCheats).toContain("LEAVEMEALONE");

    // 5. Core sends set_health & teleport -> updates ped struct in RAM
    await bridge.handleServerMessage({
      type: "effect",
      effect_id: "eff-hp",
      payload: { type: "set_health", value: 150 },
    });
    expect(memory.readF32(pedAddr + addresses.healthOffset)).toBe(150);

    await bridge.handleServerMessage({
      type: "effect",
      effect_id: "eff-tp",
      payload: { type: "teleport", x: 300, y: 400, z: 15 },
    });

    // 6. Telemetry reads updated position from ped struct
    expect(bridge.sendPositionTelemetry()).toBe(true);
    const posMsg = sentMessages.at(-1);
    expect(posMsg).toMatchObject({
      type: "telemetry.position",
      x: 300,
      y: 400,
      z: 15,
    });
  });
});

describe("cheat string + vehicle codes", () => {
  it("parses the engine cheat buffer address", () => {
    const addresses = loadAddressBook();
    expect(addresses.cheatString).toEqual({ addr: 0x2ef2d0, length: 30 });
  });

  it("spawns known vehicles by their real code and refuses unknown models", async () => {
    const addresses = loadAddressBook();
    const typed: string[] = [];
    const notes: string[] = [];
    const ctx = {
      memory: new MockMemoryAdapter(1024),
      cheats: { typeCheat: async (c: string) => void typed.push(c) },
      addresses,
      hooks: { onNotify: (m: string) => void notes.push(m) },
      getOfficialMoney: () => 0,
    };
    await applyEffect({ type: "spawn_vehicle", model: "sabreturbo" } as never, ctx);
    await applyEffect({ type: "spawn_vehicle", model: "infernus" } as never, ctx);
    expect(typed).toEqual(["GETTHEREFAST"]);
    expect(notes[0]).toMatch(/infernus/);
  });
});
