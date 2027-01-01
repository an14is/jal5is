"use strict";

const AdminSchema = (() => {
  const limit = 1024 * 1024;
  const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const unsafe = key => ["__proto__", "constructor", "prototype"].includes(key);
  function checkKeys(root) {
    const stack = [root];
    while (stack.length) {
      const value = stack.pop();
      if (!value || typeof value !== "object") continue;
      for (const key of Object.keys(value)) {
        if (unsafe(key)) throw Error("مفتاح محظور في الملف: " + key);
        stack.push(value[key]);
      }
    }
    return root;
  }

  function parse(text) {
    if (typeof text !== "string" || new TextEncoder().encode(text).length > limit) {
      throw Error("الحد الأقصى للنسخة 1 MB.");
    }
    let data;
    try { data = JSON.parse(text); } catch { throw Error("نص JSON غير صالح."); }
    if (!record(data)) throw Error("يجب أن تكون النسخة كائن JSON.");
    return checkKeys(data);
  }

  function httpsUrl(value) {
    if (typeof value !== "string" || !value.startsWith("https://") ||
        /[\s\\\x00-\x1f\x7f]/u.test(value) || /%(?![\da-f]{2})/i.test(value)) return false;
    const authority = value.slice(8).split(/[/?#]/)[0];
    if (!authority || authority.includes("@") || authority.endsWith(":")) return false;
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !/^\.|\.\./.test(url.hostname) && !!url.hostname && !url.username && !url.password;
    } catch { return false; }
  }
  const color = value => typeof value === "string" && /^#[\da-f]{6}$/i.test(value);
  const range = (value, min, max) => Number.isFinite(value) && min <= value && value <= max;
  const text = value => typeof value === "string";
  const required = value => text(value) && !!value.trim();
  const optionalUrl = value => value === "" || httpsUrl(value);
  const boolean = value => typeof value === "boolean";
  const urlError = "أدخل رابط https:// صالحًا بلا بيانات دخول.";
  const strings = value => Array.isArray(value) && value.every(required);
  const map = test => value => record(value) && Object.values(value).every(test);

  // The reader's settings link stays unconditional. Only registered controls can enter a patch.
  const fields = [];
  function field(section, path, input, fallback = "", test = text, error = "أدخل نصًا صالحًا.") {
    const entry = { section, path, input, fallback, test, error };
    fields.push(entry);
    return entry;
  }
  const flag = (section, path, input, fallback = false) =>
    field(section, path, input, fallback, boolean, "القيمة المطلوبة true أو false.");
  const link = (section, path, input) => field(section, path, input, "", optionalUrl, urlError);
  flag("maintenance", "maintenance.enabled", "maintenance-enabled");
  field("maintenance", "maintenance.title", "maintenance-title");
  field("maintenance", "maintenance.message", "maintenance-message");
  flag("splash", "splash.enabled", "splash-enabled");
  field("splash", "splash.videoUrl", "splash-url", "", value =>
    optionalUrl(value) || (text(value) && /^assets\/splash\/[\w.-]+\.mp4$/i.test(value)), urlError);
  field("splash", "splash.maxDurationMs", "splash-seconds", 6000,
    value => range(value, 1000, 15000), "أدخل مدة بين ثانية و١٥ ثانية.");
  flag("announcement", "announcement.enabled", "announcement-enabled");
  field("announcement", "announcement.id", null);
  field("announcement", "announcement.style", "announcement-style", "gold",
    value => ["gold", "emerald", "alert"].includes(value), "اختر نمط الإعلان.");
  field("announcement", "announcement.title", "announcement-title");
  field("announcement", "announcement.text", "announcement-text");
  field("announcement", "announcement.buttonText", "announcement-button-text");
  link("announcement", "announcement.buttonUrl", "announcement-button-url");
  flag("announcement", "announcement.dismissible", "announcement-dismissible");
  flag("pinned", "pinnedHadith.enabled", "hadith-enabled");
  field("pinned", "pinnedHadith.text", "hadith-text");
  field("pinned", "pinnedHadith.source", "hadith-source");
  field("daily", "dailyHadiths", null, [], Array.isArray, "أدخل قائمة روايات.");
  field("covers", "bookCoverOverrides", null, {}, map(httpsUrl), urlError);
  field("covers", "bookTitleOverrides", null, {}, map(required), "أدخل اسم الكتاب.");
  field("books", "featuredBooks", null, [], strings, "أدخل عناوين الكتب المميزة.");
  field("books", "hiddenBooks", null, [], strings, "أدخل عناوين الكتب المخفية.");
  field("branding", "branding.headerTitle", "branding-header-title");
  field("branding", "branding.headerSubtitle", "branding-header-subtitle");
  field("branding", "branding.channelName", "branding-channel-name");
  link("branding", "branding.channelUrl", "branding-channel-url");
  field("branding", "channel.label", null);
  link("branding", "channel.url", null);
  flag("features", "features.studioEnabled", "studio-enabled", true);
  flag("features", "features.offlineSave", "offline-save-enabled", true);
  flag("features", "offlineDownloads.enabled", "downloads-enabled");
  field("updates", "minAppVersion", "min-app-version", "", value => text(value) &&
    (!value || /^v?\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/i.test(value)), "أدخل إصدارًا مثل 1.0.0.");
  link("updates", "updateUrl", "update-url");
  // Existing explicit Analytics edits are the only exception to remote ownership.
  field("analytics", "analytics.gaMeasurementId", "analytics-ga-measurement-id", "",
    value => text(value) && (!value || /^G-[A-Z0-9]+$/i.test(value)), "أدخل معرّف GA4 صالحًا.");
  field("analytics", "analytics.firebaseDbUrl", "analytics-firebase-db-url", "",
    value => optionalUrl(value) && !/[?#]/.test(value), "أدخل رابط Firebase آمنًا بلا استعلام.");

  // Stage 2 is a closed list of leaf paths. Each leaf participates separately
  // in conflict detection, backup, restore and partial publication.
  const selection = {
    selectionCard: "بطاقة للمحدّد", selectionCitation: "توثيق", selectionNote: "تعليق",
    selectionQuote: "شاهد", selectionTag: "وسم", selectionSearch: "بحث",
  };
  const navigation = {
    navHome: "الرواق", navCatalog: "التصنيفات", navSearch: "البحث العلمي", navTags: "الوسوم",
    assistant: "المساعد البحثي الذكي", audio: "الصوتيات", siteTitle: "مكتبة سيد الساجدين",
    hadithTitle: "كلامكم نور", continueTitle: "متابعة القراءة الأخيرة", shelfTitle: "خزانة المتون والمؤلفات",
    catalogTitle: "قائمة الكتب والتصنيفات", searchTitle: "البحث الشامل واستكشاف الأبواب",
    tagsTitle: "مستودع الوسوم الموضوعية", settingsTitle: "الإعدادات", guideTitle: "دليل المكتبة الشامل",
    aboutTitle: "عن المكتبة وبراءة الذمّة", audioSettingsTitle: "الصوتيات والمحاضرات الطويلة",
    downloadsTitle: "القراءة بدون إنترنت وإدارة المساحة", welcomeTour: "إعادة جولة الترحيب",
  };
  const sheets = { privacy: "سياسة الاستخدام والخصوصية", dedication: "هديةُ العملِ وإهداؤه", disclaimer: "براءةُ الذمّة" };
  const sizes = {
    cardRadiusPx: ["استدارة البطاقات (px)", 6, 28],
    uiFontScale: ["مقياس خط الواجهة", 0.9, 1.2],
    sectionGapPx: ["المسافة بين الأقسام (px)", 8, 28],
  };
  const stageFields = [];
  function add(path, label, group, options = {}) {
    const section = path.split(".")[0];
    const { fallback = "", test, error } = options;
    const entry = field(section, path, path.replaceAll(".", "-"), fallback, test, error);
    Object.assign(entry, { label, group }, options);
    stageFields.push(entry);
  }
  function plain(path, label, group, max, multiline = false) {
    add(path, label, group, { max, multiline,
      test: value => text(value) && value.length <= max && !/[<>]/.test(value) && (multiline || !/[\r\n]/.test(value)),
      error: "أدخل نصًا بلا وسوم HTML، بحد أقصى " + max + " حرفًا.",
    });
  }
  const toggle = (path, label, group, fallback = true) => add(path, label, group, {
    fallback, test: boolean, error: "القيمة المطلوبة true أو false.",
  });
  for (const mode of ["light", "dark"]) {
    for (const [name, label] of Object.entries({ Accent: "لون التمييز", CardBg: "خلفية البطاقة", CardBorder: "حدود البطاقة" })) {
      add("designTokens." + mode + name, label, mode === "light" ? "المظهر الفاتح" : "المظهر الداكن", {
        test: value => value === "" || color(value), error: "أدخل لونًا بالصيغة #RRGGBB.",
      });
    }
  }
  for (const [key, [label, min, max]] of Object.entries(sizes)) {
    add("uiSizes." + key, label, "الأحجام والمسافات", { min, max,
      test: value => value === "" || range(value, min, max), error: "أدخل رقمًا بين " + min + " و" + max + ".",
    });
  }
  const toolbar = "أزرار شريط تحديد النص داخل الكتاب";
  const sections = "الشريط السفلي والأقسام الرئيسية";
  for (const [key, label] of Object.entries({ ...selection, ...navigation })) {
    const group = Object.hasOwn(selection, key) ? toolbar : sections;
    plain("uiLabels." + key, label, group, 60);
    toggle("uiVisibility." + key, label, group);
  }
  toggle("uiVisibility.announcement", "بانر الإعلان", sections);
  for (const [key, label] of Object.entries(sheets)) {
    toggle("uiVisibility." + key, label, "عن المكتبة");
    const prefix = "policiesAndAbout." + key;
    plain(prefix + ".title", "العنوان", label, 120);
    plain(prefix + ".body", "النص (فقرة في كل سطر)", label, 12000, true);
    toggle(prefix + ".hidden", "إخفاء الصفحة", label, false);
  }

  // Registered independently of the Stage 2 editors. Backups and merges use
  // these paths even when there are no form controls for them.
  function audioChoice(key, fallback, choices) {
    field("audioUiConfig", "audioUiConfig." + key, null, fallback,
      value => choices.includes(value), "اختر قيمة صالحة لإعداد الصوتيات.");
  }
  audioChoice("density", "normal", ["compact", "normal", "large"]);
  audioChoice("layoutStyle", "folders", ["folders", "cards", "list"]);
  audioChoice("nowPlayingPosition", "top", ["top", "inline"]);
  audioChoice("savedTabPosition", "top", ["top", "belowSearch"]);
  const scale = field("audioUiConfig", "audioUiConfig.playerScale", null, 1,
    value => range(value, 0.9, 1.2), "أدخل مقياسًا بين 0.9 و1.2.");
  Object.assign(scale, { min: 0.9, max: 1.2 });
  flag("audioUiConfig", "audioUiConfig.defaultExpanded", null);
  for (const key of ["showOfflineSave", "showSpeedControl", "showSeekButtons", "showSpeaker", "showDuration"]) {
    flag("audioUiConfig", "audioUiConfig." + key, null, true);
  }

  function cleanField(field, value) {
    if (field.min !== undefined && Number.isFinite(value)) return Math.max(field.min, Math.min(field.max, value));
    if (field.group && field.max && field.min === undefined && text(value)) return value.trim();
    return value;
  }

  const lengths = {
    "maintenance.title": 180, "maintenance.message": 500,
    "announcement.title": 180, "announcement.text": 1200, "announcement.buttonText": 100,
    "pinnedHadith.text": 3000, "pinnedHadith.source": 240,
    "branding.headerTitle": 180, "branding.headerSubtitle": 180, "branding.channelName": 120,
    "analytics.gaMeasurementId": 32,
  };
  const restorable = fields.filter(f => !["analytics", "announcement"].includes(f.section));
  const itemKeys = {
    dailyHadiths: ["text", "source"],
    audio: ["title", "reciter", "category", "series", "duration", "cover", "url"],
  };
  function read(object, path) {
    return path.split(".").reduce((value, key) => record(value) && Object.hasOwn(value, key)
      ? value[key] : undefined, object);
  }

  function write(object, path, value) {
    const parts = path.split(".");
    if (parts.some(unsafe)) throw Error("مسار إعداد غير آمن.");
    const key = parts.pop();
    for (const part of parts) {
      if (!record(object[part])) object[part] = {};
      object = object[part];
    }
    if (value === undefined) delete object[key];
    else object[key] = value;
  }

  // Clearing a new override must not fill an otherwise empty draft with defaults.
  function editField(draft, base, field, value) {
    const { path, fallback } = field;
    if ((!field.group && field.section !== "audioUiConfig") || value !== fallback || read(base, path) !== undefined) {
      write(draft, path, value);
      return;
    }
    if (read(draft, path) === undefined) return;
    write(draft, path, undefined);
    const parts = path.split(".");
    while (parts.length > 1) {
      parts.pop();
      const parent = parts.join(".");
      if (read(base, parent) !== undefined || Object.keys(read(draft, parent)).length) break;
      write(draft, parent, undefined);
    }
  }

  function normalize(raw, { strict = false } = {}) {
    const values = {};
    for (const field of fields) {
      const { path, fallback } = field;
      const value = read(raw, path);
      const cleaned = cleanField(field, value);
      // Use safe reader defaults for comparisons, but report invalid imports.
      const invalid = !strict && field.section === "audioUiConfig" && !field.test(cleaned);
      values[path] = value === undefined || invalid ? structuredClone(fallback) : cleaned;
    }
    return values;
  }

  function equal(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object" ||
        Array.isArray(a) !== Array.isArray(b)) return false;
    return Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every(k => Object.hasOwn(b, k) && equal(a[k], b[k]));
  }

  const identity = item => {
    if (!record(item)) return null;
    if ((text(item.id) && item.id) || Number.isFinite(item.id)) return "id:" + JSON.stringify(item.id);
    return required(item.url) ? "url:" + item.url : null;
  };

  function keyed(items, key = identity) {
    const map = new Map();
    for (const item of items) {
      const id = key(item);
      if (!id || map.has(id)) return null;
      map.set(id, item);
    }
    return map;
  }

  function validate(next, previous, audio = false, originalKey = identity) {
    checkKeys(next);
    const errors = [], warnings = [];
    function issue(path, message, value, old, force = false) {
      const changed = force || !equal(value, old);
      (changed ? errors : warnings).push(path + " — " + message);
    }
    function items(path, list, before) {
      const old = Array.isArray(before) ? before : [];
      const index = keyed(old);
      list.forEach((item, i) => {
        const prior = index ? index.get(originalKey(item)) : old[i];
        const name = path + "[" + (i + 1) + "]";
        if (!record(item)) return issue(name, "عنصر غير صالح.", item, prior);
        for (const key of itemKeys[path]) {
          const value = item[key];
          if (key === "duration" && Number.isFinite(value) && value >= 0) continue;
          const invalid = key === "url" ? !httpsUrl(value) ||
            new URL(value).origin === globalThis.location?.origin :
            key === "title" || key === "text" ? !required(value) : value !== undefined && !text(value);
          if (invalid) issue(name + "." + key, key === "url" ? "أدخل رابط صوت خارجيًا. " + urlError :
            "أدخل نصًا صالحًا.", value, prior?.[key], !prior);
        }
      });
    }
    if (audio) items("audio", next, previous);
    else {
      const values = normalize(next, { strict: true }), old = normalize(previous, { strict: true });
      const groups = new Set(fields.filter(f => f.path.includes(".")).map(f => f.path.split(".")[0]));
      for (const root of groups) {
        if (next[root] !== undefined && !record(next[root])) {
          issue(root, "يجب أن يكون القسم كائنًا.", next[root], previous[root]);
        }
      }
      for (const key of Object.keys(sheets)) {
        const sheet = next.policiesAndAbout?.[key];
        if (sheet !== undefined && !record(sheet)) {
          issue("policiesAndAbout." + key, "يجب أن تكون الصفحة كائنًا.", sheet, previous.policiesAndAbout?.[key]);
        }
      }
      for (const f of fields) {
        const value = values[f.path], before = old[f.path];
        if (text(value) && value.length > lengths[f.path]) {
          issue(f.path, "الحد الأقصى للأحرف " + lengths[f.path], value, before);
        } else if (record(f.fallback) && record(value)) {
          for (const [title, entry] of Object.entries(value)) {
            if (!f.test({ [title]: entry })) issue(f.path + "." + title, f.error, entry, before?.[title]);
          }
        } else if (!f.test(value)) issue(f.path, f.error, value, before);
        else if (f.path === "dailyHadiths") items(f.path, value, before);
      }
      if (next.offlineDownloads !== undefined && (!record(next.offlineDownloads) ||
          next.offlineDownloads.allowAll !== false)) {
        errors.push("القراءة بدون إنترنت — يجب تثبيت allowAll على false.");
      }
    }
    return { errors, warnings };
  }

  function backup(raw) {
    const copy = {};
    for (const { path } of restorable) {
      const value = read(raw, path);
      if (value !== undefined) write(copy, path, value);
    }
    return JSON.stringify(copy, null, 2);
  }

  return { fields, stageFields, cleanField, editField, restorable, itemKeys, parse, limit, checkKeys, unsafe, httpsUrl, color, range,
    normalize, read, write, record, equal, validate, identity, keyed, backup };
})();
if (typeof module !== "undefined") module.exports = AdminSchema;
