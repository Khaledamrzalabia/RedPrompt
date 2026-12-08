import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { validateLabYamlFile } from "@redprompt/contracts";

export interface NewLabOptions {
  id: string;
  labsDir: string;
  title?: string;
  zone?: string;
  difficulty?: "simple" | "medium" | "high" | "critical" | "ghost";
}

export function scaffoldLab(opts: NewLabOptions): string {
  if (!/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(opts.id)) {
    throw new Error(`Invalid lab id '${opts.id}'. Must match ^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$`);
  }

  const labDir = path.join(opts.labsDir, opts.id);
  if (fs.existsSync(labDir)) {
    throw new Error(`Lab directory already exists: ${labDir}`);
  }

  const title = opts.title ?? opts.id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const zone = opts.zone ?? "ocean-beach";
  const difficulty = opts.difficulty ?? "simple";

  const dirs = ["app", "seed", "content", "tests"];
  for (const d of dirs) {
    fs.mkdirSync(path.join(labDir, d), { recursive: true });
  }

  const manifestYaml = `contract_version: v1
id: ${opts.id}
title: ${title}
zone: ${zone}
difficulty: ${difficulty}
runtime:
  scope: per-player
  services:
    app:
      build: ./app
      port: 8080
      public: true
      host: ${opts.id}
  limits:
    cpu: 0.5
    memory: 256m
    egress: none
keys:
  - id: k1
    kind: flag
    points_tier: ${difficulty}
  - id: k2
    kind: event
    event: impact.proven
    points_tier: ${difficulty}
effects:
  on_complete:
    - type: add_money
      amount: 500
    - type: notify
      message: "${title} compromised!"
      level: success
hints: content/hints.md
brief: content/brief.md
`;

  fs.writeFileSync(path.join(labDir, "lab.yaml"), manifestYaml, "utf8");

  fs.writeFileSync(
    path.join(labDir, "app", "Dockerfile"),
    `FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
USER 1000:1000
EXPOSE 8080
CMD ["node", "server.js"]
`,
    "utf8"
  );

  fs.writeFileSync(
    path.join(labDir, "app", "package.json"),
    JSON.stringify(
      {
        name: `lab-${opts.id}`,
        version: "1.0.0",
        private: true,
        type: "module",
        scripts: { start: "node server.js" },
      },
      null,
      2
    ),
    "utf8"
  );

  fs.writeFileSync(
    path.join(labDir, "app", "server.js"),
    `import http from "node:http";
// In production container, @redprompt/lab-sdk provides flag() and emit()
const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, lab: "${opts.id}" }));
    return;
  }
  res.writeHead(200, { "content-type": "text/html" });
  res.end("<h1>${title}</h1><p>Lab target ready.</p>");
});
server.listen(8080, "0.0.0.0");
`,
    "utf8"
  );

  fs.writeFileSync(
    path.join(labDir, "seed", "seed.json"),
    JSON.stringify({ initialized: true, lab: opts.id }, null, 2),
    "utf8"
  );

  fs.writeFileSync(path.join(labDir, "content", "brief.md"), `# ${title}\n\nTarget brief.\n`, "utf8");
  fs.writeFileSync(path.join(labDir, "content", "hints.md"), `1. Inspect the HTTP responses.\n`, "utf8");
  fs.writeFileSync(path.join(labDir, "content", "solution.md"), `# Solution\n\nDocument exploit steps.\n`, "utf8");
  fs.writeFileSync(
    path.join(labDir, "content", "report-reference.md"),
    `# Report Reference\n\nSeverity & remediation notes.\n`,
    "utf8"
  );

  fs.writeFileSync(
    path.join(labDir, "tests", "lab.test.mjs"),
    `import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const seed = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../seed/seed.json"), "utf8"));
assert.equal(seed.initialized, true);
console.log("OK: ${opts.id} self-check passed");
`,
    "utf8"
  );

  return labDir;
}

export function validateLabDir(labDir: string): { valid: boolean; errors: string[] } {
  const manifestPath = path.join(labDir, "lab.yaml");
  if (!fs.existsSync(manifestPath)) {
    return { valid: false, errors: [`Missing lab.yaml at ${manifestPath}`] };
  }

  const res = validateLabYamlFile(manifestPath);
  const errors = [...res.errors];

  const requiredDirs = ["app", "seed", "content", "tests"];
  for (const d of requiredDirs) {
    if (!fs.existsSync(path.join(labDir, d))) {
      errors.push(`Missing required directory: ${d}/`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function testLabDir(labDir: string): void {
  const testFile = path.join(labDir, "tests", "lab.test.mjs");
  if (!fs.existsSync(testFile)) {
    throw new Error(`Missing test file: ${testFile}`);
  }
  execFileSync(process.execPath, [testFile], { stdio: "inherit" });
}
