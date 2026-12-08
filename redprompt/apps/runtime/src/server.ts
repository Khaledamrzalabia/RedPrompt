import { createRuntimeApp } from "./app.js";
import { CliDockerDriver } from "./docker-driver.js";

async function main() {
  const driver = new CliDockerDriver();
  const { app, orchestrator } = await createRuntimeApp(driver);

  // Instances live in memory: anything left from an earlier run is an orphan.
  const orphans = await orchestrator.cleanupOrphans();
  if (orphans) console.log(`[runtime] Removed ${orphans} orphan lab container(s)`);

  // Pause labs nobody has opened for RP_IDLE_MINUTES (default 30): no CPU, the player's state is kept.
  // Remove labs paused for RP_PAUSED_HOURS (default 6) to free their memory; Core re-provisions on the next open.
  const idleMs = Number(process.env.RP_IDLE_MINUTES ?? 30) * 60_000;
  const pausedMs = Number(process.env.RP_PAUSED_HOURS ?? 6) * 3_600_000;
  setInterval(() => {
    orchestrator
      .reapIdle(idleMs, pausedMs)
      .then((r) => {
        if (r.paused.length) console.log(`[runtime] Paused ${r.paused.length} idle lab(s)`);
        if (r.removed.length) console.log(`[runtime] Removed ${r.removed.length} long-paused lab(s)`);
      })
      .catch((err) => console.error("[runtime] idle reaper failed:", err));
  }, 60_000).unref();
  // Not 5060: it is SIP, on the WHATWG fetch "bad ports" list, so Core's fetch() refuses to call it.
  const port = Number(process.env.PORT ?? 5070);
  const host = process.env.HOST ?? "0.0.0.0";
  await app.listen({ port, host });
  console.log(`[runtime] Listening on http://${host}:${port}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
