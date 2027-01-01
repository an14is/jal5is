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
            artwork: navigator.onLine === false ? [] : [{ src: readerMediaUrl(track.item.cover) || new URL('./assets/reader/icon-512.png', document.baseURI).href }]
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

const AUDIO_CACHE = 'offline-audio-v1';

function audioKey(value) {
    // Cache keys ignore fragments. Keep the encoded path and query intact.
    return readerMediaUrl(value).split('#')[0];
}

function audioDownloadUrl(src) {
    const url = new URL(src);
    if (url.origin === 'https://archive.org' && /^\/download\/[^/]+\/.+/.test(url.pathname)) {
        url.pathname = url.pathname.replace(/^\/download\//, '/cors/');
    }
    return url.href;
}

function audioMetadata(url, item, sizeBytes, savedAt) {
    const text = value => typeof value === 'string' ? value.trim() : '';
    let name = new URL(url).pathname.split('/').pop();
    try { name = decodeURIComponent(name); } catch { /* Keep the encoded filename. */ }
    return {
        url, title: text(item.title) || name || url, category: text(item.category), series: text(item.series),
        speaker: text(item.reciter) || text(item.speaker), sizeBytes, savedAt
    };
}

function writeAudioIndex(saved) {
    localStorage.setItem(AUDIO_CACHE, JSON.stringify([...saved.values()]));
}

async function openAudioStorage() {
    if (!('caches' in window)) return null;
    try {
        const cache = await caches.open(AUDIO_CACHE);
        const keys = await cache.keys();
        const index = readJsonStorage(AUDIO_CACHE, []);
        const previous = new Map(index.map(item => [item?.url, item]));
        const saved = new Map();
        for (const { url } of keys) {
            if (!url.startsWith('https://') || !audioKey(url)) continue;
            const item = previous.get(url) || {};
            // Missing metadata must never force a read of a large response body.
            const size = Number.isSafeInteger(item.sizeBytes) && item.sizeBytes > 0 ? item.sizeBytes : 0;
            saved.set(url, audioMetadata(url, item, size, item.savedAt || null));
        }
        if (keys.length || previous.size) {
            try { writeAudioIndex(saved); } catch { /* Cache keys still support playback and removal. */ }
        }
        return { cache, saved };
    } catch { return null; }
}

async function saveAudioTrack({ cache, saved }, { src, item }, signal) {
    const response = await fetch(audioDownloadUrl(src), { mode: 'cors', signal });
    if (!response.ok || response.type === 'opaque' || response.status !== 200 || !response.body ||
        response.headers.has('Content-Range')) throw Error('Incomplete audio');
    // Count bytes as they flow to Cache Storage, even without Content-Length.
    let size = 0;
    const body = response.body.pipeThrough(new TransformStream({
        transform(chunk, controller) {
            size += chunk.byteLength;
            controller.enqueue(chunk);
        }
    }), { signal });
    try {
        await cache.put(src, new Response(body, {
            headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream' }
        }));
        if (!size || signal.aborted) throw Error('Incomplete audio');
        saved.set(src, audioMetadata(src, item, size, Date.now()));
        writeAudioIndex(saved);
    } catch (error) {
        saved.delete(src);
        await cache.delete(src).catch(() => {});
        throw error;
    }
}

async function cachedAudioBlob(response, src) {
    const blob = await response.blob();
    if (blob.type.startsWith('audio/')) return blob;
    const extension = new URL(src).pathname.split('.').pop().toLowerCase();
    const types = { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav', flac: 'audio/flac' };
    return Object.hasOwn(types, extension) ? blob.slice(0, blob.size, types[extension]) : blob;
}

function audioUiSettings(value) {
    const raw = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const choice = (key, ...options) => options.includes(raw[key]) ? raw[key] : options[0];
    return {
        density: choice('density', 'normal', 'compact', 'large'),
        playerScale: Number.isFinite(raw.playerScale) ? Math.min(1.2, Math.max(.9, raw.playerScale)) : 1,
        layoutStyle: choice('layoutStyle', 'folders', 'cards', 'list'),
        defaultExpanded: raw.defaultExpanded === true,
        nowPlayingPosition: choice('nowPlayingPosition', 'top', 'inline'),
        savedTabPosition: choice('savedTabPosition', 'top', 'belowSearch'),
        showOfflineSave: raw.showOfflineSave !== false,
        showSpeedControl: raw.showSpeedControl !== false,
        showSeekButtons: raw.showSeekButtons !== false,
        showSpeaker: raw.showSpeaker !== false,
        showDuration: raw.showDuration !== false
    };
}

function renderAudioCatalog(catalog, items, storage, config) {
    const ui = audioUiSettings(config?.audioUiConfig);
    const collapsible = ui.layoutStyle === 'folders';
    catalog.dataset.layout = ui.layoutStyle;
    catalog.dataset.density = ui.density;
    catalog.style.setProperty('--player-scale', ui.playerScale);
    const tracks = new Map();
    const groups = new Map();
    const normalize = text => normalizeArabicText(toWesternDigits(text));
    function makeTrack(item, src) {
        // Older catalogs used IDs for resume. Migrate on the first safe save.
        const legacyId = item.id !== '' && item.id != null ? item.id : src;
        return {
            item, src, positionKey: 'jal5is_audio_position:' + src,
            legacyKey: 'jal5is_audio_position:' + legacyId,
            durationKey: 'jal5is_audio_duration:' + src,
            search: normalize([item.title, item.reciter, item.speaker, item.category || 'متفرقات', item.series].join(' '))
        };
    }
    function position(track) {
        return Number(readJsonStorage(track.positionKey, null) ?? readJsonStorage(track.legacyKey, 0));
    }
    for (const item of items) {
        const src = audioKey(item.url);
        if (!src || tracks.has(src)) continue;
        const track = makeTrack(item, src);
        tracks.set(src, track);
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
        group.entries.push(track);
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

    const saved = storage?.saved || new Map();
    for (const [src, item] of saved) {
        if (!tracks.has(src)) tracks.set(src, { ...makeTrack(item, src), orphan: true });
    }
    const downloads = new Map();
    const confirming = new Map();
    const savedIcon = 'M5 3h14v18l-7-5-7 5zM9 9l2 2 4-4';
    const savedToggle = node('button', 'lecture-saved');
    const savedSize = node('bdi');
    savedSize.dir = 'ltr';
    const savedCount = node('span');
    savedToggle.append(icon(savedIcon), node('strong', '', 'المحفوظة'), savedCount, savedSize);
    const notice = node('p', 'lecture-notice');
    notice.setAttribute('role', 'status');
    if (!storage && ui.showOfflineSave) notice.textContent = 'الحفظ بدون إنترنت غير متاح في هذا المتصفح.';
    let savedOnly = !items.length && saved.size > 0;
    const savedList = node('section', 'lecture-saved-list');
    savedToggle.onclick = () => {
        savedOnly = !savedOnly;
        filter.value = '';
        filter.oninput();
    };

    function updateSummary() {
        savedToggle.hidden = !storage || (!ui.showOfflineSave && !saved.size);
        let bytes = 0, unknown = false;
        for (const item of saved.values()) {
            bytes += item.sizeBytes;
            if (!item.sizeBytes) unknown = true;
        }
        savedCount.textContent = String(saved.size);
        savedSize.textContent = (bytes / 1048576).toFixed(1) + ' MB' + (unknown ? ' + ?' : '');
    }

    function updateSaveButton(track) {
        if (!track.row) return;
        const el = track.row.querySelector('.lecture-save');
        if (!el) return;
        const info = track.row.querySelector('.lecture-info');
        info.querySelector('.lecture-notice')?.remove();
        if (track.saveError) {
            const error = node('p', 'lecture-notice', track.saveError);
            error.setAttribute('role', 'status');
            info.append(error);
        }
        const { src } = track;
        const busy = downloads.has(src);
        const stored = saved.has(src);
        el.hidden = !ui.showOfflineSave && !(savedOnly && stored);
        const confirm = confirming.has(src);
        el.dataset.state = busy ? 'downloading' : stored ? 'saved' : 'unsaved';
        el.setAttribute('aria-label', confirm ? 'تأكيد الحذف' : busy ? 'إلغاء الحفظ' :
            stored ? 'حذف من المحفوظة' : 'حفظ بدون إنترنت');
        if (confirm) el.textContent = 'حذف؟';
        else el.replaceChildren(icon(busy ? 'M6 6h12v12H6z' : stored ? savedIcon :
            'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5'));
    }

    async function changeSaved(track) {
        const { src } = track;
        if (track.deleting) return;
        track.saveError = '';
        if (downloads.has(src)) {
            downloads.get(src).abort();
            return;
        }
        if (saved.has(src)) {
            if (!confirming.has(src)) {
                confirming.set(src, setTimeout(() => {
                    confirming.delete(src);
                    updateSaveButton(track);
                }, 4000));
                updateSaveButton(track);
                return;
            }
            clearTimeout(confirming.get(src));
            confirming.delete(src);
            track.deleting = true;
            try {
                await storage.cache.delete(src);
                saved.delete(src);
                try { writeAudioIndex(saved); } catch { /* Reconcile on the next visit. */ }
                if (track.orphan) {
                    if (current?.track === track) unload();
                    tracks.delete(src);
                }
            } catch { track.saveError = 'تعذّر حذف المقطع المحفوظ.'; }
            finally { track.deleting = false; }
        } else {
            const controller = new AbortController();
            downloads.set(src, controller);
            updateSaveButton(track);
            try {
                await saveAudioTrack(storage, track, controller.signal);
            } catch (error) {
                if (!controller.signal.aborted) track.saveError = error.name === 'QuotaExceededError'
                    ? 'مساحة التخزين ممتلئة. احذف بعض المقاطع ثم أعد المحاولة.'
                    : 'هذا الرابط لا يدعم الحفظ بدون إنترنت';
            } finally {
                downloads.delete(src);
            }
        }
        updateSaveButton(track);
        updateSummary();
        // The last deletion can remove the only way back to the catalog.
        if (savedOnly && savedToggle.hidden) savedToggle.onclick();
        else if (savedOnly) refresh();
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
    const tools = ui.savedTabPosition === 'top' ? [savedToggle, search] : [search, savedToggle];
    // The audio element never moves when rows or the visible controls change.
    catalog.replaceChildren(audio, now, ...tools, notice, empty, folders, more);
    updateSummary();

    // A new object owns every load, including retries of the same URL.
    let current = null, loadToken = 0, objectUrl = null;

    function replaceSource(src, blob = null) {
        const previous = objectUrl;
        objectUrl = blob ? URL.createObjectURL(blob) : null;
        if (src) audio.src = objectUrl || src;
        else {
            audio.removeAttribute('src');
            audio.load();
        }
        if (previous) URL.revokeObjectURL(previous);
    }
    const rates = [1, 1.25, 1.5, 2];
    function savePosition() {
        if (!current?.saving || !hasMetadata() || audio.ended || audio.error || !Number.isFinite(audio.duration)
            || !Number.isFinite(audio.currentTime) || audio.currentTime <= 0
            || !readJsonStorage('jal5is_audio_resume', true)) return;
        try {
            localStorage.setItem(current.track.positionKey, String(audio.currentTime));
            if (current.track.legacyKey !== current.track.positionKey) localStorage.removeItem(current.track.legacyKey);
            current.lastSave = performance.now();
        } catch { /* Storage may be disabled. */ }
    }
    function seekAudio(seconds) {
        if (current?.saving && Number.isFinite(seconds) && Number.isFinite(audio.duration)) {
            audio.currentTime = Math.max(0, Math.min(seconds, audio.duration));
        }
    }
    function releasePlayback() {
        audio.pause();
        activeAudio = null;
        setAudioSession(null, playbackActions);
        reportPlayback();
    }
    function unload() {
        ++loadToken;
        const track = current?.track;
        current = null;
        releasePlayback();
        replaceSource(null);
        if (track) renderRow(track);
        updateNow();
    }
    function failed(load) {
        if (!load || load !== current || load.failed) return;
        load.saving = false;
        load.failed = true;
        releasePlayback();
        if (objectUrl) replaceSource(null);
        renderRow(load.track);
        updateNow();
    }
    async function play() {
        const load = current;
        try {
            await audio.play();
        } catch (error) {
            if (error?.name !== 'AbortError') failed(load);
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

    async function toggle(track) {
        if (current?.track === track && !current.failed) {
            if (!activeAudio) return;
            if (audio.paused) play();
            else audio.pause();
            return;
        }
        savePosition();
        const token = ++loadToken;
        const previous = current?.track;
        // Ignore notifications from the old source while a cache read is pending.
        audio.pause();
        activeAudio = null;
        current = { track, saving: false, loading: true, lastSave: performance.now() };
        if (previous && previous !== track) renderRow(previous);
        renderRow(track);
        updateNow();
        let blob = null;
        if (saved.has(track.src)) {
            try {
                const response = await storage.cache.match(track.src);
                if (token !== loadToken) return;
                if (response) blob = await cachedAudioBlob(response, track.src);
            } catch { /* Fall back to the canonical stream. */ }
            if (token !== loadToken) return;
        }
        activeAudio = audio;
        audio.title = track.item.title.trim();
        audio.dataset.artist = track.item.reciter || track.item.speaker || '';
        audio.dataset.positionKey = track.positionKey;
        if (previous === track && !blob && !objectUrl && audio.hasAttribute('src')) audio.load();
        else replaceSource(track.src, blob);
        audio.playbackRate = audio.defaultPlaybackRate;
        setAudioSession(track, playbackActions);
        updateControls();
        play();
    }

    // load() resets readyState. Never interpret queued notifications from the
    // previous source as metadata, a completed seek or a failure of this load.
    function hasMetadata() {
        return activeAudio && audio.readyState >= 1;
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
        const saved = position(track);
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
        try {
            localStorage.removeItem(current.track.positionKey);
            localStorage.removeItem(current.track.legacyKey);
        } catch { /* Storage may be disabled. */ }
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
        const known = hasMetadata() && Number.isFinite(audio.duration) && audio.duration > 0;
        current.slider.value = value;
        current.time.textContent = audioTime(value) + (ui.showDuration ? ' / ' + (known ? audioTime(audio.duration) : '–:––') : '');
    }
    function updateControls() {
        const { slider, status, speed, jumps, toggleButton } = current;
        const known = hasMetadata() && Number.isFinite(audio.duration) && audio.duration > 0;
        slider.max = known ? audio.duration : 0;
        slider.disabled = !current.saving || !known;
        jumps.forEach(el => { el.disabled = slider.disabled; });
        speed.textContent = audio.defaultPlaybackRate + 'x';
        status.textContent = current.loading ? 'جارٍ التحميل...' : '';
        setPlaying(toggleButton, !audio.paused);
        if (current.summaryButton) setPlaying(current.summaryButton, !audio.paused);
        if (!current.dragging) updateTime(known ? audio.currentTime : 0);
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
        if (ui.showSeekButtons) controls.append(jumps[0], toggleButton, jumps[1]);
        else controls.append(toggleButton);
        if (ui.showSpeedControl) controls.append(speed);
        panel.append(slider, info, controls);
        Object.assign(current, { panel, slider, time, status, jumps, toggleButton, speed });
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
        if (ui.showSpeaker && speaker) info.append(node('p', '', speaker));
        row.classList.toggle('is-loaded', active);
        row.replaceChildren(info);
        if (storage && (ui.showOfflineSave || saved.has(track.src))) {
            row.append(button('lecture-save', '', () => changeSaved(track)));
            updateSaveButton(track);
        }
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
            if (ui.showDuration) {
                const label = node('span', 'lecture-duration', audioTime(duration));
                label.dir = 'ltr';
                info.after(label);
            }
            const saved = position(track);
            if (saved > 0 && saved < duration) {
                const progress = node('span', 'lecture-progress');
                progress.style.width = (100 * saved / duration) + '%';
                row.append(progress);
            }
        }
    }
    function updateNow() {
        const track = current?.track;
        const visible = track && folders.contains(track.row);
        if (track && current.rowVisible === visible && current.wasFailed === current.failed) return;
        now.replaceChildren();
        now.hidden = !track;
        if (!track) return;
        current.rowVisible = visible;
        current.wasFailed = current.failed;
        const inline = visible && ui.nowPlayingPosition === 'inline';
        const label = node('small', '', current.failed ? 'تعذّر التشغيل' : 'يُشغَّل الآن');
        current.summaryButton = null;
        // Only reparent the panel when crossing the visibility boundary.
        if (visible && !current.failed && current.panel.parentNode !== track.row) track.row.append(current.panel);
        if (inline) {
            now.append(label);
            track.row.querySelector('.lecture-info').prepend(now);
            return;
        }
        audio.after(now);
        const info = node('div', 'lecture-info');
        info.append(label, node('h3', '', track.item.title));
        if (!visible && !current.failed) {
            now.append(info, current.panel);
        } else {
            current.summaryButton = playButton(track);
            setPlaying(current.summaryButton, !current.failed && !audio.paused);
            now.append(current.summaryButton, info);
        }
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

    function makeGroup(group, nested) {
        const section = node('section', nested ? 'lecture-series' : 'lecture-category');
        const header = node(collapsible ? 'button' : 'span', collapsible ? 'lecture-folder' : 'lecture-heading');
        const list = node('div', 'lecture-list');
        const count = node('small');
        const heading = node(nested ? 'h3' : 'h2');
        header.append(node('span', '', group.name), count);
        heading.append(header);
        section.append(heading, list);
        group.open = !collapsible || ui.defaultExpanded;
        if (collapsible) {
            list.id = 'lecture-list-' + folderId++;
            header.setAttribute('aria-controls', list.id);
            header.prepend(icon(nested ? 'M4 6h16M4 12h9M4 18h9M17 11l5 4-5 4z' : 'M3 5h7l2 2h9v13H3zM3 10h18'));
            header.append(icon('M6 9l6 6 6-6'));
            header.onclick = () => {
                if (!query) group.open = list.hidden;
                else if (list.hidden) searchClosed.delete(group);
                else searchClosed.add(group);
                refresh();
            };
        }
        Object.assign(group, { header, list, section, count });
        for (const entry of group.entries) {
            if (entry.entries) list.append(makeGroup(entry, true));
        }
        return section;
    }

    function rowFor(entry) {
        if (!entry.row) {
            entry.row = node('article', 'audio-item');
            renderRow(entry);
        }
        if (!ui.showOfflineSave) updateSaveButton(entry);
        return entry.row;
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
                const row = rowFor(entry);
                if (row === next) next = next.nextSibling;
                else list.insertBefore(row, next);
            }
            section.hidden = matches === start || (!!query && start >= limit);
            list.hidden = !open || section.hidden;
            if (collapsible) header.setAttribute('aria-expanded', String(!list.hidden));
            count.textContent = countLabel(matches - start);
        }
        savedToggle.setAttribute('aria-pressed', String(savedOnly));
        if (savedOnly) {
            const rows = [];
            for (const src of saved.keys()) {
                const entry = tracks.get(src);
                if (!entry.search.includes(query) || ++matches > limit) continue;
                rows.push(rowFor(entry));
            }
            savedList.replaceChildren(...rows);
            folders.replaceChildren(savedList);
            savedList.hidden = !matches;
        } else {
            if (folders.contains(savedList)) folders.replaceChildren(...Array.from(groups.values(), group => group.section));
            for (const group of groups.values()) display(group, true);
        }
        empty.textContent = query ? 'لا توجد نتائج' : savedOnly ? 'لا توجد مقاطع محفوظة.' : 'لا توجد مقاطع صوتية حالياً.';
        empty.hidden = !!matches;
        more.hidden = !(query || savedOnly) || matches <= limit;
        updateNow();
    }
    for (const group of groups.values()) folders.append(makeGroup(group, false));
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
        const [items, storage, config] = await Promise.all([
            OfflineStore.metadata('./data/audio.json', 'jal5is_audio_catalog', OfflineStore.validateAudioList),
            openAudioStorage(), window.readerConfigRequest
        ]);
        if (!items && !storage?.saved.size) throw Error('Missing audio catalog');
        renderAudioCatalog(catalog, items || [], storage, config || OfflineStore.cachedConfig());
    } catch {
        delete catalog.dataset.loaded;
        const retry = document.createElement('button');
        retry.className = 'glass-btn';
        retry.textContent = 'تعذّر تحميل الصوتيات · إعادة المحاولة';
        retry.onclick = loadAudioCatalog;
        catalog.replaceChildren(retry);
    }
}
