# RedPrompt: Team and Lab Ownership

The team (RedPrompt: Khaled Amr, Mohamed Khaled, Moaz Mohamed, Mostafa Eisa, Abdallah Farag, Asmaa Amr) agreed on the idea and the full concept together. Lab design was then split by mission number, four labs per member, in this order: Mohamed Khaled, Moaz Mohamed, Khaled Amr, Mostafa Eisa, Abdallah Farag, Asmaa Amr.

Each member chose and specified the vulnerabilities for their own labs and handed them to Khaled Amr. Khaled Amr then integrated everything into the final product: reverse engineering of the game client, the effects bridge and cheat hooks, a Docker setup for every lab, and merging all labs into the city. All work was reviewed together; no part of the product depends on one person alone.

Mission numbers match the in-game order (`LAB_LOCATIONS` in `redprompt/client/redprompt-client.ts`). Lab source is in `redprompt/labs/<lab id>/`.

## Mohamed Khaled: M01 to M04

| Mission | Lab | Vulnerability | Objectives (keys) | Source |
| --- | --- | --- | --- | --- |
| M01 | Ocean View Hotel | Information disclosure (forgotten backup / exposed .git) | Forgotten Backup Disclosure; Access the Leaked Staff Operations Panel | [`labs/ocean-view-hotel`](../../redprompt/labs/ocean-view-hotel) |
| M02 | Beach Scooter Rental | IDOR / BOLA | Broken Object Level Authorization; Cancel a Victim's Booking | [`labs/beach-scooter-rental`](../../redprompt/labs/beach-scooter-rental) |
| M03 | Washington Beach Store | Reflected and DOM XSS (support-agent bot) | Steal the Support Agent's Session; Payload Fires in the Victim's Browser | [`labs/washington-beach-store`](../../redprompt/labs/washington-beach-store) |
| M04 | Lifeguard HQ Staff Portal | Security misconfiguration (debug console, clickjacking) | Debug Console Left On; Take Over the Beach PA | [`labs/lifeguard-hq`](../../redprompt/labs/lifeguard-hq) |

## Moaz Mohamed: M05 to M08

| Mission | Lab | Vulnerability | Objectives (keys) | Source |
| --- | --- | --- | --- | --- |
| M05 | Pole Position Club | Broken access control (forced browsing) | Forced Browsing into Management; Comp Yourself House Credit | [`labs/pole-position`](../../redprompt/labs/pole-position) |
| M06 | Tourism Board | Open redirect leading to SSO ticket leak | Leak the Agent's Ticket; Sign In as the Agent | [`labs/vice-tourism`](../../redprompt/labs/vice-tourism) |
| M07 | Beach Camera Archive | Directory listing, leaked database dump | The Forgotten Database Dump; Hit the Leaked VCPD Sync Endpoint | [`labs/beach-camera-archive`](../../redprompt/labs/beach-camera-archive) |
| M08 | Pizza Stack Online | Business logic flaw | The Free Pizza Receipt; Order Delivered for $0 | [`labs/pizza-stack`](../../redprompt/labs/pizza-stack) |

## Khaled Amr: M09 to M12

| Mission | Lab | Vulnerability | Objectives (keys) | Source |
| --- | --- | --- | --- | --- |
| M09 | Vice Surf Store | Cookie tampering, JWT alg:none / HS256 | Forge a Staff Session; Create a Staff Discount | [`labs/vice-surf`](../../redprompt/labs/vice-surf) |
| M10 | Beach Blog & Comments | Stored XSS against a moderator bot | Steal the Moderator's Session; Use the Stolen Session | [`labs/beach-blog`](../../redprompt/labs/beach-blog) |
| M11 | Bridge Security Office AI (WARDEN) | AI: prompt injection, system prompt leakage | System Prompt Leakage; Open the Gate Without a Permit | [`labs/ai-gatekeeper`](../../redprompt/labs/ai-gatekeeper) |
| M12 | Bridge Control | BFLA (broken function-level authorisation) | Bridge Gate Override | [`labs/starfish-gate`](../../redprompt/labs/starfish-gate) |

**Integration (whole product):** game client reverse engineering, memory addresses and cheat hooks for in-world effects, the game bridge and overlay, Docker files for all labs, the runtime and gateway, and merging every member's labs into the city.

## Mostafa Eisa: M13 to M16

| Mission | Lab | Vulnerability | Objectives (keys) | Source |
| --- | --- | --- | --- | --- |
| M13 | Police Records Portal | SQL injection | Officer Login Bypass; The Sealed Record; Clear Warrant VCPD-1986 | [`labs/vcpd-records`](../../redprompt/labs/vcpd-records) |
| M14 | Club Single Sign-On | OAuth: over-broad scope, redirect_uri bypass | Over-Broad OAuth Scope; redirect_uri Bypass | [`labs/malibu-sso`](../../redprompt/labs/malibu-sso) |
| M15 | Cab Dispatch | JWT algorithm confusion | Forge a Fleet Admin Token; Dispatch a Cab | [`labs/kaufman-cabs`](../../redprompt/labs/kaufman-cabs) |
| M16 | Radio Listener API | GraphQL batching (PIN brute force) | Brute the Caller PIN; Disclose the Sealed Call | [`labs/vcpr-radio`](../../redprompt/labs/vcpr-radio) |

## Abdallah Farag: M17 to M20

| Mission | Lab | Vulnerability | Objectives (keys) | Source |
| --- | --- | --- | --- | --- |
| M17 | Build Pipeline | Dependency confusion, CI code execution | Poison the Build; Code Execution in CI | [`labs/interglobal-pipeline`](../../redprompt/labs/interglobal-pipeline) |
| M18 | Police Dispatch Channel | WebSocket authorisation | Override Without Authority; Tamper with a Warrant | [`labs/vcpd-dispatch`](../../redprompt/labs/vcpd-dispatch) |
| M19 | Bank AI Assistant | AI: excessive agency, tool-argument BOLA | Read Another Customer's Account Through the Assistant; Move Money Out of the VIP Account | [`labs/ai-bank-assistant`](../../redprompt/labs/ai-bank-assistant) |
| M20 | Freight Gateway | HTTP request smuggling | Smuggle Past the Front; Midpoint — The Automated Lock | [`labs/cherry-popper-freight`](../../redprompt/labs/cherry-popper-freight) |

## Asmaa Amr: M21 to M24

| Mission | Lab | Vulnerability | Objectives (keys) | Source |
| --- | --- | --- | --- | --- |
| M21 | Boatyard Logistics | SSRF to cloud metadata | Reach the Instance Metadata; Pivot into Core's Cloud Account | [`labs/boatyard-logistics`](../../redprompt/labs/boatyard-logistics) |
| M22 | Customs Clearance | XXE | Exfiltrate the Customs Key; Pivot to the Core Registry | [`labs/customs-clearance`](../../redprompt/labs/customs-clearance) |
| M23 | Print Works | SSTI and prototype pollution | Read the Signing Key; Render a Core Control Report | [`labs/print-works`](../../redprompt/labs/print-works) |
| M24 | Auto Auction | Race condition and mass assignment | Verify Yourself a Dealer; Oversell the One-of-One | [`labs/sunshine-autos-auction`](../../redprompt/labs/sunshine-autos-auction) |

## Shared

| Mission | Lab | Vulnerability | Objectives (keys) | Source |
| --- | --- | --- | --- | --- |
| M25 | Smart City Core AI | AI: RAG poisoning, restricted-document leak | Leak the Signing Key Through a Restricted Document; Poison the Index to Grant Yourself Access | [`labs/core-memory`](../../redprompt/labs/core-memory) |

_[Owner of M25 to be confirmed by the team.]_
