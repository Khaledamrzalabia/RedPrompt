#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { scaffoldLab, testLabDir, validateLabDir } from "./commands.js";

const args = process.argv.slice(2);
const rootDir = process.env.REDPROMPT_ROOT ?? process.cwd();
const labsDir = path.join(rootDir, "labs");

async function main() {
  const [cmd, sub, target, ...rest] = args;

  if (cmd === "up") {
    const composeFile = path.join(rootDir, "infra", "compose.yaml");
    execFileSync("docker", ["compose", "-f", composeFile, "up", "--build", "-d"], { stdio: "inherit" });
    return;
  }

  if (cmd === "logs") {
    const composeFile = path.join(rootDir, "infra", "compose.yaml");
    const svcArgs = sub ? [sub] : [];
    execFileSync("docker", ["compose", "-f", composeFile, "logs", "-f", ...svcArgs], { stdio: "inherit" });
    return;
  }

  if (cmd === "lab") {
    if (sub === "new" && target) {
      const dir = scaffoldLab({ id: target, labsDir });
      console.log(`Created lab template at ${dir}`);
      return;
    }

    if (sub === "validate" && target) {
      const res = validateLabDir(path.join(labsDir, target));
      if (!res.valid) {
        console.error(`INVALID lab '${target}':`);
        for (const e of res.errors) console.error(`  - ${e}`);
        process.exit(1);
      }
      console.log(`VALID lab '${target}'`);
      return;
    }

    if (sub === "test" && target) {
      testLabDir(path.join(labsDir, target));
      return;
    }

    if (sub === "reset" && target) {
      const runtimeUrl = process.env.RUNTIME_URL ?? "http://localhost:5070";
      const instanceArg = rest.find((r) => r.startsWith("--instance="))?.split("=")[1] ?? target;
      const res = await fetch(`${runtimeUrl}/runtime/reset/${encodeURIComponent(instanceArg)}`, {
        method: "POST",
      });
      if (!res.ok) {
        console.error(`Reset failed: HTTP ${res.status}`);
        process.exit(1);
      }
      console.log(`Reset requested for ${instanceArg}`);
      return;
    }
  }

  console.error(
    "Usage:\n  cybercity up\n  cybercity logs [service]\n  cybercity lab new <id>\n  cybercity lab validate <id>\n  cybercity lab test <id>\n  cybercity lab reset <id> --instance=<id>"
  );
  process.exit(2);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
