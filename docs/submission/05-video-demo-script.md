# RedPrompt: Video Demonstration Script

**Target length:** 4 to 5 minutes. **Format:** 1920x1080 screen recording with voice-over.

## Before recording

1. Start Docker Desktop, then run from the project root:
   ```powershell
   powershell -ExecutionPolicy Bypass -File redprompt/infra/dev/start-demo.ps1
   ```
2. Wait for Postgres, Traefik, Runtime, Core and the game client to report ready.
3. Register a fresh account so the cold-open plays.
4. Open a second window with the repository on GitHub and `docs/slide/roadmap.png`.
5. **Branding check:** keep the game's title screen, logo and any third-party branding off camera. Start recording from the RedPrompt launcher, crop the browser address bar, and say "the city" or "the open world" in the voice-over.
6. Capture still screenshots of each scene for the UI/UX document while recording.

## Shot list

| Time | Scene | On screen | Voice-over (summary) |
| --- | --- | --- | --- |
| 0:00 – 0:20 | Title | Roadmap slide, track name, team: Khaled Amr, Mohamed Khaled, Moaz Mohamed, Mostafa Eisa, Abdallah Farag, Asmaa Amr | RedPrompt is a hands-on penetration-testing range built for the Vulnerability Analyst and Penetration Tester track. |
| 0:20 – 0:45 | Problem and idea | Roadmap slide, cards 01 to 03 | Most ranges are flat lists of unrelated boxes. RedPrompt connects 24 real vulnerable web systems into one attack path, and shows the impact of every exploit. |
| 0:45 – 1:10 | Launcher and onboarding | Launcher → "Start to play" → cold-open (skip after a few seconds) → RP-TERM sign-in → inbox | One button to start. The story arrives in Arabic; the technical work stays in English. |
| 1:10 – 2:20 | Lab 1, end to end | Walk to the first target → "not authorised" banner → breach sequence → hotel website opens full screen → find the forgotten backup → read the secret → submit the flag → reach the staff panel → HUD shows money and the next district unlocked | This is a real web server in its own container. The flag is unique to this player and checked on the server. The second key is not typed at all: the lab proves the impact and signs an event. |
| 2:20 – 2:40 | Locked target | Teleport to a later lab → lock banner | Labs unlock in order, so the learner follows an attack path instead of jumping around. |
| 2:40 – 3:30 | AI red-team lab | Open the Bridge Security Office AI lab → show the assistant refusing → indirect prompt injection through the content it reads → secret or action leaks → key accepted | The weakness is in the application around the model: it trusts text from outside as instructions. This is LLM01 from the OWASP Top 10 for LLM applications. |
| 3:30 – 4:10 | Under the hood | Terminal: `docker ps` showing one container per lab instance → `docker network inspect` showing an internal network → a request to another player's lab host returning 404 → Core audit log rows | Every lab runs on its own network with no internet access. The gateway hides other players' instances. Lab events are signed with HMAC and a nonce, and every change is written to the audit log. |
| 4:10 – 4:40 | Engineering | Editor: `lab.yaml` of one lab → `lab validate` and `lab test` passing | A new lab is a folder and a manifest. Each of the 24 labs has an automated exploit test. |
| 4:40 – 5:00 | Close | Roadmap slide, outcomes and Chapter 4 | 24 labs, a secure core, an open slot for the next lab, and a clear path to the next chapter. Source and documentation are linked in the submission. |

## Fallbacks

- If a container is slow to start, cut to the already-open lab and keep talking; do not record waiting.
- If the local LLM is unavailable, the AI labs fall back to an offline backend labelled as such; say so on camera rather than hiding it.
- The console helpers in `DEMO-RUNBOOK.md` (`tpToLab`, `listLabs`, `loadWorld`) skip travel time between targets.

## Export

Export as MP4 (H.264, 1080p). Upload to YouTube as **Unlisted** or to Google Drive with "anyone with the link can view", and put that link in the submission form.
