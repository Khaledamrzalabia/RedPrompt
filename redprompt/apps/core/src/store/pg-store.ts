import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";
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

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export class PgCoreStore implements CoreStore {
  constructor(private readonly pool: Pool) {}

  async migrate(): Promise<void> {
    const sqlPath = path.resolve(__dirname, "../../migrations/001_init.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");
    await this.pool.query(sql);
  }

  async createUser(user: Omit<UserRecord, "created_at">): Promise<UserRecord> {
    const res = await this.pool.query<UserRecord>(
      `INSERT INTO users (id, username, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [user.id, user.username, user.email, user.password_hash, user.role]
    );
    return res.rows[0];
  }

  async findUserByUsername(username: string): Promise<UserRecord | null> {
    const res = await this.pool.query<UserRecord>(`SELECT * FROM users WHERE username = $1`, [username]);
    return res.rows[0] ?? null;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const res = await this.pool.query<UserRecord>(`SELECT * FROM users WHERE email = $1`, [email]);
    return res.rows[0] ?? null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const res = await this.pool.query<UserRecord>(`SELECT * FROM users WHERE id = $1`, [id]);
    return res.rows[0] ?? null;
  }

  async createSession(session: Omit<SessionRecord, "created_at">): Promise<void> {
    await this.pool.query(
      `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
      [session.token_hash, session.user_id, session.expires_at]
    );
  }

  async findSession(tokenHash: string): Promise<SessionRecord | null> {
    const res = await this.pool.query<SessionRecord>(
      `SELECT * FROM sessions WHERE token_hash = $1 AND expires_at > NOW()`,
      [tokenHash]
    );
    return res.rows[0] ?? null;
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.pool.query(`DELETE FROM sessions WHERE token_hash = $1`, [tokenHash]);
  }

  async upsertLab(lab: LabRecord, keys: LabKeyRecord[]): Promise<void> {
    await this.pool.query(
      `INSERT INTO labs (id, version, zone, difficulty, manifest_json, enabled)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO UPDATE SET
         version = EXCLUDED.version,
         zone = EXCLUDED.zone,
         difficulty = EXCLUDED.difficulty,
         manifest_json = EXCLUDED.manifest_json,
         enabled = EXCLUDED.enabled`,
      [lab.id, lab.version, lab.zone, lab.difficulty, JSON.stringify(lab.manifest_json), lab.enabled]
    );

    for (const k of keys) {
      await this.pool.query(
        `INSERT INTO lab_keys (id, lab_id, key_id, kind, points)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (lab_id, key_id) DO UPDATE SET
           kind = EXCLUDED.kind,
           points = EXCLUDED.points`,
        [k.id, k.lab_id, k.key_id, k.kind, k.points]
      );
    }
  }

  async listLabs(): Promise<LabRecord[]> {
    const res = await this.pool.query<LabRecord>(`SELECT * FROM labs WHERE enabled = TRUE`);
    return res.rows;
  }

  async getLab(labId: string): Promise<LabRecord | null> {
    const res = await this.pool.query<LabRecord>(`SELECT * FROM labs WHERE id = $1`, [labId]);
    return res.rows[0] ?? null;
  }

  async getLabKeys(labId: string): Promise<LabKeyRecord[]> {
    const res = await this.pool.query<LabKeyRecord>(`SELECT * FROM lab_keys WHERE lab_id = $1`, [labId]);
    return res.rows;
  }

  async createLabInstance(instance: Omit<LabInstanceRecord, "started_at">): Promise<LabInstanceRecord> {
    const res = await this.pool.query<LabInstanceRecord>(
      `INSERT INTO lab_instances (id, lab_id, user_id, status, host, event_secret_hash)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [instance.id, instance.lab_id, instance.user_id, instance.status, instance.host, instance.event_secret_hash]
    );
    return res.rows[0];
  }

  async getLabInstance(instanceId: string): Promise<LabInstanceRecord | null> {
    const res = await this.pool.query<LabInstanceRecord>(`SELECT * FROM lab_instances WHERE id = $1`, [instanceId]);
    return res.rows[0] ?? null;
  }

  async setInstanceStatus(instanceId: string, status: LabInstanceRecord["status"]): Promise<void> {
    await this.pool.query(`UPDATE lab_instances SET status = $2 WHERE id = $1`, [instanceId, status]);
  }

  async findActiveInstance(userId: string, labId: string): Promise<LabInstanceRecord | null> {
    const res = await this.pool.query<LabInstanceRecord>(
      `SELECT * FROM lab_instances WHERE user_id = $1 AND lab_id = $2 AND status <> 'stopped' ORDER BY started_at DESC LIMIT 1`,
      [userId, labId]
    );
    return res.rows[0] ?? null;
  }

  async listActiveInstances(userId: string): Promise<LabInstanceRecord[]> {
    const res = await this.pool.query<LabInstanceRecord>(
      `SELECT * FROM lab_instances WHERE user_id = $1 AND status <> 'stopped'`,
      [userId]
    );
    return res.rows;
  }

  async setInstanceFlag(instanceId: string, keyId: string, flagHash: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO instance_flags (instance_id, key_id, flag_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (instance_id, key_id) DO UPDATE SET flag_hash = EXCLUDED.flag_hash`,
      [instanceId, keyId, flagHash]
    );
  }

  async getInstanceFlagHash(instanceId: string, keyId: string): Promise<string | null> {
    const res = await this.pool.query<{ flag_hash: string }>(
      `SELECT flag_hash FROM instance_flags WHERE instance_id = $1 AND key_id = $2`,
      [instanceId, keyId]
    );
    return res.rows[0]?.flag_hash ?? null;
  }

  async getProgress(userId: string, labId: string): Promise<ProgressRecord | null> {
    const res = await this.pool.query<ProgressRecord>(
      `SELECT * FROM progress WHERE user_id = $1 AND lab_id = $2`,
      [userId, labId]
    );
    return res.rows[0] ?? null;
  }

  async listUserProgress(userId: string): Promise<ProgressRecord[]> {
    const res = await this.pool.query<ProgressRecord>(`SELECT * FROM progress WHERE user_id = $1`, [userId]);
    return res.rows;
  }

  async upsertProgress(record: ProgressRecord): Promise<void> {
    await this.pool.query(
      `INSERT INTO progress (user_id, lab_id, status, keys_found, completed_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, lab_id) DO UPDATE SET
         status = EXCLUDED.status,
         keys_found = EXCLUDED.keys_found,
         completed_at = EXCLUDED.completed_at`,
      [record.user_id, record.lab_id, record.status, record.keys_found, record.completed_at]
    );
  }

  async hasKeyClaim(userId: string, labKeyId: string): Promise<boolean> {
    const res = await this.pool.query(`SELECT 1 FROM key_claims WHERE user_id = $1 AND lab_key_id = $2`, [
      userId,
      labKeyId,
    ]);
    return res.rowCount !== null && res.rowCount > 0;
  }

  async createKeyClaim(claim: Omit<KeyClaimRecord, "at">): Promise<KeyClaimRecord> {
    const res = await this.pool.query<KeyClaimRecord>(
      `INSERT INTO key_claims (id, user_id, lab_key_id, instance_id, source, evidence_json)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [claim.id, claim.user_id, claim.lab_key_id, claim.instance_id, claim.source, JSON.stringify(claim.evidence_json)]
    );
    return res.rows[0];
  }

  async addXpTransaction(userId: string, delta: number, reason: string, refId?: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO xp_ledger (id, user_id, delta, reason, ref_id) VALUES ($1, $2, $3, $4, $5)`,
      [crypto.randomUUID(), userId, delta, reason, refId ?? null]
    );
  }

  async getXpBalance(userId: string): Promise<number> {
    const res = await this.pool.query<{ total: string }>(
      `SELECT COALESCE(SUM(delta), 0)::text AS total FROM xp_ledger WHERE user_id = $1`,
      [userId]
    );
    return Number(res.rows[0]?.total ?? 0);
  }

  async addWalletTransaction(userId: string, delta: number, reason: string, refId?: string): Promise<void> {
    await this.pool.query(
      `INSERT INTO wallet_ledger (id, user_id, delta, reason, ref_id) VALUES ($1, $2, $3, $4, $5)`,
      [crypto.randomUUID(), userId, delta, reason, refId ?? null]
    );
  }

  async getWalletBalance(userId: string): Promise<number> {
    const res = await this.pool.query<{ total: string }>(
      `SELECT COALESCE(SUM(delta), 0)::text AS total FROM wallet_ledger WHERE user_id = $1`,
      [userId]
    );
    return Number(res.rows[0]?.total ?? 0);
  }

  async getOrInitPlayerState(userId: string): Promise<PlayerStateRecord> {
    await this.pool.query(
      `INSERT INTO player_state (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
      [userId]
    );
    const res = await this.pool.query<PlayerStateRecord>(`SELECT * FROM player_state WHERE user_id = $1`, [userId]);
    return res.rows[0];
  }

  async updatePlayerState(
    userId: string,
    patch: Partial<Omit<PlayerStateRecord, "user_id">>
  ): Promise<PlayerStateRecord> {
    const cur = await this.getOrInitPlayerState(userId);
    const next = { ...cur, ...patch };
    const res = await this.pool.query<PlayerStateRecord>(
      `UPDATE player_state SET wanted = $2, unlocked_zones = $3, last_position = $4
       WHERE user_id = $1 RETURNING *`,
      [userId, next.wanted, JSON.stringify(next.unlocked_zones), JSON.stringify(next.last_position)]
    );
    return res.rows[0];
  }

  async enqueueEffect(
    effect: Omit<EffectQueueRecord, "created_at" | "applied_at" | "status">
  ): Promise<EffectQueueRecord> {
    const res = await this.pool.query<EffectQueueRecord>(
      `INSERT INTO effects_queue (id, user_id, type, payload, status)
       VALUES ($1, $2, $3, $4, 'pending') RETURNING *`,
      [effect.id, effect.user_id, effect.type, JSON.stringify(effect.payload)]
    );
    return res.rows[0];
  }

  async updateEffectStatus(effectId: string, status: EffectQueueRecord["status"]): Promise<void> {
    await this.pool.query(
      `UPDATE effects_queue SET status = $2, applied_at = CASE WHEN $2 = 'applied' THEN NOW() ELSE applied_at END WHERE id = $1`,
      [effectId, status]
    );
  }

  async listPendingEffects(userId: string): Promise<EffectQueueRecord[]> {
    const res = await this.pool.query<EffectQueueRecord>(
      `SELECT * FROM effects_queue WHERE user_id = $1 AND status IN ('pending', 'sent') ORDER BY created_at ASC`,
      [userId]
    );
    return res.rows;
  }

  async hasHintRevealed(userId: string, labId: string, hintNo: number): Promise<boolean> {
    const res = await this.pool.query(
      `SELECT 1 FROM hints_revealed WHERE user_id = $1 AND lab_id = $2 AND hint_no = $3`,
      [userId, labId, hintNo]
    );
    return res.rowCount !== null && res.rowCount > 0;
  }

  async recordHintRevealed(userId: string, labId: string, hintNo: number, cost: number): Promise<void> {
    await this.pool.query(
      `INSERT INTO hints_revealed (user_id, lab_id, hint_no, cost) VALUES ($1, $2, $3, $4)`,
      [userId, labId, hintNo, cost]
    );
  }

  async consumeNonce(instanceId: string, nonce: string): Promise<boolean> {
    const res = await this.pool.query(
      `INSERT INTO event_nonces (instance_id, nonce) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [instanceId, nonce]
    );
    return (res.rowCount ?? 0) > 0;
  }

  async appendAudit(entry: Omit<AuditLogRecord, "at">): Promise<AuditLogRecord> {
    const res = await this.pool.query<AuditLogRecord>(
      `INSERT INTO audit_log (id, actor, action, target, data_json)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [entry.id, entry.actor, entry.action, entry.target, JSON.stringify(entry.data_json)]
    );
    return res.rows[0];
  }

  async listAudit(limit = 50): Promise<AuditLogRecord[]> {
    const res = await this.pool.query<AuditLogRecord>(`SELECT * FROM audit_log ORDER BY at DESC LIMIT $1`, [limit]);
    return res.rows;
  }

  async deliverInboxMessage(userId: string, messageId: string): Promise<boolean> {
    const res = await this.pool.query(
      `INSERT INTO inbox (user_id, message_id) VALUES ($1, $2)
       ON CONFLICT (user_id, message_id) DO NOTHING`,
      [userId, messageId]
    );
    return (res.rowCount ?? 0) > 0;
  }

  async listInbox(userId: string): Promise<InboxRecord[]> {
    const res = await this.pool.query<InboxRecord>(
      `SELECT user_id, message_id, delivered_at, read_at FROM inbox WHERE user_id = $1 ORDER BY delivered_at ASC`,
      [userId]
    );
    return res.rows;
  }

  async markInboxRead(userId: string, messageId: string): Promise<void> {
    await this.pool.query(
      `UPDATE inbox SET read_at = NOW() WHERE user_id = $1 AND message_id = $2 AND read_at IS NULL`,
      [userId, messageId]
    );
  }
}
