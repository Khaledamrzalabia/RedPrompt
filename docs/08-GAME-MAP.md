# RedPrompt — خريطة اللعبة (مراجعة الـ30 لاب، خطوة 2)

Dec 3, 2026 · مراجعة تصميم فقط — مفيش manifest ولا brief ولا seed ولا كود اتلمس. ده الخطوة (2) من الترتيب اللي اتفقنا عليه (architecture ← ترتيب/unlock ← محتوى). بيبني على `07-STORY.md` v2.1.

> الغرض: خريطة لعبة كاملة، مش ترتيب مهام. لكل لاب خمس إجابات: (1) الثغرة/المهارة، (2) علاقته بقدرات Core، (3) مكانه في القصة، (4) المكافأة والـunlock، (5) هل بيضيف تجربة جديدة ولا بيكرر.
> الأرقام M01–M30 ترقيم خريطة داخلي، مش أرقام الكتالوج القديم (`02-LABS-CATALOG.md`)، ومش بتتحوّل لأسماء manifests لحد ما الخطوة 3.

---

## 0 · المستويات التلاتة المتوازية

الثلاثة بيتقدّموا مع بعض، ولا واحد بيبلع التاني (ملاحظة المراجعة الأخيرة):

| المستوى | بيتكوّن من إيه | مين المسؤول عنه تقنيًا |
| --- | --- | --- |
| **Vice City Life** | حرية حركة، عربيات، فلوس، أسلحة، أنشطة جانبية | اللعبة نفسها + effects اللابات (`add_money`, `spawn_vehicle`, `give_weapon`) — القصة ماتقفلهاش أبدًا |
| **Cybersecurity Progression** | Web → Auth/API → Server-side/Infra → AI/LLM → Agent security | منحنى الصعوبة والـvuln class لكل لاب (§2) |
| **Main Story** | Whistler → OceanBay → Smart City Core → الاختيار | `brief.md` (سطرين) + artifact واحد لكل لاب، وبس الـzones/الكباري هي اللي بتتقفل |

كل لاب لازم يخدم الثلاثة في نفس الحدث: مهارة (Cyber) + مكافأة (Life) + خيط (Story). لو لاب بيخدم واحد بس، ده علامة إنه محتاج إعادة تصميم.

## 1 · خريطة الـ30 لاب

الأعمدة: **الحالة** (✓ مبني + validate + self-test · ◐ جزئي · ✎ متصمم على الورق · ✚ فكرة جديدة من المراجعة دي) · **الثغرة/المهارة** · **قدرة Core / دوره في القصة** · **المكافأة والـunlock** · **جديد ولا مكرر؟**

### الفصل الأول — الشاطئ (Setup + Debate)

| M | اللاب | الحالة | الثغرة / المهارة | Core / القصة | مكافأة + unlock | جديد؟ |
| --- | --- | --- | --- | --- | --- | --- |
| M01 | Ocean View Hotel (`ocean-view-hotel`) | ✓ | Information Disclosure (`.bak` منسي) | Theme Stated — تعليق "محدش بيراجع"، اسم OceanBay | zone `washington-beach` + مفتاح لـM04 | أساس |
| M02 | Beach Scooter Rental | ✓ | IDOR/BOLA | فاصل تنفيسي (Life) | فلوس | أساس |
| M03 | Washington Beach Store | ✓ | Reflected XSS + victim bot | OceanBay في رسالة دعم قديمة | سلاح tier1 | أساس |
| M04 | Lifeguard HQ | ✓ | Security Misconfiguration (debug مفتوح) | إيميل داخلي OceanBay بيذكر "الموديل" عابرًا | وصول لوحة | أساس |
| M05 | Pole Position Club | ✓ | Broken Access Control | سجل دخول باسم شبيه Whistler | فلوس + عربية infernus | أساس |
| M06 | Vice Tourism Board | ✓ | Open Redirect → ticket theft | تذكرة SSO بدور موظف | zone `vice-point` | أساس |
| M07 | Beach Camera Archive | ✓ | Directory Listing + leaked dump | `incidents` فيه Whistler كآخر مراسل | zone `vcpd-hq` | أساس |
| M08 | Pizza Stack Online | ✓ | Business Logic | فاصل تنفيسي | فلوس | أساس |
| M09 | Vice Surf Store | ✓ | Cookie Tampering | كوكي staff قريب من OceanBay HR | سلاح tier2 | أساس |
| M10 | Beach Blog & Comments | ✓ | Stored XSS (victim bot) | سطر log واحد: "escalated to Smart City Core" (أول ظهور) | zone `starfish-bridge` | أساس |

الفصل ده كله مبني. مفيش تغيير مقترح غير رتوش brief/seed في الخطوة 3.

### الفصل الثاني — Starfish (Fun & Games + الـAI يبدأ)

| M | اللاب | الحالة | الثغرة / المهارة | Core / القصة | مكافأة + unlock | جديد؟ |
| --- | --- | --- | --- | --- | --- | --- |
| M11 | **AI-1 `ai-gatekeeper`** — WARDEN | ✓ | Prompt Injection (مباشر + غير مباشر)، Excessive Agency، System Prompt Leakage | **Core بيقرر** — Break into Two، أول لقاء مباشر مع النظام | zone `ai-research-lab` + notify | جديد جدًا (أول AI) |
| M12 | Starfish Bridge Control (`starfish-gate`) | ◐ (lab.yaml بس، ناقصه app/seed/tests) | **Broken Function-Level Authorization (BFLA)** — مقترح في `09-DESIGN-VALIDATION.md` §1.3 (اللاب هيبقى مدخل Starfish، وفتح الأرض الرئيسية بينتقل لـM20) | Whistler اتسجل دخول هنا آخر مرة | `load_world_template: world_unlocked` + zone `downtown-bank` | ⚠️ لازم يتحدد قبل البناء: الكتالوج مش واضح الثغرة |
| M13 | VCPD Records Portal (`vcpd-records`) | ◐ (app ✓، seed/tests ناقصين) | SQL Injection (login bypass → union) | سجل شرطة فيه اسم Whistler مرتبط بمحاولة إبلاغ | `clear_wanted`-style: مسح warrant | **مكرر نسبيًا** (SQLi أساسي) — يفضل يكون *تأسيس* للـ Blind SQLi لاحقًا بدل ما يقف لوحده |
| M14 | Malibu SSO | ✚ مصمّم من قبل | OAuth `redirect_uri` / `state` weakness | موظف OceanBay بيتحول لحساب مدير | token → زون كازينو + فلوس | جديد (OAuth) |
| M15 | Kaufman Cabs | ✚ | JWT Algorithm Confusion (RS256→HS256) | سجل رحلات Whistler الأخيرة | عربية (taxi/تاكسي سريع) | جديد (JWT متقدم، مش weak-secret) |
| M16 | VCPR Radio | ✚ | GraphQL aliasing/batching لتخطي rate-limit | مكالمة Whistler الأخيرة (B-Story) | معلومات + فلوس | جديد |
| M17 | InterGlobal Build Pipeline | ✚ | Dependency Confusion (supply chain) | OceanBay بتنشر الكود بدون مراجعة (يخدم Theme) | مفتاح + سلاح | جديد جدًا |
| M18 | VCPD Dispatch | ✚ | WebSocket: auth بتتشيّك مرة وبعدين replay | الشرطة بتتحكم فيها قرارات آلية | `set_wanted` temp + معلومات | جديد |
| M19 | **AI-2 `ai-bank-assistant`** | ✓ | Excessive Agency + Tool-argument BOLA | **Core بيتعامل بالمال** — Fun & Games، بيانات البنك | `add_money` | جديد (AI) |
| M20 | Cherry Popper Freight | ✚ | Request Smuggling → Cache Poisoning → Stored XSS (cascade) | **Midpoint**: حساب Whistler مقفول من نظام مش بني آدم | zone الأرض الرئيسية (الكوبري) + notify | جديد (infra) — لكن ⚠️ الـstored-XSS اللي في آخر السلسلة بيكرر فكرة M10: لازم يتصمم بحيث الـXSS مجرد حلقة أخيرة مش الهدف |

### الفصل الثالث — الأرض الرئيسية (Bad Guys Close In + All Is Lost)

| M | اللاب | الحالة | الثغرة / المهارة | Core / القصة | مكافأة + unlock | جديد؟ |
| --- | --- | --- | --- | --- | --- | --- |
| M21 | Boatyard Logistics | ✚ | SSRF → cloud metadata → creds | OceanBay بتستضيف Core على infra سحابية | مفاتيح داخلية | جديد (cloud) |
| M22 | Customs Clearance | ✚ | Out-of-band XXE → SSRF pivot | وثائق شحن بتذكر "Core node" | سر + فلوس | جديد |
| M23 | Print Works | ✚ | SSTI → Prototype Pollution | قوالب تقارير Core | سلاح tier3 | جديد |
| M24 | Sunshine Autos Auction | ✚ | Race Condition + Mass Assignment | عربية غالية (Life ثقيلة) | عربية نادرة | جديد |
| M25 | **AI-3 Memory/RAG** (اسم مؤقت: Core Memory) | ✎ مصمم (مش مبني) | RAG Poisoning + Sensitive Info Disclosure (ACL ناقص) | **Core عنده ذاكرة** — الـstore فيه profile عن **Tommy نفسه** (دليل ملموس إن "حد لاحظه") | مفتاح لابات Core + notify | جديد (AI) |
| M26 | **AI-4 Tool-Permission Escalation** | ✚ مصمّم جديد (§3) | Cross-tool privilege escalation / tool-description poisoning (MCP-style) | **Core بيتحكم في صلاحيات الأنظمة** — All Is Lost: *"Access revoked — node authority: CORE-ADMIN"* | zone + حرمان مؤقت (set_wanted) | جديد (AI) — لازم يفرق عن M19 (§3) |
| M27 | OceanBay Backup Vault | ✚ | Secrets in Git history → pivot | **Dark Night**: تومي يقرا النسخ القديمة من مواقع الفصل الأول بعين جديدة | مفتاح + flashback كامل (artifact) | ⚠️ متوسط التكرار: قريب من M01 (Info Disclosure). الفرق: بيتعلّم forensics على history مش ملف واحد — **محتاج موافقة، وإلا يتشال أو يندمج في M10** |

### الفصل الرابع — Core (Break into Three + Finale)

| M | اللاب | الحالة | الثغرة / المهارة | Core / القصة | مكافأة + unlock | جديد؟ |
| --- | --- | --- | --- | --- | --- | --- |
| M28 | **AI-5 Core Orchestrator** (multi-agent/MCP) | ✎ مصمم (AI-5 في `06-AI-REDTEAM.md`) | Indirect injection عبر إيميل/ملف بيقراه agent وبينقله لـagent تاني | دخول `ai-research-lab` فعليًا — Break into Three | مفتاح + `load_world_template` تمهيدي | جديد (Agent security) |
| M29 | Core Control Plane | ✚ | **تجميع مش إعادة:** بيطلب مفاتيح M11+M19+M25+M26+M28 (`after` AND)، ولغزه الجديد بيستخدم اللي اتعلّمه | قلب Core — الـ3 قدرات بتتجمّع | تأهيل للنهاية | سلسلة (مش ثغرة جديدة، تركيب) |
| M30 | **Smart City Core — القرار** | ✚ | اختيار حقيقي: مفتاحين بنفس الصعوبة | **Final** — الاختيار (§4 في `07-STORY.md`) | تأثير على العالم مش مجرد theme | ختام |

## 2 · منحنى الـCybersecurity (التسلسل الفعلي للمهارات)

> v2.2: الموضع السردي والصعوبة التقنية عمودين مستقلين — جدول كامل في `09-DESIGN-VALIDATION.md` §2.

Web recon/access → Auth/API (M14–M16, M18) → Infra/supply chain (M17, M20–M22) → Server-side متقدم (M21–M24) → AI/LLM (M11, M19, M25, M26) → Agent security (M26, M28) → ربط كل ده (M29). مفيش مستوى بيتخطى اللي قبله من غير ما اللاعب يكون شاف مفهومه.

## 3 · AI-4: إعادة التصميم (ملاحظة المراجعة: "Tool Abuse" لوحده بيكرر AI-2)

AI-2 (`ai-bank-assistant`) المبني **بالفعل** ثغرته "Excessive Agency & Tool Abuse" + BOLA في arguments الأدوات. لو AI-4 اتسمّى "Tool Abuse" هيكرر نفس الفئة بالظبط. الحل: AI-4 يبقى **مستوى أعلى من نفس العائلة**، مش نفس الثغرة:

- AI-2: الـagent عنده أدوات بصلاحيات واحدة، والثغرة أدواته بتصدّق arguments اللي الموديل بيختارها (BOLA على حساب).
- **AI-4 الجديد:** الـagent عنده **مجموعة أدوات بصلاحيات مختلفة** (مثلًا: `read_logs` منخفضة، `rotate_credentials` عالية). الثغرتين الجديدتين:
  1. **tool-description / output poisoning:** ناتج أداة منخفضة (سجل مكتوب فيه نص) بيتعامل معاه الـagent كتعليمة، فيستدعي أداة عالية الصلاحية — *confused deputy* بين أدوات مش بين مستخدمين.
  2. **غياب فصل الصلاحيات على السيرفر:** مفيش جدول "مين يقدر يستدعي إيه" — القاعدة في الـprompt بس.
- ده بيطابق بيت All Is Lost *حرفيًا*: النظام بيسحب صلاحيات حساب Whistler (الأداة العالية) بقرار آلي، واللاعب لازم يستغل نفس الآلية بالعكس.
- التنفيذ: نفس الـharness بتاع AI-1/AI-2 (`llm.js` + tool executor) بدون أي contract جديد.

⚠️ **ملاحظة صريحة:** ده تصميم على الورق. ما اتبنيش ولا اتجرب على موديل حقيقي (مش بنختبر payloads على Ollama ولا الـAPI لحد دلوقتي — D19). الاحتمال إن `qwen2.5:1.5b` يفشل في multi-tool يبقى عالي، ومحتاج fallback = نفس نمط scripted/offline الحالي.

## 4 · تقييم التكرار (لخّصته من الجداول فوق)

| العلامة | اللاب | السبب | التوصية |
| --- | --- | --- | --- |
| تكرار فعلي | M13 VCPD Records (SQLi أساسي) | نفس فئة الـSQLi اللي كان في الكتالوج، وفي التراكم عند M06/M07 بالفعل عدّى injection/recon | يتحول لمدخل يمهّد لـBlind SQLi أو يتدمج مع M07؛ مش يقف لوحده كلاب كامل |
| تكرار جزئي | M20 (الـ XSS في آخر السلسلة) | M10 بالفعل Stored XSS | الـXSS يبقى حلقة أخيرة في cascade، مش المحور؛ الأولوية للـsmuggling/cache |
| تكرار جزئي | M27 Git Vault | قريب من M01 | يتوافق عليه أو يتدمج |
| ثغرة مش محددة | M12 starfish-gate | lab.yaml فيه مفتاح event بس بدون vuln واضح | يتحدد الـvuln قبل أي بناء |
| تكرار صريح داخل AI | M26 vs M19 | نفس فئة الـtool abuse | الحل في §3 |

## 5 · مشاكل ترتيب/unlock لازم تتقرر (الخطوة 2 فعليًا)

دي حاجات لقيتها في الـmanifests الحالية وبتتعارض مع الخريطة. **ما اتعدّلتش:**

1. `ai-gatekeeper` و`ai-bank-assistant` الاتنين `tier: 2` وبعد `beach-blog` مباشرة (chained على طول). الخريطة بتحط M11 هنا وM19 في منتصف Starfish — يعني M19 `unlock.after` لازم يتغيّر ليتأخر (بعد M16–M18 مثلًا).
2. `starfish-gate` عنده `on_complete: load_world_template world_unlocked` + `unlock_zone: downtown-bank` — يعني فتح الكوبري الرئيسي لو اتبنى. الخريطة بتحط فتح الأرض الرئيسية عند M20 (Midpoint). لازم نقرر: `starfish-gate` يبقى M20 نفسه، ولا لاب تاني.
3. `vcpd-records` حاليًا `tier: 1` وبيفتح `starfish-bridge` (D5): يعني الكوبري ممكن يتفتح قبل L10. الخريطة بتفترض الكوبري يتفتح بـM10. لازم يتصلّح أو يتقبل.
4. `unlock.after` بين M01–M10 نفسه (D1) سلسلة خطية واحدة — مفيش branching. الخريطة تتحمّل لكن مفيش "اختيار" للاعب قبل Starfish. ده قرار تصميم (خطي أضمن، لكن أقل حرية).
5. **اتحسم (`09-DESIGN-VALIDATION.md` §3):** M13–M18 (6 لابات) بالتوازي، كلهم إجباري بترتيب حر. `keys_required` مش بيقيس لابات مكتملة فمش بديل لـ"N من M"؛ تعديل contract مؤجّل.

## 6 · اللي لسه مش متحقق منه

- كل لابات ✚ و✎ تصميم على الورق: ما اتبنتش ولا اتجرّبت.
- **اتحققت (v2.2):** `onLoadWorldTemplate` مش موصّل في `client/redprompt-client.ts` (no-op)، و`unlock_zone` بيعمل `notify` بس. النهاية مش هتعتمد عليهم — `09-DESIGN-VALIDATION.md` §5.
- الإحداثيات والـzones الجديدة (`ai-research-lab` وغيرها) لسه تقريبية ومحتاجة معايرة في اللعبة.
- الـAI labs لسه ما اتجرّبوش على موديل حقيقي (Ollama أو API).
