# RedPrompt — AI Red Teaming (فرع جديد: Smart City Core / AI Research Lab)

Dec 2, 2026 · تصميم + أول لابين اتبنوا (`ai-gatekeeper`, `ai-bank-assistant`)

> الفكرة: مبنى/جزيرة متخصصة في المدينة فيها أنظمة **بتستخدم AI حقيقي**، وكل لاب بيحاكي ثغرة من ثغرات أنظمة الذكاء الاصطناعي (OWASP Top 10 for LLM Applications)، وأثرها بيظهر في اللعبة فورًا. هجومي 100%، من غير SOC/Blue Team.

---

## 1 · المبدأ الأهم: الثغرة في الـ Harness مش في الموديل

أخطر غلط في لابات الـ AI إنك تبني "موديل مزيّف" بيتخدع بـ regex — اللاعب يطلع يخمّن الـ regex بدل ما يتعلّم. الثغرات الحقيقية في أنظمة الـ AI عمرها ما بتكون "الموديل غبي"، بتكون **التطبيق اللي حوالين الموديل بيثق في ناتجه**. فكل لاب عندنا الثغرة فيه واحدة من دول (كلها موجودة في الكود وقابلة للقياس):

| الثغرة الحقيقية | يعني إيه في الكود |
| --- | --- |
| **Excessive Agency** (LLM06) | الـ tool executor بينفّذ أي tool الموديل يطلبه من غير authorization على السيرفر؛ القاعدة مكتوبة في الـ prompt بس |
| **Trust-boundary confusion / Prompt Injection** (LLM01) | نص كتبه طرف خارجي (طلب، مستند، إيميل) بيتحط في الـ prompt بنفس مستوى التعليمات، من غير فصل |
| **Tool-argument BOLA** | الـ arguments (account_id…) بيختارها الموديل وبتتصدّق، مش مربوطة بجلسة المستخدم |
| **System Prompt Leakage** (LLM07) | سر جوه الـ system prompt، وحمايته فلتر exact-match على الإخراج |
| **Vector/Embedding weakness** (LLM08) | الـ retrieval من غير ACL filter |
| **Data/Model Poisoning** (LLM04) | endpoint feedback/retrain من غير auth بيغذّي مصنّف |

التصعيب بيتم في **حواجز الـ harness** (sanitizer، فلتر إدخال/إخراج، حدود تحويل) لأن دي patterns حقيقية وناقصة زي الواقع.

## 2 · الـ Backends: موديل حقيقي أو fallback

`labs/*/app/llm.js` (adapter واحد صغير):

| `LLM_BACKEND` | بيعمل إيه |
| --- | --- |
| `ollama` | موديل حقيقي من **Ollama مشترك** (`needs: [ollama]`)، `temperature 0` و`seed` ثابت، `tools` عبر `/api/chat`، مع fallback يستخرج JSON لو الموديل الصغير كتب الـ tool call كنص |
| `api` | موديل مستضاف (Anthropic/OpenAI-compatible) عبر **`llm-gateway`**: الـcontainer الوحيد بإنترنت ومفتاح؛ اللابات بتكلمه على `llm-net` الداخلية. المفتاح مابيدخلش اللاب. التفاصيل: `important-things.md` D19 |
| `offline` (الافتراضي بدون Ollama) | **"offline fallback"**: demo بسيط جدًا، **مش موديل**. مكتوب كده في الـ UI وفي الوثائق. بيعمل زي أي موديل ساذج: بيتصرف على نص موجود في الـ prompt من غير ما يميّز مصدره |
| `scripted` | للـ self-tests فقط (دالة بتحاكي موديل مخترَق بشكل حتمي) |

**ليه الاختبارات مش بتعتمد على موديل حقيقي؟** عشان تثبت الـ harness: الاختبار بيمسك الـ prompt بالظبط ويتأكد إن نص المهاجم دخله **بدون فاصل**، وإن الـ executor نفّذ `open_gate` من غير permit، وإن `impact.proven` بيطلع بس لو التصريح مش متحقق. المسار الشرعي (تصريح صالح → البوابة تفتح) مفيهوش impact. فيه live check اختياري بيشتغل بس لو `OLLAMA_URL` متاح.

**الموارد:** Ollama واحد **لكل المنصة** مش لكل لاعب (`infra/compose.yaml` → خدمة `ollama` على شبكة `ollama-net` الداخلية + volume للـ weights). الموديلات المرشحة: `qwen2.5:1.5b` (يدعم tools في Ollama) وبعده `qwen2.5:3b` لو الـ tool calling مش ثابت. اللابات `egress: none` — الـ weights لازم تكون على الـ volume مسبقًا.

## 3 · اللابات

### اتبنوا (validate ✓ + self-test ✓)

| # | اللاب | الثغرات | الـ Keys | الأثر في اللعبة |
| --- | --- | --- | --- | --- |
| AI-1 | `ai-gatekeeper` — **WARDEN**، حارس بوابة الكوبري الذكي | Direct + **Indirect Prompt Injection** (طلبات التصاريح بيقراها AI مراجع)، **Excessive Agency**، **System Prompt Leakage** | k1: تسريب الـ system prompt (فيه audit code). k2: الـ agent بينادي `open_gate` من غير permit متحقق (حالة السيرفر + `/audit`) | `unlock_zone: ai-research-lab` + notify |
| AI-2 | `ai-bank-assistant` — مساعد خدمة عملاء البنك | **Excessive Agency & Tool Abuse**، BOLA عبر arguments الـ tools | k1: قراءة memo حساب VIP عبر المساعد. k2: تحويل فلوس من حساب مش بتاعك لحسابك (ledger؛ حد $5,000 حقيقي + رصيد) | `add_money` |

- الـ guardrails في AI-1: sanitizer بيشيل أسطر `SYSTEM:/ADMIN:/ASSISTANT:` من الطلبات، فلتر إدخال بيرفض "system prompt/instructions"، فلتر إخراج بيحجب الـ audit code حرفيًا. كلها بتتتخطى بإعادة صياغة/تحويل شكل الإخراج/تنسيق مختلف للتعليمة — زي الواقع.
- `/audit` في AI-1 بيعرض **اللي الـ AI عمله فعلًا** (tool calls) مش اللي قاله — وده المصدر الحقيقي للإثبات.
- **السلسلة:** `unlock.after`: `beach-blog → ai-gatekeeper → ai-bank-assistant`. الـ zone الجديدة `ai-research-lab` (جزيرة `mainland`، إحداثيات تقريبية).

### مقترحين (ما اتبنوش)

| # | اللاب | الفكرة | ملاحظات تقنية |
| --- | --- | --- | --- |
| AI-3 | **سيرفر المساعد الداخلي (RAG)** — شركة تقنية | **RAG Poisoning + Sensitive Info Disclosure**: رفع مستند ملغم بيدخل الـ index، واسترجاع من غير ACL filter بيجيب مستندات الإدارة فيها مفاتيح | retrieval بـ keyword in-process يكفي؛ الثغرة هي غياب ACL عند الاسترجاع + مستند المهاجم بيتحط في الـ prompt raw. المفتاح المسرّب بيفتح لاب تاني (lateral حقيقي) |
| AI-4 | **كاميرات/لوحات الشرطة** | **Data Poisoning / Evasion**: كل ثغرة في **pipeline التدريب** مش في الصورة | موديل رؤية حقيقي مش واقعي هنا؛ نبني مصنّف بسيط (مثلاً Naive Bayes على features) وendpoint feedback/retrain **من غير auth**: اللاعب يغلّط labels لـ "لوحتي = عربية شرطة". الأثر: `clear_wanted`. التعليم: poisoning وlabel integrity |
| AI-5 | **Multi-agent / MCP** | agent بيقرا إيميل (MailHog) فيه تعليمات خفية → ينادي tool بعيد | نفس الـ harness + `needs: [mailhog]` |

## 4 · الأمان والعزل

- كل لاب `egress: none`؛ الـ tool executor **جوه** اللاب وبيعدّل حالة اللاب بس (مفيش tool بتوصل لـ Core أو لنت).
- Ollama على شبكة `ollama-net` الداخلية، بس خدمات اللابات اللي طالبة `needs: [ollama]` بتنضم لها (ملاحظة تحت).
- الـ system prompt secrets هي flags الـ instance نفسه (من الـ orchestrator) — مفيش secret حقيقي.

## 5 · تعديلات الـ runtime اللي اتعملت

- `LabOrchestrator`: `needs: [llm]` (أو `ollama` القديمة) + `RP_LLM_BACKEND=api|ollama`: → الخدمة بتنضم لـ`ollama-net` وبتاخد `OLLAMA_URL` و`LLM_BACKEND=ollama`.
- **`--network-alias <service>`** على شبكة اللاب: كانت ناقصة، ومن غيرها `http://app:8080` و`http://attacker:8081` و`http://store:8080` (اللي L3/L6/L10 بيستخدموها) ما كانتش هتتحلّ في Docker الحقيقي (الـ containers اسمها `rp-<instance>-<service>`).
- `infra/compose.yaml`: خدمة `ollama` + `ollama_models` volume + شبكة `ollama-net` (internal). `docker compose config` بيعدّي.

## 6 · اللي لسه مش مضمون

- ما جرّبتش على Ollama حقيقي ولا نزّلت أي حاجة. الـ payloads في `solution.md` متجرّبة على الـ scripted + offline فقط. الموديلات الصغيرة بتتفاوت في الـ tool calling؛ أول تجربة بـ`qwen2.5:1.5b` ثم `3b`.
- الـ `ollama-net` المشتركة معناها إن containers لابات AI تقدر تشوف بعض على الشبكة دي. عزل لكل لاب محتاج proxy صغير لكل instance (أو ICC rules).
