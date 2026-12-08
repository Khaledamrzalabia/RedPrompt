import { describe, expect, it } from "vitest";
import { isAllowedBotHost, runSandboxedCommand, VictimBot } from "../src/index.js";

describe("P4 Gate — Victim Bot & RCE Sandbox", () => {
  it("enforces origin-lock on VictimBot so it cannot reach Core or external hosts", async () => {
    expect(isAllowedBotHost("http://app:8080/comments", ["app"])).toBe(true);
    expect(isAllowedBotHost("http://app.lvh.me/api/me", ["app"])).toBe(false);
    expect(isAllowedBotHost("https://evil.example/steal", ["app"])).toBe(false);

    const bot = new VictimBot({
      visit: async (opts) => ({
        visitedUrl: opts.targetUrl,
        status: 200,
        blockedRequests: ["https://evil.example/exfil"],
        executedScripts: ["fetch('/exfil?c=' + document.cookie)"],
        outboundRequests: [opts.targetUrl],
      }),
    });

    await expect(
      bot.runVisit({
        targetUrl: "http://app.lvh.me/steal",
        allowedHosts: ["app"],
      })
    ).rejects.toThrow(/Blocked targetUrl/);

    const res = await bot.runVisit({
      targetUrl: "http://app:8080/comments",
      allowedHosts: ["app"],
      cookies: [{ name: "lab_admin", value: "secret", domain: "app" }],
    });
    expect(res.status).toBe(200);
    expect(res.blockedRequests).toContain("https://evil.example/exfil");
  });

  it("strips sensitive env vars and enforces timeout in RCE sandbox", async () => {
    process.env.EVENT_SECRET = "must-not-leak";
    const res = await runSandboxedCommand(
      process.execPath,
      ["-e", "console.log(process.env.EVENT_SECRET || 'CLEAN')"],
      { cwd: process.cwd(), timeoutMs: 2000 }
    );
    expect(res.timedOut).toBe(false);
    expect(res.stdout.trim()).toBe("CLEAN");
    delete process.env.EVENT_SECRET;

    const timeoutRes = await runSandboxedCommand(
      process.execPath,
      ["-e", "setTimeout(() => {}, 5000)"],
      { cwd: process.cwd(), timeoutMs: 150 }
    );
    expect(timeoutRes.timedOut).toBe(true);
  });
});
