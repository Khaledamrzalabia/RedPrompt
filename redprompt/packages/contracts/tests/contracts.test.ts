import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  validateBridgeInbound,
  validateCoreOutbound,
  validateEffect,
  validateLabEvent,
  validateLabManifest,
  validateLabYamlFile,
  validateLabYamlString,
  validateZonesConfig,
} from "../src/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturePath = path.join(__dirname, "fixtures", "vc-bank.lab.yaml");

describe("Contracts v1 — Lab Manifest", () => {
  it("validates the sample vc-bank lab.yaml fixture", () => {
    const result = validateLabYamlFile(fixturePath);
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
    expect(result.data?.id).toBe("vc-bank");
    expect(result.data?.runtime.scope).toBe("per-player");
  });

  it("rejects event key without event name", () => {
    const yaml = `
id: test-lab
title: Test Lab
zone: ocean-beach
difficulty: simple
runtime:
  scope: per-player
  services:
    app: { build: ./app, port: 8080, public: true, host: test }
  limits: { cpu: 0.5, memory: 128m, egress: none }
keys:
  - { id: k5, kind: event }
`;
    const result = validateLabYamlString(yaml);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("event"))).toBe(true);
  });

  it("rejects duplicate key ids and unknown on_key references", () => {
    const manifest = {
      id: "dup-lab",
      title: "Dup Lab",
      zone: "ocean-beach",
      difficulty: "simple",
      runtime: {
        scope: "per-player",
        services: { app: { image: "nginx:alpine", port: 80 } },
        limits: { cpu: 0.5, memory: "128m" },
      },
      keys: [
        { id: "k1", kind: "flag" },
        { id: "k1", kind: "flag" },
      ],
      effects: {
        on_key: {
          k99: [{ type: "clear_wanted" }],
        },
      },
    };
    const result = validateLabManifest(manifest);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("duplicate key id"))).toBe(true);
    expect(result.errors.some((e) => e.includes("unknown key 'k99'"))).toBe(true);
  });
});

describe("Contracts v1 — Effects", () => {
  it("accepts all supported effect types", () => {
    const validEffects = [
      { type: "set_money", amount: 5000 },
      { type: "add_money", amount: 1500 },
      { type: "set_wanted", level: 3 },
      { type: "clear_wanted" },
      { type: "give_weapon", weapon: "m4", ammo: 120 },
      { type: "spawn_vehicle", model: "infernus", near_player: true },
      { type: "set_health", value: 100 },
      { type: "teleport", x: 100.5, y: -200.2, z: 12.0 },
      { type: "notify", message: "Warrant cleared", level: "success" },
      { type: "unlock_zone", zone: "starfish-island" },
      { type: "load_world_template", template: "world_unlocked" },
    ];
    for (const eff of validEffects) {
      const res = validateEffect(eff);
      expect(res.errors).toEqual([]);
      expect(res.valid).toBe(true);
    }
  });

  it("rejects invalid wanted level", () => {
    const res = validateEffect({ type: "set_wanted", level: 9 });
    expect(res.valid).toBe(false);
  });
});

describe("Contracts v1 — Events & WebSocket", () => {
  it("validates signed LabEvent", () => {
    const res = validateLabEvent({
      instance_id: "inst-123",
      lab_id: "vc-bank",
      event: "impact.proven",
      timestamp: 1733112000000,
      nonce: "abcdef123456",
      evidence: { account: "VCPD-1986" },
      signature: "a".repeat(64),
    });
    expect(res.valid).toBe(true);
  });

  it("allows only telemetry.position and effect.ack from Bridge", () => {
    expect(
      validateBridgeInbound({
        type: "telemetry.position",
        x: 10,
        y: 20,
        z: 3,
        timestamp: 1733112000000,
      }).valid
    ).toBe(true);

    expect(
      validateBridgeInbound({
        type: "effect.ack",
        effect_id: "eff-1",
        status: "applied",
        timestamp: 1733112000000,
      }).valid
    ).toBe(true);

    // Bridge must NEVER be able to send state or arbitrary commands
    expect(
      validateBridgeInbound({
        type: "set_money",
        amount: 999999,
      }).valid
    ).toBe(false);
  });

  it("validates Core outbound WebSocket messages", () => {
    expect(
      validateCoreOutbound({
        type: "state",
        payload: {
          user_id: "u1",
          xp: 120,
          money: 1500,
          wanted: 0,
          unlocked_zones: ["ocean-beach"],
        },
      }).valid
    ).toBe(true);

    expect(
      validateCoreOutbound({
        type: "effect",
        effect_id: "eff-1",
        payload: { type: "clear_wanted" },
      }).valid
    ).toBe(true);
  });
});

describe("Contracts v1 — Zones", () => {
  it("validates world zones configuration", () => {
    const res = validateZonesConfig({
      zones: [
        {
          id: "downtown-bank",
          name: "Vice City Bank",
          island: "mainland",
          center: { x: -850.2, y: -620.4, z: 11.1 },
          radius: 45,
          grace_seconds: 15,
        },
      ],
    });
    expect(res.valid).toBe(true);
  });
});
