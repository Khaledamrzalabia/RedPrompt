import {
  validateBridgeInbound,
  validateCoreOutbound,
  type BridgeInboundMessage,
  type CoreOutboundMessage,
} from "@redprompt/contracts";
import type { AddressBook } from "./addresses.js";
import { applyEffect, type BridgeHooks } from "./handlers.js";
import type { CheatAdapter, MemoryAdapter } from "./memory.js";

export interface BridgeTransport {
  send(message: BridgeInboundMessage): void;
}

export interface GameBridgeOptions {
  memory: MemoryAdapter;
  cheats: CheatAdapter;
  addresses: AddressBook;
  transport: BridgeTransport;
  hooks?: BridgeHooks;
}

export class GameBridge {
  private officialMoney = 0;
  private telemetryTimer: ReturnType<typeof setInterval> | null = null;
  private reconcileTimer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly opts: GameBridgeOptions) {}

  getOfficialMoney(): number {
    return this.officialMoney;
  }

  readPosition(): { x: number; y: number; z: number } | null {
    if (!this.opts.memory.isReady()) return null;
    const pedPtr = this.opts.memory.readI32(this.opts.addresses.pedPtrAddr);
    if (pedPtr <= 0) return null;

    return {
      x: this.opts.memory.readF32(pedPtr + this.opts.addresses.posOffsets.x),
      y: this.opts.memory.readF32(pedPtr + this.opts.addresses.posOffsets.y),
      z: this.opts.memory.readF32(pedPtr + this.opts.addresses.posOffsets.z),
    };
  }

  sendPositionTelemetry(): boolean {
    const pos = this.readPosition();
    if (!pos) return false;

    const msg: BridgeInboundMessage = {
      type: "telemetry.position",
      x: pos.x,
      y: pos.y,
      z: pos.z,
      timestamp: Date.now(),
    };
    if (!validateBridgeInbound(msg).valid) return false;

    this.opts.transport.send(msg);
    return true;
  }

  /**
   * One-way reconciliation (DB -> RAM): if RAM money diverges from Core's authoritative
   * officialMoney, overwrite RAM with officialMoney.
   */
  reconcileMoney(): boolean {
    if (!this.opts.memory.isReady()) return false;
    const currentRam = this.opts.memory.readI32(this.opts.addresses.moneyAddr);
    if (currentRam !== this.officialMoney) {
      this.opts.memory.writeI32(this.opts.addresses.moneyAddr, this.officialMoney);
      return true;
    }
    return false;
  }

  async handleServerMessage(raw: unknown): Promise<void> {
    const check = validateCoreOutbound(raw);
    if (!check.valid || !check.data) return;

    const msg: CoreOutboundMessage = check.data;
    if (msg.type === "state") {
      this.officialMoney = msg.payload.money;
      this.reconcileMoney();
      return;
    }

    if (msg.type === "notify") {
      this.opts.hooks?.onNotify?.(msg.message, msg.level ?? "info");
      return;
    }

    if (msg.type === "effect") {
      try {
        await applyEffect(msg.payload, {
          memory: this.opts.memory,
          cheats: this.opts.cheats,
          addresses: this.opts.addresses,
          hooks: {
            ...this.opts.hooks,
            onMoneyUpdated: (m) => {
              this.officialMoney = m;
              this.opts.hooks?.onMoneyUpdated?.(m);
            },
          },
          getOfficialMoney: () => this.officialMoney,
        });
        this.opts.transport.send({
          type: "effect.ack",
          effect_id: msg.effect_id,
          status: "applied",
          timestamp: Date.now(),
        });
      } catch (err) {
        this.opts.transport.send({
          type: "effect.ack",
          effect_id: msg.effect_id,
          status: "failed",
          error: err instanceof Error ? err.message : String(err),
          timestamp: Date.now(),
        });
      }
    }
  }

  startLoops(telemetryMs = 1000, reconcileMs = 2000): void {
    this.stopLoops();
    this.telemetryTimer = setInterval(() => this.sendPositionTelemetry(), telemetryMs);
    this.reconcileTimer = setInterval(() => this.reconcileMoney(), reconcileMs);
  }

  stopLoops(): void {
    if (this.telemetryTimer) clearInterval(this.telemetryTimer);
    if (this.reconcileTimer) clearInterval(this.reconcileTimer);
    this.telemetryTimer = null;
    this.reconcileTimer = null;
  }
}
