import type { Effect, LabManifest } from "@redprompt/contracts";

export type UserRole = "player" | "instructor" | "admin";

export interface UserRecord {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
}

export interface SessionRecord {
  token_hash: string;
  user_id: string;
  expires_at: Date;
  created_at: Date;
}

export interface LabRecord {
  id: string;
  version: string;
  zone: string;
  difficulty: string;
  manifest_json: LabManifest;
  enabled: boolean;
}

export interface LabKeyRecord {
  id: string;
  lab_id: string;
  key_id: string;
  kind: "flag" | "event";
  points: number;
}

export interface LabInstanceRecord {
  id: string;
  lab_id: string;
  user_id: string;
  status: "provisioning" | "ready" | "active" | "resetting" | "stopped";
  host: string;
  event_secret_hash: string;
  started_at: Date;
}

export interface ProgressRecord {
  user_id: string;
  lab_id: string;
  status: "locked" | "unlocked" | "in_progress" | "completed";
  keys_found: number;
  completed_at: Date | null;
}

export interface KeyClaimRecord {
  id: string;
  user_id: string;
  lab_key_id: string;
  instance_id: string | null;
  source: "flag" | "event";
  evidence_json: Record<string, unknown>;
  at: Date;
}

export interface PlayerStateRecord {
  user_id: string;
  wanted: number;
  unlocked_zones: string[];
  last_position: { x: number; y: number; z: number; at: number } | null;
}

export interface EffectQueueRecord {
  id: string;
  user_id: string;
  type: Effect["type"];
  payload: Effect;
  status: "pending" | "sent" | "applied" | "failed";
  created_at: Date;
  applied_at: Date | null;
}

export interface AuditLogRecord {
  id: string;
  actor: string;
  action: string;
  target: string;
  data_json: Record<string, unknown>;
  at: Date;
}

export interface InboxRecord {
  user_id: string;
  message_id: string;
  delivered_at: Date;
  read_at: Date | null;
}

export interface CoreStore {
  // Users & Sessions
  createUser(user: Omit<UserRecord, "created_at">): Promise<UserRecord>;
  findUserByUsername(username: string): Promise<UserRecord | null>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  createSession(session: Omit<SessionRecord, "created_at">): Promise<void>;
  findSession(tokenHash: string): Promise<SessionRecord | null>;
  deleteSession(tokenHash: string): Promise<void>;

  // Catalog (Labs & Keys)
  upsertLab(lab: LabRecord, keys: LabKeyRecord[]): Promise<void>;
  listLabs(): Promise<LabRecord[]>;
  getLab(labId: string): Promise<LabRecord | null>;
  getLabKeys(labId: string): Promise<LabKeyRecord[]>;

  // Instances & Flags
  createLabInstance(instance: Omit<LabInstanceRecord, "started_at">): Promise<LabInstanceRecord>;
  getLabInstance(instanceId: string): Promise<LabInstanceRecord | null>;
  findActiveInstance(userId: string, labId: string): Promise<LabInstanceRecord | null>;
  /** Every instance of the user that is not stopped, any lab. */
  listActiveInstances(userId: string): Promise<LabInstanceRecord[]>;
  setInstanceStatus(instanceId: string, status: LabInstanceRecord["status"]): Promise<void>;
  setInstanceFlag(instanceId: string, keyId: string, flagHash: string): Promise<void>;
  getInstanceFlagHash(instanceId: string, keyId: string): Promise<string | null>;

  // Progress & Claims
  getProgress(userId: string, labId: string): Promise<ProgressRecord | null>;
  listUserProgress(userId: string): Promise<ProgressRecord[]>;
  upsertProgress(record: ProgressRecord): Promise<void>;
  hasKeyClaim(userId: string, labKeyId: string): Promise<boolean>;
  createKeyClaim(claim: Omit<KeyClaimRecord, "at">): Promise<KeyClaimRecord>;

  // Ledgers (XP & Wallet)
  addXpTransaction(userId: string, delta: number, reason: string, refId?: string): Promise<void>;
  getXpBalance(userId: string): Promise<number>;
  addWalletTransaction(userId: string, delta: number, reason: string, refId?: string): Promise<void>;
  getWalletBalance(userId: string): Promise<number>;

  // Player State & Effects
  getOrInitPlayerState(userId: string): Promise<PlayerStateRecord>;
  updatePlayerState(userId: string, patch: Partial<Omit<PlayerStateRecord, "user_id">>): Promise<PlayerStateRecord>;
  enqueueEffect(effect: Omit<EffectQueueRecord, "created_at" | "applied_at" | "status">): Promise<EffectQueueRecord>;
  updateEffectStatus(effectId: string, status: EffectQueueRecord["status"]): Promise<void>;
  listPendingEffects(userId: string): Promise<EffectQueueRecord[]>;

  // Hints
  hasHintRevealed(userId: string, labId: string, hintNo: number): Promise<boolean>;
  recordHintRevealed(userId: string, labId: string, hintNo: number, cost: number): Promise<void>;

  // Story inbox (message delivery is driven by StoryModule)
  /** Deliver a story message to a user. Returns true if newly delivered, false if already present. */
  deliverInboxMessage(userId: string, messageId: string): Promise<boolean>;
  listInbox(userId: string): Promise<InboxRecord[]>;
  markInboxRead(userId: string, messageId: string): Promise<void>;

  // Nonces & Audit (append-only)
  consumeNonce(instanceId: string, nonce: string): Promise<boolean>;
  appendAudit(entry: Omit<AuditLogRecord, "at">): Promise<AuditLogRecord>;
  listAudit(limit?: number): Promise<AuditLogRecord[]>;
}
