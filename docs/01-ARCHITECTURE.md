# RedPrompt — المعمارية الكاملة للمنصة

Dec 2, 2026 · @Khaled Amr

## 1. نظرة عامة

CyberCity منصة تدريب Web Pentest وRed Teaming. اللاعب بيتحرك في Vice City، وبيهاجم أنظمة ويب حقيقية معزولة، ونتيجة كل استغلال بتظهر جوه اللعبة. المعمارية مبنية على إن **المحتوى (الـ Labs) منفصل تمامًا عن الأساس (Core)**: إضافة Lab جديد = فولدر + manifest، من غير أي تعديل في الـ Core.

**المبادئ الحاكمة:**

1. **الـ DB هي مصدر الحقيقة الوحيد.** اللعبة (RAM) مجرد عرض للحالة، ومفيش أي قيمة بتطلع من الـ RAM للـ DB.
2. **كل ثغرة حقيقية على سيرفر حقيقي.** مفيش منطق ثغرات في المتصفح، ومفيش flags بتتحقق في الـ Frontend.
3. **Lab = Plugin.** كل Lab ليه عقد ثابت (Contract): manifest، وcontainer، وأحداث بيبعتها. الـ Core ميعرفش تفاصيل أي Lab.
4. **عزل إلزامي.** كل Lab على شبكة Docker خاصة بيه، ومفيش Lab يوصل للـ Core DB أو لـ Lab تاني إلا لو الـ manifest طلب ده صراحة.
5. **كل تغيير في الحالة بيتسجل** في Audit Log ومعاه الإثبات.

**حدود اللعبة (wasm مقفول من غير source):**

| نقدر | مش نقدر |
| --- | --- |
| نقرا موقع اللاعب والصحة والفلوس من الـ RAM (اتأكد عمليًا) | نضيف مباني أو NPCs أو markers جوه العالم |
| نكتب الفلوس في الـ RAM (اتأكد عمليًا) | نعمل مهمات بقصة جوه الـ engine |
| نبعت cheats جوه الـ engine (Wanted، سلاح، عربية، صحة) | نتحكم في الكباري بين الجزر (لسه محتاج بحث) |
| نرسم أي واجهة فوق اللعبة (Overlay) |  |
|  |  |

يعني العالم = المسرح والأثر، وكل المحتوى التعليمي في الـ Overlay والـ Labs.

## 2. المكوّنات الرئيسية

المنصة 3 طبقات: صفحة اللعبة في متصفح اللاعب، والـ Core في النص، والـ Labs المعزولة تحت.

&#91;embedded content: المعمارية · 3 طبقات\]

اللاعب بيكلّم الـ Labs مباشرة، والـ Labs بتبلّغ الـ Core بالنتايج، والـ Core بيدفع الأثر للعبة. مفيش اتجاه عكسي من اللعبة للـ Core غير موقع اللاعب.

| المكوّن | المسؤولية | التقنية |
| --- | --- | --- |
| Game Client | صفحة اللعبة والـ engine وتقديم ملفات اللعبة | Vite + wasm |
| Game Bridge | قراءة الموقع، وتنفيذ الـ Effects في الـ RAM | JS جوه الصفحة |
| Overlay | اللابتوب: المهمات، الـ Keys، الـ Hints، الإيميل، فتح الـ Lab | TypeScript + Web Components |
| Game State Engine | الحسابات، التقدم، الـ Keys، الـ XP، الـ Effects، الـ Audit | Node.js (Fastify) + PostgreSQL |
| Lab Runtime | تشغيل وإيقاف وReset لكل Lab لكل لاعب | Docker API |
| Lab Apps | الأنظمة اللي بتتهاجم | أي لغة، container مستقل |
| Victim Bots | مستخدمين وهميين للثغرات اللي محتاجة ضحية | Playwright |
| Shared Services | إيميل محلي، خدمات داخلية وهمية، reverse proxy | MailHog، Traefik |

## 3. Game Integration Layer

الـ Bridge هو الحتة الوحيدة اللي بتلمس ذاكرة اللعبة، وبيتعامل مع الـ Core كمنفّذ أوامر: يستقبل **Effects** وينفّذها، ويبعت **Telemetry** (الموقع بس).

**عناوين الذاكرة (engine `vc-sky-en-v6`):**

| القيمة | العنوان | الحالة |
| --- | --- | --- |
| الفلوس (Int32) | `0x361c50` | اتأكد: قراءة وكتابة |
| مؤشر اللاعب `ped` | `read_i32(0x361c50 - 0xA0)` | اتأكد |
| الصحة (Float32) | `ped + 0x350` | اتأكد |
| الموقع X/Y/Z (Float32) | `ped + 0x34 / 0x38 / 0x3C` | اتأكد: بيتغير مع الحركة |
| Wanted level | — | عن طريق cheats لحد ما نلاقي العنوان |

العناوين دي بتتحط في ملف واحد `bridge/addresses.json` مربوط بنسخة الـ engine. لو الـ engine اتغير، بنغيّر الملف ده بس.

**Effects (اللي الـ Core يقدر يطلبه):** `set_money`، `add_money`، `set_wanted`، `clear_wanted`، `give_weapon`، `spawn_vehicle`، `set_health`، `teleport`، `notify` (رسالة في الـ Overlay)، `unlock_zone`. كل Effect ليه handler واحد في الـ Bridge، وإضافة Effect جديد = handler جديد.

**Zones:** كل مؤسسة في المدينة ليها منطقة (مركز + نصف قطر) في `world/zones.yaml`. الـ Bridge بيبعت الموقع كل ثانية، والـ Core بيحدد اللاعب دخل أنهي Zone، وده بيفعّل المهمات المرتبطة بيها.

**مبدأ المصالحة (Reconciliation):** الـ Bridge بيقارن الفلوس في الـ RAM بالقيمة اللي الـ Core بعتها كل ثانيتين، ولو اتغيرت بإيد اللاعب بيرجّعها. الفلوس اللي بيكسبها من اللعب العادي بتتحسب كرصيد منفصل (`game_cash`) مالوش أي تأثير على التقدم أو المهمات.

## 4. Game State Engine (Core)

الـ Core هو الحَكَم الوحيد: هو اللي بيقرر المهمة اتحلّت ولا لأ، والـ Key صح ولا غلط، والأثر يتطبق ولا لأ. ومقسوم لـ modules مستقلة، كل واحد ليه جداوله وAPIs بتاعته:

| Module | المسؤولية |
| --- | --- |
| `auth` | التسجيل والدخول والأدوار (player, instructor, admin) |
| `catalog` | تحميل الـ Labs من الـ manifests والتحقق منها |
| `progress` | حالة كل Level لكل لاعب، وقواعد الـ Unlock |
| `keys` | استقبال الـ Keys (hash + rate limit)، والـ Keys اللي بتتحقق أوتوماتيك من أحداث الـ Lab |
| `scoring` | XP كـ transactions، والـ Ranks، والـ Leaderboard |
| `hints` | التلميحات المتدرجة وخصم النقط |
| `reports` | التقارير ومراجعة الأدمن |
| `effects` | تحويل الإنجازات لـ Effects وإرسالها للـ Bridge |
| `world` | الـ Zones وموقع اللاعب |
| `labs` | طلب تشغيل/إيقاف/Reset للـ Lab Runtime |
| `audit` | تسجيل كل حدث بإثباته |

**الواجهات:**

- `Public API` (HTTP) للـ Overlay: `/api/me`، `/api/levels`، `/api/levels/:id/start`، `/api/keys/submit`، `/api/hints/:id/reveal`، `/api/reports`.
- `Realtime` (WebSocket) للـ Bridge والـ Overlay: الـ Core بيبعت `state`، `effect`، `notify`؛ والـ Bridge بيبعت `telemetry.position` بس.
- `Lab Events API` (داخلي فقط، على شبكة منفصلة): الـ Lab بيبعت أحداث موقّعة بـ HMAC بمفتاح خاص بكل instance، زي `objective.completed` و`state.changed`.

**Event Bus داخلي:** كل module بيتكلم مع التاني بأحداث (`key.accepted` → `scoring` و`progress` و`effects` و`audit`)، مش باستدعاء مباشر. ده بيخلي إضافة سلوك جديد (Achievement جديد مثلًا) = مستمع جديد، من غير ما نلمس الكود القديم.

## 5. Lab Plugin Contract

كل Lab فولدر مستقل تحت `labs/`، والـ Core بيكتشفه أوتوماتيك. العقد ده ثابت، وأي Lab بيلتزم بيه بيشتغل من غير أي تعديل في الـ Core.

```
labs/vc-bank/
  lab.yaml            # الـ manifest
  app/                # التطبيق نفسه + Dockerfile
  seed/               # بيانات وهمية بتتحمّل في كل Reset
  bots/               # (اختياري) سكريبتات الـ Victim bot
  content/            # brief.md, hints.md, solution.md, report-reference.md
  tests/              # اختبار إن الـ Lab قابل للحل والـ Reset شغال
```

**محتوى `lab.yaml`:**

```yaml
id: vc-bank
title: Vice City Bank
zone: downtown-bank          # من world/zones.yaml
difficulty: medium           # simple | medium | high | critical
unlock: { after: [vcpd-records], keys_required: 3 }
runtime:
  scope: per-player          # per-player | shared
  services:
    app: { build: ./app, port: 8080, public: true, host: bank }
  needs: [mailhog]           # خدمات مشتركة الـ Lab محتاجها
  limits: { cpu: 0.5, memory: 256m, egress: none }
keys:
  - { id: k1, kind: flag,  points_tier: medium }
  - { id: k5, kind: event, event: impact.proven }   # بتتحسب من حالة السيرفر
effects:
  on_complete: [ { type: add_money, amount: 1000 } ]
hints: content/hints.md
```

**نوعين من الـ Keys:**

- `flag`: الـ Lab بيولّد قيمة فريدة لكل لاعب في كل instance (مش ثابتة)، والـ Core بيخزّن الـ hash بس. كده مينفعش لاعب ياخد Key من تاني.
- `event`: الـ Lab نفسه بيرصد إن الحالة اتغيّرت فعلًا وبيبعت حدث موقّع للـ Core. ده لمراحل الـ Impact.

**دورة حياة الـ Lab:** `provision` (الـ Runtime يبني الـ instance ويحقن `INSTANCE_ID` و`EVENT_SECRET` والـ flags) → `ready` (health check) → `active` → `reset` (الـ DB بترجع للـ seed) → `teardown` (بعد مدة خمول).

**SDK صغير للـ Labs** (`packages/lab-sdk`) بيديهم دالتين: `emit(event, evidence)` و`flag(keyId)`. كاتب الـ Lab مش محتاج يعرف أي حاجة عن الـ Core.

## 6. Lab Runtime والعزل

كل Lab instance بيشتغل في containers معزولة على شبكة Docker خاصة بيه، والـ Runtime هو الوحيد اللي بيكلّم Docker.

| الشبكة | مين عليها | القاعدة |
| --- | --- | --- |
| `edge` | Traefik + الـ Core + الجزء العام من كل Lab | اللاعب بيدخل من هنا بس |
| `core-internal` | الـ Core + PostgreSQL | مفيش أي Lab عليها |
| `lab-<instance>` | كل services الـ Lab ده والـ bots بتاعته | معزولة عن أي Lab تاني |
| `events` | الـ Labs + نقطة واحدة بس من الـ Core (Lab Events API) | اتجاه واحد، والأحداث موقّعة |

**التوجيه:** كل instance ليه hostname خاص بيه (`bank-<player>.lvh.me`) عن طريق Traefik، فاللاعب بيشوف تطبيق حقيقي على دومين حقيقي، وBurp بيشتغل عليه عادي.

**حدود كل container:** CPU وmemory محدودين من الـ manifest، مفيش نت برّه (`egress: none` هو الافتراضي)، filesystem read-only ما عدا volume الـ DB، وuser مش root، و`no-new-privileges`. الـ Labs اللي فيها تنفيذ أوامر بتاخد مستوى عزل أعلى (gVisor لو متاح) وبتتعمل لها Reset كامل بعد كل جلسة.

**نطاق الـ instance:** `per-player` لأي Lab بيتغيّر فيه حالة (وده الافتراضي)، و`shared` للـ Labs اللي بتقرا بس. الـ instances الخاملة بتقفل بعد مدة محددة علشان الموارد.

**Victim Bots:** كل Lab محتاج "مستخدم تاني" بيعرّف bot في `bots/`، والـ Runtime بيشغّله على نفس شبكة الـ Lab، من غير أي وصول للنت أو لشبكات تانية.

## 7. Data Model (Core DB)

الـ Core DB فيها حالة المنصة بس، وبيانات الـ Labs نفسها في DBs الـ Labs. الأرصدة والـ XP بتتحسب دايمًا من جداول transactions، مش من رقم متخزّن.

| الجدول | أهم الأعمدة | الغرض |
| --- | --- | --- |
| `users` | id, username, email, password\_hash, role, created\_at | الحسابات والأدوار |
| `labs` | id, version, zone, difficulty, manifest\_json, enabled | نسخة من الـ manifests المحمّلة |
| `lab_keys` | id, lab\_id, key\_id, kind, points | تعريف الـ Keys |
| `lab_instances` | id, lab\_id, user\_id, status, host, event\_secret\_hash, started\_at | الـ instances الشغالة |
| `instance_flags` | instance\_id, key\_id, flag\_hash | الـ flags الفريدة لكل instance |
| `progress` | user\_id, lab\_id, status, keys\_found, completed\_at | حالة كل Level |
| `key_claims` | user\_id, lab\_key\_id, instance\_id, source (flag/event), evidence\_json, at | الـ Keys اللي اتلقت |
| `xp_ledger` | user\_id, delta, reason, ref\_id, at | كل حركة XP |
| `wallet_ledger` | user\_id, delta, reason, ref\_id, at | فلوس اللعبة الرسمية |
| `player_state` | user\_id, wanted, unlocked\_zones, last\_position | الحالة اللي بتتعرض في اللعبة |
| `effects_queue` | id, user\_id, type, payload, status, created\_at, applied\_at | الـ Effects اللي رايحة للـ Bridge |
| `hints_revealed` | user\_id, lab\_id, hint\_no, cost, at | التلميحات المستخدمة |
| `reports` | id, user\_id, lab\_id, body\_json, status, reviewer\_id, feedback | التقارير والمراجعة |
| `achievements`, `user_achievements` | id, rule / user\_id, achievement\_id, at | الإنجازات |
| `audit_log` | id, actor, action, target, data\_json, at | سجل كل حاجة، append-only |

الفلوس اللي بتظهر في اللعبة = `SUM(wallet_ledger.delta)`، والـ XP = `SUM(xp_ledger.delta)`. أي مراجعة أو تصحيح بيتعمل بـ transaction عكسية، مش بتعديل رقم.

## 8. أمان المنصة نفسها

الثغرات موجودة جوه الـ Labs بس، والـ Core لازم يكون محمي بمستوى production. الاستثناء الوحيد المقصود هو الـ Ghost Level، وهو معزول عن التقدم والنقط الحقيقية.

- **المصادقة:** كلمات السر بـ Argon2id، وsession cookie بـ `HttpOnly` و`Secure` و`SameSite=Strict`، واسمها مختلف عن أي cookie جوه الـ Labs.
- **فصل الـ Origins:** المنصة على دومين، وكل Lab instance على subdomain منفصل، فأي ثغرة متصفح جوه Lab متقدرش تلمس session المنصة.
- **الـ Keys:** hash في الـ DB، والمقارنة بـ constant-time، وrate limit لكل لاعب ولكل Lab، والـ Key بتتحسب مرة واحدة.
- **أحداث الـ Labs:** موقّعة بـ HMAC بمفتاح لكل instance، وفيها timestamp وnonce علشان متتعادش. المفتاح مش متاح للاعب حتى لو خد تحكم كامل في تطبيق الـ Lab، لأن التوقيع بيتعمل في sidecar منفصل (`lab-agent`) مش جوه التطبيق.
- **الـ WebSocket:** مربوط بـ session اللاعب، والـ Bridge مابيقدرش يبعت غير telemetry الموقع. أي رسالة تانية منه بتترفض.
- **الأسرار:** في `.env` مش في الكود، ومفيش secret مشترك بين الـ Labs (بعكس الـ prototype الحالي).
- **الـ Overlay:** بيعرض الحالة بس، ومفيش فيه أي زرار بيغيّر حالة اللعبة مباشرة (زرار Test Cheat موجود في وضع التطوير بس).
- **قايمة الـ cheats والـ memory editor** اللي في `cheats.js` مقفولة في وضع التدريب، والـ Bridge بيستخدم الدوال بتاعتها من الداخل.
- **المراقبة:** كل تغيير في الحالة في `audit_log`، وlogs الـ services بتتجمّع في مكان واحد.

## 9. هيكل الـ Repository والـ Tooling

ريبو واحد (monorepo)، كل حاجة فيه ليها مكان واحد معروف:

```
cybercity/
  apps/
    core/              # Game State Engine (Fastify + PostgreSQL)
    runtime/           # Lab Runtime (بيكلّم Docker)
    game/              # صفحة اللعبة (فولدر game الحالي)
  packages/
    bridge/            # Game Bridge + addresses.json
    overlay/           # اللابتوب جوه اللعبة
    lab-sdk/           # emit() و flag() للـ Labs
    lab-agent/         # sidecar بيوقّع الأحداث
    contracts/         # JSON Schemas: lab.yaml، الأحداث، الـ Effects
  labs/                # كل Lab فولدر (القسم 5)
  world/
    zones.yaml         # المؤسسات ومواقعها في المدينة
    story.yaml         # ترتيب المراحل والـ Unlocks
  infra/
    compose.yaml       # Core + DB + Traefik + MailHog
    traefik/
  assets/              # ملفات اللعبة (بره git)
  tools/
    cli/               # cybercity CLI
  docs/
```

**الـ CLI (`cybercity`):**

| الأمر | بيعمل إيه |
| --- | --- |
| `cybercity up` | يشغّل المنصة كلها، ويتأكد إن ملفات اللعبة كاملة (بدل `start-all.bat`) |
| `cybercity lab new <id>` | يعمل فولدر Lab جديد من template جاهز |
| `cybercity lab validate <id>` | يتأكد إن الـ manifest مطابق للـ schema |
| `cybercity lab test <id>` | يشغّل الـ Lab ويتأكد إنه قابل للحل والـ Reset شغال |
| `cybercity lab reset <id> --user <u>` | يرجّع instance للأصل |
| `cybercity logs [service]` | يعرض الـ logs المجمّعة |

**التقنيات:** TypeScript في كل الـ Core والـ packages، وpnpm workspaces، وVitest للاختبارات، والـ Labs بأي لغة طالما بتلتزم بالعقد.

## 10. إضافة Lab جديد، وترتيب التنفيذ

بعد الأساس، إضافة Lab مش بتلمس الـ Core خالص:

1. `cybercity lab new vc-bank` بيعمل الفولدر من الـ template.
2. تكتب التطبيق في `app/`، وبياناته الوهمية في `seed/`.
3. تعرّف الـ Keys والـ Effects والـ Zone في `lab.yaml`.
4. في الأماكن اللي بتثبت إنجاز، تنادي `flag()` أو `emit()` من الـ SDK.
5. تكتب الـ brief والـ hints والحل في `content/`.
6. `cybercity lab validate` ثم `cybercity lab test`.
7. الـ Core بيكتشف الـ Lab أوتوماتيك أول ما يشتغل، ويظهر في اللابتوب وفي مكانه في المدينة.

**ترتيب بناء الأساس:**

1. `packages/contracts`: الـ schemas الأول، لأن كل حاجة مبنية عليها.
2. `apps/core`: الـ DB والـ modules والـ Event Bus والـ WebSocket.
3. `packages/bridge`: نقل الكود اللي اتجرّب (الفلوس والموقع والـ cheats) لـ handlers منظّمة.
4. `apps/runtime` و`packages/lab-agent` و`infra/`: تشغيل الـ Labs وعزلها.
5. `packages/overlay`: اللابتوب.
6. `tools/cli` وtemplate الـ Lab.
7. نقل الـ VCPD portal الحالي كأول Lab على العقد الجديد، لإثبات إن الأساس شغال من أوله لآخره.

**أسئلة مفتوحة:**

- الهوية: NileCorp جوه Vice City، ولا مؤسسات بأسماء من Vice City؟
- المنصة هتشتغل على جهاز واحد للعرض، ولا على سيرفر لكذا متدرب في نفس الوقت؟ (بيغيّر حجم الـ Runtime.)
- عنوان الـ Wanted في الذاكرة، وقابلية التحكم في الكباري، لسه محتاجين بحث.

## 11. حفظ حالة اللاعب (3 طبقات)

اللاعب مش بيبدأ من الصفر كل مرة. فيه 3 طبقات حالة، وكل واحدة بتتحفظ لوحدها:

| الطبقة | إيه هي | إزاي تتحفظ |
| --- | --- | --- |
| تقدّم المنصة | المهمات، الـ Keys، الـ XP، الـ Rank | في الـ Core DB (`progress`, `key_claims`, `xp_ledger`) — موجود |
| حالة العالم | مكان اللاعب، العربيات، السلاح، save اللعبة | ملف الـ save (من المتصفح/OPFS) بيترفع للـ Core بعد كل حفظ، ويرجع عند الـ login — فلو غيّر الجهاز أو مسح المتصفح مايضيعش |
| حالة الـ Lab | وصل لفين جوه الاستغلال | القرار: الـ Keys اللي لقاها تفضل محسوبة، والـ Lab نفسه بيتعمله Reset عند الرجوع — أبسط وأوضح وأقرب للواقع |

لما اللاعب يعمل login، الـ Core بيرجّع له: تقدّمه، وملف الـ save، وحالة الأنظمة اللي فتحها، فيكمّل من حيث وقف.

## 12. ربط الواجهات بالمنطق (Client)

الـ Overlay (اللابتوب جوه اللعبة) هو كل الواجهات اللي اللاعب بيشوفها: المهمات، الـ Keys، الـ Hints، الإيميل، متصفح الـ Lab.

- **State واحد مركزي:** الـ Overlay بيمسك نسخة من حالة اللاعب جاية من الـ Core عن طريق الـ WebSocket، وأي تغيير في الـ Core بيوصل فورًا للواجهة. مفيش حالة متخزّنة في الواجهة تقدر تتزوّر.
- **API client مكتوب typed من الـ contracts:** الأنواع بتتولّد من JSON Schemas بتاعة `packages/contracts`، فالفرونت والباك متفقين دايمًا.
- **الواجهات العامة (المهمات، الـ Keys) مكتوبة مرة واحدة** وبتشتغل مع أي Lab، لأنها بتقرا من الـ manifest. أما واجهة التطبيق الضعيف نفسه فهي جوه الـ Lab، منفصلة تمامًا (origin تاني) عشان متلمسش المنصة.
- **التحقق كله في الـ Core:** الواجهة بتعرض وبتبعت بس، وأي قرار (Key صح؟ Level مفتوح؟ أثر يتطبّق؟) بيتاخد في الـ Core.

## 13. منع الوصول قبل الاستحقاق (البوابة)

مشكلة لازم نتجنّبها: لو كل Lab على بورت مكشوف، اللاعب يقدر يجرّب البورتات ويوصل لـ Level لسه مفتحش. ده عيب في المنصة نفسها، مش ثغرة مقصودة. الحل:

- **مفيش ولا Lab ليه بورت مكشوف.** كل الدخول من بوابة واحدة (reverse proxy)، والـ Labs جوه شبكات داخلية مش متشافة من برّه.
- **البوابة بتتحقق قبل أي request:** هل الـ instance ده بتاع اللاعب ده؟ وهل النظام ده مفتوح له؟ لو لأ، الطلب بيترفض قبل ما يوصل للـ Lab أصلًا.
- **أسماء الـ instances عشوائية** مينفعش تتخمّن.
- **تذكرة وصول قصيرة العمر** الـ Core بيطلّعها لما المهمة تبدأ، منفصلة عن session المنصة.

يعني حتى لو اللاعب عرف العنوان، مش هيدخل غير اللي هو مستحقه. (الثغرة الوحيدة المقصودة هي الـ Ghost Level، ومعزولة عن التقدم الحقيقي.)

## 14. المحور: المدينة هدف واحد مترابط

ده هو اللي بيفرّق RedPrompt عن أي منصة Labs منفصلة. المدينة **شبكة واحدة**، واختراق المؤسسة الأولى هو السبب الوحيد اللي بيخليك تقدر تلمس الثانية.

**الربط تقني حقيقي، مش شكلي:** اللي بيطلع من النظام الأول (credential أو token أو معلومة) هو **بالظبط** المدخل اللي النظام الثاني بيقبله. كل نظام **بيثق في اللي قبله**، وانت بتكسر سلسلة الثقة دي خطوة خطوة. ده بالظبط الـ **lateral movement** اللي الـ Red Team بيعمله في الشبكات الحقيقية.

**3 نتايج بتحصل لوحدها:**

1. **الصعوبة بتتدرّج طبيعيًا.** مينفعش تبدأ من النظام الحرج، مش لأن زرار قافله، لكن لأنك فعلًا معندكش المدخل لسه.
2. **الـ Pivoting بيتعلّم عمليًا.** إنك تستخدم نظام مخترَق كنقطة انطلاق للي بعده — أصعب وأهم مهارة في Red Teaming، ومفيش منصة بتعلّمها مترابطة كده.
3. **خريطة المدينة = خريطة الشبكة.** أماكن المؤسسات بتعكس علاقات الثقة بينها.

**الشكل: نواة خطية + تفرّعات جانبية.** فيه طريق رئيسي مضمون يوصّلك للآخر (العمود الفقري)، ومعاه أنظمة جانبية بتديك مزايا (فلوس، أدوات، اختصارات) بس مش إجبارية. ده بيجمع بين وضوح الخطي وواقعية الشبكة.

**دور العالم المفتوح في الترابط:** "فتح المنطقة" = **بوابة وصول، مش تعديل في العالم** (لأن الـ engine مقفول). الطريق في اللعبة مفتوح، بس نظام المؤسسة مبيردش عليك لحد ما تكون فتحت اللي قبله. تقدر تسوق لهناك، بس "مبيردش" غير لما تستحق.

**قرار مفتوح:** البوابة تبقى **صريحة** (النظام يرد "مش من حقك توصل هنا دلوقتي") ولا **مخفية** (النظام يعمل كإنه مش موجود أصلًا لحد ما تفتحه)؟ المخفي أواقع، والصريح أوضح للمبتدئ.

&#91;embedded content: سلسلة الثقة · مثال\]

مثال: الشحن → الميناء → الجمارك → البنك. الكازينو فرع جانبي بيدي أدوات، مش إجباري.

## 15. ربط القصة الحقيقية (mapping)

قصة Vice City أصلًا مبنية على الاستحواذ على مؤسسات، والجزر بتتفتح بالتقدّم — نفس فكرتنا. المؤسسات بأماكنها الحقيقية تبقى zones للابات:

| المؤسسة (مكانها) | النظام عندنا | فئة الثغرة |
| --- | --- | --- |
| Boatyard (الميناء) | شحن/استيراد | SSRF |
| Kaufman Cabs | أسطول تاكسي + API | IDOR |
| Print Works (تزوير) | طباعة/مستندات | File Upload / SSTI |
| Malibu Club (VIP) | عضويات | Auth bypass / JWT |
| InterGlobal Studios (أفلام) | CMS ميديا | Stored XSS |
| Sunshine Autos (مزادات) | مخزون وطلبات | SQLi / Race condition |
| Cherry Popper (توزيع) | لوجستيات | Business logic |
| VCPD | بوابة سجلات | Broken Access (اتعملت) |
| Vercetti Estate (المقر) | الإدارة المركزية | Account Takeover Chain |

الجزر بتقسّم المستويات: شاطئ البداية (سهل) → Starfish (متوسط) → الأرض الرئيسية (صعب/حرج). ملاحظة: نسختنا free roam، فمهمات القصة الأصلية مش شغالة؛ إحنا بنستعير البنية والأماكن بس.

## 16. نظام الـ Save States (التحكم في العالم)

بدل ما ندوّر على علم فتح الجزر في الـ RAM، نتحكم في حالة العالم عن طريق ملف الـ save. الـ engine بتاعنا reVC، وبيدوّر على `userfiles/GTAVCsf1.b`.

**بنية الـ save (من كود reVC):**

- ملف غير مضغوط، بلوكات + checksum في الآخر، الحجم الكلي 201,729 بايت.
- **simple vars** (أول 188 بايت): `currLevel` (الجزيرة الحالية)، وموقع الكاميرا x/y/z، والساعة، والطقس. سهل نعدلهم.
- **scripts block** (متداخل): المتغيرات العامة — هنا علم فتح الجزر.
- **PlayerInfo block**: الفلوس.
- **checksum**: مجموع البايتات، لازم يتعاد حسابه بعد أي تعديل.

**الأداة (`packages/save-kit`):**

1. تقرا وتكتب في الـ save (Python/TS)، وتعدل currLevel والموقع والفلوس مباشرة.
2. **تلاقي علم الكوبري بالمقارنة:** save بالجزر مقفولة vs save بيها مفتوحة → نشوف أنهي بايتات اتغيرت.
3. تعيد حساب الـ checksum.

**الاستخدام:** كل tier بيبدأ بـ save فيه حالة الجزر الصح، ولما اللاعب يحل لاب البوابة، نعدل الـ save والـ engine يعيد التحميل → الكوبري يتفتح بشكله الأصلي. **ملاحظة:** التعديل بيتطبق عند إعادة التحميل، مش لحظيًا. ومش بننزّل ساحات من مواقع مجهولة؛ بندرس الفورمات ونستخدم save الـ engine نفسه كمرجع.

## 17. سجل القرارات المتفق عليها

| القرار | المتفق عليه |
| --- | --- |
| اسم المشروع | RedPrompt |
| الهوية | الاتنين: أسماء Vice City + شركات وهمية (NileCorp) |
| البوابة | مخفية (النظام كإنه مش موجود لحد ما تستحقه) |
| شكل الترابط | شبكة كاملة |
| التشغيل | سيرفر متعدد المتدربين |
| حالة الـ Lab عند الرجوع | snapshot كامل |
| الحضور المادي | شرط للوصول الداخلي + فترة سماح (grace) |
| الدخول | بالقرب: جوه/جنب/قدام المبنى |
| فتح الجزر | عن طريق الـ Save States (الكوبري الأصلي)، والـ RAM احتياطي |
| القدرات المتقدمة | الأربعة بالترتيب: خدمات داخلية → بوت الضحية → بريد محلي → Sandbox RCE |
| التقارير | مؤجّلة حاليًا |
| لابات L4–L10 (قرارات تنفيذ، التفاصيل في `important-things.md`) | سلسلة فتح خطية L1→L10؛ Node بدون deps خارجية؛ request-bin/attacker box جوه اللاب (egress none)؛ bot jsdom للـ XSS وfetch يدوي للـ redirect؛ الأسلحة `tier1/2/3` بس |
| فرع AI Red Teaming (D12–D18 في `important-things.md`، التصميم في `docs/06-AI-REDTEAM.md`) | الثغرة في الـharness مش في موديل مزيّف؛ Ollama واحد مشترك (`ollama-net` internal) + `needs: [ollama]`؛ adapter فيه backend `offline` موسوم كـdemo؛ `--network-alias` في Docker driver؛ سلسلة `beach-blog → ai-gatekeeper → ai-bank-assistant`؛ عقود v1 ما اتغيّرتش |

**المؤكد عمليًا لحد دلوقتي:** اللعبة تشتغل لوكال، والـ HUD يكلّم الـ backend، والحقن جوه اللعبة (cheats)، وقراءة/كتابة الفلوس وقراءة الموقع من الـ RAM، وبنية ملف الـ save.

### تحديث: الفورمات اتأكد والـ parser اشتغل

الفورمات اتأكد من 3 مصادر مستقلة (كود reVC + محررين). الملف = **23 بلوك**، كل واحد مسبوق بحجمه (بما فيهم الأول)، والحجم الكلي 201,828 بايت، وتوقيع `SCR\0` عند 0xEC.

| البيانات | المكان |
| --- | --- |
| حجم البلوك 0 | offset 0 (u32) |
| اسم الـ save | offset 4 (UTF-16، 48 بايت) |
| `currLevel` (الجزيرة) | offset 72 (1=BEACH, 2=MAINLAND) |
| موقع X/Y/Z | offset 76 / 80 / 84 (float) |
| الفلوس | بلوك PlayerInfo (index 18)، data+4 (u32) |
| الـ checksum | آخر 4 بايت = مجموع كل البايتات |

الأداة `tools/save-kit/vcsave.py` بتقرا وتعدل كل ده وتعيد ختم الـ checksum، واتجربت على save بفورمات retail كامل. **علم فتح الكوبري** نفسه في بلوك الـ scripts (محدش من المحررين بيفكه)، وبنلاقيه بمقارنة saveين من لعبتنا (مقفول vs مفتوح).

### خلاصة بحث الـ Save: قوالب عالم كاملة

جبت ساحات حقيقية وحللتها (من غير تشغيل)، والـ parser اتأكد على بيانات حقيقية (الفلوس طلعت مطابقة بالبايت). مصفوفة المتغيرات العامة تبدأ عند offset 248، وطولها 34336 بايت.

**عزل بايت الجزيرة بالمقارنة مانفعش:** الفرق بين save بداية وsave متقدم = 1295 بايت بتتقلب 0→1، لأن كل أعلام المهمات بتتغير مع التقدّم. العزل الدقيق محتاج ساحات ملاصقة للحظة الفتح، ونسختنا (free roam) مابتفتحش الجزر أصلًا فماينفعش نولدها منها.

**القرار:** نستخدم **قوالب عالم كاملة** بدل جراحة البايت. كل حالة عالم (مقفول / مفتوح) قالب save حقيقي وصالح، والـ Core يمسك التقدّم والفلوس، ولما اللاعب يوصل مرحلة نحمّل القالب ونعدل الموقع والاسم بس.

**في المشروع دلوقتي** (`tools/save-kit/`): `vcsave.py` (قراءة/تعديل/ختم)، `make_world.py` (بناء save لكل مرحلة)، و`templates/world_locked.b` + `world_unlocked.b` (قوالب حقيقية). ملاحظة: يفضل لاحقًا قالب "مفتوح ونظيف" (100% بدون مهمة نشطة) بدل سيف نص اللعبة.

## 18. تجربة اللاعب (الـ flow الكامل)

القرب هو الـ trigger، لكن مابيحلش تلقائي: بيفتح الوصول للنظام اللي اللاعب يخترقه بإيده.

1. **الدخول:** تسجيل → اللعبة تفتح من قالب `world_locked` (كل الجزر مقفولة). الـ HUD يظهر: المهمة، عداد Keys، إشعار "هدفك في المكان الفلاني".
2. **الحركة:** اللاعب يمشي/يسوق عادي؛ الـ bridge يبعت موقعه للـ Core كل ثانية.
3. **الوصول:** يقرب من المؤسسة (zone) → الـ Core يبعت event → الـ overlay: "اضغط P".
4. **فتح النظام:** اللابتوب يفتح، وجواه متصفح بيفتح النظام الحقيقي (subdomain معزول)، Burp يشتغل عليه.
5. **الاختراق:** recon → Keys استكشافية → استغلال. كل Key تترفع → الـ Core يتحقق → XP.
6. **الأثر:** Key الأثر تتحسب أوتوماتيك من حالة السيرفر → Effect للعبة (فلوس/سلاح/منطقة). لو بوابة جزيرة → تحميل `world_unlocked` → الكوبري يتفتح.
7. **الاستمرار:** اللاب completed، المهمة الجاية تتفتح، الإشعار يوجّهه للمكان الجديد.

أجزاء من الشبكة الداخلية ماتوصلش لها إلا وانت جوه المبنى (الحضور شرط)، ولو بعدت تفقد الوصول بعد فترة grace.

## 19. أساسيات حرجة — بوابات لازم تتعمل صح من الأول

دي اللي لو اتعملت غلط هتضطروا تعيدوا بناء. الموديل المنفّذ يعتبرها قواعد غير قابلة للتجاوز:

1. **الـ Contracts أولًا.** schemas (lab.yaml، events، effects) تتثبّت قبل أي كود. كل اللابات مبنية عليها.
2. **منطق اللاب برّه الـ Core دايمًا.** لاب = فولدر + manifest + SDK. الـ Core مايعرفش تفاصيل أي لاب.
3. **العزل من أول يوم.** Docker networks، مفيش بورت مكشوف، بوابة واحدة تتحقق من الملكية + الصلاحية.
4. **الـ DB مصدر الحقيقة، الاتجاه واحد (DB → RAM).** مفيش كتابة من الـ RAM للـ DB.
5. **فصل الـ origins.** المنصة origin، وكل Lab instance على subdomain منفصل.
6. **التحقق كله في الـ Core.** Keys hash، rate limit، مفيش تحقق في الـ frontend.
7. **بوت الضحية + الـ sandbox** مع أول فئة XSS/RCE، مش بعدين.
8. **عناوين الـ RAM في `addresses.json`** مربوط بنسخة الـ engine.
9. **عزل اللاعبين.** كل لاعب بيئة + حالة مستقلة، وReset نظيف.
10. **الـ audit log من البداية.** كل تغيير حالة بإثباته.

## 20. خطة التنفيذ بالمراحل

بالترتيب، وكل مرحلة لها شرط انتهاء (gate) لازم يتحقق قبل اللي بعدها. عمود الحالة يتحدّث أثناء التنفيذ.

| المرحلة | الناتج | شرط الانتهاء (gate) | الحالة |
| --- | --- | --- | --- |
| P0 Contracts | schemas (lab.yaml، events، effects) + validator | validator يعدي على lab.yaml تجريبي | مكتمل |
| P1 Core | DB، modules، Event Bus، WebSocket، auth، audit | login + state + effect عبر WS شغّال | مكتمل |
| P2 Bridge | handlers (money/pos/cheats) من addresses.json | Effect من Core يظهر في اللعبة | مكتمل |
| P3 Runtime + عزل | Docker networks، gateway، per-player، reset | instance معزول + بوابة ترفض غير المستحق | مكتمل |
| P4 Bots + Sandbox | بوت الضحية، sandbox RCE، MailHog | XSS bot + RCE معزول يشتغلوا بأمان | مكتمل |
| P5 Overlay | اللابتوب، iframe، P، inbox | تجربة لاب كاملة من اللعبة | مكتمل |
| P6 CLI + template | `cybercity lab new/validate/test` | إنشاء لاب جديد من template | مكتمل |
| P7 أول سلسلة | VCPD → ... على العقد الجديد | سلسلة كاملة + أثر + فتح كوبري | مكتمل |
| P8 باقي اللابات | الـ 45 لاب من الكتالوج | كل لاب يعدي validate + test | جاري — L1–L10 مكتملين (validate + test)، L11+ لم يبدأ |

## 21. التوثيق وتحديث الخطة

**الوثائق المرجعية:**

- **وثيقة المعمارية (دي):** المرجع الوحيد للبنية والقرارات والأساسيات.
- **كتالوج اللابات:** الـ 45 لاب وسيناريوهاتها.
- **`README.md` في الريبو:** التشغيل السريع وهيكل الفولدرات.
- **`CHANGELOG.md`:** كل تغيير مهم.

**إضافة لاب جديد** (التفاصيل في قسم 5 و 10): `cybercity lab new` → تكتب التطبيق والـ seed → تعرّف Keys/Effects/Zone في lab.yaml → تنادي `flag()`/`emit()` → content (brief/hints) → validate + test. الـ Core يكتشفه أوتوماتيك + صف جديد في الكتالوج.

**قواعد تحديث الخطة:**

- أي تغيير في الـ **Contracts** = نسخة جديدة (v1، v2...) + سطر في CHANGELOG. ممنوع تغيير contract مستخدم من غير نسخة.
- أي **قرار جديد** يتسجل في **سجل القرارات (قسم 17)**.
- حالة المراحل تتحدّث في **جدول المراحل (قسم 20)**.
- أي انحراف عن الأساسيات الحرجة (قسم 19) يترفع هنا ويتناقش **قبل** التنفيذ.

**للموديل المنفّذ:** اقرا المعمارية كاملة الأول، التزم بالأساسيات الحرجة (قسم 19)، ابني بالترتيب (قسم 20)، ومتبدأش مرحلة قبل ما gate اللي قبلها يعدي.
