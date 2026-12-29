"use strict";

// Published uploads are relative to the reader, not the admin directory.
function readerMediaUrl(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
        const url = new URL(value.trim(), document.baseURI);
        if (url.username || url.password) return '';
        return url.protocol === 'https:' || url.origin === location.origin ? url.href : '';
    } catch { return ''; }
}

async function showReaderSplash(settings) {
    const screen = document.getElementById('launchScreen');
    if (!screen) return;
    try {
        if (sessionStorage.getItem('readerLaunched')) return screen.remove();
        sessionStorage.setItem('readerLaunched', '1');
    } catch {
        return screen.remove();
    }

    const src = settings?.enabled && readerMediaUrl(settings.videoUrl);
    // Never interrupt someone who started using the reader while config was loading.
    if (!src || !navigator.onLine || document.hidden || window.scrollY ||
        navigator.userActivation?.hasBeenActive || !document.getElementById('homeView').classList.contains('active') ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return screen.remove();
    }

    const root = document.documentElement;
    const video = screen.querySelector('video');
    const unmute = document.getElementById('launchUnmute');
    let finished = false;
    const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(deadline);
        window.removeEventListener('pagehide', finish);
        video.muted = true;
        video.pause();
        root.classList.remove('launching');
        screen.classList.add('leaving');
        screen.inert = true;
        setTimeout(() => {
            video.removeAttribute('src');
            video.load();
            screen.remove();
        }, 350);
    };
    unmute.addEventListener('click', event => {
        event.stopPropagation();
        if (finished) return;
        video.muted = false;
        unmute.hidden = true;
    });
    screen.addEventListener('click', finish);
    window.addEventListener('pagehide', finish);
    video.addEventListener('ended', finish);
    video.addEventListener('error', finish);
    video.addEventListener('playing', () => video.classList.add('playing'));

    root.classList.add('launching');
    const max = Math.max(1000, Math.min(15000, Number(settings.maxDurationMs) || 6000));
    const deadline = setTimeout(finish, max);
    video.src = src;
    video.muted = false;
    try {
        await video.play();
    } catch (error) {
        if (finished || error.name !== 'NotAllowedError') return finish();
        video.muted = true;
        try {
            await video.play();
            if (!finished) unmute.hidden = false;
        } catch {
            finish();
        }
    }
}

function pauseLibraryAudio(except) {
    document.querySelectorAll('#audioView audio').forEach(player => {
        if (player !== except) player.pause();
    });
}

const audioView = document.getElementById('audioView');
audioView.addEventListener('play', event => {
    if (!audioView.classList.contains('active')) event.target.pause();
    else pauseLibraryAudio(event.target);
}, true);
window.addEventListener('pagehide', () => pauseLibraryAudio());

function createAudioItem(item) {
    const src = readerMediaUrl(item?.url);
    if (!src || !item.title) return null;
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
    info.append(title, details);
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.preload = 'none';
    audio.setAttribute('aria-label', item.title);
    audio.src = src;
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
