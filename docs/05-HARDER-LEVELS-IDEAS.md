# RedPrompt — أفكار تصعيب الليفلز بعد L10 (مربوطة بمنطق اللعبة)

Dec 2, 2026 · مقترح للمراجعة (مفيش حاجة منها اتبنت)

> الهدف: كل ليفل جاي يبقى أصعب **وفي نفس الوقت** يستخدم اللعبة نفسها كجزء من اللاب، مش مجرد "موقع + مكافأة". كتبت الأفكار بعد ما قريت: `01-ARCHITECTURE` (كلها)، `02-LABS-CATALOG` (الـ45)، `03-GAME-INTEGRATION`، `04-LEVELS-01-10`، وفصل الـ PDF الأول، وبعد ما بنيت L4–L10 فعليًا.

---

## 0 · اللي نقدر نعمله (الأدوات الموجودة فعلًا) واللي لأ

**موجود دلوقتي (✅ من غير أي تغيير في الـ contracts):**

| الأداة | بتتيح إيه |
| --- | --- |
| **Telemetry للموقع كل ثانية** + Zones (مركز/نصف قطر/`grace_seconds`) | حضور فيزيائي، مؤقّتات "وقوف"، مسافات، سرعة تقريبية (من فرق المواقع) |
| **Effects:** `set_money/add_money/set_wanted/clear_wanted/give_weapon/spawn_vehicle/set_health/teleport/notify/unlock_zone/load_world_template` | عقاب ومكافأة جوه العالم |
| **`wanted` متتبّع في الـ Core** (من الـ effects، مش من الـ RAM) | "Heat" بيتحسب عندنا ويتعرض في اللعبة |
| **Reconciliation:** الفلوس DB→RAM بس | فلوس اللعبة = ledger حقيقي → ينفع اقتصاد حقيقي |
| **Overlay:** Inbox + MailHog، Lab Browser، Hints | قنوات "تليفون/إيميل/راديو" دياجيتيك |
| **Victim bots + lab-agent sidecar** (بيشوف الـ traffic ويوقّع الأحداث) | خصم "بيراقب" مش بس ضحية |
| **`requires_presence` / `isolated` / `bots[]` / `needs`** في lab schema | موجودين في الـ manifest بالفعل |
| **`scope: shared`** | لاب واحد لكذا لاعب (سيرفر متعدد المتدربين) |
| **world templates** (`world_locked` / `world_unlocked`) | قفل/فتح الكباري |

**مش ممكن (الـ engine مقفول):** نضيف مباني/NPCs/markers، مهمات بقصة، أو نقرا الـ wanted/الساعة من الـ RAM. أي حاجة تحت بتعتمد على اللي فوق بس، ولو احتاجت effect جديد (⚙) بيتعمل كـ **contract v2** (قاعدة المعمارية، قسم 21) — ومش بنغيّر v1.

**رموز الجدوى:** ✅ ينفع دلوقتي · ⚙ محتاج تعديل صغير (effect/خدمة جديدة) · 🔬 محتاج بحث (cheat code / عنوان RAM).

---

## 1 · الأفكار الكبيرة (الـ "واو")

### A. نظام الـ Heat: الضوضاء بتتحول لشرطة ✅
**الفكرة:** الـ `lab-agent` sidecar (اللي أصلًا شايف كل request) يبقى **SOC محاكى**: بيحسب "ضوضاء" اللاعب (كمّ الـ 404، نمط sqlmap، user-agents معروفة، brute-force) ويبعت حدث `alert.raised` موقّع. الـ Core يحوّله لـ `set_wanted` جوه اللعبة.
- **اللاعب بيحس بيه:** تشغّل `sqlmap -u ... --level 5` → نجوم الـ wanted بتطلع → شرطة ورا تومي وهو لسه شغال على اللابتوب. لازم يهرب (مهارة لعب) أو يستنّى الـ heat يبرد.
- **التعليم:** OPSEC حقيقي — الـ noisy scanning بيتكشف؛ المخترق الشاطر بيهدّي سرعته ويستهدف.
- **تصعيب تدريجي:** L11–L22: ضوضاء بتتحمّل. L23+: عتبة منخفضة وكل نجمة بتحرق حاجة (انظر E: loot بيتحرق). L35+: نجمة واحدة = الـ instance بيتقفل ويتعمله reset.
- **التنفيذ:** `lab-agent` بيضيف rules بسيطة + event type جديد في `events.schema` (⚙ صغير: contract v1.1 أو نستخدم `state.changed` الموجود بـ payload). الـ effects موجودة.
- **مثال L11 (Vercetti guest portal SQLi):** الـ WAF "الحارس" بيبقى أشد كل ما الـ heat يعلى — `UNION SELECT` يتحجب عند ≥ 3 نجوم، فتحتاج obfuscation أو تبرّد الأول.

### B. حضور فيزيائي حقيقي: الـ "Dead-drop" والجهاز المزروع ✅
المعمارية قرّرت إن الحضور شرط للوصول الداخلي (`grace_seconds`). نطلّعها خطوة:
- **Rogue device:** لاب شبكة داخلية (مثلًا L23 Boatyard SSRF) ما بيفتحش غير لو اللاعب **وقف جوه zone المبنى ≥ 45 ثانية** ("بيزرع Pi/USB"). بعدها بيبقى عنده "foothold" لمدة N دقايق؛ لو خرج من الـ zone والـ grace خلص، الـ foothold بيتقفل. (الـ Core عنده الموقع كل ثانية.)
- **Dead-drop للتوكنات:** لاب بيطلب منك تروح لإحداثية معينة (الأماكن الحقيقية في المدينة: الميناء، الاستوديو) وتقعد قريب → تستلم token/credential في الـ Inbox. الـ Core بيتحقق من الـ telemetry، **مش من اللاعب**.
- **المراقبة تقابل الوقوف:** لو وقفت أكتر من X ثانية في zone "محروسة" الـ Core بيرفع `set_wanted` (دوريّة حراسة). يعني الاختراق الجسدي والرقمي بيتعملوا مع بعض: تفتح كاميرا من لاب (الأرشيف L7!) عشان الحراس ما يشوفوكش وانت واقف.
- **ليه "واو":** لأول مرة لاعب بيسوق عشان يزرع جهاز، مش بس عشان يفتح لابتوب.

### C. المدافع الحي (Blue Team Bot) ⚙
بدل ما الثغرة تفضل ثابتة، فيه بوت "SysAdmin" بيتفاعل:
- بيلاحظ إن الـ endpoint المسرّب اتضرب → **بيسدّه بعد دقايق** (زي رسالة "Viewer v1 — hardening in progress" اللي حطيتها في L7). اللاعب لازم يخلّص الـ chain قبل ما الثغرة تتقفل أو يلاقي طريق تاني.
- بيغيّر الباسوردات/التوكنات المسروقة (credential rotation) → الـ loot بيتحرق (انظر E).
- في آخر الطبقات: لو اللاعب ضوضائي، الـ SysAdmin بيعمل `load_world_template: world_locked` يعني **الكوبري بيتقفل تاني** (بس لحد ما يتعمل cleanup/hide). ده أقوى عقاب في اللعبة ومفيش حاجة اتبنت غير الـ effect الموجود. ✅
- **التنفيذ:** البوت جزء من `bots[]` في manifest + تعديل state في الـ lab app نفسه. ✅ لكل لاب لوحده.

### D. العالم المشترك: متدربين مع بعض ⚙
المعمارية بتقول "سيرفر متعدد المتدربين" — نستغله:
- **Race condition حقيقي بين لاعبين (L30 مزادات Sunshine):** مزاد `scope: shared` — لاعبين فعليين بيزايدوا على عربية غالية؛ الثغرة (race على الرصيد) بتديك نفس الفلوس مرتين، **لو لاعب تاني شاف الـ ledger مضروب هيبقى فيه "تدقيق"** → حدث `audit.flagged`.
- **Co-op:** لاب فيه دورين: واحد بيعمل phishing/XSS (يسرق session)، التاني جوه النظام يستخدمها. المفاتيح الخمسة موزّعة على الاتنين (`unlock.after` + shared instance).
- **Zero-day decay:** أول فريق يستغل ثغرة بياخد bonus؛ كل ما اتستغلت أكتر الـ SysAdmin "يرقّعها" تدريجيًا (الـ vuln بتبقى أصعب: filter أقوى). بيحفّز السرعة والإبداع.
- **Leaderboard "Stealth":** XP بيتضرب في مضاعف حسب الضوضاء (A). الأنضف يكسب.

### E. اقتصاد حقيقي: الفلوس والـ Loot ليهم قيمة ✅
عشان الفلوس مصدرها ledger في الـ Core (والـ RAM مجرد مرآة)، نقدر نخلّي **الصرف** جزء من التقدم:
- **"السوق السودا" (Overlay tab):** تشتري بفلوس اللعبة intel/أدوات: "burner SIM" (يديك خط Inbox جديد)، wordlist مخصوصة، "bribe" يبرّد الـ heat نجمة، "forged ID". الـ Core بينقص `wallet_ledger` ← الـ Bridge بينقص الفلوس من اللعبة (set_money). **الفلوس اللي اتسرقت من L2/L5 بتتصرف في اللاب اللي بعده.**
- **Loot بيتحرق:** الـ credentials اللي بتسرقها ليها TTL، ولو اتستخدمت من IP/zone مش منطقي أو بصوت عالي الـ SysAdmin بيدوّرها. محتاج تسرق تاني بطريقة أهدى → بيعلّم operational security.
- **Inventory جوه الابتوب:** تاب "Loot" بيجمع كل credential/token/endpoint لقيته (بالـ chain). لاب جديد بيطلب منك تلصقهم بنفسك (مش auto) عشان تفهم إيه بيدخل فين.
- **Meta-lab (L28 Privilege Escalation في البنك):** نظام البنك داخل اللعبة هو نفس الـ `wallet_ledger` المعروض (نسخة معزولة): الثغرة الحقيقية هي تحويل مالي بـ race/validation → اللاعب يشوف رقمه بيزيد في اللعبة بعد ما يفهم **ليه** الـ ledger اتكسر (ومعاه audit trail يتقرا).

### F. OSINT دياجيتيك: الراديو، الفتارين، والتليفون ✅
اللاعب بيقضي وقت في المدينة فاستغله كمصدر recon:
- **VCPR Radio feed** في الـ Overlay (بنص/بصوت TTS اختياري): أخبار فيها أسماء موظفين، شركات، أحداث، تلميحات ("Ken Rosenberg بيلبس…"). الأسماء دي هي اللي بتتحط في password spraying/username guessing في L12/L18.
- **"Vice Book" (سوشيال داخلية معزولة):** صفحات موظفين بتسرّب: تواريخ ميلاد، حيوانات أليفة، مواعيد إجازات → تبني wordlist وتعمل **password spraying** (لاب مستقل) أو **social engineering بالإيميل** عبر MailHog.
- **الإحداثيات كمعلومة:** إشارة "Pier 4 · 02:00" في email → لازم تكون هناك فعلًا في الوقت ده (B).
- **MFA fatigue:** الـ Inbox بيستقبل push-codes؛ لاعب يقدر يفتح الموقع كضحية (victim bot) ويطلب 30 محاولة لحد ما "الضحية" توافق.

### G. المسارح الختامية: Teleport + مركبة + chaos ✅
الأثر في الـ Layer 1 كان فلوس/سلاح. الطبقات الجاية تستخدم باقي الـ effects:
- **L22 (Cherry Popper → الكوبري للأرض الرئيسية):** `load_world_template: world_unlocked` + `teleport` لمدخل الكوبري + `spawn_vehicle: sabreturbo` — مشهد فتح كوبري سينمائي.
- **L35–L42 (RCE):** نجاح RCE = `set_wanted: 4` ("السيستم سجّل الاختراق") — لازم تعدي الـ cleanup lab (مسح logs) عشان `clear_wanted`.
- **L45 (Vercetti Estate Core — النهاية):** `teleport` جوه الـ Estate + `set_money` كبير + `spawn_vehicle: rhino` + `set_wanted: 6` كـ "victory lap" + `unlock_zone` لكل حاجة. الـ Ghost (L46) كنهاية سرية: `give_weapon: tier3` + badge.
- **السجن (Jail) كعقاب:** لو الـ Heat بلغ 6 في لاب، الـ Core بيعمل `teleport` لموقع قسم الشرطة + `clear_wanted` + خصم فلوس ("كفالة"). ✅ كله بالـ effects الحالية.

### H. الـ Ghost والتخفي ⚙
- مضاعف ستيلث على XP (A) + Badge "Ghost Operator" لو خلّصت chapter كامل من غير ما ترفع wanted فوق نجمة.
- **Ghost Level (46):** الكوكي/التوكن الضعيف مش مكتوب في أي لاب — بيتوزّع **في العالم** كتلميح في الراديو (F) أو في dead-drop (B) لسه فوق مستوى القصة. معزول عن التقدم الحقيقي (قاعدة المعمارية).

---

## 2 · "Hard Mode" لـ L1–L10 (replay value بدون لابات جديدة)

نفس الموقع، سطح مختلف، لمن يخلّص الأول. بيتفعّل بـ env `RP_HARD=1` أو manifest variant (✅ من غير contracts):

| Lab | تصعيب | يعلّم |
| --- | --- | --- |
| L1 Hotel | `.git` فيه commit محذوف (الـ secret في blob متعلّق مش في HEAD) → `git fsck`/reflog؛ و`.bak` متشفّر بـ ROT/base64 | git forensics |
| L2 Scooter | الـ ref بقى UUID لكن `PUT /booking/{id}` (HTTP method override / second-order) فيه BOLA | BOLA مع IDs مش متسلسلة |
| L3 Store | CSP موجودة (`script-src 'self'`) + endpoint JSONP في نفس الـ origin → bypass | CSP bypass |
| L4 Lifeguard | Rate-limit + lockout على الـ login؛ الـ default creds بقت `svc_admin` مش `admin` ومتسرّبة في commit | enumeration/OSINT |
| L5 Pole | الـ authz بيتحقق على `/admin` لكن مش على `/api/v2/admin/*` ولا على HTTP method `HEAD`/`OPTIONS` | forced browsing متقدّم |
| L6 Tourism | allowlist بـ `startsWith("http://partner.vc")` → `partner.vc.evil.tld`، و`//evil` و`\@` bypasses | URL parsing confusion |
| L7 Cameras | autoindex مقفول لكن `Options +Indexes` في subfolder مش متوقّع + backup بامتداد `~`/`.swp` | fuzzing smart |
| L8 Pizza | قاعدة السالب مصلّحة؛ الثغرة بقت **race** على الكوبون (request متوازي) + rounding `0.1+0.2` | concurrency |
| L9 Surf | الكوكي موقّع HS256 بسر ضعيف من rockyou | cracking JWT (جسر لـ L20/L32 فعليًا) |
| L10 Blog | CSP + sanitizer بـ allowlist ناقص (mXSS/DOM clobbering) | XSS متقدّم |

كل Hard Mode بيدّي مضاعف XP وبيشتغل مع الـ Heat (A) بحساسية أعلى.

---

## 3 · مقترحات لابات (Layer 2: L11–L22) بتصعيب + ربط لعبة

> الأرقام والثغرات من `02-LABS-CATALOG`، والإضافة هي "الطبقة اللعبة".

| # | اللاب | التصعيب | الطبقة اللعبة (مين من A–H) | الجدوى |
| --- | --- | --- | --- | --- |
| 11 | Vercetti guest portal (SQLi) | UNION + second-order، والـ WAF بيشتد مع الـ Heat | A (heat→WAF) | ✅ |
| 12 | Malibu Club (password reset) | توكن متوقّع من timestamp، بيوصل **SMS** على Inbox/MailHog | F + E (burner SIM لازم تتشتري) | ✅ |
| 13 | Starfish staff (CSRF) | token موجود لكن بـ bypass (method override/SameSite=Lax+GET)، وبوت الموظف | C (الموظف بيغيّر الإيميل بعد دقيقة) | ✅ |
| 14 | VCPD booking (SQLi) | الـ endpoint جاي من L7؛ مسح الـ warrant بيتطلب كمان **مسح audit row** | G (clear_wanted بعد cleanup) + B (قرب من القسم) | ✅ |
| 15 | InterGlobal CMS (Stored XSS) | CSP + محرر بيستخدم rich-text sanitizer ناقص | C (البوت يرقّع) | ✅ |
| 16 | Bank statements (IDOR) | UUID + GraphQL-ish batching؛ يغذّي L28 | E (الأرقام = ledger) | ✅ |
| 17 | Yacht club (Mass Assignment) | JSON nested + parameter pollution | G (أثر قارب → 🔬 cheat) | 🔬 |
| 18 | Casino loyalty (NoSQLi) | operator injection + blind extraction | E (كاش حقيقي) | ✅ |
| 19 | VCPR radio API (GraphQL) | introspection مقفولة؛ field suggestions leak | F (الراديو نفسه هو الـ API!) | ✅ |
| 20 | Kaufman Cabs (JWT) | HS256 ضعيف + `kid` path traversal | D (fleet radar) ⚙ | ⚙ |
| 21 | Gym (Session Fixation) | + سكربت بيحقن session من إيميل الضحية | F (Inbox) | ✅ |
| 22 | Cherry Popper (rate-limit/CORS → **كوبري**) | OTP race + CORS reflected origin؛ **فتح الكوبري بالتوقيت** | B + C + G (وقوف 30ث + SysAdmin يقفل لو ضوضاء) | ✅ |

### Layer 3–4: ثيمات
- **L23 Boatyard SSRF** → ينفع تتحوّل لـ "الجهاز المزروع" (B) — الـ SSRF ما بيشتغلش غير والـ rogue device فعّال.
- **L30 Auctions Race** → أكبر استخدام للـ shared (D).
- **L35–L42 RCE:** كل RCE جوه gVisor + heat جامد (A) + cleanup lab إجباري (G).
- **L43 `.git` → pivot:** نفس L1 بس لحد Layer 4: السر مش في HEAD؛ بيتبّع أثر commits عبر **3 شركات** (E loot محروق لو اتأخرت).
- **L45 النهاية:** تجمع كل الميكانيكيات: presence (B) + OSINT (F) + heat (A) + blue-team (C) + economy (E).

---

## 4 · مشاكل تقنية لازم نقررها قبل التنفيذ

1. **`set_heat` مش موجود:** نستخدم `set_wanted` الحالي (✅)، لكن "Heat" كقيمة منفصلة (ضوضاء مستمرة مش 0–6) محتاجة جدول `player_state.heat` + effect جديد → **contract v2** (⚙).
2. **قراءة الـ wanted الفعلي من اللعبة:** مش ممكن (🔬 عنوان RAM). كل منطق الـ heat بيتحسب في الـ Core وبيتدفع للعبة فقط (اتجاه واحد — متوافق مع قاعدة DB→RAM).
3. **Orchestrator و multi-host:** حاليًا كل الـ public services بتاخد host واحد (واجهتني في L6 → D4). الـ co-op/الـ attacker boxes الأحسن تدعم multi-host فعلي.
4. **الـ lab-agent كـ SOC:** بيشوف traffic الـ lab بس لو الـ traffic بيعدي عليه (reverse-proxy sidecar) — تعديل صغير في `LabOrchestrator`.
5. **ضبط الـ zones:** الإحداثيات اللي حطيتها لـ`washington-beach` و`vice-point` تقريبية ومحتاجة معايرة بالـ HUD قبل ما أي mechanic فيزيائي (B) يتعمل عليها.
6. **حدود jsdom:** البوتات الحالية (L3/L10) مش بتتبع navigation؛ لو عايزين XSS/CSRF متقدّم (CSP، DOM clobbering) هنحتاج Playwright فعلي (المعمارية أصلًا بتقول Playwright) — بيزوّد حجم الـ container.
7. **قواعد الأمان:** كل الأفكار فوق داخل اللعبة والمعامل المعزولة؛ مفيش أي منها بيحتاج egress أو لمس نظام حقيقي.

---

## 5 · ترتيب مقترح للتنفيذ (من الأرخص للأغلى)

1. **Hard Mode لـ L1–L10** (قسم 2) — أرخص قيمة عالية، مفيش contracts.
2. **A: Heat كـ `set_wanted`** + SOC في `lab-agent` — أكبر أثر "واو" بأقل تغيير.
3. **G: السجن والكباري بالـ effects الحالية** (teleport/clear_wanted/world templates).
4. **E: السوق السودا + Loot tab** (يحتاج تاب في الـ Overlay + جدول).
5. **F: Radio feed + Vice Book** (محتوى + تاب Overlay).
6. **B: Dead-drop والجهاز المزروع** (بعد معايرة الـ zones).
7. **C: Blue-team bots** لكل لاب بالتدريج.
8. **D: الـ shared/multi-trainee** (آخر حاجة، محتاجة اختبار تحمّل).

> كل ترتيب هنا اقتراح — لو عايز تغيّر الأولويات قولّي في `important-things.md` وهنفّذ.
