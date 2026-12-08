# RedPrompt — كتالوج اللابات

Dec 2, 2026 · @Khaled Amr

## نظرة عامة

45 لاب، كل واحد = **نظام ويب حقيقي** جوه مؤسسة في المدينة + **ثغرة أو سلسلة** + **أثر في اللعبة**. الجداول دي مقترح للمراجعة، مش نهائي.

كل لاب فيه **5 Keys** (3 تفتح اللي بعده): استكشاف → فهم الآلية → ملاحظة السلوك → استغلال → إثبات الأثر. الـ Key الأخيرة (الأثر) بتتحسب **أوتوماتيك من حالة السيرفر**، مش بكتابة flag.

**الطبقات** (بتتقسّم على جزر المدينة، والكباري بتتفتح بالتقدّم):

| الطبقة | المكان | الصعوبة | اللابات |
| --- | --- | --- | --- |
| 1 | شاطئ البداية | Simple | 1–10 |
| 2 | Starfish Island | Medium | 11–22 |
| 3 | الأرض الرئيسية | High | 23–34 |
| 4 | الأنظمة الأساسية | Critical | 35–45 |
| ؟ | القبو السري | Ghost | 46 |

الأعمدة في كل جدول: رقم اللاب، المؤسسة/النظام، الثغرة، السيناريو المختصر، والأثر في اللعبة.

## الطبقة 1 — شاطئ البداية (Simple)

تأسيس: recon، تحليل الطلبات، ثغرات واضحة بأثر مباشر.

| # | النظام | الثغرة | السيناريو | الأثر |
| --- | --- | --- | --- | --- |
| 1 | موقع Ocean View Hotel | Information Disclosure | ملف نسخة احتياطية منسي (`.bak`/`.git`) فيه config ومسارات | يفتح أول خريطة/منطقة |
| 2 | تأجير سكوترات الشاطئ | IDOR / BOLA | تغيير `booking_id` يوري حجوزات ناس تانيين وبياناتهم | شوية فلوس |
| 3 | بحث متجر Washington Beach | Reflected XSS | البحث بيرجّع المدخل زي ما هو في الـ HTML | يفتح سلاح |
| 4 | دخول موظفين Lifeguard HQ | Security Misconfiguration | بيانات افتراضية (`admin/admin`) وheaders ناقصة | وصول للوحة |
| 5 | موقع Pole Position | Broken Access Control | صفحة admin مخفية بس مش محمية (`/admin`) | فلوس |
| 6 | موقع السياحة | Open Redirect | `?next=` بيودّي لأي دومين | يفتح منطقة |
| 7 | أرشيف كاميرات الشاطئ | Directory Listing | سيرفر بيسرّب قايمة الملفات | خريطة مسرّبة |
| 8 | طلب Pizza Stack أونلاين | Business Logic | كمية بالسالب أو خصم متكرر → طلب ببلاش | فلوس |
| 9 | متجر Vice Surf | Cookie Tampering | كوكي `role=user` Base64 → `admin` | وصول للوحة |
| 10 | مدوّنة/تعليقات | Stored XSS (بسيط) | payload في تعليق يتنفّذ عند **بوت المشرف** | يفتح سلاح |

## الطبقة 2 — Starfish Island (Medium)

بداية الأنظمة الحقيقية: استغلال يحتاج Burp، وأول بوتات ضحية.

| # | النظام | الثغرة | السيناريو | الأثر |
| --- | --- | --- | --- | --- |
| 11 | بوابة ضيوف Vercetti Estate | SQL Injection | `' OR '1'='1' --` في الدخول، وUnion لسحب بيانات | وصول للنظام |
| 12 | عضويات Malibu Club | Auth Bypass (Password Reset) | توكن استرجاع ضعيف/متوقع → اختطاف حساب | فلوس |
| 13 | لوحة موظفي Starfish | CSRF | رابط يغيّر إيميل الموظف، و**بوت** بيفتحه | وصول للوحة |
| 14 | سجلات حجز VCPD | SQL Injection | حقن في بحث السجلات → مسح محجوز | ترجع عربية |
| 15 | CMS ميديا InterGlobal | Stored XSS (كامل) | payload يسرق session بوت المحرر | يفتح منطقة |
| 16 | كشوف حسابات البنك | IDOR | تعديل `account_id` → كشوف حسابات تانية | معلومات لسلسلة |
| 17 | حجز نادي اليخوت | Mass Assignment | إضافة `is_vip=true` في الـ request | يفتح قارب |
| 18 | API ولاء الكازينو | NoSQL Injection | `{"$gt":""}` يتخطى الدخول | فلوس |
| 19 | API راديو VCPR | GraphQL Introspection | استكشاف الـ schema → query مخفية | معلومات |
| 20 | توزيع رحلات Kaufman Cabs | JWT Weak Secret | secret ضعيف/`alg:none` → انتحال سائق | يفتح عربية |
| 21 | عضوية الجيم | Session Fixation | تثبيت session قبل الدخول | وصول |
| 22 | بوابة توزيع Cherry Popper | Rate-limit Bypass / CORS | تخطي حد الـ OTP أو CORS غلط يسرّب بيانات | يفتح الكوبري للأرض الرئيسية |

## الطبقة 3 — الأرض الرئيسية (High)

ثغرات خادم حقيقية وبداية الـ pivoting جوه الشبكة الداخلية.

| # | النظام | الثغرة | السيناريو | الأثر |
| --- | --- | --- | --- | --- |
| 23 | استيراد مانيفيست Boatyard | SSRF | `import?url=` يوصّل لخدمة داخلية مقفولة | وصول داخلي |
| 24 | جمارك الميناء (XML) | XXE | رفع XML بـ entity يقرا ملفات السيرفر | أسرار |
| 25 | قوالب Print Works | SSTI | المعاينة بتنفّذ تعبيرات `{{7*7}}` | فلوس |
| 26 | رفع إيصالات المصروفات | File Upload | تجاوز نوع الملف → ملف قابل للتنفيذ (معزول) | وصول |
| 27 | عارض مستندات HR | Path Traversal / LFI | `?file=../../etc/...` يقرا ملفات حساسة | أسرار |
| 28 | نظام أدوار البنك | Privilege Escalation | تعديل حقل الدور في الـ profile update | فلوس كبيرة |
| 29 | API إعدادات (Node) | Prototype Pollution | `__proto__` في JSON يغيّر سلوك السيرفر | وصول admin |
| 30 | مزادات Sunshine Autos | Race Condition | طلبين في نفس اللحظة → كوبون مكرر/رصيد مضاعف | يفتح عربية غالية |
| 31 | بحث قضايا VCPD | Blind / Time-based SQLi | استخراج بيانات حرف حرف بالـ timing | مسح سجل |
| 32 | بوابة الدفع | JWT kid/jku Injection | توجيه التحقق لمفتاح المهاجم | فلوس |
| 33 | Cache أخبار VCPR | Web Cache Poisoning | header غير مفتاحي يسمّم الـ cache | يفتح منطقة |
| 34 | API طلبات (GraphQL) | Batching / Aliases | تخطي rate-limit بـ aliases لكسر OTP | وصول |

## الطبقة 4 — الأنظمة الأساسية (Critical)

سيطرة كاملة، RCE معزول، وسلاسل طويلة. كل RCE جوه sandbox معزول تمامًا.

| # | النظام | الثغرة | السيناريو | الأثر |
| --- | --- | --- | --- | --- |
| 35 | أداة تشخيص داخلية | Command Injection → RCE | `ping host; cmd` → تنفيذ أوامر (معزول) | سيطرة على الخدمة |
| 36 | خدمة قديمة | Insecure Deserialization → RCE | كائن مسمم → تنفيذ كود | أسرار النظام |
| 37 | خدمة رفع الصور | Upload → RCE Chain | تجاوز + مسار تنفيذ | وصول عميق |
| 38 | خدمة سحابية (SSRF) | SSRF → Metadata → Admin | `169.254.169.254` يسرّب بيانات admin (محاكاة) | مفاتيح الإدارة |
| 39 | proxy + backend | HTTP Request Smuggling | اختلاف parsing → تخطي المصادقة | وصول |
| 40 | SSO / OAuth | OAuth Misconfig | `redirect_uri`/`state` غلط → اختطاف حساب | انتحال مدير |
| 41 | SAML للمؤسسة | SAML Signature Bypass | تزوير assertion → admin | وصول admin |
| 42 | خدمة الـ logging | Log Injection (JNDI) | حقن في الـ log → تنفيذ (محاكاة log4shell) | RCE |
| 43 | git مكشوف على السيرفر | Secrets → Pivot | `.git` مكشوف → مفاتيح → نظام تاني | pivot |
| 44 | صفحة حساب المستخدم | Web Cache Deception | خداع الـ cache → سرقة صفحة الضحية | بيانات |
| 45 | **Vercetti Estate Core** | Account Takeover Chain | دمج عدة ثغرات → سيطرة كاملة (الهدف النهائي) | فتح المدينة كلها + أقصى رصيد |

## سلاسل مترابطة (Lateral Movement)

اللابات مش منفصلة: ناتج واحد هو مدخل اللي بعده. أمثلة سلاسل:

- **سرقة الميناء:** Boatyard SSRF (23) → يوصّل لخدمة الجمارك الداخلية → XXE (24) يسرّب credentials → دخول نظام البنك → Privilege Escalation (28) → جزء من سلسلة Vercetti (45).
- **تنظيف السجل:** أرشيف الكاميرات (7) → يكشف endpoint VCPD → SQLi سجلات (14) → Blind SQLi قضايا (31) → مسح الـ Wanted.
- **بناء الإمبراطورية:** Malibu (12) → توكن يدخّل الكازينو → NoSQL (18) → Race مزادات (30) → أقصى رصيد وعربيات.

كل سلسلة بتعدي جزر ومؤسسات مختلفة، فاللاعب بيسوق في المدينة وهو بيتنقّل جوه الشبكة. (الأرقام مرجعها جداول الطبقات فوق.)

## Ghost Level + تغطية الثغرات

**46 · القبو السري (Ghost):** منطقة مخفية مفيش عنها أي تلميح. المنصة بتطا كوكي/توكن ضعيف غير موقّع يتحكم في صفحة واحدة بسۛ اللي يلاحظه ويعدله يدخل لاب واحد صعب، وياخد أعلى جائزة + Badge مخفي. معزول عن التقدّم الحقيقي والنقط.

**التغطية (الـ 45 لاب بتغطي تقريبًا كل فئات ثغرات الويب):**

- **Injection:** SQLi (union/blind/time)، NoSQL، Command، SSTI، XXE
- **XSS:** Reflected، Stored، (DOM يتضاف)
- **Access Control:** IDOR/BOLA، Broken Access، Privilege Escalation، Mass Assignment
- **Auth:** Bypass، Password Reset، JWT (weak/none/kid)، Session Fixation، OAuth، SAML
- **Server-side:** SSRF، Deserialization، File Upload، Path Traversal/LFI، RCE
- **Logic & Client:** Business Logic، Race Condition، CSRF، Open Redirect، Clickjacking
- **Infra & Modern:** Request Smuggling، Cache Poisoning/Deception، Prototype Pollution، GraphQL، CORS، Rate-limit Bypass، Info Disclosure، Secrets Exposure

الجدول ده أساس للمراجعة: نقدر نزود/نشيل/نبدّل أي لاب، ونرتّب الأثر في اللعبة لكل واحد.
