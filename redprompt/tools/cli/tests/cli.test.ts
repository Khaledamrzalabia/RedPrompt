import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scaffoldLab, testLabDir, validateLabDir } from "../src/index.js";

describe("P6 Gate — cybercity CLI & Lab Template", () => {
  const tempRoots: string[] = [];

  afterEach(() => {
    for (const dir of tempRoots) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    tempRoots.length = 0;
  });

  it("scaffolds a new lab from template, passes validate, and passes lab self-test", () => {
    const tmpLabs = fs.mkdtempSync(path.join(os.tmpdir(), "rp-cli-"));
    tempRoots.push(tmpLabs);

    const labDir = scaffoldLab({
      id: "ocean-hotel",
      labsDir: tmpLabs,
      title: "Ocean View Hotel",
      zone: "ocean-beach",
      difficulty: "simple",
    });

    expect(fs.existsSync(path.join(labDir, "lab.yaml"))).toBe(true);
    expect(fs.existsSync(path.join(labDir, "app", "Dockerfile"))).toBe(true);
    expect(fs.existsSync(path.join(labDir, "seed", "seed.json"))).toBe(true);
    expect(fs.existsSync(path.join(labDir, "content", "brief.md"))).toBe(true);

    const val = validateLabDir(labDir);
    expect(val.errors).toEqual([]);
    expect(val.valid).toBe(true);

    expect(() => testLabDir(labDir)).not.toThrow();
  });
});
