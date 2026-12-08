# Beach Camera Archive — Directory Listing

**المبنى:** نقطة كاميرات الأمن على الشاطئ.
**النظام:** أرشيف لقطات حقيقي شكلًا — صفحة رئيسية، فولدر `/footage/` فيه stills من 4 كاميرات، وviewer.

الفولدر معمول له autoindex وملوش `index.html` → السيرفر بيعرض كل اللي جواه.

> الكاميرات ممكن تكون سجّلت حاجة قبل اختفاء Whistler. والأرشيف نفسه مكشوف.

## رحلة الـ5 Keys
1. **استكشاف:** الصفحة الرئيسية بتوديك `/footage/` (وكمان `robots.txt`).
2. **فهم الآلية:** الـresponse هو `Index of /footage/` من `nginx` — قايمة كاملة بالملفات.
3. **ملاحظة السلوك:** وسط الصور فيه ملف مش صورة: `dump.sql`.
4. **استغلال (Key 1 · flag):** حمّل `dump.sql` → فيه `archive_admin_token` (الـflag) + جدول `sync_endpoints` فيه مسار VCPD الداخلي والـAPI key. الصور كمان فيها hostnames داخلية في الـmetadata (`strings` / exiftool).
5. **إثبات الأثر (Key 2 · event):** `GET /internal/vcpd-sync?key=...` → رد ناجح من الـendpoint المسرّب.

## السلسلة
- `dump.sql` بيسرّب إن لوحة Pole Position على `/admin`.
- الـendpoint بيدّيك مدخل سجلات VCPD (M13).
- `/viewer?file=../` بيرجّع 403 — الـviewer محمي من path traversal.

## الأثر في اللعبة
إشعار. سجلات VCPD بقت متاحة.
