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

  // The reader's settings link is unconditional. No visibility controls or
  // arbitrary feature flags can enter a patch through this allowlist.
  const fields = [];
  function field(section, path, input, fallback = "", test = text, error = "أدخل نصًا صالحًا.") {
    fields.push({ section, path, input, fallback, test, error });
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

  function normalize(raw) {
    const values = {};
    for (const { path, fallback } of fields) {
      const value = read(raw, path);
      values[path] = value === undefined ? structuredClone(fallback) : value;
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
      const values = normalize(next), old = normalize(previous);
      const groups = new Set(fields.filter(f => f.path.includes(".")).map(f => f.path.split(".")[0]));
      for (const root of groups) {
        if (next[root] !== undefined && !record(next[root])) {
          issue(root, "يجب أن يكون القسم كائنًا.", next[root], previous[root]);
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

  return { fields, restorable, itemKeys, parse, limit, checkKeys, unsafe, httpsUrl, color, range,
    normalize, read, write, record, equal, validate, identity, keyed, backup };
})();
if (typeof module !== "undefined") module.exports = AdminSchema;
