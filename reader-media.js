"use strict";

let activeAudio = null;
const mediaSession = navigator.mediaSession;

function reportPlayback() {
    const player = activeAudio;
    const state = !player ? 'none' : player.paused ? 'paused' : 'playing';
    try {
        if (mediaSession) {
            mediaSession.playbackState = state;
            const duration = player?.duration;
            mediaSession.setPositionState?.(Number.isFinite(duration) && duration > 0 ? {
                duration, playbackRate: player.playbackRate,
                position: Math.min(duration, Math.max(0, player.currentTime))
            } : {});
        }
    } catch { /* Partial Media Session support must not interrupt the Android bridge. */ }
    // The Android service controls this element. It never receives a media URL.
    window.ReaderPlayback?.postMessage(JSON.stringify({
        state, title: player?.title, artist: player?.dataset.artist,
        position: player?.currentTime, duration: player?.duration, rate: player?.playbackRate
    }));
}

function setAudioSession(track, actions) {
    if (!mediaSession) return;
    try {
        mediaSession.metadata = track && window.MediaMetadata ? new MediaMetadata({
            title: activeAudio.title, artist: activeAudio.dataset.artist,
            album: track.item.series || track.item.category || document.title,
            artwork: [{ src: readerMediaUrl(track.item.cover) || new URL('./assets/reader/icon-512.png', document.baseURI).href }]
        }) : null;
    } catch { /* Metadata is optional in WebView. */ }
    for (const [action, handler] of Object.entries(actions)) {
        try { mediaSession.setActionHandler(action, track ? handler : null); } catch { /* Unsupported action. */ }
    }
}

function audioTime(seconds) {
    const total = Math.floor(seconds);
    const pad = n => String(n).padStart(2, '0');
    const hours = Math.floor(total / 3600);
    return (hours ? hours + ':' : '') + pad(Math.floor(total / 60) % 60) + ':' + pad(total % 60);
}

function audioDuration(value) {
    const text = toWesternDigits(value).trim();
    if (!/^\d+(?::[0-5]?\d){0,2}(?:\.\d+)?$/.test(text)) return 0;
    const seconds = text.split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
    return Number.isFinite(seconds) ? seconds : 0;
}

function renderAudioCatalog(catalog, items) {
    const groups = new Map();
    const normalize = text => normalizeArabicText(toWesternDigits(text));
    for (const item of items) {
        const src = readerMediaUrl(item.url);
        const name = String(item.series || '').trim() || String(item.category || '').trim() || 'متفرقات';
        if (!groups.has(name)) groups.set(name, { name, tracks: [] });
        const group = groups.get(name);
        const id = item.id === '' ? src : item.id ?? src;
        group.tracks.push({
            item, group, src, positionKey: 'jal5is_audio_position:' + id,
            durationKey: 'jal5is_audio_duration:' + id,
            search: normalize([item.title, item.reciter, name, item.category].join(' '))
        });
    }
    if (!groups.size) {
        catalog.textContent = 'لا توجد مقاطع صوتية حالياً.';
        return;
    }

    function node(tag, className, text) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text) el.textContent = text;
        return el;
    }
    function icon(path) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const shape = document.createElementNS(svg.namespaceURI, 'path');
        shape.setAttribute('d', path);
        svg.append(shape);
        return svg;
    }
    function button(className, label, action) {
        const el = node('button', className);
        el.setAttribute('aria-label', label);
        el.onclick = action;
        return el;
    }

    const audio = node('audio');
    audio.hidden = true;
    audio.preload = 'none';
    const search = node('div', 'lecture-search');
    const filter = node('input');
    filter.type = 'search';
    filter.placeholder = 'ابحث في العناوين والقرّاء والسلاسل';
    filter.setAttribute('aria-label', 'تصفية الصوتيات');
    search.append(icon('M21 21l-5-5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0'), filter);
    const now = node('div', 'lecture-now');
    const empty = node('p', 'lecture-empty', 'لا توجد نتائج');
    const folders = node('div', 'lecture-folders');
    catalog.removeAttribute('aria-live');
    empty.setAttribute('role', 'status');
    catalog.replaceChildren(audio, search, now, empty, folders);

    // A new object owns every load, including retries of the same URL.
    let current = null;
    const rates = [1, 1.25, 1.5, 2];
    function savePosition() {
        if (!current?.saving || !hasMetadata() || audio.ended || audio.error || !Number.isFinite(audio.duration)
            || !readJsonStorage('jal5is_audio_resume', true)) return;
        try {
            localStorage.setItem(current.track.positionKey, String(audio.currentTime));
            current.lastSave = performance.now();
        } catch { /* Storage may be disabled. */ }
    }
    function seekAudio(seconds) {
        if (current?.saving && Number.isFinite(seconds) && Number.isFinite(audio.duration)) {
            audio.currentTime = Math.max(0, Math.min(seconds, audio.duration));
        }
    }
    function releasePlayback() {
        if (!activeAudio) return;
        audio.pause();
        activeAudio = null;
        setAudioSession(null, playbackActions);
        reportPlayback();
    }
    function unload() {
        const track = current?.track;
        current = null;
        releasePlayback();
        if (track) renderRow(track);
        updateNow();
    }
    function failed(load) {
        if (!load || load !== current || load.failed) return;
        load.saving = false;
        load.failed = true;
        releasePlayback();
        renderRow(load.track);
        updateNow();
    }
    async function play() {
        const load = current;
        try {
            await audio.play();
        } catch (error) {
            if (error.name !== 'AbortError') failed(load);
            else if (load === current && activeAudio && audio.paused) {
                current.loading = false;
                updateControls();
            }
        }
    }
    const playbackActions = {
        play, pause: () => audio.pause(),
        stop: () => { seekAudio(0); savePosition(); unload(); },
        seekto: ({ seekTime }) => seekAudio(seekTime),
        seekbackward: ({ seekOffset }) => seekAudio(audio.currentTime - (seekOffset || 15)),
        seekforward: ({ seekOffset }) => seekAudio(audio.currentTime + (seekOffset || 15))
    };
    if (window.ReaderPlayback) {
        window.ReaderPlayback.onmessage = ({ data }) => {
            const command = JSON.parse(data);
            if (activeAudio && Object.hasOwn(playbackActions, command.action)) playbackActions[command.action](command);
        };
    }
    window.addEventListener('pagehide', () => { savePosition(); unload(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) savePosition(); });

    function toggle(track) {
        if (current?.track === track && !current.failed) {
            if (audio.paused) play();
            else audio.pause();
            return;
        }
        savePosition();
        const previous = current?.track;
        current = { track, saving: false, loading: true, lastSave: performance.now() };
        track.group.open = true;
        if (previous && previous !== track) renderRow(previous);
        activeAudio = audio;
        audio.title = track.item.title.trim();
        audio.dataset.artist = track.item.reciter || '';
        audio.dataset.positionKey = track.positionKey;
        if (previous === track) audio.load();
        else audio.src = track.src;
        audio.playbackRate = audio.defaultPlaybackRate;
        setAudioSession(track, playbackActions);
        renderRow(track);
        updateNow();
        play();
    }

    // load() resets readyState. Never interpret queued notifications from the
    // previous source as metadata, a completed seek or a failure of this load.
    function hasMetadata() {
        return activeAudio && audio.currentSrc === current.track.src && audio.readyState >= 1;
    }
    audio.onemptied = () => {
        if (!activeAudio || audio.readyState !== 0) return;
        current.initialized = current.saving = current.dragging = false;
        current.resume = 0;
        current.loading = true;
        updateControls();
    };
    audio.onloadedmetadata = () => {
        if (!hasMetadata() || current.initialized) return;
        current.initialized = true;
        const { track } = current;
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
            try { localStorage.setItem(track.durationKey, String(audio.duration)); } catch { /* Optional. */ }
        }
        const saved = Number(readJsonStorage(track.positionKey, 0));
        if (saved > 0 && saved < audio.duration && readJsonStorage('jal5is_audio_resume', true)) {
            current.resume = saved;
            audio.currentTime = saved;
        } else {
            current.saving = true;
        }
        updateControls();
        reportPlayback();
    };
    audio.onseeked = () => {
        if (!hasMetadata() || audio.seeking || !current.initialized) return;
        if (current.resume) {
            if (audio.currentTime + .25 < current.resume) return;
            current.resume = 0;
            current.saving = true;
        }
        savePosition();
        updateControls();
        reportPlayback();
    };
    audio.ontimeupdate = () => {
        if (!hasMetadata() || current.dragging) return;
        updateTime(audio.currentTime);
        if (!audio.paused && performance.now() - current.lastSave >= 5000) savePosition();
    };
    audio.onended = () => {
        if (!hasMetadata() || !audio.ended) return;
        try { localStorage.removeItem(current.track.positionKey); } catch { /* Storage may be disabled. */ }
        unload();
    };
    audio.onerror = () => { if (activeAudio && audio.error && audio.error.code !== MediaError.MEDIA_ERR_ABORTED) failed(current); };
    for (const event of ['play', 'playing', 'waiting', 'pause', 'durationchange', 'ratechange']) {
        audio.addEventListener(event, () => {
            if (!activeAudio || (event === 'pause' && !audio.paused)) return;
            if ((event === 'play' || event === 'playing') && audio.paused) return;
            if (event === 'playing' && (!hasMetadata() || audio.readyState < 2)) return;
            if (event === 'pause') savePosition();
            if (event === 'playing' || event === 'pause') current.loading = false;
            if (event === 'waiting' && !audio.paused) current.loading = true;
            updateControls();
            reportPlayback();
        });
    }

    function playButton(track) {
        const el = button('lecture-play', 'تشغيل', () => toggle(track));
        setPlaying(el, false);
        return el;
    }
    function setPlaying(el, playing) {
        const label = playing ? 'إيقاف مؤقت' : 'تشغيل';
        if (el.firstChild && el.getAttribute('aria-label') === label) return;
        el.setAttribute('aria-label', label);
        el.replaceChildren(icon(playing ? 'M8 5v14M16 5v14' : 'M7 4l13 8-13 8z'));
    }
    function updateTime(value) {
        const known = Number.isFinite(audio.duration) && audio.duration > 0;
        current.slider.value = value;
        current.time.textContent = audioTime(value) + ' / ' + (known ? audioTime(audio.duration) : '–:––');
    }
    function updateControls() {
        const { slider, status, speed, jumps, toggleButton } = current;
        const known = Number.isFinite(audio.duration) && audio.duration > 0;
        slider.max = known ? audio.duration : 0;
        slider.disabled = !current.saving || !known;
        jumps.forEach(el => { el.disabled = slider.disabled; });
        speed.textContent = audio.defaultPlaybackRate + 'x';
        status.textContent = current.loading ? 'جارٍ التحميل...' : '';
        setPlaying(toggleButton, !audio.paused);
        if (!now.hidden) setPlaying(now.querySelector('button'), !audio.paused);
        if (!current.dragging) updateTime(audio.currentTime);
    }
    function inlinePlayer(track) {
        const panel = node('div', 'lecture-panel');
        const slider = node('input', 'lecture-scrub');
        slider.type = 'range';
        slider.min = 0;
        slider.step = 'any';
        slider.dir = 'ltr';
        slider.setAttribute('aria-label', 'موضع التشغيل');
        const time = node('span', 'lecture-time');
        time.dir = 'ltr';
        const status = node('span', 'lecture-status');
        status.setAttribute('role', 'status');
        const info = node('div', 'lecture-readout');
        info.append(status, time);
        const controls = node('div', 'lecture-controls');
        controls.dir = 'ltr';
        const jumps = [-15, 15].map(offset => {
            const jump = button('lecture-jump', offset < 0 ? 'رجوع 15 ثانية' : 'تقديم 15 ثانية',
                () => seekAudio(audio.currentTime + offset));
            jump.append(icon(offset < 0 ? 'M7 2v5h5M7 7a8.5 8.5 0 1 1-3 7' : 'M17 2v5h-5M17 7a8.5 8.5 0 1 0 3 7'));
            jump.append(node('span', '', '15'));
            return jump;
        });
        const toggleButton = playButton(track);
        const speed = button('lecture-speed', 'سرعة التشغيل', () => {
            const next = rates[(rates.indexOf(audio.defaultPlaybackRate) + 1) % rates.length];
            audio.defaultPlaybackRate = audio.playbackRate = next;
            speed.textContent = next + 'x';
        });
        controls.append(jumps[0], toggleButton, jumps[1], speed);
        panel.append(slider, info, controls);
        Object.assign(current, { slider, time, status, jumps, toggleButton, speed });
        const load = current;
        slider.onpointerdown = () => { load.dragging = true; };
        slider.oninput = () => { if (load === current) updateTime(slider.valueAsNumber); };
        slider.onchange = () => {
            if (load === current && !load.dragging && slider.valueAsNumber !== audio.currentTime) {
                seekAudio(slider.valueAsNumber);
            }
        };
        slider.onpointerup = () => {
            if (load !== current || !load.dragging) return;
            load.dragging = false;
            seekAudio(slider.valueAsNumber);
        };
        slider.onpointercancel = () => {
            load.dragging = false;
            if (load === current) updateTime(audio.currentTime);
        };
        updateControls();
        return panel;
    }

    function renderRow(track) {
        const { item, row } = track;
        const active = track === current?.track;
        const info = node('div', 'lecture-info');
        info.append(node('h3', '', item.title));
        const detail = [item.reciter, item.series && String(item.category || '').trim() !== track.group.name && item.category].filter(Boolean);
        if (detail.length) info.append(node('p', '', detail.join(' · ')));
        row.classList.toggle('is-loaded', active);
        row.replaceChildren(info);
        if (active) {
            if (current.failed) {
                const retry = node('button', 'lecture-retry', 'إعادة المحاولة');
                retry.onclick = () => toggle(track);
                const message = node('p', 'lecture-status', 'يتطلب اتصالاً بالإنترنت لتشغيل الصوت');
                message.setAttribute('role', 'status');
                info.append(message);
                row.append(retry);
            } else {
                row.append(inlinePlayer(track));
            }
            return;
        }
        row.prepend(playButton(track));
        const duration = audioDuration(item.duration ?? item.durationSeconds) || audioDuration(readJsonStorage(track.durationKey, 0));
        if (duration) {
            const label = node('span', 'lecture-duration', audioTime(duration));
            label.dir = 'ltr';
            row.append(label);
            const saved = Number(readJsonStorage(track.positionKey, 0));
            if (saved > 0 && saved < duration) {
                const progress = node('span', 'lecture-progress');
                progress.style.width = (100 * saved / duration) + '%';
                row.append(progress);
            }
        }
    }
    function updateNow() {
        const track = current?.track;
        now.hidden = !track || (!track.row.hidden && !track.group.list.hidden);
        now.replaceChildren();
        if (now.hidden) return;
        const info = node('div', 'lecture-info');
        info.append(node('small', '', current.failed ? 'تعذّر التشغيل' : 'يُشغَّل الآن'), node('h3', '', track.item.title));
        const toggleButton = playButton(track);
        setPlaying(toggleButton, !current.failed && !audio.paused);
        now.append(toggleButton, info);
    }

    const plurals = new Intl.PluralRules('ar');
    function countLabel(n) {
        switch (plurals.select(n)) {
            case 'one': return 'مقطع واحد';
            case 'two': return 'مقطعان';
            case 'few': return n + ' مقاطع';
            case 'many': return n + ' مقطعاً';
            default: return n + ' مقطع';
        }
    }
    function showGroup(group, open, query) {
        let count = 0;
        for (const track of group.tracks) {
            const match = track.search.includes(query);
            if (match) count++;
            if (open && match && !track.row) {
                track.row = node('article', 'audio-item');
                renderRow(track);
            }
            if (track.row) track.row.hidden = !match;
        }
        const { list, section, header } = group;
        section.hidden = !count;
        list.hidden = !open || !count;
        header.setAttribute('aria-expanded', String(!list.hidden));
        if (!list.hidden) {
            // Insert only newly matched rows, keeping catalog order and the live controls.
            let next = list.firstChild;
            for (const { row } of group.tracks) {
                if (!row) continue;
                if (row === next) next = row.nextSibling;
                else list.insertBefore(row, next);
            }
        }
        return count;
    }
    for (const group of groups.values()) {
        const section = node('section');
        const header = node('button', 'lecture-folder');
        const list = node('div', 'lecture-list');
        list.id = 'lecture-list-' + folders.childElementCount;
        header.setAttribute('aria-controls', list.id);
        header.append(icon('M3 5h7l2 2h9v13H3zM3 10h18'), node('span', '', group.name),
            node('small', '', countLabel(group.tracks.length)), icon('M6 9l6 6 6-6'));
        const heading = node('h2');
        heading.append(header);
        section.append(heading, list);
        folders.append(section);
        Object.assign(group, { header, list, section, open: groups.size === 1 });
        header.onclick = () => {
            const query = normalize(filter.value);
            if (!query) group.open = list.hidden;
            showGroup(group, list.hidden, query);
            updateNow();
        };
    }
    filter.oninput = () => {
        const query = normalize(filter.value);
        let matches = 0;
        for (const group of groups.values()) matches += showGroup(group, !!query || group.open, query);
        empty.hidden = !!matches;
        updateNow();
    };
    filter.oninput();
}

async function loadAudioCatalog() {
    const catalog = document.getElementById('audioCatalog');
    if (catalog.dataset.loaded) return;
    catalog.dataset.loaded = 'true';
    catalog.textContent = 'جارٍ تحميل الصوتيات…';
    try {
        const items = await OfflineStore.metadata('./data/audio.json', 'jal5is_audio_catalog', OfflineStore.validateAudioList);
        if (!items) throw Error('Missing audio catalog');
        renderAudioCatalog(catalog, items);
    } catch {
        delete catalog.dataset.loaded;
        const retry = document.createElement('button');
        retry.className = 'glass-btn';
        retry.textContent = 'تعذّر تحميل الصوتيات · إعادة المحاولة';
        retry.onclick = loadAudioCatalog;
        catalog.replaceChildren(retry);
    }
}
