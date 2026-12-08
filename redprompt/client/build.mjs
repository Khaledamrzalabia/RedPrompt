import esbuild from "esbuild";
import { readFileSync } from "node:fs";
import { basename, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const schemaDir = resolve(here, "../packages/contracts/schemas/v1");
const schemaFiles = ["effects.schema.json", "lab.schema.json", "events.schema.json", "zones.schema.json"];
const schemas = Object.fromEntries(
  schemaFiles.map((f) => [f, readFileSync(resolve(schemaDir, f), "utf8")])
);

/** Shim node:fs/path/url for the browser; fs.readFileSync resolves inlined schema text by basename. */
const nodeShim = {
  name: "node-shim",
  setup(build) {
    build.onResolve({ filter: /^node:(fs|path|url)$/ }, (args) => ({
      path: args.path.replace("node:", ""),
      namespace: "node-shim",
    }));
    build.onLoad({ filter: /.*/, namespace: "node-shim" }, (args) => {
      if (args.path === "fs") {
        return {
          contents: `
            const SCHEMAS = ${JSON.stringify(schemas)};
            export function readFileSync(p){
              const b = String(p).split(/[\\\\/]/).pop();
              if (SCHEMAS[b] !== undefined) return SCHEMAS[b];
              throw new Error("browser fs shim: unknown file " + p);
            }
            export default { readFileSync };
          `,
          loader: "js",
        };
      }
      if (args.path === "path") {
        return {
          contents: `
            const join = (...a) => a.join("/");
            const resolve = (...a) => a.join("/");
            const dirname = (p) => String(p).replace(/[\\\\/][^\\\\/]*$/, "");
            export { join, resolve, dirname };
            export default { join, resolve, dirname };
          `,
          loader: "js",
        };
      }
      // url
      return {
        contents: `
          export const fileURLToPath = (u) => String(u);
          export default { fileURLToPath };
        `,
        loader: "js",
      };
    });
  },
};

/**
 * Resolve @redprompt/* from this workspace. Without it, Node resolution walks up to the
 * stale copy in the parent folder's node_modules and bundles old bridge/overlay code.
 */
const overlayDir = resolve(here, "../packages/overlay");
const workspacePackages = {
  name: "workspace-packages",
  setup(build) {
    build.onResolve({ filter: /^@redprompt\/overlay$/ }, () => ({ path: resolve(overlayDir, "dist/index.js") }));
    build.onResolve({ filter: /^@redprompt\/(bridge|contracts)(\/.*)?$/ }, async (args) => {
      if (args.pluginData?.workspace) return undefined;
      const res = await build.resolve(args.path, {
        kind: args.kind,
        resolveDir: overlayDir,
        pluginData: { workspace: true },
      });
      return res.errors.length ? { errors: res.errors } : { path: res.path };
    });
  },
};

import { copyFileSync, existsSync, mkdirSync } from "node:fs";

await esbuild.build({
  entryPoints: [resolve(here, "redprompt-client.ts")],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2020",
  legalComments: "none",
  loader: { ".json": "json" },
  plugins: [workspacePackages, nodeShim],
  outfile: resolve(here, "redprompt-client.js"),
  logLevel: "info",
});

// Deploy the bundle to the live game's static dir (served at /redprompt-client.js).
const gamePublic = resolve(here, "../../game/public");
if (existsSync(gamePublic)) {
  copyFileSync(resolve(here, "redprompt-client.js"), resolve(gamePublic, "redprompt-client.js"));
  console.log("deployed -> game/public/redprompt-client.js");

  // World-template saves (D56): installWorldSave() fetches these by name at game/public/saves/<name>.b.
  const savesSrc = resolve(here, "../tools/save-kit/templates");
  const savesOut = resolve(gamePublic, "saves");
  if (existsSync(savesSrc)) {
    mkdirSync(savesOut, { recursive: true });
    for (const name of ["world_unlocked.b", "world_locked.b"]) {
      const src = resolve(savesSrc, name);
      if (existsSync(src)) copyFileSync(src, resolve(savesOut, name));
    }
    console.log("deployed -> game/public/saves/");
  }
}
