# Changelog

All notable changes to RedPrompt will be documented in this file.

## [Unreleased]

### Added
- **AI Red Teaming branch** (`docs/06-AI-REDTEAM.md`): labs `ai-gatekeeper` (indirect prompt injection, excessive agency, system-prompt leakage) and `ai-bank-assistant` (tool-argument BOLA / excessive agency), zone `ai-research-lab`, LLM adapter (`ollama` / labelled `offline` fallback / `scripted` for tests), shared `ollama` service + `ollama-net` in `infra/compose.yaml`, `needs: [ollama]` wiring in `LabOrchestrator`, and `--network-alias` support in the Docker driver (service hostnames now resolve inside lab networks). Not yet exercised against real Docker/Ollama.
- **Layer 1 labs L1–L10 (`redprompt/labs/*`)** — all validate + self-test green:
  - `ocean-view-hotel` (Info Disclosure), `beach-scooter-rental` (IDOR/BOLA), `washington-beach-store` (Reflected/DOM XSS + support bot),
    `lifeguard-hq` (Misconfig + Clickjacking + debug leak), `pole-position` (Broken Access Control), `vice-tourism` (Open Redirect + SSO-ticket leak + bot + in-lab attacker box),
    `beach-camera-archive` (Directory Listing + leaked DB dump + JPEG metadata), `pizza-stack` (Business Logic), `vice-surf` (Cookie Tampering + JWT alg:none/HS256 lesson),
    `beach-blog` (Stored XSS on moderator bot, Layer-1 capstone → `unlock_zone: starfish-bridge`).
  - Linear unlock chain L1→L10; new zones `washington-beach` and `vice-point` in `world/zones.yaml` (approximate coordinates).
  - Victim bots (L3/L10 jsdom): session cookie injected before parse, `<img onerror>` emulated, `fetch`/`XHR`/`Image` origin-locked.
  - `docs/05-HARDER-LEVELS-IDEAS.md`: ideas for harder levels tied to game logic. `important-things.md`: autonomous decisions log.
- **First End-to-End Chain (`world/zones.yaml`, `labs/vcpd-records`, `labs/starfish-gate`)**:
  - `world/zones.yaml`: Vice City zone definitions validated by `@redprompt/contracts`.
  - `labs/vcpd-records`: Migrated VCPD SQLi portal onto the Lab Plugin Contract + `lab-agent` sidecar event emission (`clear_wanted`, `add_money: 1500`, `unlock_zone: starfish-bridge`).
  - `labs/starfish-gate`: Chained lab unlocked after `vcpd-records`, triggering `load_world_template: world_unlocked` to open the bridge.
  - End-to-end chain test (`apps/core/tests/p7-chain.test.ts`) passing P7 gate.
- **CLI & Lab Template (`tools/cli`)**:
  - `cybercity` CLI (`src/cli.ts`, `src/commands.ts`) supporting `up`, `logs`, `lab new <id>`, `lab validate <id>`, `lab test <id>`, and `lab reset <id>`.
  - Standard lab template scaffolding (`lab.yaml`, `app/`, `seed/`, `content/`, `tests/`).
  - Test suite (`tools/cli/tests/cli.test.ts`) passing P6 gate.
- **In-Game Laptop Overlay (`packages/overlay`) & Browser-safe Bridge (`packages/bridge/browser`)**:
  - `packages/bridge`: split Node `fs` loader from `parseAddressBook()` and added `@redprompt/bridge/browser` export for Vite/browser usage.
  - `packages/overlay`: `CoreApiClient` (`src/api-client.ts`) and `<redprompt-laptop>` Web Component (`src/laptop.ts`) with `P` hotkey, Missions, isolated-origin Lab Browser `<iframe>`, Keys/Hints submission, and Inbox tab.
  - Integration test (`packages/overlay/tests/overlay.test.ts`) passing P5 gate.
- **Victim Bots, MailHog & RCE Sandbox (`packages/victim-bot`, `apps/runtime`)**:
  - `VictimBot` (`src/bot.ts`) with strict origin-lock (`isAllowedBotHost`) restricting bot navigation to its `lab-<instance>` network.
  - `MailHogClient` (`src/mailhog.ts`) for local email labs (`needs: [mailhog]`).
  - `runSandboxedCommand` (`src/rce-sandbox.ts`) stripping platform/agent secrets (`EVENT_SECRET`, `DATABASE_URL`) and enforcing execution timeouts and output limits.
  - `LabOrchestrator` updated to provision bot containers on isolated `lab-<instance>` networks with `pidsLimit` and MailHog SMTP env injection.
  - Test suite (`packages/victim-bot/tests/p4.test.ts`) passing P4 gate.
- **Lab Runtime, Isolation & Gateway (`apps/runtime`, `packages/lab-sdk`, `packages/lab-agent`, `infra/`)**:
  - `packages/lab-sdk`: `flag()` and `emit()` helpers communicating with the local `lab-agent` sidecar.
  - `packages/lab-agent`: Isolated sidecar holding `EVENT_SECRET` and signing `LabEvent` payloads with HMAC-SHA256.
  - `apps/runtime`: `LabOrchestrator` (`provision`, `reset`, `teardown`) creating `internal` per-instance Docker networks (`egress: none`), non-root/read-only/`no-new-privileges`/`cap-drop ALL` containers, optional gVisor runtime (`runsc`), and hidden `AccessGateway` (`/gateway/verify`) returning `404` for unauthorized or unowned requests.
  - `infra/compose.yaml` & `infra/traefik/`: Traefik `ForwardAuth` + `edge`, `core-internal`, and `events` networks.
  - Integration test (`apps/runtime/tests/runtime.test.ts`) passing P3 gate.
- **Game Bridge (`packages/bridge`)**:
  - `addresses.json` tied to engine `vc-sky-en-v6` (`money`, `pedPtr`, `health`, `position`, and cheat mappings).
  - `WasmMemoryAdapter` and `MockMemoryAdapter` (`src/memory.ts`).
  - Typed effect handlers (`src/handlers.ts`) for all 11 contract effects.
  - `GameBridge` (`src/bridge.ts`) with 1s position telemetry, 2s one-way RAM reconciliation (DB → RAM), and `effect.ack` reporting.
  - Test suite (`tests/bridge.test.ts`) passing P2 gate.
- **Core Engine (`apps/core`)**:
  - PostgreSQL migration (`migrations/001_init.sql`) covering all 16 core tables (`users`, `sessions`, `labs`, `lab_keys`, `lab_instances`, `instance_flags`, `progress`, `key_claims`, `xp_ledger`, `wallet_ledger`, `player_state`, `effects_queue`, `hints_revealed`, `reports`, `achievements`, `user_achievements`, `audit_log`, `event_nonces`).
  - `PgCoreStore` and `MemoryCoreStore` implementing `CoreStore`.
  - Internal `CoreEventBus` and domain modules (`auth` with Argon2id + `rp_session` HttpOnly/SameSite=Strict cookie, `catalog`, `world`, `progress`, `scoring`, `effects`, `keys` with constant-time flag comparison + rate limiting + HMAC-SHA256 lab events + nonce replay protection, `hints`, `labs`, `audit`).
  - Fastify HTTP API + authenticated WebSocket (`/ws`) pushing `state`/`effect`/`notify` and accepting only `telemetry.position` and `effect.ack`.
  - Integration test suite (`tests/core.test.ts`) passing P1 gate.
- **Contracts v1 (`packages/contracts`)**:
  - `schemas/v1/lab.schema.json`: Manifest contract for `labs/<id>/lab.yaml` plugins.
  - `schemas/v1/effects.schema.json`: Game Bridge & Overlay effect contracts (`set_money`, `add_money`, `set_wanted`, `clear_wanted`, `give_weapon`, `spawn_vehicle`, `set_health`, `teleport`, `notify`, `unlock_zone`, `load_world_template`).
  - `schemas/v1/events.schema.json`: Signed `LabEvent`, `BridgeInboundMessage` (`telemetry.position`, `effect.ack`), and `CoreOutboundMessage` (`state`, `effect`, `notify`) contracts.
  - `schemas/v1/zones.schema.json`: World zones contract for `world/zones.yaml`.
  - Ajv-based validator, TypeScript types, CLI validator (`contracts-validate`), and Vitest test suite (P0 gate).
