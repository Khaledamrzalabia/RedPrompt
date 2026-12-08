# 03 — Game Integration (bridge + overlay → live game)

Status: **DONE & verified**. The live game already loads the RedPrompt client. This doc is for the implementing model to understand and extend it.

## What is wired

- **Monorepo**: `redprompt/` (extracted from `redprompt-src.tgz`). pnpm workspace: `apps/*`, `packages/*`, `tools/cli`.
- **Browser client bundle**: `game/public/redprompt-client.js` (IIFE, ~407 KB, AJV included). Loaded by `game/index.html`:
  ```html
  <script type="module" src="/src/main.js"></script>
  <script src="/redprompt-client.js" defer></script>
  ```
  The old prototype `game/public/mission-overlay.js` is no longer loaded (file left in place, harmless). Backup: `game/index.html.bak`.

## What the client does (`redprompt/client/redprompt-client.ts`)

Wires `@redprompt/bridge/browser` + `@redprompt/overlay` into the page:

- **Memory**: `WasmMemoryAdapter(() => window.Module)` — reads/writes `HEAP32`/`HEAPF32`.
- **Cheats**: wraps global `window.typeCheat` (from `public/modules/cheats.js`); falls back to synthetic key events.
- **Addresses**: `parseAddressBook(addresses.json)` — bundled inline (engine `vc-sky-en-v6`): money `0x361c50`, pedPtr `0x361bb0`, pos offsets `x 0x34 / y 0x38 / z 0x3C`, health `+0x350`.
- **Transport**: reconnecting `WebSocket` to Core `/ws` (auth via session cookie, `credentials:include`). Queues outbound while closed.
- **Overlay**: mounts `<redprompt-laptop>` web component; **P** toggles it (handled inside the element). `CoreApiClient(coreBaseUrl)` drives login/levels/start-lab/submit-key/hints.
- **Loops**: once `window.Module.HEAP32/HEAPF32` are ready → `startLoops(1000, 2000)` = position telemetry every 1 s, money reconcile (DB→RAM, one-way) every 2 s.
- **Hooks**: `onNotify`/`onUnlockZone` → laptop banner; `state` push → `laptop.setPlayerState` + bridge reconcile; `effect` → `applyEffect` + `effect.ack`.
- Exposes `window.RedPrompt = { bridge, laptop, api, transport, addresses }` for debugging.

### Config override (optional, set BEFORE the script)
```js
window.REDPROMPT_CONFIG = { coreBaseUrl: "http://app.lvh.me", wsUrl: "ws://app.lvh.me/ws" };
```
Default = same origin as the page. For local split dev (game on Vite :5173, Core behind Traefik on `app.lvh.me`) set the override.

## Rebuilding the bundle

The bundle is produced by esbuild with a node-shim plugin that inlines the 4 contract schemas (contracts' validator uses `node:fs` to load them, which is not browser-safe).

```bash
cd redprompt
npm i -g pnpm@10.8.1          # device has node 22, no pnpm
pnpm install
pnpm -r build                # builds all packages' dist (client imports from dist)
node client/build.mjs        # → client/redprompt-client.js
# copy to game:
cp client/redprompt-client.js ../game/public/redprompt-client.js
```
Rebuild whenever `packages/bridge`, `packages/overlay`, `packages/contracts`, or `client/redprompt-client.ts` change.

## Verification done

- `pnpm -r build` clean (9 packages). `pnpm -r test` all green (contracts 9, victim-bot 2, bridge 1, runtime 1, cli 1, core 2, overlay 1).
- Bundle smoke-tested headless: valid `state` → RAM money written byte-exact; invalid messages ignored; `set_wanted`/`clear_wanted` → correct cheats typed + `effect.ack` sent; `notify` → HUD.

## Cleanup / notes

- Removed empty scaffold `packages/sandbox` (RCE sandbox actually lives in `packages/victim-bot/src/rce-sandbox.ts`).
- **Secrets**: no hardcoded production secrets. Session tokens, lab access tickets, per-instance `EVENT_SECRET`, and flags are all `crypto.randomBytes`; event-secret and flags stored only as hashes. Only dev default is `POSTGRES_PASSWORD=redprompt_dev` in `infra/compose.yaml` (overridable via env).
- **Not done (excluded by request)**: building out the 45 labs (P8). Lab plugin contract, SDK, agent sidecar, orchestrator isolation, and hidden gateway are all in place to receive them.
