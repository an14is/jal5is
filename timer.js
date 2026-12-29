(function () {
    "use strict";

    const stateKey = "jal5is_study_timer_state_v1";
    const view = document.getElementById("timerView");
    const countdown = document.getElementById("timerCountdown");
    const status = document.getElementById("timerStatus");
    const start = document.getElementById("timerStartPauseBtn");
    const presets = view.querySelectorAll(".timer-duration-pill");
    const custom = document.getElementById("timerCustomMinutes");
    let timer;
    let tick;

    function restore() {
        const saved = readJsonStorage(stateKey, null);
        const duration = saved?.duration;
        if (Number.isInteger(duration) && duration >= 60 && duration <= 10800) {
            if (saved.status === "running" && Number.isFinite(saved.endsAt)) {
                return { status: "running", duration, endsAt: saved.endsAt };
            }
            if (saved.status === "paused" && saved.remaining > 0 && saved.remaining <= duration) {
                return { status: "paused", duration, remaining: Number(saved.remaining) };
            }
            if (saved.status === "complete") return { status: "complete", duration, remaining: 0 };
            return { status: "idle", duration, remaining: duration };
        }
        return { status: "idle", duration: 1500, remaining: 1500 };
    }

    // Use the deadline across view changes and background throttling. Only the digits tick.
    function updateClock() {
        clearTimeout(tick);
        if (document.hidden || !view.classList.contains("active")) return;
        const running = timer.status === "running";
        const ms = running ? timer.endsAt - Date.now() : timer.remaining * 1000;
        if (running && ms <= 0) {
            save("complete", 0);
            window.dispatchEvent(new CustomEvent("jal5is:study-timer-complete"));
            return;
        }
        const seconds = Math.ceil(ms / 1000);
        countdown.textContent = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
        if (running) tick = setTimeout(updateClock, ms % 1000 || 1000);
    }

    function render() {
        const running = timer.status === "running";
        start.querySelector("i").className = running ? "fas fa-pause" : "fas fa-play";
        start.querySelector("span").textContent = running ? "إيقاف مؤقت" : timer.status === "paused" ? "استئناف" : "ابدأ";
        status.textContent = timer.status === "complete" ? "انتهى الوقت" : "";
        presets.forEach(button => {
            const selected = Number(button.dataset.minutes) * 60 === timer.duration;
            button.classList.toggle("active", selected);
            button.setAttribute("aria-pressed", String(selected));
        });
        updateClock();
    }

    function save(state, remaining, duration = timer.duration) {
        timer = { status: state, duration, remaining, endsAt: state === "running" ? Date.now() + remaining * 1000 : 0 };
        writeJsonStorage(stateKey, timer);
        render();
    }

    presets.forEach(button => button.addEventListener("click", () => {
        const duration = Number(button.dataset.minutes) * 60;
        save("idle", duration, duration);
    }));
    custom.form.addEventListener("submit", event => {
        event.preventDefault();
        const duration = custom.valueAsNumber * 60;
        save("idle", duration, duration);
        custom.value = "";
    });
    start.addEventListener("click", () => {
        if (timer.status === "running") {
            const remaining = (timer.endsAt - Date.now()) / 1000;
            if (remaining <= 0) return updateClock();
            save("paused", remaining);
        } else {
            save("running", timer.remaining || timer.duration);
        }
    });
    document.getElementById("timerResetBtn").addEventListener("click", () => save("idle", timer.duration));
    document.addEventListener("visibilitychange", updateClock);
    window.onStudyTimerViewChange = viewId => {
        clearTimeout(tick);
        if (viewId !== "timerView") return;
        timer ??= restore();
        render();
    };
}());
