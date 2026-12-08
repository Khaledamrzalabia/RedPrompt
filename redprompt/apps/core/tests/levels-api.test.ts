import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { LabManifest } from "@redprompt/contracts";
import { createCoreApp, MemoryCoreStore } from "../src/index.js";
import { briefIntro } from "../src/modules/catalog.js";

function lab(id: string, title: string, after?: string[]): LabManifest {
  return {
    id,
    title,
    zone: "z",
    difficulty: "simple",
    ...(after ? { unlock: { after } } : {}),
    runtime: {
      scope: "per-player",
      services: { app: { build: "./app", port: 8080, public: true } },
      limits: { cpu: 0.5, memory: "256m", egress: "none" },
    },
    keys: [
      { id: "k1", kind: "flag", title: "Find the leak" },
      { id: "k2", kind: "event", event: "impact.proven", title: "Prove it" },
    ],
    hints: [{ cost: 20, text: "a" }, { text: "b" }],
  } as LabManifest;
}

describe("Levels API for the laptop", () => {
  it("cuts the walkthrough out of a brief", () => {
    expect(briefIntro("# Title\n\nStory setup.\n\n## Steps\n1. spoiler")).toBe("# Title\n\nStory setup.");
    expect(briefIntro("Only a setup.")).toBe("Only a setup.");
  });

  it("orders labs along the unlock chain and explains keys, locks and hints", async () => {
    const store = new MemoryCoreStore();
    const ctx = await createCoreApp({ store, cookieSecure: false });
    // Registered out of order on purpose: C needs B, B needs A.
    await ctx.catalog.registerManifest(lab("c-lab", "Alpha C", ["b-lab"]));
    await ctx.catalog.registerManifest(lab("b-lab", "Beta B", ["a-lab"]));
    await ctx.catalog.registerManifest(lab("a-lab", "Zulu A"));

    const reg = await ctx.app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { username: "t", email: "t@example.test", password: "StrongPass123!" },
    });
    const cookie = String(reg.headers["set-cookie"]).split(";")[0];
    const res = await ctx.app.inject({ method: "GET", url: "/api/levels", headers: { cookie } });
    const levels = res.json().levels as Array<Record<string, any>>;

    expect(levels.map((l) => l.id)).toEqual(["a-lab", "b-lab", "c-lab"]);
    expect(levels[1].status).toBe("locked");
    expect(levels[1].requires).toEqual([{ id: "a-lab", title: "Zulu A" }]);
    expect(levels[0].keys).toEqual([
      { id: "k1", kind: "flag", title: "Find the leak", found: false },
      { id: "k2", kind: "event", title: "Prove it", found: false },
    ]);
    expect(levels[0].hint_costs).toEqual([20, 25]);
    await ctx.app.close();
  });

  it("serves only the story part of a lab brief", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rp-labs-"));
    const labDir = path.join(dir, "demo-lab");
    fs.mkdirSync(path.join(labDir, "content"), { recursive: true });
    fs.writeFileSync(
      path.join(labDir, "lab.yaml"),
      [
        "contract_version: v1",
        "id: demo-lab",
        "title: Demo Lab",
        "zone: demo-zone",
        "difficulty: simple",
        "runtime:",
        "  scope: per-player",
        "  services:",
        "    app: { build: ./app, port: 8080, public: true }",
        "  limits: { cpu: 0.5, memory: 256m, egress: none }",
        "keys:",
        "  - { id: k1, kind: flag }",
        "brief: content/brief.md",
        "",
      ].join("\n")
    );
    fs.writeFileSync(path.join(labDir, "content/brief.md"), "# Demo\n\nSetup.\n\n## Solution\nsecret");
    const ctx = await createCoreApp({ store: new MemoryCoreStore(), cookieSecure: false });
    const { loaded, errors } = await ctx.catalog.loadFromDirectory(dir);
    expect(errors).toEqual([]);
    expect(loaded).toEqual(["demo-lab"]);
    expect(ctx.catalog.getBrief("demo-lab")).toBe("# Demo\n\nSetup.");
    await ctx.app.close();
  });
});
