# Pole Position Club — Broken Access Control

**المبنى:** نادي Pole Position على Ocean Beach.
**النظام:** موقع نادي حقيقي — حفلات الويك إند، حجز طاولات، عضوية VIP، حساب عضو، ولوحة إدارة.

الموقع بيخبّي زرار الإدارة من الواجهة… والسيرفر مصدّق إن ده كفاية.

> لو Whistler كان بيتردد على النادي ده قبل ما يختفي، لوحة الإدارة هتكون شايفاه.

## رحلة الـ5 Keys
1. **استكشاف:** ادخل بالحساب التجريبي (`guest@example.vc / guest1986`). اقرا `/static/app.js` → مسارات `/admin` و`/admin/user/:id`. (وconfig فندق L1 بيقول إن اللوحة على `/admin` ومن غير login.)
2. **فهم الآلية:** الـ admin link بيظهر بس لو `role === 'admin'` في الـ JS — الحماية كلها client-side.
3. **ملاحظة السلوك:** `/reservations?role=admin` بيرجّع حجوزات كل الناس (أفقي: بيانات أعضاء تانيين). السيرفر بيصدّق الـ role اللي جاي منك.
4. **استغلال (Key 1 · flag):** `/admin` مفتوح لأي حد → "Manager notes" فيها الـ override code.
5. **إثبات الأثر (Key 2 · event):** من حساب عادي: `POST /admin/user/5/comp` → تدّي نفسك house credit. فعل إداري من حساب مش مصرّح.

## الأثر في اللعبة
+$1,000 و**Sabre Turbo** يظهر جنبك قدام النادي.

## الفرق عن L4
L4 = credentials ضعيفة (authentication). هنا = مفيش authorization أصلًا، حتى لو انت داخل بحساب صح.
