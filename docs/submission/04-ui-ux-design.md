# RedPrompt: UI/UX Design

## 1. Design goals

1. **Keep the learner in the attack.** Every lab opens from where the learner already is, with the brief, the target and the key submission one keystroke apart.
2. **Make impact visible.** A solved key changes something the learner can see: money, a cleared wanted level, a new district, a new mission in the inbox.
3. **Never blur the trust boundary.** The platform UI and the lab under attack are visually and technically separate, so the learner always knows which one they are testing.
4. **Bilingual by default.** Story and onboarding in Egyptian Arabic, technical content (briefs, HTTP, payloads) in English, the way the field actually works.

## 2. Visual identity

The interface uses a dark terminal look called "Breach Noir".

| Token | Value | Use |
| --- | --- | --- |
| Background | `#06090f` | Launcher, terminal shell |
| Teal (primary) | `#35e0d0` | Active tab, brand dot, focus, success |
| Amber (accent) | `#ffb740` | Unread badges, warnings, locked targets |
| Type | Monospace for data (XP, money, flags, URLs), sans-serif for prose | |

## 3. User journey

```mermaid
flowchart LR
  A[Mission launcher] --> B[Arabic cold-open cinematic]
  B --> C[RP-TERM sign-in or register]
  C --> D[Inbox: first briefing]
  D --> E[Move through the city to the target]
  E --> F{Near target?}
  F -- locked --> G[Locked banner: complete the previous lab]
  F -- unlocked --> H[Breach sequence]
  H --> I[Lab opens full screen in isolated origin]
  I --> J[Recon, exploit, submit keys]
  J --> K[Core verifies, awards XP]
  K --> L[Effect in the world + next mission in inbox]
  L --> E
```

1. **Launch.** The mission launcher shows one primary action ("Start to play"). Game settings are folded under Advanced Setup so new users are not asked technical questions first.
2. **Cold-open.** On first registration a short cinematic plays: title cards, a redacted dossier, a map that draws the path between the targets, and a camera flyby of the four first districts. It can be skipped with Esc, Enter or a click.
3. **Sign-in.** The RP-TERM access node handles login and registration. The session check runs before the boot prompt so a returning user is not shown a sign-in screen they don't need.
4. **Briefing.** The first screen after sign-in is the inbox, with the story contact's message pointing to the first target.
5. **Approach.** Each target building is a zone. Walking up to a locked target shows a pulsing "not authorised" banner naming the lab. A target that is not yet unlocked shows a lock banner instead.
6. **Breach.** Entering an unlocked target plays a short "BREACHING NODE" sequence and opens the real web application full screen, with the key-submission panel below it. Esc returns the learner to the street cleanly.
7. **Impact.** When Core accepts a key, the HUD updates (XP, money, wanted level) and the next mission arrives in the inbox.

## 4. Screens

### 4.1 HUD pill

Always visible at the top of the game view: brand, rank and XP, money, wanted level (stars, or "CLEAN"), unread message count, and a "Terminal (P)" button.

### 4.2 RP-TERM terminal

Opened with **P**. A top bar shows the system name, the session state ("UNAUTHORIZED SESSION", or "BREACHED" with the lab name), the current chapter and progress. Five tabs:

| Tab | Content |
| --- | --- |
| Missions | Labs in the current chapter with status (locked, unlocked, in progress, completed) |
| Brief | Story and technical objective of the active lab, plus hints (each with a cost) |
| Browser | The lab's real web application in an embedded browser with its own tab bar and address bar |
| Keys | Objectives of the lab; flag submission and status of event keys |
| Inbox | Story messages; opening the tab marks them read |

### 4.3 Lab browser

The lab is shown in an `<iframe>` pointed at the lab instance's **own subdomain**, never the platform origin. A browser-style tab bar shows the target URL so the learner knows exactly which host they are attacking. The learner's own proxy (for example Burp Suite) works against the same URL.

<a id="lab-map"></a>
## 5. Lab map

| Tier | Target system | Category |
| --- | --- | --- |
| 1 | Ocean View Hotel | Information disclosure |
| 1 | Beach Scooter Rental | IDOR |
| 1 | Washington Beach Store | Reflected / DOM XSS |
| 1 | Lifeguard HQ Staff Portal | Security misconfiguration |
| 1 | Pole Position Club | Broken access control |
| 1 | Tourism Board | Open redirect |
| 1 | Beach Camera Archive | Directory listing |
| 1 | Pizza Stack Online | Business logic |
| 1 | Vice Surf Store | Cookie tampering |
| 1 | Beach Blog & Comments | Stored XSS (moderator bot) |
| 1 | Police Records Portal | SQL injection |
| 2 | Bridge Control | BFLA |
| 2 | Cab Dispatch | JWT algorithm confusion |
| 2 | Club Single Sign-On | OAuth / SSO |
| 2 | Radio Listener API | GraphQL batching |
| 2 | Bridge Security Office AI | Prompt injection, system prompt leakage |
| 2 | Bank AI Assistant | Excessive agency, tool-argument BOLA |
| 3 | Boatyard Logistics | SSRF |
| 3 | Customs Clearance | XXE |
| 3 | Print Works | SSTI and prototype pollution |
| 3 | Auto Auction | Race condition and mass assignment |
| 3 | Freight Gateway | HTTP request smuggling |
| 3 | Police Dispatch Channel | WebSocket authorisation |
| 3 | Build Pipeline | Dependency confusion |
| 3 | Smart City Core AI | RAG poisoning |

## 6. Accessibility and usability decisions

- **Keyboard first.** P opens and closes the terminal; Esc leaves a lab or skips the cinematic.
- **Interface languages.** The game shell ships nine locales (Arabic, English, German, Spanish, French, Hindi, Brazilian Portuguese, Russian, Simplified Chinese).
- **Safe rendering.** Every string in the terminal that comes from lab content goes through an escaping helper before it is rendered.
- **No hidden state changes.** The overlay only displays state. There is no button that changes the game directly, so what the learner sees always matches the database.
- **Performance.** The cinematic uses CSS and the Web Animations API with no per-frame JavaScript and no `backdrop-filter` over the game canvas.

## 7. Screenshots

_[Add screenshots captured during the demo recording: launcher, cold-open, sign-in, inbox, locked banner, breach sequence, lab browser with keys panel, HUD after an effect.]_
