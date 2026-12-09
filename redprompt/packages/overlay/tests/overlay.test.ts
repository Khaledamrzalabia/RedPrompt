// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import type { LabManifest } from "@redprompt/contracts";
import { createCoreApp, MemoryCoreStore, type CoreAppContext } from "../../../apps/core/src/index.js";
import { CoreApiClient, RedPromptLaptopElement, registerOverlayElement } from "../src/index.js";

const TEST_LAB: LabManifest = {
  id: "vc-bank",
  title: "Vice City Bank",
  zone: "downtown-bank",
  difficulty: "medium",
  runtime: {
    scope: "per-player",
    services: { app: { build: "./app", port: 8080, public: true, host: "bank" } },
    limits: { cpu: 0.5, memory: "256m", egress: "none" },
  },
  keys: [
    { id: "k1", kind: "flag", points_tier: "medium" },
    { id: "k2", kind: "event", event: "impact.proven", points_tier: "medium" },
  ],
};

describe("P5 Gate — Overlay Laptop Web Component + Core API", () => {
  let ctx: CoreAppContext | null = null;

  afterEach(async () => {
    document.body.innerHTML = "";
    if (ctx) {
      await ctx.app.close();
      ctx = null;
    }
  });

  it("toggles on P, lists levels, launches lab in isolated iframe, and submits key", async () => {
    const store = new MemoryCoreStore();
    ctx = await createCoreApp({ store, cookieSecure: false });
    await ctx.catalog.registerManifest(TEST_LAB);
    const address = await ctx.app.listen({ port: 0, host: "127.0.0.1" });

    // Cookie-jar fetch wrapper backed by Fastify inject (same-origin)
    let sessionCookie = "";
    const jarFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const pathOnly = url.replace(address, "");
      const headers: Record<string, string> = {};
      if (init?.headers) {
        new Headers(init.headers).forEach((v, k) => {
          headers[k] = v;
        });
      }
      if (sessionCookie) headers["cookie"] = sessionCookie;
      const res = await ctx!.app.inject({
        method: (init?.method ?? "GET") as "GET" | "POST",
        url: pathOnly,
        headers,
        payload: init?.body ? String(init.body) : undefined,
      });
      const sc = res.headers["set-cookie"];
      if (sc) {
        const first = Array.isArray(sc) ? sc[0] : sc;
        sessionCookie = first.split(";")[0];
      }
      return new Response(res.body, {
        status: res.statusCode,
        headers: res.headers as Record<string, string>,
      });
    };

    const api = new CoreApiClient(address, jarFetch);
    await api.register("tommy", "tommy@vc.local", "StrongPass123!");

    registerOverlayElement();
    const laptop = document.createElement("redprompt-laptop") as RedPromptLaptopElement;
    document.body.appendChild(laptop);
    laptop.configure({ api, labProtocol: "http" });

    // 1. Toggle with P key
    expect(laptop.isOpen()).toBe(false);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "p" }));
    expect(laptop.isOpen()).toBe(true);

    // 2. Load levels and render Missions tab
    await laptop.refreshLevels();
    const shadow = laptop.shadowRoot!;
    expect(shadow.querySelector('[data-lab-id="vc-bank"]')).not.toBeNull();

    // 3. Launch lab -> switches to Lab Browser tab with isolated subdomain iframe
    const started = await laptop.launchLab("vc-bank");
    expect(started?.host).toMatch(/^vc-bank-.*\.lvh\.me$/);
    const iframe = shadow.querySelector('[data-testid="lab-iframe"]') as HTMLIFrameElement | null;
    expect(iframe).not.toBeNull();
    expect(iframe?.src).toContain(started!.host);

    // 3b. Re-rendering (e.g. a state update) keeps the same iframe node, so the lab page is not reloaded.
    laptop.notify("something happened");
    expect(shadow.querySelector('[data-testid="lab-iframe"]')).toBe(iframe);

    // 3c. Address bar navigates the lab iframe to a typed path.
    laptop.navigateLab("/robots.txt");
    const navFrame = shadow.querySelector('[data-testid="lab-iframe"]') as HTMLIFrameElement;
    expect(navFrame.src).toContain(`${started!.host}/robots.txt`);

    // 3d. Keys tab lists the lab's keys: a flag key gets an input, an event key explains it has no flag.
    await laptop.refreshLevels();
    laptop.open("keys");
    expect(shadow.querySelector('form[data-key-form="k1"]')).not.toBeNull();
    expect(shadow.querySelector('form[data-key-form="k2"]')).toBeNull();
    expect(shadow.textContent).toContain("No flag to type");

    // 4. Submit invalid flag -> Core rejects and status bar updates
    const rejected = await laptop.submitFlag("vc-bank", "k1", "RP{wrong}");
    expect(rejected).toBe(false);
    expect(shadow.querySelector('[data-testid="status-bar"]')?.textContent).toContain("Invalid flag");

    // 5. Update HUD state & Inbox
    laptop.setPlayerState({
      user_id: "u1",
      xp: 100,
      rank: "Street Thug",
      money: 1500,
      wanted: 2,
      unlocked_zones: ["ocean-beach"],
    });
    laptop.setInbox([
      {
        id: "m1",
        from: "security@vc-bank.local",
        to: ["tommy@vc.local"],
        subject: "Password Reset",
        body: "Use token 1234",
        createdAt: new Date().toISOString(),
      },
    ]);
    expect(shadow.querySelector('[data-testid="hud-money"]')?.textContent).toBe("$1,500");
    expect(shadow.querySelector('[data-testid="hud-wanted"]')?.textContent).toBe("★★");
  });

  it("delivers the opening story feed from Core and renders it in the Signal tab", async () => {
    const store = new MemoryCoreStore();
    ctx = await createCoreApp({ store, cookieSecure: false });
    const address = await ctx.app.listen({ port: 0, host: "127.0.0.1" });

    let sessionCookie = "";
    const jarFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const pathOnly = url.replace(address, "");
      const headers: Record<string, string> = {};
      if (init?.headers) new Headers(init.headers).forEach((v, k) => (headers[k] = v));
      if (sessionCookie) headers["cookie"] = sessionCookie;
      const res = await ctx!.app.inject({
        method: (init?.method ?? "GET") as "GET" | "POST",
        url: pathOnly,
        headers,
        payload: init?.body ? String(init.body) : undefined,
      });
      const sc = res.headers["set-cookie"];
      if (sc) sessionCookie = (Array.isArray(sc) ? sc[0] : sc).split(";")[0];
      return new Response(res.body, { status: res.statusCode, headers: res.headers as Record<string, string> });
    };

    const api = new CoreApiClient(address, jarFetch);
    // Registering delivers the opening (Chapter 0) messages into the player's inbox.
    await api.register("nina", "nina@vc.local", "StrongPass123!");

    registerOverlayElement();
    const laptop = document.createElement("redprompt-laptop") as RedPromptLaptopElement;
    document.body.appendChild(laptop);
    laptop.configure({ api, labProtocol: "http" });

    // Pull the delivered feed and show it.
    await laptop.refreshInbox();
    laptop.open("inbox");
    const shadow = laptop.shadowRoot!;

    // The opening messages are present, including Whistler's — rendered as an incoming signal.
    expect(shadow.textContent).toContain("Whistler");
    expect(shadow.textContent).toContain("الخيط الأول");
    expect(shadow.textContent).toContain("INCOMING SIGNAL");
    expect(shadow.querySelector(".chapter-head")?.textContent).toContain("PROLOGUE");

    // Two unread opening messages -> the Signal tab shows an unread pip and the HUD a badge.
    expect(shadow.querySelector(".tab-btn .pip")?.textContent).toBe("2");
    expect(shadow.querySelector(".hud-pill .badge")).not.toBeNull();
  });

});
