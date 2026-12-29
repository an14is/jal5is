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

(() => {
    const root = document.documentElement;
    const screen = document.getElementById('launchScreen');
    const video = screen.querySelector('video');
    if (!root.classList.contains('launching')) return;
    const finish = () => {
        if (!root.classList.contains('launching')) return;
        clearTimeout(window.launchDeadline);
        root.classList.remove('launching');
        screen.classList.add('leaving');
        video.pause();
        setTimeout(() => {
            video.removeAttribute('src');
            video.load();
            screen.remove();
        }, 350);
    };
    screen.addEventListener('click', finish);
    window.addEventListener('pagehide', finish, { once: true });
    video.addEventListener('ended', finish);
    video.addEventListener('error', finish);
    video.addEventListener('playing', () => video.classList.add('playing'));
    window.showReaderSplash = settings => {
        if (!root.classList.contains('launching')) return;
        clearTimeout(window.launchDeadline);
        if (!settings?.enabled) return finish();
        const src = readerMediaUrl(settings.videoUrl);
        const max = Math.max(1000, Math.min(15000, Number(settings.maxDurationMs) || 6000));
        if (!src || !navigator.onLine || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            window.launchDeadline = setTimeout(finish, 550);
            return;
        }
        window.launchDeadline = setTimeout(finish, max);
        video.defaultMuted = video.muted = true;
        video.volume = 0;
        video.src = src;
        video.play().catch(finish);
    };
})();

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
        img.onerror = () => img.remove();
        img.src = cover;
        card.append(img);
    }
    const info = document.createElement('div');
    const title = document.createElement('h2');
    title.textContent = item.title;
    const details = document.createElement('p');
    details.textContent = [item.reciter, item.category].filter(Boolean).join(' · ');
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
        catalog.replaceChildren(...cards);
    } catch {
        delete catalog.dataset.loaded;
        const retry = document.createElement('button');
        retry.className = 'glass-btn';
        retry.textContent = 'تعذّر تحميل الصوتيات · إعادة المحاولة';
        retry.onclick = loadAudioCatalog;
        catalog.replaceChildren(retry);
    }
}
