import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { STORY_MESSAGES, messagesForLabCompleted } from "../src/story/messages.js";

const labs = readdirSync(fileURLToPath(new URL("../../../labs", import.meta.url)), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

describe("story feed catalog", () => {
  it("has a beat for every lab and no beat for a lab that does not exist", () => {
    expect(labs.filter((lab) => messagesForLabCompleted(lab).length === 0)).toEqual([]);
    const triggers = STORY_MESSAGES.flatMap((m) => (m.trigger.on === "lab_completed" ? [m.trigger.lab] : []));
    expect(triggers.filter((lab) => !labs.includes(lab))).toEqual([]);
  });

  it("uses unique ids", () => {
    const ids = STORY_MESSAGES.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
