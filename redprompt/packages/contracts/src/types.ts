export type Difficulty = "simple" | "medium" | "high" | "critical" | "ghost";
export type Island = "beach" | "starfish" | "mainland" | "secret";

export type Effect =
  | { type: "set_money"; amount: number }
  | { type: "add_money"; amount: number }
  | { type: "set_wanted"; level: number }
  | { type: "clear_wanted" }
  | { type: "give_weapon"; weapon: string; ammo?: number }
  | { type: "spawn_vehicle"; model: string; near_player?: boolean }
  | { type: "set_health"; value: number }
  | { type: "teleport"; x: number; y: number; z: number }
  | {
      type: "notify";
      message: string;
      level?: "info" | "success" | "warning" | "error";
      duration_ms?: number;
    }
  | { type: "unlock_zone"; zone: string }
  | { type: "load_world_template"; template: string };

export interface LabServiceSpec {
  build?: string;
  image?: string;
  port: number;
  public?: boolean;
  host?: string;
  env?: Record<string, string>;
  sandbox?: "default" | "gvisor";
  healthcheck?: string;
}

export interface LabKeySpec {
  id: string;
  kind: "flag" | "event";
  points_tier?: Difficulty;
  points?: number;
  event?: string;
  title?: string;
  description?: string;
}

export interface LabBotSpec {
  name: string;
  script: string;
  interval_seconds?: number;
}

export interface LabManifest {
  contract_version?: "v1";
  id: string;
  title: string;
  zone: string;
  tier?: 1 | 2 | 3 | 4 | "ghost";
  difficulty: Difficulty;
  category?: string;
  isolated?: boolean;
  requires_presence?: boolean;
  unlock?: {
    after?: string[];
    keys_required?: number;
    tier?: number;
  };
  runtime: {
    scope: "per-player" | "shared";
    services: Record<string, LabServiceSpec>;
    needs?: string[];
    limits: {
      cpu: number | string;
      memory: string;
      egress?: "none" | "internal";
    };
    idle_timeout_seconds?: number;
  };
  keys: LabKeySpec[];
  effects?: {
    on_complete?: Effect[];
    on_key?: Record<string, Effect[]>;
  };
  hints?: string | Array<{ cost?: number; text: string }>;
  brief?: string;
  bots?: LabBotSpec[];
}

export interface LabEvent {
  instance_id: string;
  lab_id: string;
  event: string;
  timestamp: number;
  nonce: string;
  evidence?: Record<string, unknown>;
  signature?: string;
}

export interface BridgeTelemetryPosition {
  type: "telemetry.position";
  x: number;
  y: number;
  z: number;
  timestamp: number;
}

export interface BridgeEffectAck {
  type: "effect.ack";
  effect_id: string;
  status: "applied" | "failed";
  error?: string;
  timestamp: number;
}

export type BridgeInboundMessage = BridgeTelemetryPosition | BridgeEffectAck;

export interface CoreStateMessage {
  type: "state";
  payload: {
    user_id: string;
    username?: string;
    xp: number;
    rank?: string;
    money: number;
    wanted: number;
    unlocked_zones: string[];
    active_lab?: string | null;
  };
}

export interface CoreEffectMessage {
  type: "effect";
  effect_id: string;
  payload: Effect;
}

export interface CoreNotifyMessage {
  type: "notify";
  message: string;
  level?: "info" | "success" | "warning" | "error";
}

export type CoreOutboundMessage =
  | CoreStateMessage
  | CoreEffectMessage
  | CoreNotifyMessage;

export interface ZoneSpec {
  id: string;
  name: string;
  island: Island;
  center: { x: number; y: number; z: number };
  radius: number;
  grace_seconds?: number;
}

export interface ZonesConfig {
  zones: ZoneSpec[];
}
