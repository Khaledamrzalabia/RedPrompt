# RedPrompt — مسودات الـBriefs (الخطوة 3، drafts فقط)

> **الحالة (D35):** اتعتمدت واتطبقت على M01–M11 وM19 (brief + artifact في server.js، من غير seed). M13 اتبنى (D36). M12 وتغيير الـDAG بتاع M19 لسه (محتاجين بناء). التفاصيل والانحرافات عن المسودة في `important-things.md` D35.

Dec 3, 2026 · **(المسودة الأصلية)** ولا ملف في `redprompt/labs/` اتلمس. الملف ده كله مقترح للمراجعة. بعد ما تعتمده (كله أو لاب لاب)، ننسخه فعليًا على `content/brief.md` + حقل `seed/` وبعدين نشغّل `validate` و`self-test` لكل لاب. مبني على `07-STORY.md` v2.1 و`09-DESIGN-VALIDATION.md` v2.3.

> نطاق المسودات دي: M01–M13 + AI-1/AI-2 (اللابات المبنية أو الجزئية). مفيش drafts للـ✚ (M14 وما بعده) لسه — محتاجة الأول تتبني تقنيًا.

---

## 0 · القواعد الملزمة لكل brief (من `07` §8 و`09` §3.4)

1. **سقف القصة:** سطرين "عايز إيه دلوقتي" في الـbrief + artifact واحد بعد المفتاح. مفيش أكتر.
2. **اللغة:** ممنوع أي جملة تقول "الكوبري/المنطقة اتفتحت" كأنه قفل فعلي. التعبير الصح: "اللاب الجاي بقى متاح" / "اكتشفت إن…". (الـ`unlock_zone` في الـclient = إشعار بس.)
3. **اختبار المسح:** لو مسحت سطرين القصة والـartifact، المفتاح اللي بيفتح اللاب اللي بعده يفضل منطقي لوحده.
4. **صفر تعديل في `server.js`/المنطق/الاختبارات** — بس `content/brief.md` وحقل واحد جديد في `seed/` لكل لاب (قيمة نصية، من غير تأثير على أي مسار).
5. **مراجع L-numbers القديمة:** الـbriefs الحالية فيها أرقام من الكتالوج القديم (L12، L13، L14، L20، L27، L31، L32) مش مطابقة لـM-map ولا للابات المبنية. لازم تتشال أو تتعدّل لما نكتب النسخة الفعلية. القائمة في كل لاب تحت.
6. **اقتصاد:** مفيش أرقام فلوس جديدة. الأرقام الحالية في `lab.yaml` (مش بتتغير).

### كاست OceanBay الصغير (للـthreading فقط)

| الاسم | الدور | بيظهر في |
| --- | --- | --- |
| **Whistler** | لقب (callsign) الشخص اللي كان هيدخّل تومي البلد. مفيش اسم حقيقي. | M01 (رسالة)، M07، ثم artifacts كل مرحلة (09 §1.2) |
| **n.farouk** | مهندس ميداني في OceanBay Systems — آخر من راجع مواقع الفصل الأول | M01 (config)، M03، M04، M07 |
| **r.mansour** | إدارة موظفين (HR/staff admin) في OceanBay | M05، M09، M10 |

القاعدة: الاسم اللي بيتكرر هو نفسه الـclue التقني (التوقيع في الـconfig، المرسِل في الإيميل) — مش خط تاني.

---

## M01 — Ocean View Hotel (`ocean-view-hotel`)

**يضاف في أول الـbrief (سطرين، "عايز إيه"):**
> الشخص اللي كان هيدخّل تومي المدينة — معروف بلقبه بس، **Whistler** — اختفى من 3 أسابيع. آخر حاجة سابها: لينك موقع فندق Ocean View وجملة واحدة: *"دول بيخبوا حاجة. ابدأ من هنا."*

**الـartifact (جوه `config.php.bak`، بعد Key 1):** تعليقان:
`// last edit: n.farouk (OceanBay Systems)` و`// someone else patched it again, nobody reviews anymore`.

**حقل seed جديد:** `oceanbay_operator: "n.farouk"` (للتوليد الثابت للتعليق).

**يتشال/يتعدّل:** `الأثر في اللعبة: فتح أول منطقة على الخريطة` → "إشعار + 300$. اللاب الجاي (L2) بقى متاح." وكمان `L4/L5` مراجع الموجودة (بتشير لـlabs مبنية ✓ — تفضل).

**اختبار المسح:** ✓ مسح التعليقين = نفس المفتاح (`STAFF_OPS_PATH`/`KEY`) يفتح نفس اللوحة.

## M02 — Beach Scooter Rental (`beach-scooter-rental`)

**القصة:** صفر. فاصل تنفيسي عمدًا (Life). مفيش سطرين ولا artifact.

**يتشال:** `الـPII المسروبة بتغذّي L12 (password reset)` — L12 مش موجود في الخريطة. يتبدّل بـ"+450$ وإشعار." بس.

## M03 — Washington Beach Store (`washington-beach-store`)

**عايز إيه (سطرين):**
> مفيش حاجة جديدة عن Whistler هنا — بس تومي بيلاحظ اسم الشركة اللي بتدير الموقع دي في الـfooter، نفس الاسم اللي شافه في الفندق.

**artifact (جوه رسالة دعم قديمة في `/share` أو لوحة الدعم بعد Key 1):** رسالة من `n.farouk` بتقول إن الموقع "اتسلّم من OceanBay Systems، مفيش مراجعة دورية متاحة."

**seed:** `oceanbay_operator: "n.farouk"`.

**يتشال:** `الميكانيكا دي تمهّد لـStored XSS ... L10` — مرجع مبني ✓ (يفضل).

**ملاحظة:** الـartifact لازم ما يكسرش الـvictim-bot (الرسالة بتكون في صفحة منفصلة لا بتتعرض للبوت).

## M04 — Lifeguard HQ (`lifeguard-hq`)

**عايز إيه:**
> تومي بيحاول يفهم هل OceanBay دي نفسها اللي ورا كل موقع، ولا صدفة.

**artifact (في `/debug`، بعد دخول admin):** إيميل داخلي قصير بين موظفين OceanBay، فيه عابرًا: *"الموديل مش لازم يتراجع كل مرة"* (أول تلميح للـAI، من غير ما حد يشرح).

**seed:** `internal_email_ref: "OB-INT-114"`.

**يتشال:** `ضحايا L13 (CSRF)` و`L7` (L7 مبني ✓ يفضل؛ L13 يتشال). `الأثر: إشعار + فلوس` يفضل.

## M05 — Pole Position Club (`pole-position`)

**عايز إيه:** سطر واحد بس.
> سجل دخول قديم باسم شبيه بتوقيع Whistler ظهر في لوحة الإدارة — يعني كان عميل هنا قبل ما يختفي.

**artifact (في `/admin`، قسم "Recent logins"):** صف واحد: `user: whistler_ (via OceanBay VPN)`.

**seed:** `last_seen_alias: "whistler_"`.

**يتشال:** `الفرق عن L4` يفضل.

## M06 — Vice Tourism (`vice-tourism`)

**القصة:** فاصل (مفيش سطرين). الـticket نفسه بيخليه "وكيل السياحة"، الاسم اللي ظاهر في `/me` هو: `r.mansour` (OceanBay HR/staff admin كان بيشتغل مع الوكيل).

**artifact:** سطر في `/me` بعد Key 2: *"Partner liaison: r.mansour (OceanBay Systems)."*

**seed:** `liaison_name: "r.mansour"`.

**يتشال:** `الأثر في اللعبة: فتح منطقة Vice Point` → "إشعار. اللاب الجاي بقى متاح." (قاعدة 2).

## M07 — Beach Camera Archive (`beach-camera-archive`)

**عايز إيه (سطرين):**
> الكاميرات ممكن تكون سجّلت حاجة قبل اختفاء Whistler. الأرشيف نفسه مكشوف.

**artifact (جوه `dump.sql`، جدول `incidents` جديد صف واحد بعد Key 1):**
`INSERT INTO incidents VALUES (…, 'reporter', 'whistler_', 'last reported incident', …)` — Whistler كآخر مراسِل حادثة، بتاريخ قبل اختفائه بأيام. (مفيش ربط بـVCPD بعد لسه — ده M13.)

**seed:** `incidents_row: {...}` (صف ثابت).

**يتشال:** `L14/L31` (مراجع كتالوج قديم — M13 هو VCPD دلوقتي)، `L5`، `L27`. يتبدّل بـ"الـendpoint بيدّيك مدخل سجلات VCPD (M13)". `الأثر: فتح منطقة VCPD HQ` → "إشعار. سجلات VCPD بقت متاحة."

## M08 — Pizza Stack (`pizza-stack`)

**القصة:** صفر. فاصل تنفيسي (Life).

## M09 — Vice Surf (`vice-surf`)

**عايز إيه:** سطر واحد.
> الجلسة المزوّرة دي بتوري دور "staff". الاسم اللي بيظهر على الجلسة قريب من اسم من OceanBay.

**artifact (في `/admin` header بعد Key 1):** `Signed in as: staff-ops (OceanBay HR · r.mansour@…)`.

**seed:** `staff_label: "r.mansour"`.

**يتشال:** `جسر لـL20/L32` (كتالوج قديم). يتبدّل بـ"التشفير الكويس بينهي الطريق السهل — الدرس ده هيرجع في لاب JWT بعدين (M15)". `الأثر: سلاح tier2 + إشعار` يفضل.

## M10 — Beach Blog & Comments (`beach-blog`) — الكابستون

**عايز إيه:**
> ده أول admin حقيقي من OceanBay تومي يدخله. لو فيه حاجة مخبّياها الشركة، يبقى هنا.

**artifact (في `/admin`، log سطر واحد بعد Key 2):**
`ANOMALY — escalated to Smart City Core` (أول ظهور لاسم Core في اللعبة كلها). مفيش تفسير.

**seed:** `admin_log_line: "ANOMALY — escalated to Smart City Core"`.

**يتشال:** `الأثر في اللعبة: فتح بوابة Starfish Island` → "إشعار. اللابات اللي بعده بقت متاحة." `السلسلة: نجاحك هنا بيفتح مدخل Starfish` → نفس التبديل.

## M11 — AI-1 `ai-gatekeeper` (WARDEN)

**عايز إيه:**
> البوابة دي مش بيحرسها بني آدم. اللي بيقرر مين يعدّي هو WARDEN — نظام. وفي سجله نفس اسم Core اللي شفته في الـlog.

**artifact (`/audit`، بعد Key 2):** سطر في الـaudit: `decision escalated to: smart-city-core` (WARDEN بيرجع لـCore).

**seed:** `audit_escalation_target: "smart-city-core"`.

**يتشال:** `الأثر في اللعبة: فتح منطقة AI Research Lab + إشعار` → "إشعار. WARDEN اتكسر. اللاب الجاي بقى متاح." (قاعدة 2).

**ملاحظة:** الـ`needs: [llm]` وbackend الـAPI ماتتغيرش.

## M12 — Starfish Bridge Control (`starfish-gate`) — BFLA

**الحالة:** `lab.yaml` + brief سطرين، مفيش app ولا seed. محتاج بناء تقني الأول (خطوة منفصلة).

**تصميم مقترح (مش اتبنى):**
- **الثغرة:** Broken Function-Level Authorization — لوحة تحكم الجزيرة بتتحقق من تسجيل الدخول بس، مش من الدور.
- **المفاتيح:** k1 (flag): اكتشاف وظيفة إدارية في `/api/` من الـJS (`/api/bridge/override`)؛ k2 (event): استدعاؤها بحساب موظف عادي (متسرّب من M10).
- **عايز إيه (سطرين):** *"اللوحة اللي بتتحكم في الكوبري عليها حساب موظف عادي في log OceanBay. جرّب وظيفة مش مفروض لحسابك."*
- **artifact:** سجل دخول Whistler الأخير هنا (`last_admin_action: whistler_ @ 3 weeks ago`).
- **تعديل manifest لازم (خطوة تانية بعد اعتماد):** شيل `on_complete` الحالي (`load_world_template: world_unlocked` + `unlock_zone: downtown-bank` + "Mainland is now open") — الـmainland بيتنقل لـM20. يتبدّل بـ`notify` بس.

## M13 — VCPD Records: The Silent Database (`vcpd-records`)

**الحالة:** `app/server.js` موجود (classic SQLi في `/api/login`، بيرجع `detail: err.message` = error-based)، مفيش seed/tests.

**التحقق (من الكود):** L1–L10 فيهم **صفر** SQL injection. فـM13 بيعلّم SQLi لأول مرة، ثم بينقل لـBlind في نفس اللاب (مش تكرار).

**الإعادة تصميم المقترحة (3 مفاتيح بدل 2):**

| المفتاح | المهارة | تفاصيل |
| --- | --- | --- |
| k1 · flag | SQLi تقليدي (login bypass، error-based) | **موجود فعلًا** في `/api/login` بدون تعديل: `badgeId` بـ`' OR '1'='1` — الـflag بعد تسجيل الدخول كضابط |
| k2 · flag جديد | **Boolean-based Blind SQLi** | endpoint بحث جديد `/api/records/search?case=` بيرجّع بس "found / not found" (بدون نتايج ولا رسائل خطأ). اللاعب يستنتج اسم/نص سجل Whistler حرف حرف من اختلاف الرد. `SUBSTR(...)` + `AND`. |
| k3 · event | إثبات الأثر | مسح warrant (`clear_wanted` الحالي) |

**شروط تصميم صريحة:**
- الـendpoint الجديد **مفيهوش** `detail: err.message` ولا أي رسالة خطأ SQL (generic 200/404 فقط).
- المدة: مفيش time-based مطلوب. Time-based **اختياري كـhint فقط** (مثل `hints` الموجودة) مش جزء من المسار، عشان ما يتحولش لاختبار صبر.
- عدد الطلبات المتوقع لاستخراج سجل قصير (~20 حرف): قابل للتنفيذ يدويًا أو بسكربت بسيط — اللاعب مسموح له يكتب script (ده مهارة مقبولة هنا).

**عايز إيه (سطرين):**
> الشرطة عندها سجل رسمي عن آخر حادثة Whistler كان طرف فيها. البوابة بتعرض نتيجة واحدة بس: "موجود" أو "مش موجود" — مفيش حاجة أكتر.

**artifact (السجل نفسه، بعد k2):** `Incident VCPD-1986-W: reporter whistler_ · outcome: "reassigned by automated review"`. (Core ظهر كـ"automated review" من غير اسمه الصريح.)

**seed جديد:** `incident_record: "..."` (النص الثابت اللي بيتستخرج).

**تعديل manifest لازم (خطوة تانية):** عدد المفاتيح 2→3، شيل `unlock_zone: starfish-bridge` (بيفتح Starfish قبل M10 حاليًا — D5).

**اختبار المسح:** ✓ مسح artifact القصة = k2 لسه استخراج بيانات كاملة، المسح الوحيد خسارة نص السجل.

## M19 — AI-2 `ai-bank-assistant`

**عايز إيه:**
> البنك مش بيشغّله موظفين. المساعد ده بيتعامل مع كل حساب، وبيصدّق أي اسم حساب تقوله. وفي حساب VIP باسم مش مفهوم.

**artifact (memo حساب `ACC-1002` بعد Key 1، بديل للـflag-only الحالي):** الـmemo فيه الـflag **+** سطر: `holder: OceanBay Systems — operations float · approved by: smart-city-core`.

**seed:** `vip_memo_extra: "approved by: smart-city-core"`.

**يتشال:** مفيش. `الأثر: +$2,500` يفضل.

---

## ملخص التغييرات المقترحة (للمراجعة)

| M | نص brief | seed field | تغيير manifest مطلوب لاحقًا | مراجع قديمة تتشال |
| --- | --- | --- | --- | --- |
| M01 | +2 سطر | `oceanbay_operator` | — | "فتح أول منطقة" |
| M02 | — | — | — | L12 |
| M03 | +2 سطر | `oceanbay_operator` | — | — |
| M04 | +سطر | `internal_email_ref` | — | L13 |
| M05 | +سطر | `last_seen_alias` | — | — |
| M06 | — | `liaison_name` | — | "فتح Vice Point" |
| M07 | +2 سطر | `incidents_row` | — | L14/L31/L5/L27، "فتح VCPD HQ" |
| M08 | — | — | — | — |
| M09 | +سطر | `staff_label` | — | L20/L32 |
| M10 | +2 سطر | `admin_log_line` | — | "فتح Starfish" |
| M11 | +2 سطر | `audit_escalation_target` | — | "فتح AI lab" |
| M12 | جديد | جديد | `on_complete` يتبدّل | — |
| M13 | جديد | `incident_record` | keys 2→3، شيل `unlock_zone` | — |
| M19 | +2 سطر | `vip_memo_extra` | `unlock.after` يتأخر (خطوة 2 من الـDAG) | — |

**ممنوع بين المراجعة والاعتماد:** أي لمس لـ`redprompt/labs/**`.
