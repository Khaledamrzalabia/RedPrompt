import crypto from "node:crypto";
import type {
  AuditLogRecord,
  CoreStore,
  EffectQueueRecord,
  KeyClaimRecord,
  LabInstanceRecord,
  LabKeyRecord,
  LabRecord,
  PlayerStateRecord,
  ProgressRecord,
  SessionRecord,
  UserRecord,
  InboxRecord,
} from "./types.js";

export class MemoryCoreStore implements CoreStore {
  private users = new Map<string, UserRecord>();
  private sessions = new Map<string, SessionRecord>();
  private labs = new Map<string, LabRecord>();
  private labKeys = new Map<string, LabKeyRecord[]>();
  private instances = new Map<string, LabInstanceRecord>();
  private instanceFlags = new Map<string, string>();
  private progress = new Map<string, ProgressRecord>();
  private keyClaims = new Set<string>();
  private xpLedger: Array<{ user_id: string; delta: number; reason: string; ref_id?: string }> = [];
  private walletLedger: Array<{ user_id: string; delta: number; reason: string; ref_id?: string }> = [];
  private playerStates = new Map<string, PlayerStateRecord>();
  private effectsQueue = new Map<string, EffectQueueRecord>();
  private hintsRevealed = new Set<string>();
  private nonces = new Set<string>();
  private auditLogs: AuditLogRecord[] = [];
  private inbox = new Map<string, InboxRecord[]>(); // userId -> delivered messages

  async createUser(user: Omit<UserRecord, "created_at">): Promise<UserRecord> {
    const rec: UserRecord = { ...user, created_at: new Date() };
    this.users.set(rec.id, rec);
    return rec;
  }

  async findUserByUsername(username: string): Promise<UserRecord | null> {
    for (const u of this.users.values()) {
      if (u.username === username) return u;
    }
    return null;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    for (const u of this.users.values()) {
      if (u.email === email) return u;
    }
    return null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    return this.users.get(id) ?? null;
  }

  async createSession(session: Omit<SessionRecord, "created_at">): Promise<void> {
    this.sessions.set(session.token_hash, { ...session, created_at: new Date() });
  }

  async findSession(tokenHash: string): Promise<SessionRecord | null> {
    const s = this.sessions.get(tokenHash);
    if (!s) return null;
    if (s.expires_at.getTime() < Date.now()) {
      this.sessions.delete(tokenHash);
      return null;
    }
    return s;
  }

  async deleteSession(tokenHash: string): Promise<void> {
    this.sessions.delete(tokenHash);
  }

  async upsertLab(lab: LabRecord, keys: LabKeyRecord[]): Promise<void> {
    this.labs.set(lab.id, lab);
    this.labKeys.set(lab.id, keys);
  }

  async listLabs(): Promise<LabRecord[]> {
    return Array.from(this.labs.values());
  }

  async getLab(labId: string): Promise<LabRecord | null> {
    return this.labs.get(labId) ?? null;
  }

  async getLabKeys(labId: string): Promise<LabKeyRecord[]> {
    return this.labKeys.get(labId) ?? [];
  }

  async createLabInstance(instance: Omit<LabInstanceRecord, "started_at">): Promise<LabInstanceRecord> {
    const rec: LabInstanceRecord = { ...instance, started_at: new Date() };
    this.instances.set(rec.id, rec);
    return rec;
  }

  async getLabInstance(instanceId: string): Promise<LabInstanceRecord | null> {
    return this.instances.get(instanceId) ?? null;
  }

  async setInstanceStatus(instanceId: string, status: LabInstanceRecord["status"]): Promise<void> {
    const inst = this.instances.get(instanceId);
    if (inst) inst.status = status;
  }

  async findActiveInstance(userId: string, labId: string): Promise<LabInstanceRecord | null> {
    for (const inst of this.instances.values()) {
      if (inst.user_id === userId && inst.lab_id === labId && inst.status !== "stopped") {
        return inst;
      }
    }
    return null;
  }

  async listActiveInstances(userId: string): Promise<LabInstanceRecord[]> {
    return [...this.instances.values()].filter((i) => i.user_id === userId && i.status !== "stopped");
  }

  async setInstanceFlag(instanceId: string, keyId: string, flagHash: string): Promise<void> {
    this.instanceFlags.set(`${instanceId}:${keyId}`, flagHash);
  }

  async getInstanceFlagHash(instanceId: string, keyId: string): Promise<string | null> {
    return this.instanceFlags.get(`${instanceId}:${keyId}`) ?? null;
  }

  async getProgress(userId: string, labId: string): Promise<ProgressRecord | null> {
    return this.progress.get(`${userId}:${labId}`) ?? null;
  }

  async listUserProgress(userId: string): Promise<ProgressRecord[]> {
    const res: ProgressRecord[] = [];
    for (const p of this.progress.values()) {
      if (p.user_id === userId) res.push(p);
    }
    return res;
  }

  async upsertProgress(record: ProgressRecord): Promise<void> {
    this.progress.set(`${record.user_id}:${record.lab_id}`, record);
  }

  async hasKeyClaim(userId: string, labKeyId: string): Promise<boolean> {
    return this.keyClaims.has(`${userId}:${labKeyId}`);
  }

  async createKeyClaim(claim: Omit<KeyClaimRecord, "at">): Promise<KeyClaimRecord> {
    this.keyClaims.add(`${claim.user_id}:${claim.lab_key_id}`);
    return { ...claim, at: new Date() };
  }

  async addXpTransaction(userId: string, delta: number, reason: string, refId?: string): Promise<void> {
    this.xpLedger.push({ user_id: userId, delta, reason, ref_id: refId });
  }

  async getXpBalance(userId: string): Promise<number> {
    return this.xpLedger.filter((t) => t.user_id === userId).reduce((acc, t) => acc + t.delta, 0);
  }

  async addWalletTransaction(userId: string, delta: number, reason: string, refId?: string): Promise<void> {
    this.walletLedger.push({ user_id: userId, delta, reason, ref_id: refId });
  }

  async getWalletBalance(userId: string): Promise<number> {
    return this.walletLedger.filter((t) => t.user_id === userId).reduce((acc, t) => acc + t.delta, 0);
  }

  async getOrInitPlayerState(userId: string): Promise<PlayerStateRecord> {
    const existing = this.playerStates.get(userId);
    if (existing) return existing;
    const init: PlayerStateRecord = {
      user_id: userId,
      wanted: 0,
      unlocked_zones: ["ocean-beach"],
      last_position: null,
    };
    this.playerStates.set(userId, init);
    return init;
  }

  async updatePlayerState(
    userId: string,
    patch: Partial<Omit<PlayerStateRecord, "user_id">>
  ): Promise<PlayerStateRecord> {
    const current = await this.getOrInitPlayerState(userId);
    const updated: PlayerStateRecord = { ...current, ...patch };
    this.playerStates.set(userId, updated);
    return updated;
  }

  async enqueueEffect(
    effect: Omit<EffectQueueRecord, "created_at" | "applied_at" | "status">
  ): Promise<EffectQueueRecord> {
    const rec: EffectQueueRecord = {
      ...effect,
      id: effect.id || crypto.randomUUID(),
      status: "pending",
      created_at: new Date(),
      applied_at: null,
    };
    this.effectsQueue.set(rec.id, rec);
    return rec;
  }

  async updateEffectStatus(effectId: string, status: EffectQueueRecord["status"]): Promise<void> {
    const rec = this.effectsQueue.get(effectId);
    if (!rec) return;
    rec.status = status;
    if (status === "applied") {
      rec.applied_at = new Date();
    }
  }

  async listPendingEffects(userId: string): Promise<EffectQueueRecord[]> {
    return Array.from(this.effectsQueue.values()).filter(
      (e) => e.user_id === userId && (e.status === "pending" || e.status === "sent")
    );
  }

  async hasHintRevealed(userId: string, labId: string, hintNo: number): Promise<boolean> {
    return this.hintsRevealed.has(`${userId}:${labId}:${hintNo}`);
  }

  async recordHintRevealed(userId: string, labId: string, hintNo: number, _cost: number): Promise<void> {
    this.hintsRevealed.add(`${userId}:${labId}:${hintNo}`);
  }

  async consumeNonce(instanceId: string, nonce: string): Promise<boolean> {
    const key = `${instanceId}:${nonce}`;
    if (this.nonces.has(key)) return false;
    this.nonces.add(key);
    return true;
  }

  async appendAudit(entry: Omit<AuditLogRecord, "at">): Promise<AuditLogRecord> {
    const rec: AuditLogRecord = { ...entry, at: new Date() };
    this.auditLogs.push(rec);
    return rec;
  }

  async listAudit(limit = 50): Promise<AuditLogRecord[]> {
    return this.auditLogs.slice(-limit).reverse();
  }

  async deliverInboxMessage(userId: string, messageId: string): Promise<boolean> {
    const list = this.inbox.get(userId) ?? [];
    if (list.some((m) => m.message_id === messageId)) return false;
    list.push({ user_id: userId, message_id: messageId, delivered_at: new Date(), read_at: null });
    this.inbox.set(userId, list);
    return true;
  }

  async listInbox(userId: string): Promise<InboxRecord[]> {
    return [...(this.inbox.get(userId) ?? [])];
  }

  async markInboxRead(userId: string, messageId: string): Promise<void> {
    const list = this.inbox.get(userId) ?? [];
    const rec = list.find((m) => m.message_id === messageId);
    if (rec && !rec.read_at) rec.read_at = new Date();
  }
}
