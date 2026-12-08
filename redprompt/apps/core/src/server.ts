import path from "node:path";
import { Pool } from "pg";
import { createCoreApp } from "./app.js";
import { HttpRuntimeClient } from "./modules/runtime-client.js";
import { MemoryCoreStore } from "./store/memory-store.js";
import { PgCoreStore } from "./store/pg-store.js";
import type { CoreStore } from "./store/types.js";

async function main() {
  let store: CoreStore;
  if (process.env.DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const pgStore = new PgCoreStore(pool);
    await pgStore.migrate();
    store = pgStore;
    console.log("[core] Connected to PostgreSQL and ran migrations.");
  } else {
    store = new MemoryCoreStore();
    console.log("[core] DATABASE_URL not set; running with in-memory store.");
  }

  // RUNTIME_URL turns on real lab containers (e.g. http://localhost:5070 in dev, http://runtime:5070 in compose).
  const runtimeUrl = process.env.RUNTIME_URL;
  const runtime = runtimeUrl ? new HttpRuntimeClient(runtimeUrl) : undefined;
  console.log(runtime ? `[core] Lab runtime: ${runtimeUrl}` : "[core] RUNTIME_URL not set; labs start as records only.");
  const ctx = await createCoreApp({ store, runtime, coreEventsUrl: process.env.CORE_EVENTS_URL });

  const labsDir = path.resolve(process.cwd(), "../../labs");
  const { loaded, errors } = await ctx.catalog.loadFromDirectory(labsDir);
  if (loaded.length > 0) {
    console.log(`[core] Loaded labs: ${loaded.join(", ")}`);
  }
  if (errors.length > 0) {
    console.warn("[core] Lab manifest errors:", errors);
  }

  const zonesPath = path.resolve(process.cwd(), "../../world/zones.yaml");
  ctx.world.loadZonesFile(zonesPath);

  const port = Number(process.env.PORT ?? 5050);
  const host = process.env.HOST ?? "0.0.0.0";
  await ctx.app.listen({ port, host });
  console.log(`[core] Listening on http://${host}:${port}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
