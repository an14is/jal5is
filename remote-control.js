(function () {
    "use strict";

    var CONFIG_URL = "./remote-config.json";
    var CONFIG_CACHE_KEY = "jal5is_remote_config_cache";
    var ANNOUNCEMENT_DISMISSED_KEY = "jal5is_remote_announcement_dismissed";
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

    function safeUrl(value) {
        if (typeof value !== "string" || !value.trim()) return "";
        try {
            var url = new URL(value.trim(), window.location.href);
            return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
        } catch (error) {
            return "";
        }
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
        var channel = config.channel;
        var url = channel && safeUrl(channel.url);
        if (!url) return;
        var link = document.querySelector("#homeView .telegram-pill-link");
        if (!link) return;
        link.href = url;
        if (channel.label) {
            var icon = link.querySelector("i");
            link.textContent = channel.label + " ";
            if (icon) link.appendChild(icon);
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
        renderMaintenance(config);
        renderAnnouncement(config);
        applyPinnedHadith(config);
        applyChannel(config);
        if (config.features && config.features.studioEnabled === false) {
            document.documentElement.classList.add("remote-studio-disabled");
        } else {
            document.documentElement.classList.remove("remote-studio-disabled");
        }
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
        if (config) applyConfig(config);
    }

    remoteState.ready = loadConfig();
}());
