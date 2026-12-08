# Lifeguard HQ — Security Misconfiguration

**المبنى:** برج/محطة الإنقاذ على Ocean Beach.
**النظام:** بورتال موظفين حقيقي — حالة الشاطئ العامة، جدول نوبات، سجل حوادث، دليل الطاقم، ونشر تنبيهات للـ PA.

السيستم اتركّب بإعدادات التثبيت الافتراضية ومحدش رجع لها: حساب التأسيس، الـ debug mode، والـ headers.

> تومي بيحاول يفهم: هل OceanBay دي نفسها اللي ورا كل موقع، ولا صدفة؟

## رحلة الـ5 Keys
1. **استكشاف:** صفحة `/login` + الـ response headers (`Server: Werkzeug`, `X-Powered-By: Flask`).
2. **فهم الآلية:** رسايل الخطأ بتفرّق بين "Unknown username" و"Incorrect password" → تعرف إن `admin` موجود. تلميح الباسورد جاي من config فندق Ocean View (L1).
3. **ملاحظة السلوك:** مفيش `X-Frame-Options` ولا CSP ولا HSTS، والكوكي `lg_session` من غير HttpOnly → الصفحة تتأطّر (Clickjacking) والكوكي تتقري من JS.
4. **استغلال (Key 1 · flag):** دخول بـ`admin/admin` → لينك `debug console` في الفوتر → `/debug` بيطبع الـ environment وفيه `HQ_AUDIT_TOKEN`.
5. **إثبات الأثر (Key 2 · event):** بجلسة الأدمن انشر تنبيه على الـ PA (`POST /alerts`) → يظهر على صفحة الحالة العامة.

## السلسلة
- الـ crew directory بيسرّب `camera-archive.beach.internal/footage/` → L7.

## الأثر في اللعبة
إشعار + فلوس. الـ PA في إيدك.
