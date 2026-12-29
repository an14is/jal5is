"use strict";

(() => {
  const API_ROOT = "https://api.github.com";
  const CONFIG_PATH = "remote-config.json";
  const MANIFEST_PATH = "manifest.json";
  const BOOK_MANIFEST_FILES = [
    "../manifest.json",
    "../data/manifests/root/manifest_2.json",
    "../data/manifests/data/manifest_2.json",
    "../data/manifests/data3/manifest.json",
    "../data/manifests/data3/manifest_3.json",
    "../data/manifests/data4/manifest_4.json",
    "../data/manifests/data5/manifest_5.json",
    "../data/manifests/data6/manifest_6.json",
  ];
  const STORAGE_KEY = "atirah-admin-settings-v1";
  const MAX_BOOK_BYTES = 20 * 1024 * 1024;
  const element = (id) => document.getElementById(id);
  const state = {
    settings: null, config: null, sha: null, toastTimer: null, newAnnouncementId: null,
    editors: { dailyHadiths: [], audios: [], covers: {}, titles: {}, featuredBooks: [], hiddenBooks: [] },
  };
  const tabs = {
    home: "الرئيسية",
    content: "المحتوى",
    library: "المكتبة والمؤقت",
    system: "النظام",
  };

  const screens = {
    login: element("login-screen"),
    lock: element("lock-screen"),
    dashboard: element("dashboard"),
    bottom: element("bottom-publish"),
    nav: element("bottom-nav"),
  };

  function setScreen(name) {
    screens.login.hidden = name !== "login";
    screens.lock.hidden = name !== "lock";
    screens.dashboard.hidden = name !== "dashboard";
    screens.bottom.hidden = name !== "dashboard";
    screens.nav.hidden = name !== "dashboard";
  }

  function showTab(name) {
    if (!Object.hasOwn(tabs, name)) return;
    document.querySelectorAll(".tab-panel").forEach(panel => {
      const active = panel.dataset.panel === name;
      panel.hidden = !active;
      panel.classList.toggle("active", active);
    });
    document.querySelectorAll(".tab-button").forEach(button => {
      const active = button.dataset.tab === name;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    element("active-tab-title").textContent = tabs[name];
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const form = element("config-form");
  const publishButtons = [element("publish-top"), element("publish-bottom")];
  const catalogPath = "data/audio.json";
  const mediaLimit = 20 * 1024 * 1024;
  let catalog = null;
  let configBaseline = "";
  let dirty = false;

  function initAccordions() {
    form.querySelectorAll(".control-card").forEach((card, index) => {
      const heading = card.querySelector(".card-heading h2");
      const content = card.querySelector(".card-content");
      if (!heading || !content) return;
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "card-toggle";
      toggle.textContent = heading.textContent;
      heading.replaceChildren(toggle);
      content.id ||= "panel-" + index;
      content.hidden = !card.matches(".stats-card, .announcement-card");
      toggle.setAttribute("aria-controls", content.id);
      toggle.setAttribute("aria-expanded", String(!content.hidden));
      toggle.addEventListener("click", () => {
        content.hidden = !content.hidden;
        toggle.setAttribute("aria-expanded", String(!content.hidden));
        if (!content.hidden && card.id === "catalog-audio-card") loadCatalog();
      });
    });
  }

  // Only settings and catalog edits participate in Publish. Push and book upload
  // are independent actions. No credentials or drafts are persisted here.
  function configSnapshot() {
    const fields = [...form.querySelectorAll("input, select, textarea")]
      .filter(field => !field.closest("#catalog-audio-card, #push-card, .upload-book-card"))
      .map(field => field.type === "checkbox" ? field.checked : field.value);
    return JSON.stringify([fields, state.editors, state.newAnnouncementId]);
  }

  function catalogChanged() {
    return catalog && (catalog.files.size > 0 || JSON.stringify(catalog.items) !== catalog.baseline);
  }

  function updateDirty() {
    dirty = Boolean(state.config && (configSnapshot() !== configBaseline || catalogChanged()));
    element("unsaved").hidden = !dirty;
    publishButtons.forEach(button => button.classList.toggle("has-changes", dirty));
  }

  function mayDiscard() {
    return !dirty || window.confirm("لديك تغييرات لم تُنشر. هل تريد تجاهلها؟");
  }

  window.confirmAdminExit = mayDiscard;

  function resetCatalog() {
    catalog = null;
    element("catalog-audio-list").replaceChildren();
    element("catalog-add").disabled = true;
    setStatus("catalog-status", "");
    if (!element("catalog-audio-card").querySelector(".card-content").hidden) loadCatalog();
  }

  async function loadCatalog() {
    if (catalog || !state.settings) return;
    const loading = { items: [], files: new Map(), baseline: "[]" };
    catalog = loading;
    setStatus("catalog-status", "جارٍ تحميل الفهرس…");
    try {
      const url = contentsUrl(state.settings, catalogPath);
      const meta = await request(url, { cache: "no-store" });
      const items = meta.encoding === "base64"
        ? JSON.parse(decodeBase64Utf8(meta.content))
        : await request(url, { cache: "no-store", headers: { Accept: "application/vnd.github.raw+json" } });
      if (catalog !== loading) return;
      if (!meta.sha || !Array.isArray(items)) throw Error("فهرس الصوتيات غير صالح.");
      Object.assign(catalog, { items, sha: meta.sha, baseline: JSON.stringify(items) });
      items.forEach(appendAudioRow);
      element("catalog-add").disabled = false;
      setStatus("catalog-status", items.length ? "" : "أضف أول مقطع للمكتبة.");
    } catch (error) {
      if (catalog !== loading) return;
      catalog = null;
      setStatus("catalog-status", error.message + " أعد فتح القسم للمحاولة.", "error");
    }
  }

  function appendAudioRow(item) {
    const row = makeManagedRow("catalog-row", [
      { key: "title", label: "العنوان", value: item.title || "" },
      { key: "reciter", label: "المتحدث أو القارئ", value: item.reciter || "" },
      { key: "category", label: "التصنيف أو اسم الكتاب", value: item.category || "" },
      { key: "cover", label: "رابط الغلاف (اختياري)", value: item.cover || "", dir: "ltr" },
      { key: "url", label: "رابط الصوت المباشر", value: item.url || "", dir: "ltr" },
    ], (key, value) => { item[key] = value; }, () => {
      catalog.files.delete(item);
      catalog.items.splice(catalog.items.indexOf(item), 1);
      row.remove();
      updateDirty();
    });
    const label = document.createElement("label");
    label.textContent = "أو ملف صوتي من الهاتف";
    const file = document.createElement("input");
    file.type = "file";
    file.accept = "audio/*,.mp3,.m4a,.ogg,.wav,.aac,.opus,.flac,.webm";
    file.addEventListener("change", () => {
      if (file.files[0]) catalog.files.set(item, file.files[0]);
      else catalog.files.delete(item);
    });
    label.append(file);
    row.insertBefore(label, row.lastElementChild);
    element("catalog-audio-list").append(row);
    return row;
  }

  function httpsUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password;
    } catch { return false; }
  }

  function checkFile(file, video) {
    if (!file.size || file.size > mediaLimit) throw Error("اختر ملفًا غير فارغ حتى 20 MB.");
    const allowed = video ? /\.mp4$/i : /\.(mp3|m4a|ogg|wav|aac|opus|flac|webm)$/i;
    const mime = file.type.toLowerCase();
    const matchesType = !mime || mime === "application/octet-stream" ||
      (video ? mime === "video/mp4" : mime.startsWith("audio/") || mime === "application/ogg");
    if (!matchesType || !allowed.test(file.name)) throw Error(video ? "اختر فيديو MP4." : "صيغة الملف الصوتي غير مدعومة.");
  }

  function validateMedia() {
    const file = element("splash-file").files[0];
    const url = element("splash-url").value.trim();
    if (file) checkFile(file, true);
    else if (url && !httpsUrl(url) && !/^assets\/splash\/[\w.-]+\.mp4$/i.test(url)) {
      throw Error("أدخل رابط فيديو HTTPS مباشرًا.");
    }
    const seconds = Number(element("splash-seconds").value);
    if (!(seconds >= 1 && seconds <= 15)) throw Error("حدّد مدة شاشة الإطلاق بين ثانية و١٥ ثانية.");
    if (!catalogChanged()) return;
    for (const item of catalog.items) {
      if (!item.title?.trim()) throw Error("أدخل عنوانًا لكل مقطع صوتي.");
      if (item.cover && !httpsUrl(item.cover)) throw Error("رابط غلاف المقطع يجب أن يبدأ بـ https://");
      const audio = catalog.files.get(item);
      if (audio) checkFile(audio, false);
      else if (!httpsUrl(item.url) && !/^assets\/audio\/[\w.-]+$/i.test(item.url)) {
        throw Error("أدخل رابط صوت HTTPS مباشرًا أو اختر ملفًا.");
      }
    }
  }

  async function uploadMedia(file, folder) {
    const ext = file.name.split(".").pop().toLowerCase();
    const path = `assets/${folder}/${crypto.randomUUID()}.${ext}`;
    await uploadContentsFile(path, file, folder === "audio" ? "catalog-status" : "splash-status", mediaLimit);
    return path;
  }

  async function publishCatalog() {
    if (!catalogChanged()) return;
    for (const [item, file] of catalog.files) {
      item.url = await uploadMedia(file, "audio");
      // Keep successful paths editable even if a later upload or SHA check fails.
      catalog.files.delete(item);
      const row = element("catalog-audio-list").children[catalog.items.indexOf(item)];
      row.querySelector('[data-field="url"]').value = item.url;
      row.querySelector('input[type="file"]').value = "";
    }
    const result = await request(contentsUrl(state.settings, catalogPath), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        branch: state.settings.branch,
        sha: catalog.sha,
        message: "تحديث فهرس الصوتيات",
        content: encodeUtf8Base64(JSON.stringify(catalog.items, null, 2) + "\n"),
      }),
    });
    catalog.sha = result.content.sha;
    catalog.baseline = JSON.stringify(catalog.items);
    element("catalog-audio-list").replaceChildren();
    catalog.items.forEach(appendAudioRow);
    setStatus("catalog-status", "تم نشر الصوتيات.", "success");
  }

  async function dispatchPush() {
    const button = element("send-push");
    const title = element("push-title").value.trim();
    const body = element("push-body").value.trim();
    const url = element("push-url").value.trim();
    if (!title || !body) return setStatus("push-status", "أدخل عنوان الإشعار ونصه.", "error");
    if (url && !httpsUrl(url)) return setStatus("push-status", "أدخل رابط HTTPS صالحًا.", "error");
    const data = { title, body };
    if (url) data.url = new URL(url).href;
    const message = { topic: "all_users", android: { priority: "HIGH" }, data };
    if (new TextEncoder().encode(JSON.stringify({ message })).length > 2048) {
      return setStatus("push-status", "قلّل طول النص أو الرابط ليتّسع الإشعار.", "error");
    }
    if (!confirm("إرسال هذا الإشعار إلى جميع المشتركين؟\n" + title)) return;
    const [owner, repo] = repositoryParts(state.settings.repository);
    setLoading([button], true);
    try {
      await request(`${API_ROOT}/repos/${owner}/${repo}/actions/workflows/send-push.yml/dispatches`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: state.settings.branch, inputs: { title, body, url } }),
      });
      setStatus("push-status", "قُبل طلب الإرسال. راجع النتيجة في GitHub Actions.", "success");
    } catch (error) {
      setStatus("push-status", error.status === 403 ? "يلزم منح المفتاح صلاحية الكتابة في Actions." : error.message, "error");
    } finally {
      setLoading([button], false);
    }
  }

  initAccordions();
  form.addEventListener("submit", event => event.preventDefault());
  for (const name of ["input", "change", "click"]) form.addEventListener(name, updateDirty);
  window.addEventListener("beforeunload", event => {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = "";
  });
  element("send-push").addEventListener("click", dispatchPush);
  element("catalog-add").addEventListener("click", () => {
    const item = { id: crypto.randomUUID(), title: "", reciter: "", category: "", cover: "", url: "" };
    catalog.items.push(item);
    appendAudioRow(item).querySelector("input").focus();
    setStatus("catalog-status", "");
  });

  function getSavedSettings() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }

  function saveSettings(settings) {
    state.settings = settings;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }

  function clearSettings() {
    localStorage.removeItem(STORAGE_KEY);
    state.settings = null;
    state.config = null;
    state.sha = null;
  }

  function repositoryParts(repository) {
    const parts = repository.trim().split("/");
    if (parts.length !== 2 || parts.some(part => !part.trim())) {
      throw new Error("أدخل المستودع بالصيغة owner/repository.");
    }
    return parts.map(part => encodeURIComponent(part.trim()));
  }

  function contentsUrl(settings, path = CONFIG_PATH) {
    const [owner, repo] = repositoryParts(settings.repository);
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    return `${API_ROOT}/repos/${owner}/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(settings.branch)}`;
  }

  function decodeBase64Utf8(value) {
    const binary = atob(value.replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }

  function encodeUtf8Base64(value) {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return btoa(binary);
  }

  function apiError(response, payload) {
    if (response.status === 401) return "المفتاح غير صالح أو منتهي الصلاحية. تحقق منه ثم أعد الاتصال.";
    if (response.status === 403) return "رفض GitHub الطلب. تأكد من صلاحية Contents: Read and write.";
    if (response.status === 404) return "لم يُعثر على الملف أو المستودع أو أن المفتاح لا يملك صلاحية القراءة.";
    if (response.status === 409 || response.status === 422) return "تعارض تحديث الملف مع نسخة GitHub؛ أعد تحميل الإعدادات ثم حاول مجدداً.";
    const detail = payload && typeof payload.message === "string" ? ` (${payload.message})` : "";
    return `تعذّر الاتصال بـ GitHub (HTTP ${response.status})${detail}`;
  }

  async function request(url, options = {}) {
    let response;
    try {
      response = await fetch(url, {
        ...options,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${state.settings.token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          ...options.headers,
        },
      });
    } catch {
      throw new Error("تعذّر الاتصال بالشبكة. تحقق من الإنترنت ثم حاول مجدداً.");
    }
    let payload;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok) throw Object.assign(new Error(apiError(response, payload)), { status: response.status });
    return payload;
  }

  async function fetchConfig(shouldRender = true) {
    const payload = await request(contentsUrl(state.settings));
    if (!payload || typeof payload.content !== "string" || typeof payload.sha !== "string") {
      throw new Error("استجابة GitHub لا تحتوي على محتوى الملف أو SHA صالح.");
    }
    let config;
    try {
      config = JSON.parse(decodeBase64Utf8(payload.content));
    } catch (error) {
      if (error instanceof SyntaxError) throw new Error("محتوى remote-config.json ليس JSON صالحاً.");
      throw new Error("تعذّر فك ترميز remote-config.json بصيغة UTF-8.");
    }
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error("يجب أن يكون remote-config.json كائناً بصيغة JSON.");
    }
    state.config = config;
    state.sha = payload.sha;
    state.newAnnouncementId = null;
    resetCatalog();
    if (shouldRender) renderConfig(config);
  }

  function setValue(id, value) {
    const field = element(id);
    if (field) field.value = value == null ? "" : String(value);
  }

  function firstObject(parent, names, fallbackName) {
    for (const name of names) {
      if (parent[name] && typeof parent[name] === "object" && !Array.isArray(parent[name])) return [name, parent[name]];
    }
    return [fallbackName, {}];
  }

  function firstKey(object, names, fallbackName) {
    return names.find(name => Object.hasOwn(object, name)) || fallbackName;
  }

  function stripMarkdownUrl(value) {
    const url = String(value || "").trim();
    const wrapped = url.match(/^\[(https?:\/\/[^\]]+)\]\((https?:\/\/[^)]+)\)$/i);
    return wrapped ? wrapped[2].trim() : url;
  }

  function normalizeArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function normalizeBookTitle(value) {
    return String(value || "")
      .replace(/[\u064B-\u065F\u0670ـ]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function normalizeManifest(raw) {
    if (Array.isArray(raw)) {
      return raw.map((book, index) => [String(book?.id || book?.book_id || book?.slug || `book_${index + 1}`), book]);
    }
    if (!raw || typeof raw !== "object") return [];
    if (raw.books && typeof raw.books === "object") return normalizeManifest(raw.books);
    if (raw.data && typeof raw.data === "object") return normalizeManifest(raw.data);
    return Object.entries(raw);
  }

  function getGroupedBookTitle(book, bookId) {
    const title = String(book?.title || "").trim();
    if (!title) return "";
    if (book?.series && String(book.series).trim()) return String(book.series).trim();
    const normalized = normalizeBookTitle(title);
    const id = String(bookId || "").toLowerCase();
    if (book?.pdf_url || normalized.includes("مخطوط") || normalized.includes("وثيقه") || id.includes("mkh")) return title;
    if (normalized.includes("الاستبصار") || id.startsWith("stb")) return "الاستبصار";
    if (normalized.includes("ارشاد القلوب")) return "إرشاد القلوب";
    if (normalized.includes("الكافي") && !normalized.includes("شرح اصول") && !normalized.includes("مراه")) return "الكافي الشريف";
    const cleanTitle = title
      .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06F0))
      .replace(/[-–—_:\/,،؛().]+/g, " ");
    return cleanTitle
      .replace(/(?:^|\s)(?:الجزء|المجلد|جزء|مجلد|vol|v|ج|م)\s*[-:ـ.]*\s*(?:\d+|الأول|الاول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|الحادي عشر|الثاني عشر|الثالث عشر|الرابع عشر|الخامس عشر)?/gi, " ")
      .replace(/\s+(?:الأول|الاول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|الحادي عشر|الثاني عشر|الثالث عشر|الرابع عشر|الخامس عشر)\s*$/i, "")
      .replace(/\s+\d+\s*$/g, "")
      .replace(/\s+/g, " ")
      .trim() || title;
  }

  async function loadBookTitleSuggestions() {
    const list = element("book-title-suggestions");
    const status = element("book-title-suggestions-status");
    if (!list || !status) return;
    status.textContent = "جارٍ تحميل عناوين الكتب…";
    const results = await Promise.allSettled(BOOK_MANIFEST_FILES.map(async path => {
      const response = await fetch(path, { cache: "no-store" });
      if (!response.ok) throw new Error(`تعذّر جلب ${path} (HTTP ${response.status}).`);
      return response.json();
    }));
    const titles = new Map();
    let loaded = 0;
    results.forEach(result => {
      if (result.status !== "fulfilled") return;
      loaded += 1;
      normalizeManifest(result.value).forEach(([id, book]) => {
        if (!book || typeof book !== "object") return;
        const title = getGroupedBookTitle(book, id);
        const key = normalizeBookTitle(title);
        if (key && !titles.has(key)) titles.set(key, title);
      });
    });
    const sortedTitles = [...titles.values()].sort((a, b) => a.localeCompare(b, "ar", { numeric: true, sensitivity: "base" }));
    list.replaceChildren(...sortedTitles.map(title => {
      const option = document.createElement("option");
      option.value = title;
      return option;
    }));
    if (loaded) {
      status.textContent = `اقتراحات الكتب جاهزة (${sortedTitles.length} عنواناً).`;
    } else {
      status.textContent = "تعذّر تحميل فهارس الكتب؛ يمكنك إدخال العنوان يدوياً.";
      console.error("Book title suggestions could not be loaded:", results.map(result => result.status === "rejected" ? result.reason : null).filter(Boolean));
    }
  }

  function renderConfig(config) {
    const announcement = config.announcement || {};
    const [hadithKey, hadith] = firstObject(config, ["pinnedHadith", "dailyHadith", "hadithOfTheDay", "hadith"], "pinnedHadith");
    const maintenance = config.maintenance || {};
    const channel = config.channel && typeof config.channel === "object" ? config.channel : {};
    const branding = config.branding && typeof config.branding === "object" ? config.branding : {};
    const features = config.features && typeof config.features === "object" ? config.features : {};
    const timer = config.studyTimer && typeof config.studyTimer === "object" ? config.studyTimer : {};

    state.keys = {
      hadith: hadithKey,
      hadithText: firstKey(hadith, ["text", "hadith", "content"], "text"),
      hadithSource: firstKey(hadith, ["source", "reference"], "source"),
      announcementButtonText: firstKey(announcement, ["buttonText", "buttonLabel"], "buttonText"),
      announcementButtonUrl: firstKey(announcement, ["buttonUrl", "buttonURL"], "buttonUrl"),
    };

    element("splash-enabled").checked = config.splash?.enabled !== false;
    setValue("splash-url", config.splash?.videoUrl);
    setValue("splash-seconds", (config.splash?.maxDurationMs || 6000) / 1000);
    setValue("splash-file", "");
    element("announcement-enabled").checked = Boolean(announcement.enabled);
    setValue("announcement-style", announcement.style || "gold");
    setValue("announcement-title", announcement.title);
    setValue("announcement-text", announcement.text);
    setValue("announcement-button-text", announcement[state.keys.announcementButtonText]);
    setValue("announcement-button-url", stripMarkdownUrl(announcement[state.keys.announcementButtonUrl]));
    element("announcement-dismissible").checked = announcement.dismissible !== false;
    element("announcement-id").textContent = announcement.id || "غير محدد";
    element("hadith-enabled").checked = Boolean(hadith.enabled);
    setValue("hadith-text", hadith[state.keys.hadithText]);
    setValue("hadith-source", hadith[state.keys.hadithSource]);
    element("maintenance-enabled").checked = Boolean(maintenance.enabled);
    setValue("maintenance-title", maintenance.title);
    setValue("maintenance-message", maintenance.message);
    element("studio-enabled").checked = features.studioEnabled !== false;
    element("timer-feature-enabled").checked = features.timerEnabled !== false;
    element("offline-save-enabled").checked = features.offlineSave !== false;
    setValue("branding-header-title", branding.headerTitle);
    setValue("branding-header-subtitle", branding.headerSubtitle);
    setValue("branding-channel-name", branding.channelName || channel.label);
    setValue("branding-channel-url", branding.channelUrl || channel.url);
    setValue("min-app-version", config.minAppVersion);
    setValue("update-url", config.updateUrl);

    element("timer-enabled").checked = timer.enabled !== false;
    setValue("timer-title", timer.title);
    setValue("timer-theme", ["hourglass", "lantern", "manuscript", "custom"].includes(timer.theme) ? timer.theme : "hourglass");
    setValue("timer-image-url", timer.customImageUrl);
    setValue("timer-hadith-text", timer.hadithText);
    setValue("timer-hadith-source", timer.hadithSource);
    setValue("timer-unavailable-audio-message", timer.unavailableAudioMessage || "سيتم توفير هذا المقطع الصوتي قريباً");

    const analytics = config.analytics && typeof config.analytics === "object" ? config.analytics : {};
    setValue("analytics-ga-measurement-id", analytics.gaMeasurementId);
    setValue("analytics-firebase-db-url", analytics.firebaseDbUrl);
    state.editors.dailyHadiths = normalizeArray(config.dailyHadiths).map(item => ({
      text: String(item?.text || ""), source: String(item?.source || ""),
    }));
    state.editors.audios = normalizeArray(timer.audios).map((item, index) => ({
      id: String(item?.id || `audio-${index + 1}`),
      title: String(item?.title || item?.name || ""),
      reciter: String(item?.reciter || ""),
      duration: String(item?.duration || ""),
      url: String(item?.url || item?.src || ""),
    }));
    state.editors.covers = config.bookCoverOverrides && typeof config.bookCoverOverrides === "object" && !Array.isArray(config.bookCoverOverrides)
      ? { ...config.bookCoverOverrides } : {};
    state.editors.titles = config.bookTitleOverrides && typeof config.bookTitleOverrides === "object" && !Array.isArray(config.bookTitleOverrides)
      ? { ...config.bookTitleOverrides } : {};
    state.editors.featuredBooks = normalizeArray(config.featuredBooks).filter(item => typeof item === "string");
    state.editors.hiddenBooks = normalizeArray(config.hiddenBooks).filter(item => typeof item === "string");
    renderManagedLists();
    loadBookTitleSuggestions();
    renderStatusOverview(config);

    element("connection-badge").classList.remove("is-offline");
    element("last-updated").textContent = `آخر مزامنة: ${new Date().toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" })}`;
    const preview = new URL("../", window.location.href);
    preview.searchParams.set("adminBypass", "1");
    element("preview-link").href = preview.href;
    showTab("home");
    loadLiveStats(analytics.firebaseDbUrl);
    configBaseline = configSnapshot();
    updateDirty();
  }

  function renderStatusOverview(config) {
    const features = config.features || {};
    const status = [
      ["status-studio", features.studioEnabled !== false],
      ["status-timer", features.timerEnabled !== false && config.studyTimer?.enabled !== false],
      ["status-offline", features.offlineSave !== false],
    ];
    status.forEach(([id, enabled]) => {
      const chip = element(id);
      chip.classList.toggle("is-on", enabled);
      chip.classList.toggle("is-off", !enabled);
      chip.setAttribute("aria-label", `${chip.textContent}: ${enabled ? "مفعّلة" : "متوقفة"}`);
    });
  }

  function makeManagedInput(value, placeholder, dir = "auto", type = "text") {
      const input = type === "textarea" ? document.createElement("textarea") : document.createElement("input");
      if (type !== "textarea") input.type = type;
    input.value = value;
    input.placeholder = placeholder;
    input.dir = dir;
    return input;
  }

  function makeManagedRow(className, fields, onChange, onRemove) {
    const row = document.createElement("div");
    row.className = `managed-row ${className || ""}`.trim();
    fields.forEach(field => {
      const label = document.createElement("label");
      label.textContent = field.label;
      const input = makeManagedInput(field.value, field.placeholder || "", field.dir || "auto", field.type || "text");
      input.dataset.field = field.key;
      input.addEventListener("input", () => onChange(field.key, input.value));
      label.appendChild(input);
      row.appendChild(label);
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-item";
    remove.textContent = "حذف";
    remove.addEventListener("click", onRemove);
    row.appendChild(remove);
    return row;
  }

  function renderDailyHadiths() {
    const host = element("daily-hadith-list");
    host.replaceChildren();
    state.editors.dailyHadiths.forEach((item, index) => {
      host.appendChild(makeManagedRow("", [
        { key: "text", label: "نص الرواية", value: item.text, placeholder: "نص الحديث", type: "textarea" },
        { key: "source", label: "المصدر", value: item.source, placeholder: "المصدر" },
      ], (key, value) => { item[key] = value; }, () => {
        state.editors.dailyHadiths.splice(index, 1);
        renderDailyHadiths();
      }));
    });
  }

  function renderAudios() {
    const host = element("audio-list");
    host.replaceChildren();
    state.editors.audios.forEach((item, index) => {
      host.appendChild(makeManagedRow("audio-row", [
        { key: "title", label: "العنوان", value: item.title, placeholder: "زيارة / دعاء" },
        { key: "reciter", label: "القارئ", value: item.reciter, placeholder: "اسم القارئ" },
        { key: "duration", label: "المدة", value: item.duration, placeholder: "مثال: 12:30" },
        { key: "url", label: "رابط الصوت", value: item.url, placeholder: "https://", dir: "ltr", type: "url" },
      ], (key, value) => { item[key] = value; }, () => {
        state.editors.audios.splice(index, 1);
        renderAudios();
      }));
    });
  }

  function renderCoverOverrides() {
    const host = element("cover-override-list");
    host.replaceChildren();
    const titles = new Set([...Object.keys(state.editors.covers), ...Object.keys(state.editors.titles)]);
    titles.forEach(title => {
      const url = typeof state.editors.covers[title] === "string" ? state.editors.covers[title].trim() : "";
      const displayTitle = typeof state.editors.titles[title] === "string" ? state.editors.titles[title].trim() : "";
      const row = document.createElement("div");
      row.className = "managed-row cover-row";
      const copy = document.createElement("div");
      copy.className = "cover-row-copy";
      const name = document.createElement("strong");
      name.textContent = displayTitle ? `${title} ← ${displayTitle}` : title;
      copy.appendChild(name);
      if (url) {
        const link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = url;
        copy.appendChild(link);
      }
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-item";
      remove.textContent = "حذف";
      remove.addEventListener("click", () => {
        delete state.editors.covers[title];
        delete state.editors.titles[title];
        renderCoverOverrides();
      });
      row.append(copy, remove);
      host.appendChild(row);
    });
  }

  function removeMatchingBookOverride(overrides, title) {
    const normalized = normalizeBookTitle(title);
    Object.keys(overrides).forEach(key => {
      if (normalizeBookTitle(key) === normalized) delete overrides[key];
    });
  }

  function matchingBookOverride(overrides, title) {
    const normalized = normalizeBookTitle(title);
    return Object.entries(overrides).find(([key]) => normalizeBookTitle(key) === normalized)?.[1];
  }

  function renderStringList(key, hostId) {
    const host = element(hostId);
    host.replaceChildren();
    state.editors[key].forEach((value, index) => {
      const chip = document.createElement("div");
      chip.className = "managed-chip";
      const text = document.createElement("span");
      text.textContent = value;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.setAttribute("aria-label", `حذف ${value}`);
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        state.editors[key].splice(index, 1);
        renderStringList(key, hostId);
      });
      chip.append(text, remove);
      host.appendChild(chip);
    });
  }

  function renderManagedLists() {
    renderDailyHadiths();
    renderAudios();
    renderCoverOverrides();
    renderStringList("featuredBooks", "featured-book-list");
    renderStringList("hiddenBooks", "hidden-book-list");
  }

  function collectConfig(base) {
    const config = structuredClone(base);
    const announcement = config.announcement || {};
    config.announcement = {
      ...announcement,
      enabled: element("announcement-enabled").checked,
      style: element("announcement-style").value,
      title: element("announcement-title").value.trim(),
      text: element("announcement-text").value.trim(),
      [state.keys.announcementButtonText]: element("announcement-button-text").value.trim(),
      [state.keys.announcementButtonUrl]: stripMarkdownUrl(element("announcement-button-url").value),
      dismissible: element("announcement-dismissible").checked,
      id: state.newAnnouncementId || announcement.id || `ann-${Date.now()}`,
    };

    const hadith = { ...(config[state.keys.hadith] || {}) };
    hadith.enabled = element("hadith-enabled").checked;
    hadith[state.keys.hadithText] = element("hadith-text").value.trim();
    hadith[state.keys.hadithSource] = element("hadith-source").value.trim();
    config[state.keys.hadith] = hadith;
    config.maintenance = {
      ...(config.maintenance || {}),
      enabled: element("maintenance-enabled").checked,
      title: element("maintenance-title").value.trim(),
      message: element("maintenance-message").value.trim(),
    };

    config.branding = {
      ...(config.branding || {}),
      headerTitle: element("branding-header-title").value.trim(),
      headerSubtitle: element("branding-header-subtitle").value.trim(),
      channelName: element("branding-channel-name").value.trim(),
      channelUrl: element("branding-channel-url").value.trim(),
    };
    config.channel = {
      ...(config.channel || {}),
      label: config.branding.channelName,
      url: config.branding.channelUrl,
    };
    config.features = {
      ...(config.features || {}),
      studioEnabled: element("studio-enabled").checked,
      timerEnabled: element("timer-feature-enabled").checked,
      offlineSave: element("offline-save-enabled").checked,
    };
    config.splash = {
      ...config.splash,
      enabled: element("splash-enabled").checked,
      videoUrl: element("splash-url").value.trim(),
      maxDurationMs: Math.round(Number(element("splash-seconds").value) * 1000),
    };
    config.studyTimer = {
      ...(config.studyTimer || {}),
      enabled: element("timer-enabled").checked,
      title: element("timer-title").value.trim(),
      theme: element("timer-theme").value,
      customImageUrl: element("timer-image-url").value.trim(),
      hadithText: element("timer-hadith-text").value.trim(),
      hadithSource: element("timer-hadith-source").value.trim(),
      unavailableAudioMessage: element("timer-unavailable-audio-message").value.trim() || "سيتم توفير هذا المقطع الصوتي قريباً",
      audios: state.editors.audios.map((item, index) => ({
        id: item.id || `audio-${index + 1}`,
        title: item.title.trim(),
        reciter: item.reciter.trim(),
        duration: item.duration.trim(),
        url: item.url.trim(),
      })).filter(item => item.title || item.url),
    };
    config.dailyHadiths = state.editors.dailyHadiths.map(item => ({
      text: item.text.trim(), source: item.source.trim(),
    })).filter(item => item.text);
    config.bookCoverOverrides = { ...state.editors.covers };
    config.bookTitleOverrides = { ...state.editors.titles };
    config.featuredBooks = [...new Set(state.editors.featuredBooks.map(item => item.trim()).filter(Boolean))];
    config.hiddenBooks = [...new Set(state.editors.hiddenBooks.map(item => item.trim()).filter(Boolean))];
    config.minAppVersion = element("min-app-version").value.trim();
    config.updateUrl = element("update-url").value.trim();
    config.analytics = {
      ...(config.analytics || {}),
      gaMeasurementId: element("analytics-ga-measurement-id").value.trim(),
      firebaseDbUrl: element("analytics-firebase-db-url").value.trim(),
    };
    return config;
  }

  function firebaseDatabaseUrl(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      const url = new URL(value.trim());
      if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return "";
      return url.href.replace(/\/+$/, "");
    } catch {
      return "";
    }
  }

  function countEntries(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? Object.keys(value).length : 0;
  }

  function calendarDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  async function loadLiveStats(configuredUrl) {
    const status = element("stats-status");
    const grid = element("stats-grid");
    const dbUrl = firebaseDatabaseUrl(configuredUrl);
    if (!dbUrl) {
      grid.hidden = true;
      status.textContent = configuredUrl ? "رابط Firebase غير صالح؛ يجب أن يبدأ بـ https://." : "أضف رابط Firebase في إعدادات Analytics لعرض الإحصائيات.";
      return;
    }
    status.textContent = "جارٍ تحميل الإحصائيات…";
    try {
      const today = calendarDate(new Date());
      const [installsResponse, dailyResponse] = await Promise.all([
        fetch(`${dbUrl}/installs.json?shallow=false`, { cache: "no-store" }),
        fetch(`${dbUrl}/daily/${today}.json`, { cache: "no-store" }),
      ]);
      if (!installsResponse.ok || !dailyResponse.ok) throw new Error("Firebase stats request failed");
      const [installs, daily] = await Promise.all([installsResponse.json(), dailyResponse.json()]);
      const installEntries = installs && typeof installs === "object" && !Array.isArray(installs) ? Object.values(installs) : [];
      element("stats-apk-installs").textContent = installEntries.filter(entry => entry && entry.ch === "apk").length.toLocaleString("ar");
      element("stats-total-installs").textContent = installEntries.length.toLocaleString("ar");
      element("stats-daily-active").textContent = countEntries(daily).toLocaleString("ar");
      grid.hidden = false;
      status.textContent = `آخر تحديث: ${new Date().toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" })}`;
    } catch {
      grid.hidden = true;
      status.textContent = "تعذّر تحميل الإحصائيات. تحقق من رابط Firebase وصلاحيات الوصول.";
    }
  }

  function showError(target, message) {
    const error = element(target);
    error.textContent = message;
    error.hidden = false;
  }

  function setLoading(buttons, loading) {
    buttons.forEach(button => {
      button.disabled = loading;
      button.classList.toggle("is-loading", loading);
    });
  }

  function showToast(message, isError = false, link) {
    const toast = element("toast");
    toast.replaceChildren(document.createTextNode(message));
    if (link) {
      toast.append(" ");
      const anchor = document.createElement("a");
      anchor.href = link;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.textContent = "عرض الـ commit";
      toast.append(anchor);
    }
    toast.classList.toggle("is-error", isError);
    toast.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => { toast.hidden = true; }, 6500);
  }

  async function connect(settings) {
    state.settings = settings;
    try {
      await fetchConfig(false);
      setScreen("dashboard");
      renderConfig(state.config);
      return true;
    } catch (error) {
      element("connection-badge").classList.add("is-offline");
      throw error;
    }
  }

  function logout() {
    if (!mayDiscard()) return;
    clearSettings();
    form.reset();
    resetCatalog();
    updateDirty();
    element("login-form").reset();
    element("repository").value = "jalisalkulayni-maker/jal5is";
    element("branch").value = "main";
    element("login-error").hidden = true;
    element("unlock-pin").value = "";
    setScreen("login");
  }

  function hexDigest(bytes) {
    return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
  }

  async function hashPin(pin) {
    return hexDigest(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pin)));
  }

  async function initialize() {
    const saved = getSavedSettings();
    if (!saved || !saved.token || !saved.repository || !saved.branch) {
      setScreen("login");
      return;
    }
    state.settings = saved;
    if (saved.pinHash) {
      setScreen("lock");
      return;
    }
    try {
      await connect(saved);
    } catch (error) {
      showError("login-error", error.message);
      setScreen("login");
      element("repository").value = saved.repository;
      element("branch").value = saved.branch;
      element("token").value = saved.token;
    }
  }

  async function publish() {
    if (!state.settings || !state.sha || !state.config) return;
    const buttons = [...publishButtons, element("refresh-button"), element("logout-button")];
    setLoading(buttons, true);
    form.inert = true;
    try {
      validateMedia();
      const file = element("splash-file").files[0];
      if (file) {
        setValue("splash-url", await uploadMedia(file, "splash"));
        setValue("splash-file", "");
      }
      const nextConfig = collectConfig(state.config);
      const onlyCatalog = catalogChanged() && configSnapshot() === configBaseline;
      await publishCatalog();
      if (onlyCatalog) return showToast("تم نشر الصوتيات بنجاح.");

      const result = await request(contentsUrl(state.settings), {
        method: "PUT",
        headers: { "Content-Type": "application/vnd.github+json" },
        body: JSON.stringify({
          message: "تحديث إعدادات التطبيق عن بُعد",
          content: encodeUtf8Base64(JSON.stringify(nextConfig, null, 2) + "\n"),
          sha: state.sha,
          branch: state.settings.branch,
        }),
      });
      state.config = nextConfig;
      state.sha = result.content?.sha || state.sha;
      state.newAnnouncementId = null;
      renderConfig(nextConfig);
      showToast(`تم نشر الإعدادات بنجاح — ${new Date().toLocaleString("ar", { dateStyle: "medium", timeStyle: "short" })}`, false, result.commit?.html_url);
    } catch (error) {
      if (error.status === 403) element("connection-badge").classList.add("is-offline");
      showToast(error.message, true);
    } finally {
      form.inert = false;
      updateDirty();
      setLoading(buttons, false);
    }
  }

  function setStatus(target, message, kind = "") {
    const status = element(target);
    status.textContent = message;
    status.classList.toggle("is-error", kind === "error");
    status.classList.toggle("is-success", kind === "success");
  }

  function safeSlug(value) {
    const slug = String(value || "").normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70);
    return slug || "book";
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("تعذّرت قراءة الملف المحدد."));
      reader.readAsDataURL(file);
    });
  }

  async function uploadContentsFile(path, file, statusId, maximumBytes) {
    if (!file) throw new Error("اختر ملفاً أولاً.");
    if (maximumBytes && file.size > maximumBytes) throw new Error("حجم الملف يتجاوز الحد المسموح.");
    const dataUrl = await readFileAsDataUrl(file);
    const base64 = dataUrl.split(",")[1];
    if (!base64) throw new Error("تعذّر ترميز الملف للرفع.");
    if (statusId) setStatus(statusId, "جارٍ الرفع إلى GitHub…");
    const result = await request(contentsUrl(state.settings, path), {
      method: "PUT",
      headers: { "Content-Type": "application/vnd.github+json" },
      body: JSON.stringify({
        message: `إضافة ملف ${path.split("/").pop()}`,
        content: base64,
        branch: state.settings.branch,
      }),
    });
    const url = result.content?.download_url;
    if (!url) throw new Error("تم الرفع لكن GitHub لم يُرجع رابط تنزيل صالحاً.");
    if (statusId) setStatus(statusId, "اكتمل الرفع.", "success");
    return url;
  }

  function imageExtension(file) {
    const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };
    return extensions[file.type] || "";
  }

  async function uploadImage(file, folder, prefix, statusId) {
    const extension = imageExtension(file);
    if (!extension) throw new Error("صيغة الصورة غير مدعومة. استخدم JPEG أو PNG أو WebP أو GIF أو AVIF.");
    if (file.size > 10 * 1024 * 1024) throw new Error("يجب ألا يتجاوز حجم الصورة 10 MB.");
    const name = `${safeSlug(prefix)}-${Date.now()}.${extension}`;
    return uploadContentsFile(`${folder}/${name}`, file, statusId, 10 * 1024 * 1024);
  }

  async function appendBookToPrimaryManifest(slug, entry) {
    const url = contentsUrl(state.settings, MANIFEST_PATH);
    const metadata = await request(url, { cache: "no-store" });
    if (typeof metadata?.sha !== "string" || !metadata.sha) {
      throw new Error("تعذّرت قراءة الفهرس الأساسي لإضافة الكتاب.");
    }
    // GitHub omits inline content for files over 1 MB. Keep the SHA for the guarded PUT.
    const manifest = await request(url, {
      cache: "no-store",
      headers: { Accept: "application/vnd.github.raw+json" },
    });
    if (!manifest) {
      throw new Error("ملف manifest.json ليس JSON صالحاً؛ أُبقي ملف الكتاب المرفوع دون تغيير.");
    }
    if (Array.isArray(manifest)) {
      manifest.push({ id: slug, ...entry });
    } else if (manifest && typeof manifest === "object") {
      const collection = Array.isArray(manifest.books) || (manifest.books && typeof manifest.books === "object")
        ? manifest.books
        : Array.isArray(manifest.data) || (manifest.data && typeof manifest.data === "object") ? manifest.data : manifest;
      if (Array.isArray(collection)) collection.push({ id: slug, ...entry });
      else collection[slug] = entry;
    } else {
      throw new Error("صيغة manifest.json غير مدعومة؛ أُبقي ملف الكتاب المرفوع دون تغيير.");
    }
    const result = await request(url, {
      method: "PUT",
      headers: { "Content-Type": "application/vnd.github+json" },
      body: JSON.stringify({
        message: `إضافة كتاب ${entry.title} إلى الفهرس`,
        content: encodeUtf8Base64(JSON.stringify(manifest, null, 2) + "\n"),
        sha: metadata.sha,
        branch: state.settings.branch,
      }),
    });
    return result.commit?.html_url;
  }

  async function uploadNewBook() {
    const button = element("upload-book-button");
    const file = element("book-json-file").files[0];
    const title = element("book-title").value.trim();
    const status = element("book-upload-status");
    if (!file || !title) {
      setStatus("book-upload-status", "اختر ملف JSON وأدخل عنوان الكتاب.", "error");
      return;
    }
    if (!/\.json$/i.test(file.name)) {
      setStatus("book-upload-status", "الملف يجب أن يكون بصيغة .json فقط.", "error");
      return;
    }
    if (file.size > MAX_BOOK_BYTES) {
      setStatus("book-upload-status", "حجم الكتاب يتجاوز الحد الأقصى البالغ 20 MB.", "error");
      return;
    }
    setLoading([button], true);
    status.classList.remove("is-error", "is-success");
    try {
      const bookText = await file.text();
      let bookData;
      try {
        bookData = JSON.parse(bookText);
      } catch {
        throw new Error("ملف الكتاب لا يحتوي على JSON صالح.");
      }
      if (!bookData || typeof bookData !== "object" || Array.isArray(bookData)) {
        throw new Error("يجب أن يكون محتوى الكتاب كائناً بصيغة JSON.");
      }
      const safeName = `${safeSlug(title)}-${Date.now()}`;
      const path = `data/books/${safeName}.json`;
      await uploadContentsFile(path, file, "book-upload-status", MAX_BOOK_BYTES);
      const entry = {
        title,
        author: element("book-author").value.trim(),
        category: element("book-category").value.trim(),
        cover: element("book-cover-url").value.trim(),
        file: `./${path}`,
        json_url: `./${path}`,
        total_pages: Array.isArray(bookData.pages) ? bookData.pages.length : Number(bookData.total_pages) || 0,
      };
      try {
        const commitUrl = await appendBookToPrimaryManifest(safeName, entry);
        setStatus("book-upload-status", "رُفع الكتاب وأُضيف إلى manifest.json بنجاح.", "success");
        showToast("تم رفع الكتاب وإضافته إلى الفهرس.", false, commitUrl);
        element("book-json-file").value = "";
      } catch (error) {
        throw new Error(`${error.message} ملف الكتاب موجود في ${path}.`);
      }
    } catch (error) {
      setStatus("book-upload-status", error.message, "error");
    } finally {
      setLoading([button], false);
    }
  }

  function addTitleToList(inputId, key, hostId) {
    const input = element(inputId);
    const title = input.value.trim();
    if (!title) return;
    if (!state.editors[key].includes(title)) state.editors[key].push(title);
    input.value = "";
    renderStringList(key, hostId);
  }

  element("login-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector("button[type=submit]");
    const pin = element("pin").value;
    element("login-error").hidden = true;
    if (pin && !/^\d{4}$/.test(pin)) {
      showError("login-error", "رمز القفل يجب أن يتكون من أربعة أرقام.");
      return;
    }
    const settings = {
      repository: element("repository").value.trim(),
      branch: element("branch").value.trim(),
      token: element("token").value.trim(),
    };
    setLoading([button], true);
    try {
      repositoryParts(settings.repository);
      if (!settings.branch || !settings.token) throw new Error("أدخل اسم الفرع ومفتاح GitHub.");
      state.settings = settings;
      await fetchConfig();
      if (pin) settings.pinHash = await hashPin(pin);
      saveSettings(settings);
      element("token").value = "";
      element("pin").value = "";
      setScreen("dashboard");
      showTab("home");
    } catch (error) {
      state.settings = null;
      showError("login-error", error.message);
    } finally {
      setLoading([button], false);
    }
  });

  element("unlock-form").addEventListener("submit", async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector("button[type=submit]");
    element("unlock-error").hidden = true;
    setLoading([button], true);
    try {
      if (await hashPin(element("unlock-pin").value) !== state.settings.pinHash) throw new Error("الرمز غير صحيح.");
      element("unlock-pin").value = "";
      await connect(state.settings);
    } catch (error) {
      showError("unlock-error", error.message);
    } finally {
      setLoading([button], false);
    }
  });

  document.querySelectorAll(".tab-button").forEach(button => button.addEventListener("click", () => showTab(button.dataset.tab)));
  element("refresh-button").addEventListener("click", async () => {
    if (!mayDiscard()) return;
    setLoading([...publishButtons, element("refresh-button"), element("logout-button")], true);
    form.inert = true;
    try {
      await fetchConfig();
      showToast("تم تحديث الإعدادات من GitHub.");
    } catch (error) {
      showToast(error.message, true);
    } finally {
      form.inert = false;
      setLoading([...publishButtons, element("refresh-button"), element("logout-button")], false);
    }
  });
  element("stats-refresh").addEventListener("click", () => loadLiveStats(element("analytics-firebase-db-url").value.trim()));
  element("publish-top").addEventListener("click", publish);
  element("publish-bottom").addEventListener("click", publish);
  element("logout-button").addEventListener("click", logout);
  element("locked-logout").addEventListener("click", logout);
  element("new-announcement").addEventListener("click", () => {
    if (!state.config) return;
    state.newAnnouncementId = `ann-${Date.now()}`;
    element("announcement-id").textContent = state.newAnnouncementId;
    showToast("تم إنشاء معرّف جديد؛ سيظهر الإعلان للجميع بعد النشر.");
  });
  element("add-daily-hadith").addEventListener("click", () => {
    state.editors.dailyHadiths.push({ text: "", source: "" });
    renderDailyHadiths();
  });
  element("add-audio").addEventListener("click", () => {
    state.editors.audios.push({ id: `audio-${Date.now()}`, title: "", reciter: "", duration: "", url: "" });
    renderAudios();
  });
  element("save-cover-override").addEventListener("click", () => {
    const title = element("cover-title").value.trim();
    const url = element("cover-url").value.trim();
    const displayTitle = element("book-title-override").value.trim();
    if (!title || (!url && !displayTitle)) {
      showToast("أدخل عنوان الكتاب ورابط الغلاف أو اسماً جديداً.", true);
      return;
    }
    const previousCover = matchingBookOverride(state.editors.covers, title);
    const previousTitle = matchingBookOverride(state.editors.titles, title);
    removeMatchingBookOverride(state.editors.covers, title);
    removeMatchingBookOverride(state.editors.titles, title);
    if (url || previousCover) state.editors.covers[title] = url || previousCover;
    if (displayTitle || previousTitle) state.editors.titles[title] = displayTitle || previousTitle;
    element("cover-title").value = "";
    element("cover-url").value = "";
    element("book-title-override").value = "";
    renderCoverOverrides();
  });
  element("add-featured-book").addEventListener("click", () => addTitleToList("featured-book-input", "featuredBooks", "featured-book-list"));
  element("add-hidden-book").addEventListener("click", () => addTitleToList("hidden-book-input", "hiddenBooks", "hidden-book-list"));
  ["featured-book-input", "hidden-book-input"].forEach(id => element(id).addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      element(id === "featured-book-input" ? "add-featured-book" : "add-hidden-book").click();
    }
  }));
  element("timer-image-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const url = await uploadImage(file, "assets/admin", "timer-image", "timer-image-upload-status");
      setValue("timer-image-url", url);
      updateDirty();
      showToast("تم رفع صورة المؤقت وتعبئة رابطها.");
    } catch (error) {
      setStatus("timer-image-upload-status", error.message, "error");
    }
  });
  element("cover-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const url = await uploadImage(file, "assets/covers", element("cover-title").value.trim() || file.name, "cover-upload-status");
      setValue("cover-url", url);
      showToast("تم رفع الغلاف؛ احفظه في القائمة قبل النشر.");
    } catch (error) {
      setStatus("cover-upload-status", error.message, "error");
    }
  });
  element("upload-book-button").addEventListener("click", uploadNewBook);
  element("announcement-button-url").addEventListener("blur", event => {
    event.target.value = stripMarkdownUrl(event.target.value);
  });

  initialize();
})();
