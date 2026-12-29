(function () {
    "use strict";

    const TIMER_STATE_KEY = "jal5is_study_timer_state_v1";
    const TIMER_STATS_KEY = "jal5is_study_timer_stats_v1";
    const BOOK_NAME_KEY = "jal5is_study_timer_book_v1";
    const RING_CIRCUMFERENCE = 2 * Math.PI * 126;
    const defaultHadith = "لا تزول قدما عبد يوم القيامة حتى يُسأل عن أربع: عن عمره فيما أفناه، وعن شبابه فيما أبلاه، وعن ماله من أين اكتسبه وفيما أنفقه، وعن حبّنا أهل البيت.";
    const defaultHadithSource = "الخصال للشيخ الصدوق، حديث السؤال عن أربع";
    const defaultUnavailableAudioMessage = "سيتم توفير هذا المقطع الصوتي قريباً";
    const illustrations = {
        hourglass: '<svg viewBox="0 0 100 120" class="timer-hourglass-svg"><path class="hourglass-frame" d="M22 8h56M22 112h56M28 10c0 25 11 30 22 50-11 20-22 25-22 50m44-100c0 25-11 30-22 50 11 20 22 25 22 50"/><path class="hourglass-sand-top" d="M34 20h32c-1 12-7 18-16 28-9-10-15-16-16-28Z"/><path class="hourglass-sand-bottom" d="M34 100h32c-1-12-7-18-16-28-9 10-15 16-16 28Z"/><path class="hourglass-stream" d="M50 51v18"/></svg>',
        lantern: '<svg viewBox="0 0 100 120" class="timer-lantern-svg"><path d="M50 5v12M39 17h22l-5 12H44zM31 31h38l8 12v49l-8 13H31l-8-13V43z"/><path class="lantern-glow" d="M50 40c-12 15-13 27 0 43 13-16 12-28 0-43Z"/><path d="M28 51h44M28 78h44M39 105v8h22v-8"/></svg>',
        manuscript: '<svg viewBox="0 0 100 120" class="timer-manuscript-svg"><path d="M23 14h46a8 8 0 0 1 8 8v79H31a8 8 0 0 1-8-8z"/><path d="M31 17v76M41 37h25M41 49h25M41 61h18M41 78h25M41 88h18"/><path class="manuscript-ornament" d="m56 26 4-5 4 5-4 5z"/></svg>'
    };

    let timer = {
        status: "idle",
        duration: 1500,
        remaining: 1500,
        endsAt: 0,
        bookName: "",
        theme: "hourglass",
        customImageUrl: "",
        audios: [],
        unavailableAudioMessage: defaultUnavailableAudioMessage,
        hadithText: defaultHadith,
        hadithSource: defaultHadithSource,
        chimeEnabled: true,
        tick: null,
        audioReady: false,
        stats: { sessions: 0, minutes: 0 }
    };

    function safeRead(key, fallback) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value ?? fallback;
        } catch (error) {
            return fallback;
        }
    }

    function safeWrite(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.warn("Study timer state could not be saved:", error);
        }
    }

    function getElement(id) {
        return document.getElementById(id);
    }

    function formatTime(seconds) {
        const total = Math.max(0, Math.ceil(seconds));
        return String(Math.floor(total / 60)).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
    }

    function toArabicDigits(value) {
        return String(value).replace(/\d/g, digit => "٠١٢٣٤٥٦٧٨٩"[Number(digit)]);
    }

    function validHttpUrl(value) {
        if (typeof value !== "string" || !value.trim()) return "";
        try {
            const url = new URL(value.trim(), window.location.href);
            return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
        } catch (error) {
            return "";
        }
    }

    function stageForProgress(progress) {
        if (progress >= 1) return "١٠٠٪ — أتممت الميقات";
        if (progress >= 0.6) return "٦٠٪ — واصل حضورك";
        if (progress >= 0.25) return "٢٥٪ — بارك الله سعيك";
        return "٠٪ — بداية مباركة";
    }

    function getProgress() {
        return timer.duration > 0 ? Math.min(1, Math.max(0, (timer.duration - timer.remaining) / timer.duration)) : 0;
    }

    function getBenefitsCount() {
        const count = key => {
            const value = safeRead(key, []);
            return Array.isArray(value) ? value.length : 0;
        };
        return count("saved_notes_v2") + count("saved_quotes_v2");
    }

    function renderStats() {
        const sessions = getElement("timerSessionsStat");
        const minutes = getElement("timerMinutesStat");
        const benefits = getElement("timerBenefitsStat");
        if (sessions) sessions.textContent = toArabicDigits(timer.stats.sessions);
        if (minutes) minutes.textContent = toArabicDigits(timer.stats.minutes);
        if (benefits) benefits.textContent = toArabicDigits(getBenefitsCount());
    }

    function renderTheme() {
        const host = getElement("timerIllustration");
        if (!host) return;
        const custom = validHttpUrl(timer.customImageUrl);
        if (custom) {
            host.innerHTML = `<img class="timer-custom-image" src="${custom.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}" alt="" loading="lazy">`;
            return;
        }
        host.innerHTML = illustrations[timer.theme] || illustrations.hourglass;
    }

    function renderTimer() {
        const countdown = getElement("timerCountdown");
        const stage = getElement("timerStageLabel");
        const ring = getElement("timerRingProgress");
        const startButton = getElement("timerStartPauseBtn");
        const progress = getProgress();
        if (countdown) countdown.textContent = formatTime(timer.remaining);
        if (stage) stage.textContent = stageForProgress(progress);
        if (ring) ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));
        if (startButton) {
            const paused = timer.status === "running";
            startButton.innerHTML = `<i class="fas ${paused ? "fa-pause" : "fa-play"}"></i><span>${paused ? "إيقاف مؤقت" : timer.status === "paused" ? "استئناف" : "ابدأ"}</span>`;
            startButton.setAttribute("aria-label", paused ? "إيقاف مؤقت" : timer.status === "paused" ? "استئناف المؤقت" : "بدء المؤقت");
        }
        document.querySelectorAll(".timer-duration-pill").forEach(button => {
            button.classList.toggle("active", Number(button.dataset.minutes) * 60 === timer.duration);
        });
        renderMiniPill();
    }

    function persistTimer() {
        safeWrite(TIMER_STATE_KEY, {
            status: timer.status,
            duration: timer.duration,
            remaining: timer.remaining,
            endsAt: timer.endsAt,
            bookName: timer.bookName
        });
    }

    function getAudioElements() {
        return {
            audio: getElement("timerAudio"),
            toggle: getElement("timerAudioToggle"),
            progress: getElement("timerAudioProgress"),
            time: getElement("timerAudioTime"),
            notice: getElement("timerAudioNotice")
        };
    }

    function updateAudioState() {
        const { audio, toggle, progress, time } = getAudioElements();
        if (!audio || !toggle || !progress || !time) return;
        const ready = Number.isFinite(audio.duration) && audio.duration > 0;
        progress.disabled = !ready;
        toggle.disabled = !timer.audioReady;
        if (ready) progress.value = String((audio.currentTime / audio.duration) * 100);
        time.textContent = ready ? `${formatTime(audio.currentTime).replace(/^0/, "")} / ${formatTime(audio.duration).replace(/^0/, "")}` : "0:00";
        toggle.innerHTML = `<i class="fas ${audio.paused ? "fa-play" : "fa-pause"}"></i>`;
        toggle.setAttribute("aria-label", audio.paused ? "تشغيل الصوت" : "إيقاف الصوت مؤقتاً");
    }

    function renderAudios() {
        const select = getElement("timerAudioSelect");
        const audio = getElement("timerAudio");
        const notice = getElement("timerAudioNotice");
        if (!select || !audio) return;
        const current = select.value;
        select.replaceChildren(new Option("بدون صوت", ""));
        timer.audios.forEach((item, index) => {
            if (!item || typeof item !== "object") return;
            const details = [item.reciter, item.duration].filter(Boolean).join(" · ");
            const option = new Option(
                [String(item.title || item.name || `مقطع ${index + 1}`), details].filter(Boolean).join(" — "),
                String(index)
            );
            select.appendChild(option);
        });
        select.value = current;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        timer.audioReady = false;
        if (notice) notice.textContent = "اختر مقطعاً للاستماع أثناء المطالعة.";
        updateAudioState();
    }

    function applyStudyTimerConfig(config) {
        if (!config || typeof config !== "object") return;
        timer.theme = ["hourglass", "lantern", "manuscript", "custom"].includes(config.theme) ? config.theme : "hourglass";
        timer.customImageUrl = validHttpUrl(config.customImageUrl);
        timer.hadithText = typeof config.hadithText === "string" && config.hadithText.trim() ? config.hadithText.trim() : defaultHadith;
        timer.hadithSource = typeof config.hadithSource === "string" ? config.hadithSource.trim() : defaultHadithSource;
        timer.unavailableAudioMessage = typeof config.unavailableAudioMessage === "string" && config.unavailableAudioMessage.trim()
            ? config.unavailableAudioMessage.trim()
            : defaultUnavailableAudioMessage;
        timer.audios = Array.isArray(config.audios) ? config.audios : [];
        const title = getElement("timerView")?.querySelector(".main-title");
        if (title && typeof config.title === "string" && config.title.trim()) title.textContent = config.title.trim();
        const hadith = getElement("timerHadithText");
        const source = getElement("timerHadithSource");
        if (hadith) hadith.textContent = timer.hadithText;
        if (source) source.textContent = timer.hadithSource;
        renderTheme();
        renderAudios();
    }

    function playCompletionChime() {
        if (!timer.chimeEnabled || !window.AudioContext && !window.webkitAudioContext) return;
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            const context = new AudioContextClass();
            [660, 880].forEach((frequency, index) => {
                const oscillator = context.createOscillator();
                const gain = context.createGain();
                oscillator.frequency.value = frequency;
                oscillator.type = "sine";
                gain.gain.setValueAtTime(0.0001, context.currentTime + index * 0.2);
                gain.gain.exponentialRampToValueAtTime(0.16, context.currentTime + index * 0.2 + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + index * 0.2 + 0.35);
                oscillator.connect(gain);
                gain.connect(context.destination);
                oscillator.start(context.currentTime + index * 0.2);
                oscillator.stop(context.currentTime + index * 0.2 + 0.36);
            });
            window.setTimeout(() => context.close(), 900);
        } catch (error) {
            console.warn("Study timer chime could not play:", error);
        }
    }

    function completeTimer() {
        window.clearInterval(timer.tick);
        timer.tick = null;
        timer.remaining = 0;
        timer.endsAt = 0;
        timer.status = "complete";
        timer.stats.sessions += 1;
        timer.stats.minutes += Math.round(timer.duration / 60);
        safeWrite(TIMER_STATS_KEY, timer.stats);
        persistTimer();
        renderTimer();
        renderStats();
        playCompletionChime();
        window.dispatchEvent(new CustomEvent("jal5is:study-timer-complete"));
    }

    function updateClock() {
        if (timer.status !== "running") return;
        timer.remaining = Math.max(0, (timer.endsAt - Date.now()) / 1000);
        if (timer.remaining <= 0) {
            completeTimer();
            return;
        }
        renderTimer();
        persistTimer();
    }

    function startTimer() {
        if (timer.status === "running") {
            timer.remaining = Math.max(0, (timer.endsAt - Date.now()) / 1000);
            timer.status = "paused";
            timer.endsAt = 0;
            window.clearInterval(timer.tick);
            timer.tick = null;
        } else {
            if (timer.status === "idle" || timer.status === "complete") timer.remaining = timer.duration;
            timer.status = "running";
            timer.endsAt = Date.now() + timer.remaining * 1000;
            timer.tick = window.setInterval(updateClock, 500);
            updateClock();
        }
        persistTimer();
        renderTimer();
    }

    function resetTimer() {
        window.clearInterval(timer.tick);
        timer.tick = null;
        timer.status = "idle";
        timer.remaining = timer.duration;
        timer.endsAt = 0;
        persistTimer();
        renderTimer();
    }

    function setDuration(minutes) {
        const value = Math.max(1, Math.min(180, Math.floor(Number(minutes))));
        if (!Number.isFinite(value)) return;
        window.clearInterval(timer.tick);
        timer.tick = null;
        timer.status = "idle";
        timer.duration = value * 60;
        timer.remaining = timer.duration;
        timer.endsAt = 0;
        persistTimer();
        renderTimer();
    }

    function renderMiniPill() {
        let pill = getElement("timerMiniPill");
        const onTimerView = getElement("timerView")?.classList.contains("active");
        if (!pill) {
            pill = document.createElement("div");
            pill.id = "timerMiniPill";
            pill.className = "timer-mini-pill";
            pill.innerHTML = '<button type="button" class="timer-mini-return" aria-label="العودة إلى ميقات المطالعة"><i class="fas fa-hourglass-half"></i><span class="timer-mini-time"></span></button><button type="button" class="timer-mini-toggle" aria-label="إيقاف مؤقت"><i class="fas fa-pause"></i></button>';
            document.body.appendChild(pill);
            pill.querySelector(".timer-mini-return").addEventListener("click", openStudyTimer);
            pill.querySelector(".timer-mini-toggle").addEventListener("click", event => {
                event.stopPropagation();
                startTimer();
            });
        }
        pill.hidden = onTimerView || !["running", "paused"].includes(timer.status);
        const time = pill.querySelector(".timer-mini-time");
        if (time) time.textContent = formatTime(timer.remaining);
        const toggle = pill.querySelector(".timer-mini-toggle");
        if (toggle) {
            toggle.innerHTML = `<i class="fas ${timer.status === "running" ? "fa-pause" : "fa-play"}"></i>`;
            toggle.setAttribute("aria-label", timer.status === "running" ? "إيقاف مؤقت" : "استئناف");
        }
    }

    function openStudyTimer() {
        if (typeof window.showView === "function") window.showView("timerView");
        document.querySelectorAll(".nav-item").forEach(button => button.classList.remove("active"));
        getElement("navTimerBtn")?.classList.add("active");
        renderStats();
        renderTimer();
    }

    function onStudyTimerViewChange(viewId) {
        if (viewId !== "timerView") {
            document.querySelectorAll(".nav-item").forEach(button => button.classList.remove("active"));
            if (viewId === "homeView") getElement("navHomeBtn")?.classList.add("active");
            else if (viewId === "catalogView") getElement("navCatalogBtn")?.classList.add("active");
            else if (viewId === "searchView") getElement("navSearchBtn")?.classList.add("active");
            else if (viewId === "tagsView") getElement("navTagsBtn")?.classList.add("active");
        }
        renderMiniPill();
    }

    function selectAudio(index) {
        const audio = getElement("timerAudio");
        const item = index === "" ? null : timer.audios[Number(index)];
        const url = item && validHttpUrl(item.url || item.src);
        const { notice } = getAudioElements();
        if (!audio) return;
        audio.pause();
        audio.removeAttribute("src");
        timer.audioReady = false;
        if (!url) {
            if (notice) notice.textContent = index === "" ? "اختر مقطعاً للاستماع أثناء المطالعة." : timer.unavailableAudioMessage;
            updateAudioState();
            return;
        }
        audio.src = url;
        audio.load();
        if (notice) notice.textContent = "جارٍ تحميل المقطع الصوتي…";
        audio.play().then(() => {
            timer.audioReady = true;
            if (notice) notice.textContent = item.title || item.name || "يُشغّل الآن";
            updateAudioState();
        }).catch(error => {
            timer.audioReady = true;
            if (notice) notice.textContent = "تعذر تشغيل المقطع؛ تحقق من اتصال الإنترنت أو رابط الصوت.";
            updateAudioState();
            console.warn("Study audio playback failed:", error);
        });
    }

    function init() {
        const state = safeRead(TIMER_STATE_KEY, {});
        const stats = safeRead(TIMER_STATS_KEY, {});
        timer.stats = {
            sessions: Number(stats.sessions) || 0,
            minutes: Number(stats.minutes) || 0
        };
        timer.duration = Number(state.duration) || 1500;
        const savedRemaining = Number(state.remaining);
        timer.remaining = Number.isFinite(savedRemaining) && savedRemaining >= 0 ? savedRemaining : timer.duration;
        timer.bookName = String(state.bookName || localStorage.getItem(BOOK_NAME_KEY) || "");
        const history = safeRead("reading_history_v2", []);
        if (!timer.bookName && Array.isArray(history) && history[0]) {
            timer.bookName = String(history[0].title || "");
        }

        const bookInput = getElement("timerBookName");
        if (bookInput) {
            bookInput.value = timer.bookName;
            bookInput.addEventListener("input", () => {
                timer.bookName = bookInput.value;
                try { localStorage.setItem(BOOK_NAME_KEY, timer.bookName); } catch (error) { console.warn("Study book name could not be saved:", error); }
                persistTimer();
            });
        }
        window.addEventListener("jal5is:book-opened", event => {
            const title = String(event.detail?.title || "");
            if (!title) return;
            timer.bookName = title;
            if (bookInput) bookInput.value = title;
            try { localStorage.setItem(BOOK_NAME_KEY, title); } catch (error) { console.warn("Study book name could not be saved:", error); }
            persistTimer();
        });
        document.querySelectorAll(".timer-duration-pill").forEach(button => button.addEventListener("click", () => setDuration(button.dataset.minutes)));
        getElement("timerSetCustomBtn")?.addEventListener("click", () => {
            const field = getElement("timerCustomMinutes");
            if (!field?.value) return;
            setDuration(field.value);
            field.value = "";
        });
        getElement("timerCustomMinutes")?.addEventListener("keydown", event => {
            if (event.key === "Enter") getElement("timerSetCustomBtn")?.click();
        });
        getElement("timerStartPauseBtn")?.addEventListener("click", startTimer);
        getElement("timerResetBtn")?.addEventListener("click", resetTimer);
        getElement("timerChimeToggle")?.addEventListener("change", event => { timer.chimeEnabled = event.target.checked; });
        getElement("timerAudioSelect")?.addEventListener("change", event => selectAudio(event.target.value));
        getElement("timerAudioToggle")?.addEventListener("click", () => {
            const audio = getElement("timerAudio");
            if (!audio) return;
            if (audio.paused) audio.play().catch(error => {
                const { notice } = getAudioElements();
                if (notice) notice.textContent = "تعذر تشغيل المقطع؛ تحقق من اتصال الإنترنت أو رابط الصوت.";
                console.warn("Study audio playback failed:", error);
            });
            else audio.pause();
        });
        getElement("timerAudioProgress")?.addEventListener("input", event => {
            const audio = getElement("timerAudio");
            if (audio?.duration) audio.currentTime = Number(event.target.value) / 100 * audio.duration;
        });
        const audio = getElement("timerAudio");
        ["loadedmetadata", "timeupdate", "play", "pause", "ended", "error"].forEach(eventName => audio?.addEventListener(eventName, () => {
            if (eventName === "error") {
                if (!audio.getAttribute("src")) return;
                timer.audioReady = false;
                const { notice } = getAudioElements();
                if (notice) notice.textContent = "تعذر الوصول إلى المقطع الصوتي؛ حاول لاحقاً.";
            }
            updateAudioState();
        }));

        renderStats();
        renderTheme();
        renderTimer();
        if (state.status === "running" && Number(state.endsAt) > Date.now()) {
            timer.status = "running";
            timer.endsAt = Number(state.endsAt);
            timer.remaining = (timer.endsAt - Date.now()) / 1000;
            timer.tick = window.setInterval(updateClock, 500);
        } else if (state.status === "running" && Number(state.endsAt) <= Date.now()) {
            timer.status = "running";
            timer.remaining = 0;
            completeTimer();
        } else if (state.status === "paused") {
            timer.status = "paused";
        }
        renderTimer();
        persistTimer();
    }

    window.applyStudyTimerConfig = applyStudyTimerConfig;
    window.openStudyTimer = openStudyTimer;
    window.onStudyTimerViewChange = onStudyTimerViewChange;
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
    else init();
}());
