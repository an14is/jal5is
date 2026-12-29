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

function seekAudio(seconds) {
    if (activeAudio && Number.isFinite(seconds) && Number.isFinite(activeAudio.duration)) {
        activeAudio.currentTime = Math.max(0, Math.min(seconds, activeAudio.duration));
    }
}

const playbackActions = {
    play: () => activeAudio?.play().catch(reportPlayback),
    pause: () => activeAudio?.pause(),
    stop: () => { seekAudio(0); releasePlayback(); },
    seekto: ({ seekTime }) => seekAudio(seekTime),
    seekbackward: ({ seekOffset }) => seekAudio(activeAudio.currentTime - (seekOffset || 10)),
    seekforward: ({ seekOffset }) => seekAudio(activeAudio.currentTime + (seekOffset || 10))
};

if (window.ReaderPlayback) {
    window.ReaderPlayback.onmessage = ({ data }) => {
        const command = JSON.parse(data);
        if (activeAudio && Object.hasOwn(playbackActions, command.action)) playbackActions[command.action](command);
    };
}
window.addEventListener('pagehide', releasePlayback);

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
                    title: audio.title, artist: audio.dataset.artist, album: item.category || document.title,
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

function createAudioItem(item) {
    const src = readerMediaUrl(item?.url);
    if (!src || typeof item.title !== 'string' || !item.title.trim()) return null;
    const card = document.createElement('article');
    card.className = 'audio-item glass-box';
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
    const title = document.createElement('h2');
    title.textContent = item.title;
    const details = document.createElement('p');
    details.textContent = [item.reciter, item.category, item.duration].filter(Boolean).join(' · ');
    const description = details.textContent;
    info.append(title, details);
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.preload = 'none';
    audio.setAttribute('aria-label', item.title);
    bindPlayback(audio, item, cover);
    audio.src = src;
    audio.addEventListener('playing', () => { details.textContent = description; });
    audio.addEventListener('error', () => {
        details.textContent = 'تعذّر تشغيل المقطع. تحقق من الاتصال أو رابط الصوت.';
    });
    card.append(info, audio);
    return card;
}

async function loadAudioCatalog() {
    const catalog = document.getElementById('audioCatalog');
    if (catalog.dataset.loaded) return;
    catalog.dataset.loaded = 'true';
    catalog.textContent = 'جارٍ تحميل الصوتيات…';
    try {
        const response = await fetch('./data/audio.json', { cache: 'no-cache' });
        if (!response.ok) throw Error();
        const items = await response.json();
        const cards = items.map(createAudioItem).filter(Boolean);
        if (cards.length) catalog.replaceChildren(...cards);
        else catalog.textContent = 'لا توجد مقاطع صوتية حالياً.';
    } catch {
        delete catalog.dataset.loaded;
        const retry = document.createElement('button');
        retry.className = 'glass-btn';
        retry.textContent = 'تعذّر تحميل الصوتيات · إعادة المحاولة';
        retry.onclick = loadAudioCatalog;
        catalog.replaceChildren(retry);
    }
}
