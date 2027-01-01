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
        const name = String(item.category || '').trim() || 'متفرقات';
        const series = String(item.series || '').trim();
        if (!groups.has(name)) groups.set(name, { name, series: new Map(), entries: [] });
        const category = groups.get(name);
        // The first occurrence fixes a series' place among the standalone tracks.
        if (series && !category.series.has(series)) {
            const folder = { name: series, entries: [] };
            category.series.set(series, folder);
            category.entries.push(folder);
        }
        const group = series ? category.series.get(series) : category;
        const id = item.id === '' ? src : item.id ?? src;
        group.entries.push({
            item, src, positionKey: 'jal5is_audio_position:' + id,
            durationKey: 'jal5is_audio_duration:' + id,
            search: normalize([item.title, item.reciter, item.speaker, name, series].join(' '))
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
    filter.placeholder = 'ابحث عن مقطع أو قارئ أو سلسلة أو قسم';
    filter.setAttribute('aria-label', 'تصفية الصوتيات');
    search.append(icon('M21 21l-5-5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0'), filter);
    const now = node('div', 'lecture-now');
    const empty = node('p', 'lecture-empty', 'لا توجد نتائج');
    const folders = node('div', 'lecture-folders');
    catalog.removeAttribute('aria-live');
    empty.setAttribute('role', 'status');
    const more = node('button', 'lecture-more', 'عرض المزيد');
    catalog.replaceChildren(audio, search, now, empty, folders, more);

    // A new object owns every load, including retries of the same URL.
    let current = null;
    const rates = [1, 1.25, 1.5, 2];
    function savePosition() {
        if (!current?.saving || !hasMetadata() || audio.ended || audio.error || !Number.isFinite(audio.duration)
            || !Number.isFinite(audio.currentTime) || audio.currentTime <= 0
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
        if (previous && previous !== track) renderRow(previous);
        activeAudio = audio;
        audio.title = track.item.title.trim();
        audio.dataset.artist = track.item.reciter || track.item.speaker || '';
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
        const speaker = item.reciter || item.speaker;
        if (speaker) info.append(node('p', '', speaker));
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
        now.hidden = !track || folders.contains(track.row);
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
    const batchSize = 50;
    let query = '', limit = batchSize, folderId = 0;
    const searchClosed = new Set();

    function makeFolder(group, nested) {
        const section = node('section', nested ? 'lecture-series' : 'lecture-category');
        const header = node('button', 'lecture-folder');
        const list = node('div', 'lecture-list');
        const count = node('small');
        list.id = 'lecture-list-' + folderId++;
        header.setAttribute('aria-controls', list.id);
        header.append(icon(nested ? 'M4 6h16M4 12h9M4 18h9M17 11l5 4-5 4z' : 'M3 5h7l2 2h9v13H3zM3 10h18'),
            node('span', '', group.name), count, icon('M6 9l6 6 6-6'));
        const heading = node(nested ? 'h3' : 'h2');
        heading.append(header);
        section.append(heading, list);
        group.open = !nested && groups.size === 1 && !group.series.size && items.length <= batchSize;
        header.onclick = () => {
            if (!query) group.open = list.hidden;
            else if (list.hidden) searchClosed.delete(group);
            else searchClosed.add(group);
            refresh();
        };
        Object.assign(group, { header, list, section, count });
        for (const entry of group.entries) {
            if (entry.entries) list.append(makeFolder(entry, true));
        }
        return section;
    }

    function refresh() {
        let matches = 0;
        function display(group, parentOpen) {
            const { list, section, header, count } = group;
            const open = parentOpen && (query ? !searchClosed.has(group) : group.open);
            const start = matches;
            let next = list.firstChild;
            for (const entry of group.entries) {
                if (entry.entries) {
                    display(entry, open);
                    next = entry.section.nextSibling;
                    continue;
                }
                const match = entry.search.includes(query);
                if (match) matches++;
                if (!open || !match || (query && matches > limit)) {
                    if (entry.row) {
                        if (next === entry.row) next = next.nextSibling;
                        entry.row.remove();
                        // Keep live controls intact even while their track is off screen.
                        if (entry !== current?.track) entry.row = null;
                    }
                    continue;
                }
                if (!entry.row) {
                    entry.row = node('article', 'audio-item');
                    renderRow(entry);
                }
                if (entry.row === next) next = next.nextSibling;
                else list.insertBefore(entry.row, next);
            }
            section.hidden = matches === start || (!!query && start >= limit);
            list.hidden = !open || section.hidden;
            header.setAttribute('aria-expanded', String(!list.hidden));
            count.textContent = countLabel(matches - start);
        }
        for (const group of groups.values()) display(group, true);
        empty.hidden = !!matches;
        more.hidden = !query || matches <= limit;
        updateNow();
    }
    for (const group of groups.values()) folders.append(makeFolder(group, false));
    more.onclick = () => {
        limit += batchSize;
        refresh();
    };
    let timer;
    filter.oninput = () => {
        clearTimeout(timer);
        const term = normalize(filter.value);
        const apply = () => {
            query = term.length >= 2 ? term : '';
            searchClosed.clear();
            limit = batchSize;
            refresh();
        };
        if (term) timer = setTimeout(apply, 180);
        else apply();
    };
    refresh();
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
