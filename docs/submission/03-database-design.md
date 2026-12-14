# RedPrompt: Database Design

The core platform uses **PostgreSQL** (`PgCoreStore`, port 5433 in the dev stack). The schema is defined in [`redprompt/apps/core/migrations/001_init.sql`](../../redprompt/apps/core/migrations/001_init.sql). An in-memory store with the same interface (`MemoryCoreStore`) is used by the test suites.

The core database holds platform state only. Each lab keeps its own data inside its own container, so a compromised lab cannot read or change the platform database.

## 1. Design principles

1. **Single source of truth.** The game client only displays state. No value is ever written from the game back to the database.
2. **Ledgers, not counters.** XP and money are never stored as a single number. The balance shown to the player is `SUM(delta)` over `xp_ledger` or `wallet_ledger`. Corrections are made with a reverse entry, never by editing a row.
3. **Secrets are hashed.** Passwords use Argon2id; session tokens, per-instance flags and per-instance event secrets are stored as hashes only.
4. **Append-only audit.** Every state change is written to `audit_log` with its evidence.
5. **Replay protection.** Signed lab events carry a nonce; `event_nonces` rejects any nonce seen before for that instance.

## 2. Entity relationship diagram

```mermaid
erDiagram
  users ||--o{ sessions : "has"
  users ||--o{ lab_instances : "runs"
  users ||--o{ progress : "tracks"
  users ||--o{ key_claims : "claims"
  users ||--o{ xp_ledger : "earns"
  users ||--o{ wallet_ledger : "earns"
  users ||--|| player_state : "has"
  users ||--o{ effects_queue : "receives"
  users ||--o{ hints_revealed : "reveals"
  users ||--o{ reports : "submits"
  users ||--o{ reports : "reviews"
  users ||--o{ user_achievements : "unlocks"
  users ||--o{ inbox : "receives"
  labs ||--o{ lab_keys : "defines"
  labs ||--o{ lab_instances : "instantiated as"
  labs ||--o{ progress : "tracked in"
  labs ||--o{ hints_revealed : "has"
  labs ||--o{ reports : "about"
  lab_keys ||--o{ key_claims : "claimed by"
  lab_instances ||--o{ instance_flags : "holds"
  achievements ||--o{ user_achievements : "awarded as"

  users {
    text id PK
    text username UK
    text email UK
    text password_hash
    text role "player | instructor | admin"
    timestamptz created_at
  }
  sessions {
    text token_hash PK
    text user_id FK
    timestamptz expires_at
  }
  labs {
    text id PK
    text version
    text zone
    text difficulty
    jsonb manifest_json
    boolean enabled
  }
  lab_keys {
    text id PK
    text lab_id FK
    text key_id
    text kind "flag | event"
    int points
  }
  lab_instances {
    text id PK
    text lab_id FK
    text user_id FK
    text status
    text host
    text event_secret_hash
  }
  instance_flags {
    text instance_id PK,FK
    text key_id PK
    text flag_hash
  }
  progress {
    text user_id PK,FK
    text lab_id PK,FK
    text status
    int keys_found
    timestamptz completed_at
  }
  key_claims {
    text id PK
    text user_id FK
    text lab_key_id FK
    text instance_id
    text source "flag | event"
    jsonb evidence_json
  }
  xp_ledger {
    text id PK
    text user_id FK
    int delta
    text reason
    text ref_id
  }
  wallet_ledger {
    text id PK
    text user_id FK
    numeric delta
    text reason
    text ref_id
  }
  player_state {
    text user_id PK,FK
    int wanted "0 to 6"
    jsonb unlocked_zones
    jsonb last_position
  }
  effects_queue {
    text id PK
    text user_id FK
    text type
    jsonb payload
    text status
  }
  hints_revealed {
    text user_id PK,FK
    text lab_id PK,FK
    int hint_no PK
    int cost
  }
  reports {
    text id PK
    text user_id FK
    text lab_id FK
    jsonb body_json
    text status
    text reviewer_id FK
    text feedback
  }
  achievements {
    text id PK
    jsonb rule
  }
  user_achievements {
    text user_id PK,FK
    text achievement_id PK,FK
  }
  inbox {
    text user_id PK,FK
    text message_id PK
    timestamptz delivered_at
    timestamptz read_at
  }
  audit_log {
    text id PK
    text actor
    text action
    text target
    jsonb data_json
  }
  event_nonces {
    text instance_id PK
    text nonce PK
  }
```

## 3. Table reference

The schema has 19 tables, grouped by purpose.

### Identity and access

| Table | Purpose | Key constraints |
| --- | --- | --- |
| `users` | Accounts and roles | `username` and `email` unique; `role` limited to `player`, `instructor`, `admin` |
| `sessions` | Login sessions | Primary key is the token **hash**; cascades on user delete; `expires_at` required |

### Lab catalogue and instances

| Table | Purpose | Key constraints |
| --- | --- | --- |
| `labs` | Copy of each loaded `lab.yaml` manifest | `manifest_json` keeps the full contract; `enabled` switches a lab off |
| `lab_keys` | The keys (objectives) each lab defines | `(lab_id, key_id)` unique; `kind` is `flag` or `event` |
| `lab_instances` | A running copy of a lab for one player | `status` in `provisioning`, `ready`, `active`, `resetting`, `stopped`; stores only the hash of the event secret |
| `instance_flags` | Flags generated for one instance | Stored as hashes; unique per instance, so flags cannot be shared between players |

### Progress and scoring

| Table | Purpose | Key constraints |
| --- | --- | --- |
| `progress` | Status of each lab for each player | `status` in `locked`, `unlocked`, `in_progress`, `completed` |
| `key_claims` | Each key a player has earned, with evidence | `(user_id, lab_key_id)` unique, so a key is counted once |
| `xp_ledger` | Every XP change | Balance = `SUM(delta)` |
| `wallet_ledger` | Every in-game money change | Balance = `SUM(delta)` |
| `hints_revealed` | Hints a player opened and what they cost | One row per hint per lab per player |
| `achievements`, `user_achievements` | Achievement rules and awards | Composite primary key on awards |

### Game state, story and review

| Table | Purpose | Key constraints |
| --- | --- | --- |
| `player_state` | What the game displays: wanted level, unlocked districts, last position | `wanted` between 0 and 6; one row per user |
| `effects_queue` | Effects waiting to be applied in the game | `status` in `pending`, `sent`, `applied`, `failed` |
| `inbox` | Story messages delivered to each player | Index on `(user_id, delivered_at)`; `read_at` marks read |
| `reports` | Written findings submitted for instructor review | `status` in `submitted`, `approved`, `rejected`; `reviewer_id` references `users` |

### Security and audit

| Table | Purpose | Key constraints |
| --- | --- | --- |
| `audit_log` | Append-only record of every state change | No foreign keys, so entries survive deletion of what they describe |
| `event_nonces` | Nonces of signed lab events already accepted | Primary key `(instance_id, nonce)` blocks replays |

## 4. Design notes

- `audit_log`, `event_nonces` and `key_claims.instance_id` deliberately have **no foreign key**. Audit and replay records must outlive the instances and users they refer to, since instances are torn down after use.
- All child tables use `ON DELETE CASCADE` from `users` and `labs`, so deleting an account removes its personal data in one step, while the audit log keeps the record of what happened.
- Status columns are enforced with `CHECK` constraints instead of free text, so invalid states cannot be written.
- JSONB is used only where the shape is defined elsewhere: lab manifests (validated by `@redprompt/contracts`), effect payloads, evidence, and report bodies.

## 5. Data flow for one solved key

1. The player exploits the lab and either submits a flag or triggers the impact condition.
2. For an event key, the `lab-agent` sidecar signs the event with the instance's HMAC key, a timestamp and a nonce.
3. Core checks the signature against `lab_instances.event_secret_hash`, rejects the nonce if it is already in `event_nonces`, or compares the submitted flag against `instance_flags.flag_hash` in constant time.
4. Core inserts `key_claims`, appends `xp_ledger` and `wallet_ledger` entries, updates `progress`, queues `effects_queue` rows, and writes `audit_log`.
5. The effect is pushed to the game over the WebSocket and marked `applied`.
