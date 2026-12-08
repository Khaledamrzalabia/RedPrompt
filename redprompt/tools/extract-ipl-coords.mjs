#!/usr/bin/env node
/**
 * Extract building placements from GTA Vice City IPL map files
 * to calibrate physical lab coordinates (M01-M25) and zones.yaml.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const mapsDir = resolve(here, "../../assets-dos/vc-assets/local/data/maps");

function walkIpl(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walkIpl(full));
    } else if (entry.endsWith(".ipl") && entry !== "cull.ipl" && entry !== "paths.ipl") {
      files.push(full);
    }
  }
  return files;
}

const instances = [];
for (const file of walkIpl(mapsDir)) {
  const rel = file.replace(mapsDir, "").replace(/^[\\/]/, "");
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  let inInst = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line === "inst") { inInst = true; continue; }
    if (line === "end") { inInst = false; continue; }
    if (!inInst) continue;
    const parts = line.split(",").map((s) => s.trim());
    if (parts.length < 6) continue;
    const id = Number(parts[0]);
    const name = parts[1];
    const interior = Number(parts[2]);
    const x = Number(parts[3]);
    const y = Number(parts[4]);
    const z = Number(parts[5]);
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
      instances.push({ file: rel, id, name, interior, x, y, z });
    }
  }
}

console.log(`Parsed ${instances.length} IPL instances from ${mapsDir}`);

const queries = [
  { label: "M01 ocean-view-hotel", re: /ocean|hotel|htl_/i, area: "beach" },
  { label: "M02 beach-scooter-rental", re: /scooter|faggio|rental|bch|beach/i, area: "beach" },
  { label: "M03 washington-beach-store", re: /wash|store|shop|ammu|tool/i, area: "wash" },
  { label: "M04 lifeguard-hq", re: /lifeg|lguard|tower|beach/i, area: "beach" },
  { label: "M05 pole-position", re: /pole|strip|club/i, area: "stripclb|oceandrv" },
  { label: "M06 vice-tourism", re: /tour|info|hotel|nbeach/i, area: "nbeach|oceandn" },
  { label: "M07 beach-camera-archive", re: /cam|photo|booth|nbeach/i, area: "nbeach|oceandn" },
  { label: "M08 pizza-stack", re: /pizza/i, area: "all" },
  { label: "M09 vice-surf", re: /surf|shop|mall|nbeach/i, area: "nbeach|mall" },
  { label: "M10 beach-blog", re: /cafe|bar|diner|nbeach/i, area: "nbeach|oceandn" },
  { label: "M11 ai-gatekeeper", re: /gate|toll|bridge|security/i, area: "bridge|starisl" },
  { label: "M12 starfish-gate", re: /star|gate|bridge/i, area: "bridge|starisl" },
  { label: "M13 vcpd-records", re: /cop|police|vcpd/i, area: "all" },
  { label: "M14 malibu-sso", re: /malibu|club/i, area: "club|nbeach" },
  { label: "M15 kaufman-cabs", re: /kauf|cab|taxi/i, area: "all" },
  { label: "M16 vcpr-radio", re: /vcpr|radio|studio|downtown/i, area: "downtown" },
  { label: "M17 interglobal-pipeline", re: /studio|film|inter|prawn|cisland/i, area: "cisland" },
  { label: "M18 vcpd-dispatch", re: /cop|police|vcpd|dispatch/i, area: "all" },
  { label: "M19 ai-bank-assistant", re: /bank|corrupt/i, area: "bank|littleha" },
  { label: "M20 cherry-popper-freight", re: /cherry|ice|cream/i, area: "all" },
  { label: "M21 boatyard-logistics", re: /boat|dock|pier/i, area: "docks|haiti" },
  { label: "M22 customs-clearance", re: /dock|custom|cargo|ship|crane|ware/i, area: "docks" },
  { label: "M23 print-works", re: /print/i, area: "all" },
  { label: "M24 sunshine-autos-auction", re: /sunshine|auto|showroom|car/i, area: "airport|littleha" },
  { label: "M25 core-memory", re: /core|tower|office|downtown|sky/i, area: "downtown|downtows" },
];

for (const q of queries) {
  const hits = instances.filter((i) => {
    if (i.interior !== 0) return false;
    if (i.name.startsWith("LOD")) return false;
    if (!q.re.test(i.name)) return false;
    if (q.area !== "all" && !new RegExp(q.area, "i").test(i.file)) return false;
    return true;
  });
  console.log(`\n=== ${q.label} (${hits.length} hits) ===`);
  for (const h of hits.slice(0, 12)) {
    console.log(`  [${h.file}] ${h.name} -> { x: ${h.x.toFixed(1)}, y: ${h.y.toFixed(1)}, z: ${h.z.toFixed(1)} }`);
  }
}
