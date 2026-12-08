import { createLabAgentApp } from "./index.js";

async function main() {
  const instanceId = process.env.INSTANCE_ID;
  const labId = process.env.LAB_ID;
  const eventSecret = process.env.EVENT_SECRET;
  const coreEventsUrl = process.env.CORE_EVENTS_URL ?? "http://core:5050/internal/lab-events";

  if (!instanceId || !labId || !eventSecret) {
    throw new Error("INSTANCE_ID, LAB_ID, and EVENT_SECRET must be set");
  }

  const app = createLabAgentApp({ instanceId, labId, eventSecret, coreEventsUrl });
  const port = Number(process.env.PORT ?? 9090);
  await app.listen({ port, host: "0.0.0.0" });
  console.log(`[lab-agent] Listening on :${port} for instance=${instanceId}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
