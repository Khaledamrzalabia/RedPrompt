# RedPrompt — Open-World Cybersecurity Training Platform (DEPI Graduation Project)

RedPrompt turns a browser WASM port of GTA Vice City into an interconnected penetration-testing range: players explore the city, approach real target buildings to breach isolated vulnerable web applications running in Docker, and submit flags/events that trigger real-time in-game effects (money, weapons, vehicles, wanted level, and world progression).

> **Constraint:** Private repository only — do **not** publish the game source.

## Structure
- `redprompt/` — Live TypeScript/Node 22 pnpm monorepo:
  - `apps/core` — Auth, progression, story inbox, WebSocket state sync (`:5050`).
  - `apps/runtime` — Docker/Traefik lab orchestrator (`:5070`).
  - `packages/{contracts,bridge,overlay,victim-bot}` & `client/` — Game bridge, `RP-TERM` overlay + Arabic cold-open, bot runner, and `redprompt-client.js` bundle.
  - `labs/` — **25 playable labs (M01–M25)** across Chapters 1–3 (Web, Auth/SSO, API, Cloud/SSRF, XXE, SSTI+Prototype Pollution, Race Condition, and AI Red Teaming).
  - `infra/dev/` — `compose.dev.yaml` (Traefik v3.6 + Postgres `:5433`) and `start-demo.ps1`.
- `game/` — Browser GTA Vice City WASM client (`http://localhost:5173/gta-vice-city-wasm/`) with the RedPrompt Breach Noir launcher and `public/redprompt-client.js`.
- `DEMO-RUNBOOK.md` — 3-minute live demo script & console helpers (`tpToLab`, `listLabs`, `loadWorld`).
- `continue.md` & `important-things.md` — Architecture handoff, build/test commands, and decision log (`D1–D59`).

## Quick Start (Unified Demo Launcher)
Ensure **Docker Desktop** is running, then from the project root run:

```powershell
powershell -ExecutionPolicy Bypass -File redprompt/infra/dev/start-demo.ps1
```

This starts **Postgres** (`127.0.0.1:5433`), **Traefik** (`:80`), **Runtime** (`127.0.0.1:5070`), **Core** (`127.0.0.1:5050`), and **Game Vite** (`localhost:5173`).

Open `http://localhost:5173/gta-vice-city-wasm/` in Chrome/Edge.

## Build & Test
```powershell
cd redprompt
pnpm -r --workspace-concurrency=1 build
```
See `continue.md` for per-package tests and `tools/cli` lab validation (`lab validate` / `lab test`).
