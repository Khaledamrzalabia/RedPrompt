import fs from "node:fs";
import YAML from "yaml";
import { validateZonesConfig, type ZoneSpec } from "@redprompt/contracts";
import type { CoreEventBus } from "../events/bus.js";
import type { CoreStore } from "../store/types.js";

export class WorldModule {
  private zones: ZoneSpec[] = [];

  constructor(private readonly store: CoreStore, private readonly bus: CoreEventBus) {}

  loadZonesFile(zonesPath: string): void {
    if (!fs.existsSync(zonesPath)) return;
    const raw = YAML.parse(fs.readFileSync(zonesPath, "utf8"));
    const res = validateZonesConfig(raw);
    if (!res.valid || !res.data) {
      throw new Error(`Invalid zones.yaml: ${res.errors.join("; ")}`);
    }
    this.zones = res.data.zones;
  }

  setZones(zones: ZoneSpec[]): void {
    this.zones = zones;
  }

  getZones(): ZoneSpec[] {
    return this.zones;
  }

  async updatePosition(userId: string, pos: { x: number; y: number; z: number; timestamp: number }): Promise<string | null> {
    await this.store.updatePlayerState(userId, {
      last_position: { x: pos.x, y: pos.y, z: pos.z, at: pos.timestamp },
    });

    const activeZone = this.findZoneAt(pos.x, pos.y, pos.z);
    if (activeZone) {
      await this.bus.emit("zone.entered", { userId, zoneId: activeZone.id });
      return activeZone.id;
    }
    return null;
  }

  findZoneAt(x: number, y: number, z: number): ZoneSpec | null {
    for (const zone of this.zones) {
      const dx = x - zone.center.x;
      const dy = y - zone.center.y;
      const dz = z - zone.center.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist <= zone.radius) {
        return zone;
      }
    }
    return null;
  }
}
