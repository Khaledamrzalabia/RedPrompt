# RedPrompt: Project Planning

**DEPI track:** Infrastructure & Security, Vulnerability Analyst and Penetration Tester
**Team:** RedPrompt (Khaled Amr, Mohamed Khaled, Moaz Mohamed, Mostafa Eisa, Abdallah Farag, Asmaa Amr)

## 1. Problem

Penetration-testing skills are learned by doing, but most training ranges are a flat list of unrelated challenges. Learners solve a box, read a flag, and move on, with no sense of how one weakness leads to the next inside a real organisation. They also rarely practise the newer attack surface: applications built around large language models.

## 2. Solution

RedPrompt is a hands-on penetration-testing range. Each lab is a real, deliberately vulnerable web application running in its own isolated Docker container. Labs are grouped into chapters of rising difficulty, and solving one lab unlocks the next, so the learner follows an attack path across connected targets instead of solving isolated puzzles.

The labs sit inside an open 3D city that acts as the presentation layer. A learner walks to a building, opens an in-game terminal, attacks the organisation's real web system, and sees the result of the exploit in the world (money, unlocked districts, a cleared wanted level). The city is only the frame. All the security content lives in the labs and the platform behind them.

## 3. Objectives

1. Teach the vulnerability classes a junior penetration tester meets on the job: the OWASP Top 10 web risks, API and authentication flaws, server-side attacks, and the OWASP Top 10 for LLM applications.
2. Make every exploit real: the vulnerable logic runs on a server, and flags are never checked in the browser.
3. Keep the platform itself secure while the labs are deliberately insecure (isolated networks, signed lab events, hashed flags, audit log).
4. Make labs easy to add: a new lab is a folder with a manifest, with no change to the core platform.

## 4. Scope

**In scope (delivered):**

- 24 playable labs across three difficulty tiers (see section 6), with slot 25 left open to show how a new Docker lab plugs in.
- Core service: accounts, progression, keys and scoring, hints, story inbox, effects, audit log, WebSocket state sync.
- Lab runtime: per-player Docker instances, isolated networks, reset and teardown, access gateway.
- Victim bots for client-side labs (XSS, CSRF-style scenarios) and an RCE sandbox.
- In-game terminal overlay (missions, brief, lab browser, key submission, inbox) and a bilingual (Arabic and English) story layer.
- A developer CLI to scaffold, validate and test labs.

**Out of scope for this release:**

- Labs 26 to 45 from the original catalogue (designed, not built).
- Instructor report review screens (the database table exists; the UI does not).
- Public multi-tenant hosting. The release runs locally on Docker Desktop.

## 5. Architecture summary

The platform has three layers.

| Layer | Component | Responsibility | Technology |
| --- | --- | --- | --- |
| Client | Game client and bridge | Renders the city, reads player position, applies effects | Vite, WebAssembly, JavaScript |
| Client | Overlay (RP-TERM) | Terminal UI: missions, brief, lab browser, keys, inbox | TypeScript, Web Components |
| Core | Game State Engine | Auth, progression, keys, XP, wallet, effects, audit, story | Node.js 22, Fastify 5, PostgreSQL |
| Runtime | Lab Runtime | Start, stop and reset each lab per player; access gateway | Node.js, Docker API, Traefik v3 |
| Labs | Lab apps and `lab-agent` sidecar | The vulnerable systems; the sidecar signs lab events with HMAC | Any language, one container per lab |
| Shared | Victim bots, MailHog, Ollama | Simulated victims, local email, local LLM for AI labs | Playwright/jsdom, MailHog, Ollama |

Guiding rules, fixed before any code was written:

1. The database is the only source of truth. State flows one way: database to game, never back.
2. Every vulnerability lives on a real server. Nothing is validated in the frontend.
3. A lab is a plugin with a fixed contract (`lab.yaml`, container, events). The core knows nothing about lab internals.
4. Isolation is mandatory: each lab instance has its own Docker network with no egress.
5. Every state change is recorded in the audit log with its evidence.

## 6. Delivered labs

| Tier | Difficulty | Labs | Vulnerability classes |
| --- | --- | --- | --- |
| 1 | Simple (one medium) | 11 | Information disclosure, IDOR, reflected and stored XSS, security misconfiguration, broken access control, open redirect, directory listing, business logic, cookie tampering, SQL injection |
| 2 | Medium | 6 | BFLA, JWT algorithm confusion, OAuth/SSO flaws, GraphQL batching, AI prompt injection, AI excessive agency |
| 3 | High | 7 | SSRF, XXE, SSTI with prototype pollution, race condition with mass assignment, HTTP request smuggling, WebSocket authorisation, dependency confusion |

Tiers are the difficulty tiers declared in each lab's `lab.yaml`. The roadmap slide groups the same 24 labs by story chapter (missions M01 to M10, M11 to M20, M21 to M24). Slot 25 is left open on purpose as the extension point for the next lab. The full list with each lab's target and category is in [04-ui-ux-design.md](04-ui-ux-design.md#lab-map) and in `redprompt/labs/*/lab.yaml`.

## 7. Team and responsibilities

The team agreed on the idea and the full concept together. Lab design was then split by mission number, four labs per member in a fixed order. Each member chose and specified the vulnerabilities for their own labs and handed them to Khaled Amr for integration.

| Member | Labs (mission numbers) | Additional responsibility |
| --- | --- | --- |
| Mohamed Khaled | M01 – M04 | Vulnerability design for his labs |
| Moaz Mohamed | M05 – M08 | Vulnerability design for his labs |
| Khaled Amr | M09 – M12 | Game integration: reverse engineering of the game client, effects bridge, Docker files for every lab, merging all labs into the final product |
| Mostafa Eisa | M13 – M16 | Vulnerability design for his labs |
| Abdallah Farag | M17 – M20 | Vulnerability design for his labs |
| Asmaa Amr | M21 – M24 | Vulnerability design for her labs |

All work was reviewed and refined together; no part of the product depends on one person alone. Each member's labs, vulnerabilities and objectives are listed in [06-team-and-lab-ownership.md](06-team-and-lab-ownership.md).

## 8. Work breakdown and phases

Each phase had an exit gate that had to pass before the next one started.

| Phase | Output | Exit gate | Status |
| --- | --- | --- | --- |
| P0 Contracts | Schemas for `lab.yaml`, events and effects, plus a validator | Validator passes on a sample `lab.yaml` | Done |
| P1 Core | Database, modules, event bus, WebSocket, auth, audit | Login, state and an effect delivered over WebSocket | Done |
| P2 Bridge | Money, position and cheat handlers driven by `addresses.json` | An effect from Core appears in the game | Done |
| P3 Runtime and isolation | Docker networks, gateway, per-player instances, reset | Isolated instance; gateway rejects unowned requests | Done |
| P4 Bots and sandbox | Victim bot, RCE sandbox, MailHog | XSS bot and isolated RCE run safely | Done |
| P5 Overlay | Terminal, lab browser, P hotkey, inbox | A full lab played from inside the game | Done |
| P6 CLI and template | `lab new / validate / test` | A new lab created from the template | Done |
| P7 First chain | SQL injection lab chained to a bridge-control lab | Complete chain with effect and district unlock | Done |
| P8 Remaining labs | Chapters 1 to 3 | Each lab passes validate and self-test | 24 labs done, slot 25 open |

## 9. Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| A lab exploit escapes into the platform | Platform compromise | Per-instance Docker networks with no egress, non-root, read-only, `cap-drop ALL`, `no-new-privileges`, optional gVisor |
| Learner forges a lab-completion event | Fake progress | Events signed with a per-instance HMAC key held by a separate sidecar, with timestamp and nonce |
| Flag sharing or brute force | Unfair scoring | Flags unique per instance, stored hashed, constant-time compare, rate limits, each key counted once |
| Cross-origin attacks from a lab reach the platform session | Account takeover | Each lab instance on its own subdomain; platform cookie is `HttpOnly`, `Secure`, `SameSite=Strict` |
| AI labs behave unpredictably | Unsolvable or trivially solved labs | Vulnerability is in the application harness, not the model; offline and scripted fallbacks for testing |
| Game engine is closed (WebAssembly without source) | Limited in-world features | All teaching content lives in the overlay and labs; the city is used only for movement and effects |

## 10. Roadmap

The project roadmap slide is in [`docs/slide/roadmap.png`](../slide/roadmap.png). Next steps after this release:

1. Chapter 4 (critical systems): long exploitation chains and sandboxed RCE labs.
2. Instructor dashboard for report review and cohort progress.
3. Hosted deployment for a full DEPI cohort.
