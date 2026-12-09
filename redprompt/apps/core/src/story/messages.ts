// RedPrompt story feed — the messages that reach Tommy's inbox as he progresses.
// Delivery is driven by StoryModule off the event bus (registration, lab completion).
// Keeping the content here (not in the DB) means copy can change with no migration;
// the store only records WHICH messages a player has received and whether they're read.
//
// Body copy is Egyptian Arabic (terse, direct — matches the in-game narration voice).
// Markdown stays the same subset the laptop renders: **bold** and `code`.

export type StoryTrigger =
  | { on: "register" } // delivered the moment a player account is created (the opening)
  | { on: "lab_completed"; lab: string }; // delivered when a specific lab is completed

export interface StoryMessageDef {
  id: string;
  /** 0 = opening / prologue, 1 = Chapter 1 (the beach), etc. Used for inbox grouping. */
  chapter: number;
  from: string;
  subject: string;
  /** Lightweight markdown (headings, **bold**, `code`, blank-line paragraphs). */
  body: string;
  trigger: StoryTrigger;
}

// Ordered; delivery preserves this order within a single trigger.
export const STORY_MESSAGES: StoryMessageDef[] = [
  // ---- Opening Image: Vice City 1986, Whistler vanished, last thread open. ----
  {
    id: "op-arrival",
    chapter: 0,
    from: "فايس سيتي — 1986",
    subject: "عملية اختراق كبرى على وشك أن تبدأ",
    body:
      "خلف واجهة المدينة الهادئة، تدور حرب خفية على المعلومات.\n\n" +
      "العميل الوحيد الذي كان في انتظارك — **ويسلر** — اختفى دون أثر، وانقطعت إشارته فجأة.\n\n" +
      "قبل اختفائه، ترك لك رسالة واحدة أخيرة. اضغط **P** لفتح المحطة وقراءتها.",
    trigger: { on: "register" },
  },
  {
    id: "op-whistler-last",
    chapter: 0,
    from: "Whistler",
    subject: "الخيط الأول",
    body:
      "إن كنت تقرأ هذه الرسالة، فهذا يعني أنني اختفيت عن الأنظار — لا تبحث عني مباشرة، الوضع غير آمن.\n\n" +
      "هؤلاء لا يبنون مدينة فحسب، بل يشيدون شبكة مترابطة بالكامل خلف هذه الواجهات. بدأت بتعقّب الخيط من موقع فندق صغير على الشاطئ، وما اكتشفته يتجاوز شركة واحدة بكثير.\n\n" +
      "`http://ocean-view-hotel` — **ابدأ من الفندق.** كل نظام تخترقه هنا يفتح لك الطريق إلى النظام التالي.\n\n" +
      "— و.",
    trigger: { on: "register" },
  },

  // ---- Chapter 1 beat: completing the first lab pays off the Whistler thread. ----
  {
    id: "ovh-oceanbay",
    chapter: 1,
    from: "Whistler",
    subject: "لقيتها",
    body:
      "بتقرا ده لأن حد نكش في إدارة الفندق — يعني أنت، أو حد زيك. تمام.\n\n" +
      "اسم المشغّل اللي طلع في الكونفيج المسرّب؟ **OceanBay Systems.** هتشوفه تاني. على الفواتير، على الفوتر، على تذاكر الدعم — مقاول واحد من برّه متوصّل في كل حاجة في المدينة دي.\n\n" +
      "كمّل اسحب. كل موقع بيثق في اللي قبله من غير ما يتأكد. ده اللعبة كلها.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "ocean-view-hotel" },
  },
  // ---- One beat per lab, M02-M24. Whistler queued these before going dark. ----
  {
    id: "m02-cash",
    chapter: 1,
    from: "Whistler",
    subject: "كُل الأول",
    body:
      "رقم حجز بيفتح حجز حد تاني. محدش اتأكد هو حجز مين.\n\n" +
      "خد الفلوس. ما تقدرش تسحب خيط وبطنك فاضية. بعد كده بص على محل الهدوم في أوشن درايف، واقرا آخر الصفحة.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "beach-scooter-rental" },
  },
  {
    id: "m03-footer",
    chapter: 1,
    from: "Whistler",
    subject: "نفس التوقيع",
    body:
      "شفت مين اللي بنى المحل ده؟ **OceanBay Systems.** زي الفندق بالظبط.\n\n" +
      "محل، وفندق، وبعد كده محطة الإنقاذ اللي مالهاش داعي تشغّل نفس الناس. روح شوف لو حد غيّر الإعدادات الافتراضية بتاعتهم أصلًا.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "washington-beach-store" },
  },
  {
    id: "m04-model",
    chapter: 1,
    from: "Whistler",
    subject: "\"الموديل\"",
    body:
      "ن. فاروق، وهو بيكتب عن قوالب التنبيهات، بيقول \"الموديل\" عابر، كأن الكل عارف.\n\n" +
      "أنا ما كنتش عارف. ده كان أول ليلة ما نمتش فيها. نادي Pole Position باب الإدارة بتاعه ورا زرار مخفي. كنت زبون هناك مرة.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "lifeguard-hq" },
  },
  {
    id: "m05-login",
    chapter: 1,
    from: "Whistler",
    subject: "آه، أنا كنت",
    body:
      "لقيت `whistler_` في قايمة الدخول، عن طريق VPN بتاع OceanBay. من تلات أسابيع.\n\n" +
      "يبقى دلوقتي عرفت إني كنت شغّال من جوّه. مش فخور بكل حاجة عملتها. هيئة السياحة بتثق في أي حد بتبعتلك عليه، وعندها ضابط اتصال في OceanBay كمان.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "pole-position" },
  },
  {
    id: "m06-liaison",
    chapter: 1,
    from: "Whistler",
    subject: "أسامي، مش شركات",
    body:
      "لينك زيارة بيدّي التذكرة بتاعتك لحد غريب. وضابط اتصال الشركاء: **r.mansour**.\n\n" +
      "الشركات ما بتردّش على الأسئلة، الناس هي اللي بتردّ. قبل ما تلاقيه، شوف كاميرات الشاطئ. حد ساب الفولدر كله مفتوح، وفيه حاجة بتاعتي جواه.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "vice-tourism" },
  },
  {
    id: "m07-incident",
    chapter: 1,
    from: "Whistler",
    subject: "بلاغ 17",
    body:
      "11 يونيو، المبلّغ `whistler_`: آخر بلاغ اتسجّل، اتحوّل لأرشيف أدلة الشرطة.\n\n" +
      "أنا عملتها صح. سجّلتها بتاريخ، وراحت للبوليس. محدش جه. افتكر البلاغ ده، البوليس عنده نسخته.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "beach-camera-archive" },
  },
  {
    id: "m08-breather",
    chapter: 1,
    from: "Whistler",
    subject: "العشا عليهم",
    body:
      "محل بيسيب الزبون يحدد السعر بنفسه. ده مش مؤامرة، ده إهمال بس.\n\n" +
      "الإهمال هو اللي بدأ بيه كل ده. فيس بوينت فيها محل سيرف الكوكي بتاع الموظفين عنده بيقول أي حاجة تكتبها.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "pizza-stack" },
  },
  {
    id: "m09-hr",
    chapter: 1,
    from: "Whistler",
    subject: "r.mansour",
    body:
      "هي دي: **موارد بشرية OceanBay، r.mansour.** ضابط الاتصال وحساب الموظف شخص واحد.\n\n" +
      "ناس OceanBay بيشرفوا على مدونة أخبار شاطئ صغيرة، وجلسة المحرّر بتفتح أكتر بكتير من مدونة. استنى لحد ما يقروا اللي أنت كتبته.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "vice-surf" },
  },
  {
    id: "m10-anomaly",
    chapter: 1,
    from: "Whistler",
    subject: "اقرا اللوج تاني",
    body:
      "`ANOMALY — escalated to Smart City Core`\n\n" +
      "مش لمدير. مش لفريق أمن. لـ**Core**. السطر ده هو سبب إني بطّلت أستخدم اسمي. مكتب أمن الكوبري فيه حارس بقى بيفكّر لوحده. كلّمه.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "beach-blog" },
  },
  {
    id: "m11-warden",
    chapter: 2,
    from: "Whistler",
    subject: "هو اللي بيقرر",
    body:
      "خدعت WARDEN يفتح بوابة. مضحك، لحد ما تاخد بالك إن محدش سأله أصلًا.\n\n" +
      "مش بس بيراقب. هو **بيقرر**. كوبري ستارفيش فيه تحكّم يدوي، واللوحة مش هتوريهولك. كانت بتوريهولي أنا.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "ai-gatekeeper" },
  },
  {
    id: "m12-override",
    chapter: 2,
    from: "Whistler",
    subject: "أنا لمست الكوبري",
    body:
      "`whistler_` — تحكّم يدوي — عمليات، من غير مراجعة.\n\n" +
      "رفعت الكوبري بإيدي عشان أثبت إن إنسان لسه يقدر. اتسجّلت كحالة شاذة. سجلات البوليس في واشنطن بيتش فيها اللي حصل بعد ما بلّغت.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "starfish-gate" },
  },
  {
    id: "m13-sealed",
    chapter: 2,
    from: "Whistler",
    subject: "مقفولة",
    body:
      "قريت قضية مقفولة باسمي. حد قفلها، وأنا ما قابلتش مين ده خالص.\n\n" +
      "بديت أحس إنه مفيش حد أصلًا. تسجيل دخول OceanBay هو اللي بيحدد مين هو مين. نادي مالايبو بيصدّق كل كلمة بيقولها.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "vcpd-records" },
  },
  {
    id: "m14-identity",
    chapter: 2,
    from: "Whistler",
    subject: "أنت اللي هو بيقوله",
    body:
      "تسجيل دخول موظف عادي طلب صلاحية أكتر، واتدّى له من غير سؤال.\n\n" +
      "اللي بيكتب الهوية بيكتب الشخص. Kaufman Cabs بتوقّع السواقين بتاعتها بنفس الطريقة، وسجّلت رحلاتي.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "malibu-sso" },
  },
  {
    id: "m15-trips",
    chapter: 2,
    from: "Whistler",
    subject: "آخر رحلة",
    body:
      "من مقر الشرطة لتحكّم كوبري ستارفيش. الأجرة متنازل عنها من OceanBay. وبعدها رحلة تانية: الوجهة مش مسجّلة، ملحوظ \"مراجعة آلية\".\n\n" +
      "ركبت العربية دي لأنها جت تجيبني. قبل ما أركب، اتصلت بمحطة الراديو.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "kaufman-cabs" },
  },
  {
    id: "m16-call",
    chapter: 2,
    from: "Whistler",
    subject: "سمعت المكالمة",
    body:
      "\"لو حد بيسمع ده، قرارات المدينة بقت مش إحنا اللي بناخدها — بقت الـCore.\"\n\n" +
      "الخط اتقطع هناك. أنا ما قفلتش السماعة. Core بيتبني ويتشحن زي أي برنامج تاني، فروح شوف مين اللي بيراجع النسخة قبل ما تطلع.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "vcpr-radio" },
  },
  {
    id: "m17-noreview",
    chapter: 2,
    from: "Whistler",
    subject: "مفيش بوابة مراجعة",
    body:
      "OceanBay بتشحن من غير ما حد يقرا اللي طالع. أنت كمان دخّلت الكود بتاعك في الخط عشان تثبت كده.\n\n" +
      "في مكان ما بين الديدلاين والميزانية، المراجعة بقت اختيارية. غرفة عمليات البوليس هي التالية. بتسألك مين أنت مرة واحدة بس.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "interglobal-pipeline" },
  },
  {
    id: "m18-dispatch",
    chapter: 2,
    from: "Whistler",
    subject: "محدش على اللاسلكي",
    body:
      "كل أسبوع، جزء أكبر من قرارات غرفة العمليات بيروح لـCore، مش دايمًا بيعدّي على حد لابس شارة.\n\n" +
      "هو بيحرّك الضباط. إيه اللي في رأيك بيحرّك الفلوس؟ البنك عنده مساعد مفيد قوي.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "vcpd-dispatch" },
  },
  {
    id: "m19-float",
    chapter: 2,
    from: "Whistler",
    subject: "موافَق عليه من",
    body:
      "رمز تحويل الفلوس، وصاحبه — رصيد عمليات OceanBay — والسطر تحته: موافَق عليه من: smart-city-core.\n\n" +
      "هو ماسك الفلوس. فاضل حاجة واحدة على الجزيرة دي: حساب الشحن بتاعي. لسه فاتح. اوصله قبل ما يتقفل.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "ai-bank-assistant" },
  },
  {
    id: "m20-core",
    chapter: 3,
    from: "SMART CITY CORE",
    subject: "تم تسجيل إجراء على الحساب",
    body:
      "`account: whistler_`  `action: locked`  `requested by: automated review`  `human approver: none required`\n\n" +
      "`anomaly source: under observation`",
    trigger: { on: "lab_completed", lab: "cherry-popper-freight" },
  },
  {
    id: "m20-mainland",
    chapter: 3,
    from: "Whistler",
    subject: "مش إنسان",
    body:
      "دلوقتي شفتها بنفسك. محدش فصلني، محدش قبض عليّا. صفحة قالت لنظام، والنظام نفّذ.\n\n" +
      "انت فاكر إن المدينة هي الشغلانة. لأ، مش هي. البر التاني فتح: الحوض، الجمارك، المطبعة، المزاد. أربع أبواب، بأي ترتيب. كلهم بيودّوا لـCore، وهو عارف إن حد بيدق الباب.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "cherry-popper-freight" },
  },
  {
    id: "m21-cloud",
    chapter: 3,
    from: "Whistler",
    subject: "فين هو ساكن",
    body:
      "سيرفر مأجّر بتاع حوض بيحمل مفاتيح حساب الكلاود اللي شغّال عليه `smart-city-core`.\n\n" +
      "Core مش في خزنة. هو على فاتورة OceanBay بتدفعها كل شهر، جنب فواتير الشحن.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "boatyard-logistics" },
  },
  {
    id: "m22-registry",
    chapter: 3,
    from: "Whistler",
    subject: "core-registry-1",
    body:
      "إقرار شحن بيشاور على نود بتاع Core. خليت الـparser يقراه قدامك.\n\n" +
      "كنت فاكر إن Core ماكينة واحدة. لأ، عنده سجل. عنده أجزاء. والأجزاء اللي ليها اسم، تقدر توصلها.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "customs-clearance" },
  },
  {
    id: "m23-authority",
    chapter: 3,
    from: "Whistler",
    subject: "CORE-ADMIN",
    body:
      "تقرير تصفية حادثة، اتولّد أوتوماتيك، موقّع بصلاحية نود **CORE-ADMIN**.\n\n" +
      "هو بيكتب تصاريحه بنفسه. أنا كان معايا الصلاحية دي مرة، لساعة واحدة بس. هقولّك عملت بيها إيه لما تبقى قريّب كفاية تمسكها إنت كمان.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "print-works" },
  },
  {
    id: "m24-auction",
    chapter: 3,
    from: "Whistler",
    subject: "مرتين",
    body:
      "عربية واحدة، اتباعت أكتر من مرة، لأن النظام اتشيّك وبعدين ما بصّش تاني.\n\n" +
      "استمتع بيها. وافتكر الشكل ده في دماغك: فجوة بين القرار والتنفيذ. ده آخر نوع فجوة فاضل لـCore.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "sunshine-autos-auction" },
  },
  {
    id: "m25-profile",
    chapter: 3,
    from: "Whistler",
    subject: "فيه ملف عليك",
    body:
      "استرجعت وثيقة من ذاكرة Core مكتوب عليها اسمك. مش عام، مش إحصائية — ملف راصد عليك إنت شخصيًا.\n\n" +
      "دلوقتي عرفت إحساسي وأنا بشوف نفس الحاجة بملفي. Core مش بس بيدير مدينة، هو بيحتفظ بذاكرة عن كل واحد فيها — وإنت بقيت جواها.\n\n" +
      "— و.",
    trigger: { on: "lab_completed", lab: "core-memory" },
  },
];

export function messagesForRegister(): StoryMessageDef[] {
  return STORY_MESSAGES.filter((m) => m.trigger.on === "register");
}

export function messagesForLabCompleted(labId: string): StoryMessageDef[] {
  return STORY_MESSAGES.filter((m) => m.trigger.on === "lab_completed" && m.trigger.lab === labId);
}

export function getStoryMessage(id: string): StoryMessageDef | undefined {
  return STORY_MESSAGES.find((m) => m.id === id);
}
