// Dev image builder (important-things.md D28). Builds the lab-agent sidecar and the images of the given labs.
//   node infra/dev/build-images.mjs ocean-view-hotel [more-lab-ids...]
// Lab images are tagged redprompt/lab-<lab>-<service>:latest, the name the runtime orchestrator expects
// when a manifest service has `build:` and no `image:`.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
// yaml is a dependency of @redprompt/contracts, not of the workspace root.
const YAML = createRequire(path.join(ROOT, "packages/contracts/package.json"))("yaml");
const docker = (args) => execFileSync("docker", args, { stdio: "inherit" });

// Not fs.cpSync: Node 22's native cpSync exits the process silently on non-ASCII source paths (this repo has one).
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, e.name);
    const to = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(from, to);
    else fs.writeFileSync(to, fs.readFileSync(from));
  }
}

async function buildLabAgent() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "rp-lab-agent-"));
  await esbuild.build({
    entryPoints: [path.join(ROOT, "packages/lab-agent/src/server.ts")],
    bundle: true,
    platform: "node",
    target: "node22",
    format: "esm",
    // dist/ + ../schemas mirrors the package layout the contracts validator resolves its schemas from.
    outfile: path.join(out, "dist/server.mjs"),
    // Point straight at the workspace source: a stale parent node_modules can shadow @redprompt/* (see client/build.mjs).
    alias: { "@redprompt/contracts": path.join(ROOT, "packages/contracts/src/index.ts") },
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
    logLevel: "warning",
  });
  // The contracts validator reads schemas/v1/*.json from disk at runtime (../schemas/v1 from the bundle).
  const schemas = path.join(ROOT, "packages/contracts/schemas");
  if (fs.existsSync(schemas)) copyDir(schemas, path.join(out, "schemas"));
  fs.writeFileSync(
    path.join(out, "Dockerfile"),
    ["FROM node:22-alpine", "WORKDIR /app", "COPY . .", "USER 1000:1000", "EXPOSE 9090", 'CMD ["node", "dist/server.mjs"]', ""].join("\n")
  );
  docker(["build", "-t", "redprompt/lab-agent:v1", out]);
}

function buildLab(labId) {
  const labDir = path.join(ROOT, "labs", labId);
  const manifest = YAML.parse(fs.readFileSync(path.join(labDir, "lab.yaml"), "utf8"));
  for (const [svc, spec] of Object.entries(manifest.runtime.services)) {
    if (spec.image || !spec.build) continue;
    docker(["build", "-t", `redprompt/lab-${manifest.id}-${svc}:latest`, path.resolve(labDir, spec.build)]);
  }
}

await buildLabAgent();
for (const id of process.argv.slice(2)) buildLab(id);
