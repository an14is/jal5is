"use strict";

(() => {
  const API_ROOT = "https://api.github.com";
  const CONFIG_PATH = "remote-config.json";
  const STORAGE_KEY = "atirah-admin-settings-v1";
  const element = (id) => document.getElementById(id);
  const state = { settings: null, config: null, sha: null, toastTimer: null, newAnnouncementId: null };

  const screens = {
    login: element("login-screen"),
    lock: element("lock-screen"),
    dashboard: element("dashboard"),
    bottom: element("bottom-publish"),
  };

  function setScreen(name) {
    screens.login.hidden = name !== "login";
    screens.lock.hidden = name !== "lock";
    screens.dashboard.hidden = name !== "dashboard";
    screens.bottom.hidden = name !== "dashboard";
  }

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
    if (parts.length !== 2 || parts.some((part) => !part.trim())) {
      throw new Error("أدخل المستودع بالصيغة owner/repository.");
    }
    return parts.map((part) => encodeURIComponent(part.trim()));
  }

  function fileUrl(settings) {
    const [owner, repo] = repositoryParts(settings.repository);
    return `${API_ROOT}/repos/${owner}/${repo}/contents/${CONFIG_PATH}?ref=${encodeURIComponent(settings.branch)}`;
  }

  function decodeBase64Utf8(value) {
    const binary = atob(value.replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }

  function encodeUtf8Base64(value) {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    const chunkSize = 0x8000;
    for (let offset = 0; offset < bytes.length; offset += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
    }
    return btoa(binary);
  }

  function apiError(response, payload) {
    if (response.status === 401) return "المفتاح غير صالح أو منتهي الصلاحية. تحقق منه ثم أعد الاتصال.";
    if (response.status === 403) return "رفض GitHub الطلب. تأكد من صلاحية Contents: Read and write وأن المفتاح غير مقيّد.";
    if (response.status === 404) return "لم يُعثر على المستودع أو remote-config.json في الفرع المحدد. تحقق من الاسم والفرع وصلاحية المفتاح.";
    if (response.status === 409 || response.status === 422) return "تعذّر تحديث الملف بسبب تعارض في SHA. أُعيد تحميل النسخة الأحدث؛ حاول النشر مرة أخرى.";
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
    const payload = await request(fileUrl(state.settings));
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
    if (shouldRender) renderConfig(config);
  }

  function setValue(id, value) {
    const field = element(id);
    field.value = value == null ? "" : String(value);
  }

  function firstObject(parent, names, fallbackName) {
    for (const name of names) {
      if (parent[name] && typeof parent[name] === "object" && !Array.isArray(parent[name])) {
        return [name, parent[name]];
      }
    }
    return [fallbackName, {}];
  }

  function firstKey(object, names, fallbackName) {
    return names.find((name) => Object.hasOwn(object, name)) || fallbackName;
  }

  function renderConfig(config) {
    const announcement = config.announcement || {};
    const [hadithKey, hadith] = firstObject(config, ["pinnedHadith", "dailyHadith", "hadithOfTheDay", "hadith"], "pinnedHadith");
    const maintenance = config.maintenance || {};
    const channel = config.channel && typeof config.channel === "object" ? config.channel : null;

    state.keys = {
      hadith: hadithKey,
      hadithText: firstKey(hadith, ["text", "hadith", "content"], "text"),
      hadithSource: firstKey(hadith, ["source", "reference"], "source"),
      announcementButtonText: firstKey(announcement, ["buttonText", "buttonLabel"], "buttonText"),
      announcementButtonUrl: firstKey(announcement, ["buttonUrl", "buttonURL"], "buttonUrl"),
      channelNested: Boolean(channel),
      channelLabel: channel ? firstKey(channel, ["label", "title", "name"], "label") : firstKey(config, ["channelLabel", "channelTitle"], "channelLabel"),
      channelUrl: channel ? firstKey(channel, ["url", "href"], "url") : firstKey(config, ["channelUrl", "channelURL"], "channelUrl"),
    };

    element("announcement-enabled").checked = Boolean(announcement.enabled);
    setValue("announcement-style", announcement.style || "gold");
    setValue("announcement-title", announcement.title);
    setValue("announcement-text", announcement.text);
    setValue("announcement-button-text", announcement[state.keys.announcementButtonText]);
    setValue("announcement-button-url", announcement[state.keys.announcementButtonUrl]);
    element("announcement-dismissible").checked = announcement.dismissible !== false;
    element("announcement-id").textContent = announcement.id || "غير محدد";

    element("hadith-enabled").checked = Boolean(hadith.enabled);
    setValue("hadith-text", hadith[state.keys.hadithText]);
    setValue("hadith-source", hadith[state.keys.hadithSource]);
    element("maintenance-enabled").checked = Boolean(maintenance.enabled);
    setValue("maintenance-title", maintenance.title);
    setValue("maintenance-message", maintenance.message);
    element("studio-enabled").checked = Boolean(config.features && config.features.studioEnabled);
    setValue("channel-label", channel ? channel[state.keys.channelLabel] : config[state.keys.channelLabel]);
    setValue("channel-url", channel ? channel[state.keys.channelUrl] : config[state.keys.channelUrl]);
    setValue("min-app-version", config.minAppVersion);
    setValue("update-url", config.updateUrl);
    const analytics = config.analytics && typeof config.analytics === "object" ? config.analytics : {};
    setValue("analytics-ga-measurement-id", analytics.gaMeasurementId);
    setValue("analytics-firebase-db-url", analytics.firebaseDbUrl);

    const badge = element("connection-badge");
    badge.classList.remove("is-offline");
    element("last-updated").textContent = `آخر مزامنة: ${new Date().toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" })}`;
    const preview = new URL("../", window.location.href);
    preview.searchParams.set("adminBypass", "1");
    element("preview-link").href = preview.href;
    loadLiveStats(analytics.firebaseDbUrl);
  }

  function collectConfig(base) {
    const config = structuredClone(base);
    config.announcement = {
      ...(config.announcement || {}),
      enabled: element("announcement-enabled").checked,
      style: element("announcement-style").value,
      title: element("announcement-title").value.trim(),
      text: element("announcement-text").value.trim(),
      [state.keys.announcementButtonText]: element("announcement-button-text").value.trim(),
      [state.keys.announcementButtonUrl]: element("announcement-button-url").value.trim(),
      dismissible: element("announcement-dismissible").checked,
      id: state.newAnnouncementId || config.announcement?.id || `ann-${Date.now()}`,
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
    config.features = { ...(config.features || {}), studioEnabled: element("studio-enabled").checked };
    if (state.keys.channelNested) {
      config.channel = {
        ...(config.channel || {}),
        [state.keys.channelLabel]: element("channel-label").value.trim(),
        [state.keys.channelUrl]: element("channel-url").value.trim(),
      };
    } else {
      config[state.keys.channelLabel] = element("channel-label").value.trim();
      config[state.keys.channelUrl] = element("channel-url").value.trim();
    }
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
      status.textContent = configuredUrl ? "رابط قاعدة البيانات غير صالح؛ يجب أن يبدأ بـ https://." : "أضف رابط Firebase في إعدادات Analytics لعرض الإحصائيات.";
      return;
    }
    status.textContent = "جارٍ تحميل الإحصائيات…";
    try {
      const today = calendarDate(new Date());
      const [installsResponse, dailyResponse] = await Promise.all([
        fetch(`${dbUrl}/installs.json?shallow=false`, { cache: "no-store" }),
        fetch(`${dbUrl}/daily/${today}.json`, { cache: "no-store" }),
      ]);
      if (!installsResponse.ok || !dailyResponse.ok) {
        throw new Error(`HTTP ${!installsResponse.ok ? installsResponse.status : dailyResponse.status}`);
      }
      const [installs, daily] = await Promise.all([installsResponse.json(), dailyResponse.json()]);
      const installEntries = installs && typeof installs === "object" && !Array.isArray(installs) ? Object.values(installs) : [];
      element("stats-apk-installs").textContent = installEntries.filter((entry) => entry && entry.ch === "apk").length.toLocaleString("ar");
      element("stats-total-installs").textContent = installEntries.length.toLocaleString("ar");
      element("stats-daily-active").textContent = countEntries(daily).toLocaleString("ar");
      grid.hidden = false;
      status.textContent = `آخر تحديث: ${new Date().toLocaleTimeString("ar", { hour: "2-digit", minute: "2-digit" })}`;
    } catch {
      grid.hidden = true;
      status.textContent = "تعذّر تحميل الإحصائيات. تحقق من رابط Firebase وإعدادات الوصول ثم أعد المحاولة.";
    }
  }

  function showError(target, message) {
    const error = element(target);
    error.textContent = message;
    error.hidden = false;
  }

  function setLoading(buttons, loading) {
    for (const button of buttons) {
      button.disabled = loading;
      button.classList.toggle("is-loading", loading);
    }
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
      return true;
    } catch (error) {
      element("connection-badge").classList.add("is-offline");
      throw error;
    }
  }

  function logout() {
    clearSettings();
    element("login-form").reset();
    element("repository").value = "jalisalkulayni-maker/jal5is";
    element("branch").value = "main";
    element("login-error").hidden = true;
    element("unlock-pin").value = "";
    setScreen("login");
  }

  function hexDigest(bytes) {
    return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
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

  element("login-form").addEventListener("submit", async (event) => {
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
    } catch (error) {
      state.settings = null;
      showError("login-error", error.message);
    } finally {
      setLoading([button], false);
    }
  });

  element("unlock-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector("button[type=submit]");
    element("unlock-error").hidden = true;
    setLoading([button], true);
    try {
      if (await hashPin(element("unlock-pin").value) !== state.settings.pinHash) {
        throw new Error("الرمز غير صحيح.");
      }
      element("unlock-pin").value = "";
      await connect(state.settings);
    } catch (error) {
      showError("unlock-error", error.message);
    } finally {
      setLoading([button], false);
    }
  });

  async function publish() {
    if (!state.settings || !state.sha || !state.config) return;
    const buttons = [element("publish-top"), element("publish-bottom")];
    setLoading(buttons, true);
    try {
      let base = state.config;
      let attempt = 0;
      while (attempt < 2) {
        const nextConfig = collectConfig(base);
        try {
          const result = await request(fileUrl(state.settings), {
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
          const timestamp = new Date().toLocaleString("ar", { dateStyle: "medium", timeStyle: "short" });
          showToast(`تم نشر الإعدادات بنجاح — ${timestamp}`, false, result.commit?.html_url);
          return;
        } catch (error) {
          if ((error.status !== 409 && error.status !== 422) || attempt > 0) throw error;
          await fetchConfig();
          base = state.config;
          attempt += 1;
        }
      }
    } catch (error) {
      if (error.status === 403) element("connection-badge").classList.add("is-offline");
      showToast(error.message, true);
    } finally {
      setLoading(buttons, false);
    }
  }

  element("refresh-button").addEventListener("click", async () => {
    element("refresh-button").disabled = true;
    try {
      await fetchConfig();
      showToast("تم تحديث الإعدادات من GitHub.");
    } catch (error) {
      showToast(error.message, true);
    } finally {
      element("refresh-button").disabled = false;
    }
  });

  element("stats-refresh").addEventListener("click", () => {
    loadLiveStats(element("analytics-firebase-db-url").value.trim());
  });

  element("publish-top").addEventListener("click", publish);
  element("publish-bottom").addEventListener("click", publish);
  element("logout-button").addEventListener("click", logout);
  element("locked-logout").addEventListener("click", logout);
  element("new-announcement").addEventListener("click", () => {
    const id = `ann-${Date.now()}`;
    if (!state.config) return;
    state.newAnnouncementId = id;
    element("announcement-id").textContent = id;
    showToast("تم إنشاء معرّف جديد؛ سيظهر الإعلان للجميع بعد النشر.");
  });

  initialize();
})();
