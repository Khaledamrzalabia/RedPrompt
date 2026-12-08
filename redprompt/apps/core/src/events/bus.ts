import { EventEmitter } from "node:events";
import type { Effect, LabEvent } from "@redprompt/contracts";

export interface CoreEventMap {
  "user.registered": { userId: string; username: string };
  "user.logged_in": { userId: string };
  "lab.started": { userId: string; labId: string; instanceId: string };
  "key.accepted": {
    userId: string;
    labId: string;
    labKeyId: string;
    keyId: string;
    points: number;
    source: "flag" | "event";
    instanceId: string | null;
    evidence: Record<string, unknown>;
  };
  "lab.completed": { userId: string; labId: string };
  "effect.queued": { userId: string; effectId: string; effect: Effect };
  "state.changed": { userId: string };
  "zone.entered": { userId: string; zoneId: string };
  "lab.event": { event: LabEvent; userId: string };
}

export class CoreEventBus {
  private emitter = new EventEmitter();

  on<K extends keyof CoreEventMap>(event: K, listener: (payload: CoreEventMap[K]) => void | Promise<void>): void {
    this.emitter.on(event, listener);
  }

  async emit<K extends keyof CoreEventMap>(event: K, payload: CoreEventMap[K]): Promise<void> {
    const listeners = this.emitter.rawListeners(event) as Array<(p: CoreEventMap[K]) => void | Promise<void>>;
    for (const fn of listeners) {
      await fn(payload);
    }
  }
}
