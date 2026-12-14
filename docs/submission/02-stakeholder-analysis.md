# RedPrompt: Stakeholder Analysis

This analysis identifies who is affected by RedPrompt, what each group needs, and how the platform serves them. The user roles come from the platform itself (`player`, `instructor` and `admin` in the `users.role` column). The other groups are derived from the project's context as a DEPI graduation project in the Vulnerability Analyst and Penetration Tester track.

## 1. Stakeholder register

| Stakeholder | Role in the project | Main needs | How RedPrompt meets them |
| --- | --- | --- | --- |
| **Learners (players)** | Primary users who attack the labs | Realistic targets, clear progression, safe practice, feedback on progress | 25 real vulnerable apps, chapter-based unlocks, hints, XP and in-world rewards, isolated per-player instances |
| **Instructors and mentors** | Guide learners and review their work | See who solved what, review reports, add new exercises quickly | `instructor` role, `reports` table with reviewer and feedback, audit log of every claim, lab CLI with a template |
| **Platform administrators** | Run and maintain the range | Isolation, easy reset, observability, no secrets in code | Per-instance Docker networks, one-command reset, `audit_log`, secrets in `.env`, unified start script |
| **DEPI evaluators** | Assess the graduation project | Evidence that the work matches the track competencies | Documentation set, source code, live demo, test suites for each lab |
| **Project team** (Khaled Amr, Mohamed Khaled, Moaz Mohamed, Mostafa Eisa, Abdallah Farag, Asmaa Amr) | Design, build and document the platform | Clear architecture, contracts that stop rework, fast lab authoring | Contracts fixed first (P0), lab-as-plugin design, phase gates, decision log |
| **Employers hiring penetration testers** | Indirect beneficiaries | Juniors who can test real applications and explain findings | Labs mapped to OWASP Top 10, API and LLM risks; key structure from recon to proven impact |
| **Lab authors (future contributors)** | Extend the catalogue | A stable contract and tooling | `lab.yaml` contract, `lab-sdk` (`flag()`, `emit()`), `lab new / validate / test` |

## 2. Power and interest grid

| | **Low interest** | **High interest** |
| --- | --- | --- |
| **High power** | Employers (keep satisfied: align labs with real job skills) | DEPI evaluators, project team (manage closely) |
| **Low power** | Future lab authors (monitor: keep the contract documented) | Learners, instructors, administrators (keep informed and involved) |

## 3. Mapping to the track competencies

The track describes what a Vulnerability Analyst and Penetration Tester must do. Each line shows where RedPrompt exercises it.

| Track competency | Where RedPrompt covers it |
| --- | --- |
| Run network security tests within a defined framework | Every lab declares its scope in `lab.yaml`; the gateway only lets the owning player reach their instance, so testing stays inside an authorised boundary |
| Use the right test cases and tools for each segment type | Labs span web pages, REST and GraphQL APIs, SSO, WebSockets, XML parsers, build pipelines and LLM applications, each needing different tools (proxy, scripting, timing attacks) |
| Guide development teams on the vulnerabilities found | Each lab ships a brief and hints that explain the root cause; the `reports` table supports written findings with reviewer feedback |
| Identify improvement areas in security testing | Labs are structured as recon, mechanism, behaviour, exploitation and proven impact, which mirrors a test methodology and shows where a learner gets stuck |
| Coordinate with application teams on testing demands | Labs are built as a story of connected organisations; learners work out which system to test next from what they learned in the last one |
| Work with a distributed team | The platform is local-first and reproducible (one start script, Docker), so every member runs the same range |

## 4. Engagement plan

| Stakeholder | What they receive | When |
| --- | --- | --- |
| Learners | Lab briefs, hints, inbox messages, progress in the HUD | Continuously while playing |
| Instructors | Report submissions and audit trail | On each submitted report |
| Administrators | Start script, README, runbook | At setup and before each session |
| DEPI evaluators | Documentation, GitHub repository, presentation and video demo | At submission |
| Project team | Architecture document, decision log, changelog | Throughout development |
