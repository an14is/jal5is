"use strict";

// A single source owns both sets of transport controls. View navigation only
// changes visibility. A real document exit, end or failed track releases them.
let activeAudio = null;
const mediaSession = navigator.mediaSession;

function reportPlayback() {
    const player = activeAudio;
    const state = !player ? 'none' : player.paused ? 'paused' : 'playing';
    if (mediaSession) {
        mediaSession.playbackState = state;
        if (mediaSession.setPositionState) {
            const duration = player?.duration;
            mediaSession.setPositionState(Number.isFinite(duration) && duration > 0 ? {
                duration, playbackRate: player.playbackRate,
                position: Math.min(duration, Math.max(0, player.currentTime))
            } : {});
        }
    }
    // The Android service controls this element. It never receives a media URL.
    window.ReaderPlayback?.postMessage(JSON.stringify({
        state, title: player?.title, artist: player?.dataset.artist,
        position: player?.currentTime, duration: player?.duration, rate: player?.playbackRate
    }));
}

function releasePlayback() {
    if (!activeAudio) return;
    activeAudio.pause();
    activeAudio = null;
    if (mediaSession) {
        mediaSession.metadata = null;
        for (const action of Object.keys(playbackActions)) {
            try { mediaSession.setActionHandler(action, null); } catch { /* Unsupported action. */ }
        }
    }
    reportPlayback();
}

function seekAudio(seconds, player = activeAudio) {
    if (player && Number.isFinite(seconds) && Number.isFinite(player.duration)) {
        player.currentTime = Math.max(0, Math.min(seconds, player.duration));
    }
}

const playbackActions = {
    play: () => activeAudio?.play().catch(reportPlayback),
    pause: () => activeAudio?.pause(),
    stop: () => { seekAudio(0); releasePlayback(); },
    seekto: ({ seekTime }) => seekAudio(seekTime),
    seekbackward: ({ seekOffset }) => seekAudio(activeAudio.currentTime - (seekOffset || 15)),
    seekforward: ({ seekOffset }) => seekAudio(activeAudio.currentTime + (seekOffset || 15))
};

if (window.ReaderPlayback) {
    window.ReaderPlayback.onmessage = ({ data }) => {
        const command = JSON.parse(data);
        if (activeAudio && Object.hasOwn(playbackActions, command.action)) playbackActions[command.action](command);
    };
}
window.addEventListener('pagehide', () => {
    // A queued pause event may never run when Android discards the document.
    if (activeAudio) savePosition(activeAudio);
    releasePlayback();
});

function savePosition(audio) {
    if (audio.error || !Number.isFinite(audio.duration)) return;
    try {
        if (audio.ended || audio.currentTime >= audio.duration) {
            localStorage.removeItem(audio.dataset.positionKey);
        } else if (readJsonStorage('jal5is_audio_resume', true)) {
            localStorage.setItem(audio.dataset.positionKey, String(audio.currentTime));
        }
    } catch { /* Playing must work even without writable storage. */ }
}

function bindPosition(audio, id) {
    audio.dataset.positionKey = 'jal5is_audio_position:' + id;
    audio.addEventListener('loadedmetadata', () => {
        const position = Number(readJsonStorage(audio.dataset.positionKey, 0));
        if (position > 0 && position < audio.duration && readJsonStorage('jal5is_audio_resume', true)) {
            seekAudio(position, audio);
        }
    }, { once: true });
    let lastSave = 0;
    audio.addEventListener('timeupdate', () => {
        const now = performance.now();
        if (audio.paused || now - lastSave < 4000) return;
        lastSave = now;
        savePosition(audio);
    });
    audio.addEventListener('pause', () => savePosition(audio));
    audio.addEventListener('ended', () => savePosition(audio));
}

function bindPlayback(audio, item, cover) {
    audio.title = item.title.trim();
    audio.dataset.artist = item.reciter || '';
    audio.addEventListener('play', () => {
        if (audio.paused) return; // A newer play event may already have superseded this one.
        if (activeAudio !== audio) {
            activeAudio?.pause();
            activeAudio = audio;
            if (mediaSession) {
                if (window.MediaMetadata) mediaSession.metadata = new MediaMetadata({
                    title: audio.title, artist: audio.dataset.artist, album: item.series || item.category || document.title,
                    artwork: [{ src: cover || new URL('./assets/reader/icon-512.png', document.baseURI).href }]
                });
                for (const [action, handler] of Object.entries(playbackActions)) {
                    try { mediaSession.setActionHandler(action, handler); } catch { /* Unsupported action. */ }
                }
            }
        }
        reportPlayback();
    });
    for (const event of ['playing', 'pause', 'seeked', 'durationchange', 'ratechange']) {
        audio.addEventListener(event, () => {
            if (audio === activeAudio) reportPlayback();
        });
    }
    for (const event of ['ended', 'error']) {
        audio.addEventListener(event, () => {
            if (audio === activeAudio) releasePlayback();
        });
    }
}

function lectureControls(audio) {
    const controls = document.createElement('div');
    controls.className = 'lecture-controls';
    controls.dir = 'ltr';
    for (const offset of [-15, 15]) {
        const button = document.createElement('button');
        button.textContent = offset < 0 ? '−15s' : '+15s';
        button.setAttribute('aria-label', offset < 0 ? 'رجوع 15 ثانية' : 'تقديم 15 ثانية');
        button.disabled = true;
        audio.addEventListener('durationchange', () => { button.disabled = !Number.isFinite(audio.duration); });
        button.onclick = () => seekAudio(audio.currentTime + offset, audio);
        controls.append(button);
    }
    const speed = document.createElement('select');
    speed.setAttribute('aria-label', 'سرعة التشغيل');
    for (const rate of [1, 1.25, 1.5, 2]) speed.add(new Option(rate + 'x', rate));
    speed.onchange = () => { audio.playbackRate = audio.defaultPlaybackRate = Number(speed.value); };
    audio.addEventListener('ratechange', () => { speed.value = String(audio.playbackRate); });
    controls.append(speed);
    return controls;
}

function createAudioItem(item) {
    const src = readerMediaUrl(item?.url);
    if (!src || !/^https:\/\//i.test(item.url.trim()) || new URL(src).origin === location.origin
        || typeof item.title !== 'string' || !item.title.trim()) return null;
    const card = document.createElement('article');
    card.className = 'audio-item';
    const cover = readerMediaUrl(item.cover);
    if (cover) {
        const img = new Image();
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.onerror = () => img.remove();
        img.src = cover;
        card.append(img);
    }
    const info = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = item.title;
    const details = document.createElement('p');
    details.textContent = [item.reciter, item.series && item.category, item.duration].filter(Boolean).join(' · ');
    const description = details.textContent;
    info.append(title, details);
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.setAttribute('controlslist', 'nodownload noplaybackrate');
    audio.preload = 'none';
    audio.setAttribute('aria-label', item.title);
    bindPlayback(audio, item, cover);
    bindPosition(audio, item.id || src);
    audio.src = src;
    audio.addEventListener('playing', () => { details.textContent = description; });
    audio.addEventListener('error', () => {
        details.textContent = 'تعذّر تشغيل المقطع. تحقق من الاتصال أو رابط الصوت.';
    });
    card.append(info, audio, lectureControls(audio));
    return card;
}

function renderAudioCatalog(catalog, items) {
    const groups = new Map();
    const tracks = [];
    for (const item of items) {
        const card = createAudioItem(item);
        if (!card) continue;
        const group = String(item.series || item.category || '').trim();
        if (!groups.has(group)) {
            const section = document.createElement('section');
            const heading = document.createElement('h2');
            heading.textContent = group || 'مقاطع أخرى';
            section.append(heading);
            groups.set(group, section);
        }
        groups.get(group).append(card);
        tracks.push({ card, text: normalizeArabicText([item.title, item.reciter, item.series, item.category].join(' ')) });
    }
    if (!tracks.length) {
        catalog.textContent = 'لا توجد مقاطع صوتية حالياً.';
        return;
    }
    if (groups.size === 1 && groups.has('')) groups.get('').firstChild.remove();
    catalog.replaceChildren(...groups.values());
    if (tracks.length < 2) return;
    const filter = document.createElement('input');
    filter.type = 'search';
    filter.placeholder = 'ابحث في العناوين والقرّاء والسلاسل';
    filter.setAttribute('aria-label', 'تصفية الصوتيات');
    const empty = document.createElement('p');
    empty.hidden = true;
    empty.textContent = 'لا توجد مقاطع مطابقة.';
    filter.oninput = () => {
        const query = normalizeArabicText(filter.value);
        for (const { card, text } of tracks) card.hidden = !text.includes(query);
        for (const section of groups.values()) section.hidden = !section.querySelector('article:not([hidden])');
        empty.hidden = tracks.some(({ card }) => !card.hidden);
    };
    catalog.prepend(filter, empty);
}

async function loadAudioCatalog() {
    const catalog = document.getElementById('audioCatalog');
    if (catalog.dataset.loaded) return;
    catalog.dataset.loaded = 'true';
    catalog.textContent = 'جارٍ تحميل الصوتيات…';
    try {
        const response = await fetch('./data/audio.json', { cache: 'no-cache' });
        if (!response.ok) throw Error();
        renderAudioCatalog(catalog, await response.json());
    } catch {
        delete catalog.dataset.loaded;
        const retry = document.createElement('button');
        retry.className = 'glass-btn';
        retry.textContent = 'تعذّر تحميل الصوتيات · إعادة المحاولة';
        retry.onclick = loadAudioCatalog;
        catalog.replaceChildren(retry);
    }
}
