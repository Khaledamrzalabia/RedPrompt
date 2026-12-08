import fs from "node:fs";
import path from "node:path";
import { validateLabYamlFile, type Difficulty, type LabManifest } from "@redprompt/contracts";
import type { CoreStore, LabKeyRecord } from "../store/types.js";

const TIER_POINTS: Record<Difficulty, number> = {
  simple: 50,
  medium: 100,
  high: 200,
  critical: 350,
  ghost: 500,
};

/**
 * Player-facing part of a brief: everything before the first "## " heading. The current briefs continue
 * with a step-by-step walkthrough (spoilers), which must not reach the laptop. The rewritten briefs in
 * docs/10-BRIEFS-DRAFT.md are short story setups and pass through whole.
 */
export function briefIntro(markdown: string): string {
  const cut = markdown.search(/^## /m);
  return (cut === -1 ? markdown : markdown.slice(0, cut)).trim();
}

export class CatalogModule {
  /** lab id -> player-facing brief text (loaded from the manifest's `brief:` file). */
  private readonly briefs = new Map<string, string>();

  constructor(private readonly store: CoreStore) {}

  getBrief(labId: string): string | null {
    return this.briefs.get(labId) ?? null;
  }

  async loadFromDirectory(labsDir: string): Promise<{ loaded: string[]; errors: Array<{ dir: string; errors: string[] }> }> {
    const loaded: string[] = [];
    const errors: Array<{ dir: string; errors: string[] }> = [];

    if (!fs.existsSync(labsDir)) {
      return { loaded, errors };
    }

    const entries = fs.readdirSync(labsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const manifestPath = path.join(labsDir, entry.name, "lab.yaml");
      if (!fs.existsSync(manifestPath)) continue;

      const res = validateLabYamlFile(manifestPath);
      if (!res.valid || !res.data) {
        errors.push({ dir: entry.name, errors: res.errors });
        continue;
      }

      await this.registerManifest(res.data);
      if (res.data.brief) {
        const briefPath = path.resolve(labsDir, entry.name, res.data.brief);
        if (briefPath.startsWith(path.resolve(labsDir, entry.name) + path.sep) && fs.existsSync(briefPath)) {
          this.briefs.set(res.data.id, briefIntro(fs.readFileSync(briefPath, "utf8")));
        }
      }
      loaded.push(res.data.id);
    }

    return { loaded, errors };
  }

  async registerManifest(manifest: LabManifest): Promise<void> {
    const keys: LabKeyRecord[] = manifest.keys.map((k) => ({
      id: `${manifest.id}:${k.id}`,
      lab_id: manifest.id,
      key_id: k.id,
      kind: k.kind,
      points: k.points ?? TIER_POINTS[k.points_tier ?? manifest.difficulty],
    }));

    await this.store.upsertLab(
      {
        id: manifest.id,
        version: manifest.contract_version ?? "v1",
        zone: manifest.zone,
        difficulty: manifest.difficulty,
        manifest_json: manifest,
        enabled: true,
      },
      keys
    );
  }
}
