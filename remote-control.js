(function () {
    "use strict";

    var CONFIG_URL = "./remote-config.json";
    var CONFIG_CACHE_KEY = "jal5is_remote_config_cache";
    var ANNOUNCEMENT_DISMISSED_KEY = "jal5is_remote_announcement_dismissed";
    var ANONYMOUS_UID_KEY = "jal5is_anon_uid";
    var APK_DEVICE_KEY = "jal5is_is_apk";
    var INSTALL_PINGED_KEY = "jal5is_install_pinged";
    var DAILY_PING_PREFIX = "jal5is_daily_pinged_";
    var remoteState = window.Jal5isRemoteConfig = {
        config: null,
        source: "default",
        ready: null
    };

    function parseConfig(value) {
        if (!value || typeof value !== "object" || Array.isArray(value)) return null;
        return value;
    }

    function readCachedConfig() {
        try {
            return parseConfig(JSON.parse(window.localStorage.getItem(CONFIG_CACHE_KEY)));
        } catch (error) {
            return null;
        }
    }

    function safeStorageGet(key) {
        try {
            return window.localStorage.getItem(key);
        } catch (error) {
            return null;
        }
    }

    function safeStorageSet(key, value) {
        try {
            window.localStorage.setItem(key, value);
        } catch (error) {
            // Remote controls remain usable when browser storage is unavailable.
        }
    }

    function safeStorageRemove(key) {
        try {
            window.localStorage.removeItem(key);
        } catch (error) {
            // Remote controls remain usable when browser storage is unavailable.
        }
    }

    function safeUrl(value) {
        if (typeof value !== "string" || !value.trim()) return "";
        try {
            var url = new URL(value.trim(), window.location.href);
            return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
        } catch (error) {
            return "";
        }
    }

    function isAndroidWebView() {
        return /Android/i.test(window.navigator.userAgent || "")
            && (/; wv\)/i.test(window.navigator.userAgent || "")
                || /Version\/[\d.]+ Chrome\/[\d.]+ Mobile/i.test(window.navigator.userAgent || ""));
    }

    function getAppChannel() {
        return new URLSearchParams(window.location.search).has("appVersion")
            || window.JAL5IS_APP_VERSION || isAndroidWebView() ? "android_apk" : "web";
    }

    function getFirebaseChannel() {
        if (new URLSearchParams(window.location.search).has("appVersion")) {
            safeStorageSet(APK_DEVICE_KEY, "1");
        }
        return safeStorageGet(APK_DEVICE_KEY) === "1" ? "apk" : "web";
    }

    function calendarDate(date) {
        return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0")
            + "-" + String(date.getDate()).padStart(2, "0");
    }

    function getAnonymousUid() {
        var existing = safeStorageGet(ANONYMOUS_UID_KEY);
        if (existing && /^u_[a-f0-9]+$/i.test(existing)) return existing;

        var bytes = new Uint8Array(16);
        if (window.crypto && typeof window.crypto.getRandomValues === "function") {
            window.crypto.getRandomValues(bytes);
        } else {
            for (var index = 0; index < bytes.length; index += 1) {
                bytes[index] = Math.floor(Math.random() * 256);
            }
        }
        var uid = "u_" + Array.from(bytes, function (byte) {
            return byte.toString(16).padStart(2, "0");
        }).join("");
        safeStorageSet(ANONYMOUS_UID_KEY, uid);
        return uid;
    }

    function validFirebaseDbUrl(value) {
        if (typeof value !== "string" || !value.trim()) return "";
        try {
            var url = new URL(value.trim());
            if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return "";
            return url.href.replace(/\/+$/, "");
        } catch (error) {
            return "";
        }
    }

    function sendAnalytics(config) {
        var analytics = config.analytics || {};
        var channel = getFirebaseChannel();
        var measurementId = typeof analytics.gaMeasurementId === "string"
            ? analytics.gaMeasurementId.trim() : "";
        if (/^G-[A-Z0-9]+$/i.test(measurementId)) {
            window.dataLayer = window.dataLayer || [];
            window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
            if (!document.getElementById("jal5is-gtag")) {
                var script = document.createElement("script");
                script.id = "jal5is-gtag";
                script.async = true;
                script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
                document.head.appendChild(script);
            }
            window.gtag("js", new Date());
            window.gtag("config", measurementId, { send_page_view: false });
            window.gtag("event", "page_view", {
                page_location: window.location.origin + window.location.pathname,
                page_title: document.title,
                app_channel: getAppChannel()
            });
        }

        var dbUrl = validFirebaseDbUrl(analytics.firebaseDbUrl);
        if (!dbUrl || typeof window.fetch !== "function") return;
        var uid = getAnonymousUid();
        var today = calendarDate(new Date());
        function put(path, body, key) {
            if (safeStorageGet(key)) return;
            safeStorageSet(key, "1");
            try {
                window.fetch(dbUrl + "/" + path + ".json", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(body),
                    keepalive: true
                }).then(function (response) {
                    if (!response.ok) safeStorageRemove(key);
                }).catch(function () {
                    safeStorageRemove(key);
                });
            } catch (error) {
                safeStorageRemove(key);
            }
        }
        put("installs/" + encodeURIComponent(uid), { ch: channel, ts: Date.now() }, INSTALL_PINGED_KEY);
        put("daily/" + today + "/" + encodeURIComponent(uid), { ch: channel }, DAILY_PING_PREFIX + today);
    }

    function makeElement(tag, className, text) {
        var element = document.createElement(tag);
        if (className) element.className = className;
        if (text) element.textContent = text;
        return element;
    }

    function getHomeView() {
        return document.getElementById("homeView");
    }

    function renderMaintenance(config) {
        if (!config.maintenance || config.maintenance.enabled !== true
            || new URLSearchParams(window.location.search).get("adminBypass") === "1") return;

        var overlay = makeElement("section", "remote-maintenance");
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-labelledby", "remoteMaintenanceTitle");
        var content = makeElement("div", "remote-maintenance-card");
        var ornament = makeElement("span", "remote-maintenance-ornament", "✦");
        ornament.setAttribute("aria-hidden", "true");
        var title = makeElement("h1", "", config.maintenance.title || "تحديثات جارية");
        title.id = "remoteMaintenanceTitle";
        var message = makeElement("p", "", config.maintenance.message || "");
        content.append(ornament, title, message);
        overlay.appendChild(content);
        document.body.appendChild(overlay);
    }

    function renderAnnouncement(config) {
        var announcement = config.announcement;
        if (!announcement || announcement.enabled !== true
            || typeof announcement.text !== "string" || !announcement.text.trim()
            || safeStorageGet(ANNOUNCEMENT_DISMISSED_KEY) === String(announcement.id || "")) return;

        var home = getHomeView();
        if (!home) return;
        var style = ["gold", "emerald", "alert"].indexOf(announcement.style) >= 0
            ? announcement.style : "gold";
        var banner = makeElement("aside", "remote-announcement remote-announcement-" + style);
        banner.setAttribute("aria-label", "إعلان");
        var copy = makeElement("div", "remote-announcement-copy");
        if (announcement.title) copy.appendChild(makeElement("strong", "remote-announcement-title", announcement.title));
        copy.appendChild(makeElement("p", "", announcement.text));
        banner.appendChild(copy);

        var actionUrl = safeUrl(announcement.buttonUrl);
        if (announcement.buttonText && actionUrl) {
            var action = makeElement("a", "remote-control-action", announcement.buttonText);
            action.href = actionUrl;
            action.target = "_blank";
            action.rel = "noopener noreferrer";
            banner.appendChild(action);
        }

        if (announcement.dismissible === true) {
            var close = makeElement("button", "remote-announcement-close", "×");
            close.type = "button";
            close.setAttribute("aria-label", "إغلاق الإعلان");
            close.addEventListener("click", function () {
                safeStorageSet(ANNOUNCEMENT_DISMISSED_KEY, String(announcement.id || ""));
                banner.remove();
            });
            banner.appendChild(close);
        }
        home.insertBefore(banner, home.firstChild);
    }

    function applyPinnedHadith(config) {
        var pinned = config.pinnedHadith;
        if (!pinned || pinned.enabled !== true || typeof pinned.text !== "string" || !pinned.text.trim()) return;
        var text = document.getElementById("dailyHadithText");
        var source = document.getElementById("dailyHadithSource");
        if (!text || !source) return;

        if (text.textContent !== pinned.text) text.textContent = pinned.text;
        var sourceIcon = source.querySelector("i");
        var sourceLabel = pinned.source ? " المصدر: " + pinned.source : " المصدر: ";
        if (!sourceIcon || source.textContent !== sourceLabel) {
            source.replaceChildren();
            if (sourceIcon) source.appendChild(sourceIcon);
            source.appendChild(document.createTextNode(sourceLabel));
        }

        var cardTop = text.closest(".daily-hadith-card");
        var heading = cardTop && cardTop.querySelector(".daily-hadith-top");
        if (heading && !heading.querySelector(".remote-pinned-badge")) {
            heading.appendChild(makeElement("span", "remote-pinned-badge", "مُثبّت"));
        }
    }

    function applyChannel(config) {
        var branding = config.branding && typeof config.branding === "object" ? config.branding : {};
        var channel = config.channel && typeof config.channel === "object" ? config.channel : {};
        var url = safeUrl(branding.channelUrl || channel.url);
        var label = branding.channelName || channel.label;
        var link = document.querySelector("#homeView .telegram-pill-link");
        if (!link) return;
        if (url) link.href = url;
        if (label) {
            var icon = link.querySelector("i");
            link.textContent = label + " ";
            if (icon) link.appendChild(icon);
        }
    }

    function applyBranding(config) {
        var branding = config.branding;
        if (!branding || typeof branding !== "object") return;
        var title = document.querySelector("#homeView .main-title");
        var subtitle = document.querySelector("#homeView .header-brand-wrap .tag-gold");
        if (title && typeof branding.headerTitle === "string" && branding.headerTitle.trim()) {
            title.textContent = branding.headerTitle.trim();
            document.title = branding.headerTitle.trim();
        }
        if (subtitle && typeof branding.headerSubtitle === "string" && branding.headerSubtitle.trim()) {
            subtitle.textContent = branding.headerSubtitle.trim();
        }
    }

    function compareVersions(left, right) {
        function parse(version) {
            var match = String(version).trim().replace(/^v/i, "")
                .match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/);
            if (!match) return null;
            return { numbers: [Number(match[1]), Number(match[2]), Number(match[3])], prerelease: match[4] || "" };
        }
        var a = parse(left);
        var b = parse(right);
        if (!a || !b) return null;
        for (var index = 0; index < 3; index += 1) {
            if (a.numbers[index] !== b.numbers[index]) return a.numbers[index] < b.numbers[index] ? -1 : 1;
        }
        if (a.prerelease === b.prerelease) return 0;
        if (!a.prerelease) return 1;
        if (!b.prerelease) return -1;

        var aParts = a.prerelease.split(".");
        var bParts = b.prerelease.split(".");
        for (var part = 0; part < Math.max(aParts.length, bParts.length); part += 1) {
            if (aParts[part] === undefined) return -1;
            if (bParts[part] === undefined) return 1;
            if (aParts[part] === bParts[part]) continue;
            var aNumeric = /^\d+$/.test(aParts[part]);
            var bNumeric = /^\d+$/.test(bParts[part]);
            if (aNumeric && bNumeric) return Number(aParts[part]) < Number(bParts[part]) ? -1 : 1;
            if (aNumeric !== bNumeric) return aNumeric ? -1 : 1;
            return aParts[part] < bParts[part] ? -1 : 1;
        }
        return 0;
    }

    function renderUpdatePrompt(config) {
        var currentVersion = window.JAL5IS_APP_VERSION;
        if (!currentVersion) currentVersion = new URLSearchParams(window.location.search).get("appVersion");
        var updateUrl = safeUrl(config.updateUrl);
        if (!currentVersion || !config.minAppVersion || !updateUrl
            || compareVersions(currentVersion, config.minAppVersion) >= 0) return;
        var home = getHomeView();
        if (!home) return;

        var prompt = makeElement("aside", "remote-update-prompt");
        prompt.setAttribute("aria-label", "تحديث جديد متوفر");
        prompt.appendChild(makeElement("span", "", "تحديث جديد متوفر"));
        var action = makeElement("a", "remote-control-action", "تحديث التطبيق");
        action.href = updateUrl;
        action.target = "_blank";
        action.rel = "noopener noreferrer";
        prompt.appendChild(action);
        home.insertBefore(prompt, home.firstChild);
    }

    function applyConfig(config) {
        remoteState.config = config;
        whenReaderIdle(() => sendAnalytics(config));
        renderMaintenance(config);
        renderAnnouncement(config);
        applyBranding(config);
        applyPinnedHadith(config);
        applyChannel(config);
        if (typeof window.applyRemoteDailyHadiths === "function") {
            window.applyRemoteDailyHadiths(config.dailyHadiths);
        }
        if (typeof window.applyRemoteBookControls === "function") {
            window.applyRemoteBookControls(config);
        }
        var timerTitle = document.querySelector("#timerView .main-title");
        if (timerTitle && typeof config.studyTimer?.title === "string" && config.studyTimer.title.trim()) {
            timerTitle.textContent = config.studyTimer.title.trim();
        }
        var timerNavButton = document.getElementById("navTimerBtn");
        if (timerNavButton) timerNavButton.hidden = !!(
            config.studyTimer && config.studyTimer.enabled === false
            || config.features && config.features.timerEnabled === false
        );
        if (config.features && config.features.studioEnabled === false) {
            document.documentElement.classList.add("remote-studio-disabled");
        } else {
            document.documentElement.classList.remove("remote-studio-disabled");
        }
        document.documentElement.classList.toggle("remote-offline-disabled", !!(config.features && config.features.offlineSave === false));
        renderUpdatePrompt(config);

        if (config.pinnedHadith && config.pinnedHadith.enabled === true) {
            var hadithCard = document.querySelector(".daily-hadith-card");
            var observer = new MutationObserver(function () {
                applyPinnedHadith(config);
            });
            if (hadithCard) observer.observe(hadithCard, { childList: true, subtree: true, characterData: true });
        }
    }

    async function loadConfig() {
        var config = null;
        try {
            var response = await window.fetch(CONFIG_URL + "?ts=" + Date.now(), { cache: "no-store" });
            if (response.ok) config = parseConfig(await response.json());
        } catch (error) {
            config = null;
        }

        if (config) {
            remoteState.source = "remote";
            safeStorageSet(CONFIG_CACHE_KEY, JSON.stringify(config));
        } else {
            config = readCachedConfig();
            remoteState.source = config ? "cache" : "default";
        }
        window.showReaderSplash?.(config?.splash);
        if (config) applyConfig(config);
    }

    // Reuse only the book settings while the live configuration loads independently.
    var cached = readCachedConfig();
    if (cached) window.applyRemoteBookControls?.(cached);
    remoteState.ready = loadConfig();
}());
