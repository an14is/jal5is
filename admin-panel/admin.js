"use strict";

(() => {
  const { fields, write, normalize, equal, record, httpsUrl } = AdminSchema;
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
    settings: null, config: null, draft: null, toastTimer: null,
    editors: { dailyHadiths: [], covers: {}, titles: {}, featuredBooks: [], hiddenBooks: [] },
  };
  const tabs = {
    home: "الرئيسية",
    content: "المحتوى",
    library: "المكتبة",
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
    element("admin-search").value = "";
    filterCards();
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
  const splashLimit = 20 * 1024 * 1024;
  let catalog = null;
  const originalKeys = new WeakMap();
  const originalKey = item => originalKeys.has(item) ? originalKeys.get(item) : AdminSchema.identity(item);
  const review = element("review");
  const search = element("admin-search");
  let pending = null;
  let dirty = false;
  let removedDaily = false;

  function initAccordions() {
    form.querySelectorAll(".control-card").forEach((card, index) => {
      const heading = card.querySelector(".card-heading h2");
      const content = card.querySelector(".card-content");
      if (!heading || !content) return;
      const section = card.dataset.section;
      if (section) {
        const actions = document.createElement("div");
        actions.className = "card-actions";
        for (const preview of [false, true]) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "button " + (preview ? "button-outline" : "button-gold");
          button.textContent = preview ? "معاينة التغييرات" : "حفظ القسم";
          button.addEventListener("click", () => prepare([section], preview));
          actions.append(button);
        }
        content.append(actions);
      }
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

  function filterCards() {
    const query = normalizeBookTitle(search.value);
    const active = document.querySelector(".tab-panel.active");
    let count = 0;
    for (const panel of form.querySelectorAll(".tab-panel")) {
      let matches = 0;
      for (const card of panel.querySelectorAll(".control-card")) {
        const labels = [...card.querySelectorAll(".card-heading, label, .field-note, .status-chip")];
        const haystack = [tabs[panel.dataset.panel], ...labels.map(label => label.textContent)].join(" ");
        const hit = !!query && normalizeBookTitle(haystack).includes(query);
        card.hidden = !!query && !hit;
        card.classList.toggle("search-hit", hit);
        if (hit) matches++;
      }
      count += matches;
      panel.hidden = query ? !matches : panel !== active;
    }
    element("search-count").textContent = query ? count.toLocaleString("ar") : "";
    element("active-tab-title").textContent = query ? "نتائج البحث" : tabs[active.dataset.panel];
    element("preview-changes").hidden = !!query;
    element("publish-bottom").hidden = !!query;
    element("publish-top").hidden = !!query;
    document.querySelector(".dashboard-footer").hidden = !!query;
  }

  function catalogChanged() {
    return catalog?.sha && !equal(catalog.items, catalog.base);
  }

  function collectConfig() {
    const draft = { ...state.draft };
    const editors = state.editors;
    for (const [path, value] of Object.entries({
      dailyHadiths: editors.dailyHadiths, bookCoverOverrides: editors.covers,
      bookTitleOverrides: editors.titles, featuredBooks: editors.featuredBooks, hiddenBooks: editors.hiddenBooks,
    })) {
      // Empty fallback editors must not erase malformed legacy data.
      if (Object.keys(value).length || value === state.draft[path]) draft[path] = value;
    }
    return draft;
  }

  const serialize = value => JSON.stringify(value, null, 2) + "\n";
  const utf8Bytes = text => new TextEncoder().encode(text).byteLength;

  function showConfigSize(target, json) {
    const bytes = utf8Bytes(json);
    const warning = bytes >= 800 * 1024;
    const value = document.createElement("bdi");
    value.dir = "ltr";
    value.textContent = (bytes / 1024).toFixed(2) + " KB / 900 KB";
    target.replaceChildren("حجم الإعدادات: ", value);
    target.classList.toggle("is-warning", warning);
    if (warning) target.append(bytes > 900 * 1024 ? " · تجاوز الحد" : " · اقتربت من الحد");
  }

  function updateDirty() {
    const draft = state.config && collectConfig();
    if (draft) {
      const json = serialize(draft);
      showConfigSize(element("config-size"), json);
      const modalSize = form.querySelector(".ui-editor[open] .config-size");
      if (modalSize) showConfigSize(modalSize, json);
    }
    dirty = Boolean(state.config && (!equal(normalize(draft), normalize(state.config)) ||
      element("splash-file").files.length || catalogChanged()));
    element("unsaved").hidden = !dirty;
    publishButtons.forEach(button => button.classList.toggle("has-changes", dirty));
  }

  function requestConfirmation(message) {
    const prompt = element("action-prompt");
    element("prompt-message").textContent = message;
    prompt.returnValue = "";
    prompt.showModal();
    return new Promise(resolve => {
      prompt.addEventListener("close", () => resolve(prompt.returnValue === "accept"), { once: true });
    });
  }

  function mayDiscard() {
    return !dirty || requestConfirmation("لديك تغييرات لم تُنشر. هل تريد تجاهلها؟");
  }

  window.confirmAdminExit = mayDiscard;

  const importer = archiveImporter(() => catalog?.sha && catalog.items, items => {
    for (const item of items) {
      catalog.items.push(item);
      appendAudioRow(item);
    }
    setStatus("catalog-status", "");
    updateDirty();
  });

  function resetCatalog() {
    importer.reset();
    catalog = null;
    element("catalog-audio-list").replaceChildren();
    element("catalog-add").disabled = true;
    setStatus("catalog-status", "");
    if (!element("catalog-audio-card").querySelector(".card-content").hidden) loadCatalog();
  }

  async function loadCatalog() {
    if (catalog || !state.settings) return;
    const loading = { items: [] };
    catalog = loading;
    setStatus("catalog-status", "جارٍ تحميل الفهرس…");
    try {
      const url = contentsUrl(state.settings, catalogPath);
      const { value: items, sha } = await readVersionedJson(url);
      if (catalog !== loading) return;
      renderCatalog(items, sha);
      element("catalog-add").disabled = false;
      element("archive-fetch").disabled = false;
      setStatus("catalog-status", items.length ? "" : "أضف أول مقطع للمكتبة.");
    } catch (error) {
      if (catalog !== loading) return;
      catalog = null;
      setStatus("catalog-status", error.message + " أعد فتح القسم للمحاولة.", "error");
    }
  }

  function renderCatalog(items, sha) {
    if (!Array.isArray(items) || !items.every(record)) throw Error("فهرس الصوتيات غير صالح.");
    catalog = { items: structuredClone(items), sha, base: items };
    element("catalog-audio-list").replaceChildren();
    catalog.items.forEach(item => {
      originalKeys.set(item, AdminSchema.identity(item));
      appendAudioRow(item);
    });
    showValidation(AdminSchema.validate(items, items, true), ["audio"]);
  }

  function appendAudioRow(item) {
    const row = makeManagedRow("catalog-row", [
      { key: "title", label: "العنوان", value: item.title || "" },
      { key: "reciter", label: "المتحدث أو القارئ", value: item.reciter || "" },
      { key: "category", label: "التصنيف أو اسم الكتاب", value: item.category || "" },
      { key: "series", label: "السلسلة / المجلد (اختياري)", value: item.series || "" },
      { key: "cover", label: "رابط الغلاف (اختياري)", value: item.cover || "", dir: "ltr" },
      { key: "url", label: "رابط الصوت الخارجي المباشر", value: item.url || "", dir: "ltr", inputMode: "url", placeholder: "https://…" },
    ], (key, value) => { item[key] = value; }, () => {
      if (originalKeys.has(item)) catalog.removed = true;
      catalog.items.splice(catalog.items.indexOf(item), 1);
      row.remove();
      updateDirty();
    });
    element("catalog-audio-list").append(row);
    return row;
  }

  async function checkSplashFile(file) {
    if (!file.size || file.size > splashLimit) throw Error("اختر ملفًا غير فارغ حتى 20 MB.");
    const mime = file.type.toLowerCase();
    if (!/\.mp4$/i.test(file.name) || !["", "application/octet-stream", "video/mp4"].includes(mime)) {
      throw Error("اختر فيديو MP4.");
    }
    // An MP4 can contain a playable audio track and an unsupported video codec.
    const preview = document.createElement("video");
    preview.preload = "metadata";
    // Only an object URL minted here for the locally checked MP4 may be
    // used by this detached metadata probe. Never accept a supplied blob URL.
    const src = URL.createObjectURL(file);
    const local = new URL(src);
    if (local.protocol !== "blob:" || local.origin !== location.origin) throw Error("ملف فيديو غير صالح.");
    try {
      const valid = await new Promise(resolve => {
        const timeout = setTimeout(() => resolve(false), 8000);
        preview.onloadedmetadata = preview.onerror = () => {
          clearTimeout(timeout);
          resolve(!preview.error && preview.videoWidth > 0);
        };
        preview.src = src;
      });
      if (!valid) throw Error("تعذّرت قراءة صورة الفيديو. جرّب MP4 بترميز H.264.");
    } finally {
      preview.removeAttribute("src");
      preview.load();
      URL.revokeObjectURL(src);
    }
  }

  async function dispatchPush() {
    const button = element("send-push");
    const title = element("push-title").value;
    const body = element("push-body").value;
    const url = element("push-url").value;
    if (!title.trim() || !body.trim()) return setStatus("push-status", "أدخل عنوان الإشعار ونصه.", "error");
    if (url && !httpsUrl(url)) return setStatus("push-status", "أدخل رابط HTTPS صالحًا.", "error");
    const data = { title, body };
    if (url) data.url = new URL(url).href;
    const message = { topic: "all_users", android: { priority: "HIGH" }, data };
    if (new TextEncoder().encode(JSON.stringify({ message })).length > 2048) {
      return setStatus("push-status", "قلّل طول النص أو الرابط ليتّسع الإشعار.", "error");
    }
    if (!await requestConfirmation("إرسال هذا الإشعار إلى جميع المشتركين؟\n" + title)) return;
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

  initUiEditors(element("ui-editors"));
  initAccordions();
  search.addEventListener("input", filterCards);
  for (const field of fields) {
    const { path, input, section } = field;
    if (!input) continue;
    const control = element(input);
    const edit = event => {
      let value = control.type === "checkbox" ? control.checked : control.value;
      if (input === "splash-seconds" && value !== "") value = Number(value) * 1000;
      if (section === "uiSizes" && value !== "") value = control.valueAsNumber;
      value = AdminSchema.cleanField(field, value);
      if (field.group && event.type === "change" && control.type !== "checkbox") control.value = value;
      if (section === "designTokens" && event.type === "change") syncPicker(control);
      AdminSchema.editField(state.draft, state.config, field, value);
      if (path === "branding.channelName") write(state.draft, "channel.label", value);
      if (path === "branding.channelUrl") write(state.draft, "channel.url", value);
    };
    control.addEventListener("input", edit);
    control.addEventListener("change", edit);
  }
  form.addEventListener("submit", event => event.preventDefault());
  form.addEventListener("input", () => { element("toast").hidden = true; });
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
    state.draft = null;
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
    if (!response.ok || (!options.method && response.status !== 200)) {
      throw Object.assign(new Error(apiError(response, payload)), {
        status: response.status, stale: response.status === 409 ||
          (response.status === 422 && /sha|does not match/i.test(JSON.stringify(payload))),
      });
    }
    return payload;
  }

  function publishedSha(result) {
    const sha = result?.content?.sha;
    if (typeof sha !== "string" || !sha.trim()) throw Error("لم يُرجع GitHub معرّف النسخة. حدّث الإعدادات قبل النشر مجدداً.");
    return sha;
  }

  function requireInlineContent(data, path) {
    if (data?.encoding !== "base64" || typeof data.content !== "string" || !data.content.trim()) {
      throw Error("تعذّرت قراءة " + path + " من GitHub. المحتوى فارغ أو غير متاح، وقد يتجاوز حجم الملف الحد المسموح.");
    }
  }

  // Contents omits inline data above 1 MB. Read the immutable blob for the
  // exact SHA we will use for the conditional PUT, even if the branch advances.
  async function readVersionedJson(url) {
    const [owner, repo] = repositoryParts(state.settings.repository);
    const meta = await request(url, { cache: "no-store" });
    const sha = meta?.sha;
    if (typeof sha !== "string" || !sha.trim()) throw Error("تعذّرت قراءة معرّف نسخة الملف.");
    if (url !== contentsUrl(state.settings, MANIFEST_PATH)) requireInlineContent(meta, catalogPath);
    const value = meta.encoding === "base64"
      ? JSON.parse(decodeBase64Utf8(meta.content))
      : await request(`${API_ROOT}/repos/${owner}/${repo}/git/blobs/${encodeURIComponent(sha)}`, {
          cache: "no-store", headers: { Accept: "application/vnd.github.raw+json" },
        });
    return { sha, value: AdminSchema.checkKeys(value) };
  }

  async function getConfig() {
    const data = await request(contentsUrl(state.settings), { cache: "no-store" });
    requireInlineContent(data, CONFIG_PATH);
    if (typeof data.sha !== "string" || !data.sha.trim()) throw Error("استجابة GitHub غير صالحة.");
    let value;
    try {
      value = JSON.parse(decodeBase64Utf8(data.content));
    } catch {
      throw Error("تعذّرت قراءة remote-config.json بصيغة UTF-8 JSON.");
    }
    if (!record(value)) throw Error("يجب أن يكون remote-config.json كائن JSON.");
    return { value: AdminSchema.checkKeys(value), sha: data.sha };
  }

  async function fetchConfig() {
    const { value } = await getConfig();
    state.config = value;
    state.draft = structuredClone(value);
    removedDaily = false;
    setValue("splash-file", "");
    resetCatalog();
    renderConfig();
    loadBookTitleSuggestions();
  }

  function setValue(id, value) {
    const field = element(id);
    if (field) field.value = value == null ? "" : String(value);
  }

  function normalizeBookTitle(value) {
    return String(value || "")
      .replace(/[\u064B-\u065F\u0670ـ]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "")
      .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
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

  function syncPicker(control) {
    control.nextElementSibling.value = AdminSchema.color(control.value) ? control.value : "#000000";
  }

  function renderConfig() {
    const config = state.draft;
    const values = normalize(config);
    for (const { input, path } of fields) {
      if (!input) continue;
      let value = values[path];
      if (input === "branding-channel-name") value ||= values["channel.label"];
      if (input === "branding-channel-url") value ||= values["channel.url"];
      if (input === "splash-seconds" && typeof value === "number") value /= 1000;
      const control = element(input);
      if (control.type === "checkbox") control.checked = value === true;
      else setValue(input, value);
      if (path.startsWith("designTokens.")) syncPicker(control);
    }
    element("announcement-id").textContent = config.announcement?.id || "غير محدد";
    const list = key => Array.isArray(config[key]) ? config[key] : [];
    state.editors = {
      dailyHadiths: list("dailyHadiths"), featuredBooks: list("featuredBooks"), hiddenBooks: list("hiddenBooks"),
      covers: record(config.bookCoverOverrides) ? config.bookCoverOverrides : {},
      titles: record(config.bookTitleOverrides) ? config.bookTitleOverrides : {},
    };
    renderManagedLists();
    renderStatusOverview(state.config);

    element("connection-badge").classList.remove("is-offline");
    element("last-updated").textContent = `آخر مزامنة: ${new Date().toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" })}`;
    loadLiveStats(state.config.analytics?.firebaseDbUrl);
    showValidation(AdminSchema.validate(state.config, state.config));
    updateDirty();
  }

  function renderStatusOverview(config) {
    const features = config.features || {};
    const status = [
      ["status-studio", features.studioEnabled !== false],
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
    const input = document.createElement(type === "textarea" ? "textarea" : "input");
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
      if (field.inputMode) input.inputMode = field.inputMode;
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
      const remove = () => {
        removedDaily = true;
        state.editors.dailyHadiths.splice(index, 1);
        renderDailyHadiths();
      };
      if (!record(item)) {
        const invalid = document.createElement("p");
        invalid.textContent = "رواية غير صالحة: " + JSON.stringify(item);
        const button = node("button", "حذف");
        button.type = "button";
        button.className = "remove-item";
        button.addEventListener("click", remove);
        host.append(invalid, button);
        return;
      }
      host.appendChild(makeManagedRow("", [
        { key: "text", label: "نص الرواية", value: item.text ?? "", placeholder: "نص الحديث", type: "textarea" },
        { key: "source", label: "المصدر", value: item.source ?? "", placeholder: "المصدر" },
      ], (key, value) => { item[key] = value; }, remove));
    });
  }

  function renderCoverOverrides() {
    const host = element("cover-override-list");
    host.replaceChildren();
    const titles = new Set([...Object.keys(state.editors.covers), ...Object.keys(state.editors.titles)]);
    titles.forEach(title => {
      const url = typeof state.editors.covers[title] === "string" ? state.editors.covers[title] : "";
      const displayTitle = typeof state.editors.titles[title] === "string" ? state.editors.titles[title].trim() : "";
      const row = document.createElement("div");
      row.className = "managed-row cover-row";
      const copy = document.createElement("div");
      copy.className = "cover-row-copy";
      const name = document.createElement("strong");
      name.textContent = displayTitle ? `${title} — ${displayTitle}` : title;
      copy.appendChild(name);
      if (url && !httpsUrl(url)) copy.append(document.createTextNode(url));
      if (httpsUrl(url)) {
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

  function setBookOverride(overrides, title, value) {
    const normalized = normalizeBookTitle(title);
    const key = Object.hasOwn(overrides, title) ? title :
      Object.keys(overrides).find(key => normalizeBookTitle(key) === normalized);
    overrides[key ?? title] = value;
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
      remove.textContent = "حذف";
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
    renderCoverOverrides();
    renderStringList("featuredBooks", "featured-book-list");
    renderStringList("hiddenBooks", "hidden-book-list");
  }

  function firebaseDatabaseUrl(value) {
    if (!httpsUrl(value)) return "";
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

  let statsRequest = 0;
  async function loadLiveStats(configuredUrl) {
    const requestId = ++statsRequest;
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
      if (requestId !== statsRequest) return;
      const installEntries = installs && typeof installs === "object" && !Array.isArray(installs) ? Object.values(installs) : [];
      element("stats-apk-installs").textContent = installEntries.filter(entry => entry && entry.ch === "apk").length.toLocaleString("ar");
      element("stats-total-installs").textContent = installEntries.length.toLocaleString("ar");
      element("stats-daily-active").textContent = countEntries(daily).toLocaleString("ar");
      grid.hidden = false;
      status.textContent = `آخر تحديث: ${new Date().toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" })}`;
    } catch {
      if (requestId !== statsRequest) return;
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
    if (httpsUrl(link)) {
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
    state.toastTimer = setTimeout(() => { toast.hidden = true; }, isError ? 6500 : 3000);
  }

  async function connect(settings) {
    state.settings = settings;
    try {
      await fetchConfig();
      setScreen("dashboard");
      showTab("home");
      return true;
    } catch (error) {
      element("connection-badge").classList.add("is-offline");
      throw error;
    }
  }

  async function logout() {
    if (!await mayDiscard()) return;
    statsRequest++;
    clearSettings();
    form.reset();
    search.value = "";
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

  // Serialize form uploads and writes so logout, refresh or a second upload
  // cannot change the repository or overwrite an in-flight edit.
  function setEditorBusy(busy) {
    setLoading([...publishButtons, element("refresh-button"), element("logout-button")], busy);
    form.inert = busy;
    element("preview-changes").disabled = busy;
    search.disabled = busy;
  }

  function showValidation({ errors, warnings }, sections) {
    const messages = [...errors, ...warnings.map(message => "تحذير لقيمة سابقة: " + message)];
    for (const card of form.querySelectorAll("[data-section]")) {
      const section = card.dataset.section;
      if (sections ? !sections.includes(section) : section === "audio") continue;
      const roots = fields.filter(f => f.section === section).map(f => f.path.split(".")[0]);
      if (section === "audio") roots.push("audio");
      if (section === "features") roots.push("القراءة بدون إنترنت");
      const related = messages.filter(message => roots.some(root => message.includes(root)));
      let note = card.querySelector(".validation-note");
      if (!note) {
        note = document.createElement("p");
        note.className = "validation-note";
        note.setAttribute("role", "status");
        (card.querySelector(".card-content") || card).prepend(note);
      }
      note.hidden = !related.length;
      note.textContent = related.join("\n");
      note.classList.toggle("is-error", related.some(message => errors.includes(message)));
    }
    const summary = element("validation");
    const notes = [...form.querySelectorAll(".validation-note:not([hidden])")];
    summary.hidden = !notes.length;
    summary.textContent = notes.map(note => note.textContent).join("\n");
  }

  function buildPlan(job) {
    const result = AdminMerge.plan(job, job.decisions);
    const json = serialize(result.value);
    // Check the exact reviewed payload, including indentation and trailing newline.
    if (result.changes.length && utf8Bytes(json) > 900 * 1024) {
      result.errors.push("يتجاوز حجم " + job.path + " الحد المسموح للنشر (900 كيلوبايت). قلّل المحتوى ثم أعد المحاولة.");
      return { ...result, json, job };
    }
    const body = JSON.stringify({
      message: job.audio ? "تحديث فهرس الصوتيات" : "تحديث إعدادات التطبيق عن بُعد",
      content: encodeUtf8Base64(json), sha: job.sha, branch: state.settings.branch,
    });
    return { ...result, json, body, job };
  }

  function node(tag, text) {
    const item = document.createElement(tag);
    item.textContent = text;
    return item;
  }

  function showReview() {
    const host = element("diff");
    const scroll = review.open ? host.scrollTop : 0;
    host.replaceChildren();
    const plans = pending.plans;
    element("toast").hidden = true;
    const conflict = pending.stale || plans.some(plan => plan.conflicts.length);
    element("review-title").textContent = conflict ? "تعارض التغييرات" :
      pending.restore ? "معاينة الاستعادة" : "معاينة التغييرات";
    if (pending.stale) host.append(node("p", "تغيّرت نسخة GitHub. راجع النسخة الجديدة قبل التأكيد."));
    let unresolved = false;
    const display = value => value === undefined ? "حذف" : JSON.stringify(value);
    for (const [i, plan] of plans.entries()) {
      const { job, changes, conflicts } = plan;
      host.append(node("h3", job.path));
      if (!job.audio) {
        const size = node("p", "");
        size.className = "config-size";
        showConfigSize(size, plan.json);
        host.append(size);
      }
      const byPath = new Set(conflicts.map(entry => entry.path));
      for (const entry of [...conflicts, ...changes.filter(entry => !byPath.has(entry.path))]) {
        const article = node("article", "");
        article.append(node("strong", entry.path), node("p", "GitHub  " + display(entry.theirs)),
          node("p", "قيمتي  " + display(entry.mine)));
        if (byPath.has(entry.path)) {
          const selected = job.decisions.get(entry.path);
          if (!selected) unresolved = true;
          const buttons = node("div", "");
          buttons.className = "review-actions";
          for (const choice of ["mine", "remote"]) {
            const button = node("button", choice === "mine" ? "اعتمد قيمتي" : "اعتمد قيمة GitHub");
            button.type = "button";
            button.className = "button button-quiet";
            button.setAttribute("aria-pressed", String(selected === choice));
            button.addEventListener("click", () => {
              job.decisions.set(entry.path, choice);
              plans[i] = buildPlan(job);
              showReview();
            });
            buttons.append(button);
          }
          article.append(buttons);
        }
        host.append(article);
      }
      if (plan.deletes) host.append(node("p", "يشمل النشر حذف عناصر."));
      if (!changes.length && !conflicts.length) host.append(node("p", "لا توجد تغييرات للنشر."));
      if (plan.warnings.length) host.append(node("p", "تحذير: " + plan.warnings.join("\n")));
      const details = node("details", "");
      details.append(node("summary", "المحتوى الكامل · SHA " + job.sha), node("pre", plan.json));
      host.append(details);
    }
    const errors = plans.flatMap(plan => plan.errors);
    element("review-status").textContent = unresolved ? "اختر قيمة لكل تعارض." : errors.join("\n");
    const confirm = element("confirm-publish");
    confirm.disabled = unresolved || !!errors.length;
    confirm.textContent = unresolved || plans.some(plan => plan.changes.length) ? "تأكيد النشر" : "اعتماد نسخة GitHub";
    if (!review.open) review.showModal();
    host.scrollTop = scroll;
  }

  function finish() {
    pending = null;
    if (review.open) review.close();
    setEditorBusy(false);
    updateDirty();
  }

  function fail(error) {
    if (error.status === 403) element("connection-badge").classList.add("is-offline");
    showToast(error.message, true);
    finish();
  }

  async function prepare(sections, preview = false, restore = null, stale = false) {
    if (!stale && (form.inert || !state.config)) return;
    element("toast").hidden = true;
    setEditorBusy(true);
    try {
      const jobs = [];
      const file = !restore && sections.includes("splash") && element("splash-file").files[0];
      const draft = restore || collectConfig();
      const configSections = sections.filter(section => section !== "audio");
      if (configSections.length) {
        const { value: remote, sha } = await getConfig();
        const job = { path: CONFIG_PATH, remote, sha, base: state.config, form: draft,
          restore: !!restore, sections: configSections, removed: removedDaily, decisions: new Map() };
        if (file) {
          await checkSplashFile(file);
          job.file = file;
          job.videoPath = "assets/splash/" + crypto.randomUUID() + ".mp4";
          job.form = structuredClone(draft);
          write(job.form, "splash.videoUrl", job.videoPath);
        }
        jobs.push(job);
      }
      if (sections.includes("audio") && catalogChanged()) {
        const { value: remote, sha } = await readVersionedJson(contentsUrl(state.settings, catalogPath));
        if (!Array.isArray(remote) || !remote.every(record)) throw Error("فهرس الصوتيات غير صالح.");
        jobs.push({ path: catalogPath, audio: true, remote, sha, base: catalog.base,
          form: catalog.items, originalKey, removed: catalog.removed, decisions: new Map(), sections: ["audio"] });
      }
      const plans = jobs.map(buildPlan);
      pending = { plans, sections, restore, stale };
      for (const plan of plans) showValidation(plan, plan.job.sections);
      if (plans.length && (preview || restore || stale || plans.some(plan => plan.conflicts.length || plan.deletes))) {
        showReview();
        return;
      }
      const error = plans.flatMap(plan => plan.errors)[0];
      if (error) throw Error(error);
      await publish();
    } catch (error) { fail(error); }
  }

  // The sole configuration writer. Modal confirmation consumes the already
  // serialized request, including its SHA, without rereading form or network.
  async function publish() {
    if (!pending || pending.sending || pending.plans.some(plan => plan.errors.length ||
        plan.conflicts.some(entry => !plan.job.decisions.has(entry.path)))) return;
    pending.sending = true;
    if (review.open) review.close();
    const { plans, sections, restore } = pending;
    let written = false;
    try {
      for (const { job, value, body, changes, conflicts, originalKey: rowKey } of plans) {
        // Commit the user's resolutions locally at confirmation. A second
        // writer may still invalidate the SHA before GitHub accepts the PUT.
        if (conflicts.length && !restore) {
          if (job.audio) {
            catalog.base = job.remote;
            catalog.items = structuredClone(value);
            element("catalog-audio-list").replaceChildren();
            catalog.items.forEach((item, i) => {
              originalKeys.set(item, rowKey(value[i]));
              appendAudioRow(item);
            });
          } else {
            const refreshed = AdminMerge.refresh(state.config, collectConfig(), job.remote, job.sections, value);
            state.config = refreshed.base;
            state.draft = refreshed.form;
            if (job.file && value.splash?.videoUrl !== job.videoPath) setValue("splash-file", "");
            renderConfig();
          }
        }
        let sha = job.sha;
        if (changes.length) {
          if (job.file && value.splash?.videoUrl === job.videoPath) {
            await uploadContentsFile(job.videoPath, job.file, "splash-status", splashLimit, true);
            setValue("splash-file", "");
            setValue("splash-url", job.videoPath);
            write(state.draft, "splash.videoUrl", job.videoPath);
          }
          const result = await request(contentsUrl(state.settings, job.path), {
            method: "PUT", headers: { "Content-Type": "application/json" }, body,
          });
          sha = publishedSha(result);
          written = true;
        }
        if (job.audio) renderCatalog(value, sha);
        else {
          const refreshed = AdminMerge.refresh(state.config, collectConfig(), value, job.sections, value, restore);
          state.config = refreshed.base;
          state.draft = refreshed.form;
          if (job.sections.includes("daily")) removedDaily = false;
          if (job.sections.includes("splash")) setValue("splash-file", "");
          renderConfig();
        }
      }
      showToast(written ? "تم النشر بنجاح." : "لا توجد تغييرات للنشر.");
      finish();
    } catch (error) {
      if (error.stale) {
        // A stale conditional write can only lead to a new review, never a retry.
        await prepare(sections, true, restore, true);
      } else fail(written ? Error("نُشر جزء من التغييرات. " + error.message) : error);
    }
  }

  element("confirm-publish").addEventListener("click", publish);
  element("cancel-publish").addEventListener("click", finish);
  review.addEventListener("cancel", event => { event.preventDefault(); finish(); });

  const backup = element("backup-text");
  const backupError = error => setStatus("backup-status", error.message, "error");
  backup.addEventListener("paste", event => {
    if (!event.clipboardData) return;
    const text = backup.value.slice(0, backup.selectionStart) +
      event.clipboardData.getData("text/plain") + backup.value.slice(backup.selectionEnd);
    if (new TextEncoder().encode(text).length > AdminSchema.limit) {
      event.preventDefault();
      backupError(Error("الحد الأقصى للنسخة 1 MB."));
    }
  });
  function checkedBackup(text) {
    const value = AdminSchema.parse(text);
    if (text.includes(state.settings.token)) throw Error("تعذّر تصدير نسخة تحتوي على المفتاح.");
    return value;
  }
  if (window.showSaveFilePicker) {
    element("backup-save").hidden = false;
    element("backup-save").addEventListener("click", async () => {
      try {
        const text = backup.value;
        checkedBackup(text);
        const handle = await window.showSaveFilePicker({ suggestedName: "admin-backup.json" });
        const file = await handle.createWritable();
        await file.write(text);
        await file.close();
        setStatus("backup-status", "اكتملت كتابة ملف النسخة.");
      } catch (error) {
        if (error.name !== "AbortError") backupError(error);
      }
    });
  }
  element("backup-export").addEventListener("click", async () => {
    setEditorBusy(true);
    element("toast").hidden = true;
    try {
      const { value } = await getConfig();
      const text = AdminSchema.backup(value);
      checkedBackup(text);
      backup.value = text;
      setStatus("backup-status", "النص جاهز للنسخ اليدوي.");
    } catch (error) { backupError(error); }
    finally { setEditorBusy(false); }
  });
  element("backup-copy").addEventListener("click", async () => {
    try {
      if (backup.value.includes(state.settings.token)) return backupError(Error("لا يمكن نسخ المفتاح."));
      await navigator.clipboard.writeText(backup.value);
      setStatus("backup-status", "نُسخ النص إلى الحافظة.");
    } catch {
      backup.select();
      setStatus("backup-status", "انسخ النص المحدّد يدويًا.");
    }
  });
  element("backup-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    setEditorBusy(true);
    try {
      if (file.size > AdminSchema.limit) throw Error("الحد الأقصى للنسخة 1 MB.");
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      checkedBackup(text);
      backup.value = text;
      setStatus("backup-status", "راجع النص ثم اختر معاينة الاستعادة.");
    } catch (error) { backupError(error); }
    finally { setEditorBusy(false); }
  });
  element("restore").addEventListener("click", () => {
    try {
      const data = checkedBackup(backup.value);
      const sections = AdminSchema.restorable.filter(f => Object.hasOwn(data, f.path.split(".")[0])).map(f => f.section);
      if (!sections.length) throw Error("لا توجد أقسام قابلة للاستعادة.");
      setStatus("backup-status", "");
      prepare(sections, true, data);
    } catch (error) { backupError(error); }
  });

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

  async function uploadContentsFile(path, file, statusId, maximumBytes, usePath = false) {
    if (path === CONFIG_PATH) throw Error("استخدم حفظ الإعدادات.");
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
    const url = usePath && result?.content?.path === path ? path : result?.content?.download_url;
    if (!(usePath && url === path) && !httpsUrl(url)) throw new Error("تم الرفع لكن GitHub لم يُرجع رابط تنزيل صالحاً.");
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
    const { value: manifest, sha } = await readVersionedJson(url);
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
        sha,
        branch: state.settings.branch,
      }),
    });
    return result.commit?.html_url;
  }

  async function uploadNewBook() {
    const button = element("upload-book-button");
    const file = element("book-json-file").files[0];
    const title = element("book-title").value;
    const status = element("book-upload-status");
    if (!file || !title.trim()) {
      setStatus("book-upload-status", "اختر ملف JSON وأدخل عنوان الكتاب.", "error");
      return;
    }
    const cover = element("book-cover-url").value;
    if (cover && !httpsUrl(cover)) return setStatus("book-upload-status", "أدخل رابط غلاف https:// صالحًا.", "error");
    if (!/\.json$/i.test(file.name)) {
      setStatus("book-upload-status", "الملف يجب أن يكون بصيغة .json فقط.", "error");
      return;
    }
    if (file.size > MAX_BOOK_BYTES) {
      setStatus("book-upload-status", "حجم الكتاب يتجاوز الحد الأقصى البالغ 20 MB.", "error");
      return;
    }
    setEditorBusy(true);
    setLoading([button], true);
    status.classList.remove("is-error", "is-success");
    try {
      const bookText = await file.text();
      let bookData;
      try {
        bookData = AdminSchema.checkKeys(JSON.parse(bookText));
      } catch {
        throw new Error("ملف الكتاب لا يحتوي على JSON صالح.");
      }
      if (!Array.isArray(bookData?.pages) || !bookData.pages.length || bookData.pages.some(page =>
        !page || typeof page.content !== "string" || !/^[0-9٠-٩۰-۹]+$/.test(String(page.page_number ?? "").trim()))) {
        throw new Error("يلزم أن يحتوي الكتاب على صفحات مرقّمة مع نص لكل صفحة.");
      }
      const safeName = `${safeSlug(title)}-${Date.now()}`;
      const path = `data/books/${safeName}.json`;
      setStatus("book-upload-status", "جارٍ رفع الكتاب…");
      await uploadContentsFile(path, file, null, MAX_BOOK_BYTES, true);
      setStatus("book-upload-status", "جارٍ إضافة الكتاب إلى الفهرس…");
      const entry = {
        title,
        author: element("book-author").value,
        category: element("book-category").value,
        cover,
        file: `./${path}`,
        json_url: `./${path}`,
        total_pages: bookData.pages.length,
        toc: Array.isArray(bookData.toc) ? bookData.toc : [],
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
      setEditorBusy(false);
    }
  }

  function addTitleToList(inputId, key, hostId) {
    const input = element(inputId);
    const title = input.value;
    if (!title.trim()) return;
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
    if (!await mayDiscard()) return;
    setEditorBusy(true);
    try {
      await fetchConfig();
      showToast("تم تحديث الإعدادات من GitHub.");
    } catch (error) {
      showToast(error.message, true);
    } finally {
      setEditorBusy(false);
    }
  });
  element("stats-refresh").addEventListener("click", () => loadLiveStats(element("analytics-firebase-db-url").value.trim()));
  const tabSections = () => [...form.querySelectorAll(".tab-panel.active [data-section]")].map(card => card.dataset.section);
  publishButtons.forEach(button => button.addEventListener("click", () => prepare(tabSections())));
  element("preview-changes").addEventListener("click", () => prepare(tabSections(), true));
  element("logout-button").addEventListener("click", logout);
  element("locked-logout").addEventListener("click", logout);
  element("new-announcement").addEventListener("click", () => {
    if (!state.config) return;
    const id = `ann-${Date.now()}`;
    write(state.draft, "announcement.id", id);
    element("announcement-id").textContent = id;
    showToast("تم إنشاء معرّف جديد؛ سيظهر الإعلان للجميع بعد النشر.");
  });
  element("add-daily-hadith").addEventListener("click", () => {
    state.editors.dailyHadiths.push({ text: "", source: "" });
    renderDailyHadiths();
  });
  element("save-cover-override").addEventListener("click", () => {
    const title = element("cover-title").value;
    const url = element("cover-url").value;
    const displayTitle = element("book-title-override").value;
    if (AdminSchema.unsafe(title) || !title.trim()) return showToast("عنوان الكتاب غير صالح.", true);
    if (url && !httpsUrl(url)) return showToast("رابط الغلاف غير صالح. استخدم https://", true);
    if (!title || (!url && !displayTitle)) {
      showToast("أدخل عنوان الكتاب ورابط الغلاف أو اسماً جديداً.", true);
      return;
    }
    if (url) setBookOverride(state.editors.covers, title, url);
    if (displayTitle) setBookOverride(state.editors.titles, title, displayTitle);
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
  element("cover-file").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    setEditorBusy(true);
    try {
      const url = await uploadImage(file, "assets/covers", element("cover-title").value.trim() || file.name, "cover-upload-status");
      setValue("cover-url", url);
      showToast("تم رفع الغلاف؛ احفظه في القائمة قبل النشر.");
    } catch (error) {
      setStatus("cover-upload-status", error.message, "error");
    } finally {
      setEditorBusy(false);
      updateDirty();
    }
  });
  element("upload-book-button").addEventListener("click", uploadNewBook);
  initialize();
})();
