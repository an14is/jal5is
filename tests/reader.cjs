// Run from any directory with Playwright available. CHROMIUM can point to a system binary.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const config = require('../remote-config.json');
const video = { enabled: true, videoUrl: 'assets/splash/4c8ceb1c-7719-47e1-afbd-b6012d448ff8-avc.mp4' };
const fixture = { ...config, analytics: {}, splash: { enabled: false } };
const errors = [];
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
    '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.mp4': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

// Silence keeps tests independent of hosting providers and autoplay restrictions.
function silence() {
    const wav = Buffer.alloc(44 + 8000 * 96, 128);
    wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4);
    wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28);
    wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34);
    wav.write('data', 36); wav.writeUInt32LE(wav.length - 44, 40);
    return wav;
}

const server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/jal5is\//, '');
    const file = path.resolve(root, name + (name.endsWith('/') || !name ? 'index.html' : ''));
    if (name === 'remote-config.json') {
        res.setHeader('Content-Type', 'application/json');
        return res.end(JSON.stringify(fixture));
    }
    const type = types[path.extname(file)];
    if (!type || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
    const data = fs.readFileSync(file);
    const start = Number(req.headers.range?.match(/bytes=(\d+)/)?.[1] || 0);
    if (req.headers.range) res.setHeader('Content-Range', `bytes ${start}-${data.length - 1}/${data.length}`);
    res.writeHead(req.headers.range ? 206 : 200, { 'Content-Type': type, 'Accept-Ranges': 'bytes' });
    res.end(data.subarray(start));
});

let base;
async function makePage(browser, workers = 'block', hasTouch = false, firstVisit = false) {
    const storageState = firstVisit ? undefined : {
        cookies: [], origins: [{ origin: new URL(base).origin, localStorage: [{ name: 'jal5is_tour_seen', value: '1' }] }]
    };
    const page = await browser.newPage({ viewport: { width: 360, height: 810 }, hasTouch, serviceWorkers: workers, storageState });
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => { errors.push(error.message); console.error(error); });
    await page.context().route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    return page;
}

async function splash(browser) {
    const page = await makePage(browser);
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/remote-config.json*', async route => {
        await gate;
        await route.fulfill({ json: fixture });
    });
    await page.addInitScript(settings => {
        if (!localStorage.getItem('jal5is_remote_config_cache')) {
            localStorage.setItem('jal5is_remote_config_cache', JSON.stringify({ splash: settings }));
        }
        window.firstLaunchFrame = new Promise(resolve => {
            function sample() {
                const screen = document.getElementById('launchScreen');
                if (!screen) return requestAnimationFrame(sample);
                const video = screen.querySelector('video');
                const css = getComputedStyle(video);
                resolve([getComputedStyle(screen).display, getComputedStyle(screen).backgroundColor,
                    css.objectFit, video.offsetWidth, video.offsetHeight, video.getAttribute('src')]);
            }
            requestAnimationFrame(sample);
        });
    }, { ...video, maxDurationMs: 15000 });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    assert.deepEqual(await page.evaluate(() => firstLaunchFrame),
        ['grid', 'rgb(247, 249, 252)', 'cover', 360, 810, new URL(video.videoUrl, base).href]);
    await page.waitForSelector('#launchScreen video.playing');
    assert.equal(await page.locator('video').evaluate(v => v.muted), false);
    assert.ok(await page.locator('video').evaluate(v => v.videoWidth > 0 && v.videoHeight > 0));
    assert.equal(await page.locator('#dynamicBooksContainer .book-card').count(), 0);
    await page.click('#launchSkip');
    await page.waitForSelector('#launchScreen', { state: 'detached' });
    await page.waitForSelector('#dynamicBooksContainer .book-card');
    release();
    await page.waitForFunction(() => JSON.parse(localStorage.jal5is_remote_config_cache).splash.enabled === false);
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    assert.equal(await page.locator('#launchScreen').count(), 0);
    await page.close();

    const cold = await makePage(browser);
    await cold.route('**/remote-config.json*', route => route.fulfill({ json: {
        ...fixture, splash: { ...video, maxDurationMs: 2500 }
    } }));
    await cold.addInitScript(() => {
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
            if (!this.muted) return Promise.reject(new DOMException('', 'NotAllowedError'));
            return play.call(this);
        };
    });
    await cold.goto(base, { waitUntil: 'domcontentloaded' });
    await cold.waitForSelector('#launchUnmute:visible', { state: 'attached' });
    await cold.waitForSelector('#launchScreen', { state: 'detached', timeout: 3500 });
    await cold.close();
    console.log('PASS cached and cold launch, first frame, unmuted play, muted fallback, skip, timeout and next launch');
}

async function launchGuards(browser) {
    const page = await makePage(browser);
    await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
    });
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/remote-config.json*', async route => {
        await gate;
        await route.fulfill({ json: { ...fixture, splash: video } });
    });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#launchScreen', { state: 'detached', timeout: 4500 });
    release();
    await page.waitForFunction(() => libraryManifestReady && window.Jal5isRemoteConfig.source === 'remote');
    assert.equal(await page.locator('video').count(), 0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    assert.equal(await page.locator('video').count(), 0);
    await page.close();
    console.log('PASS unavailable storage, late config and reduced motion');
}

const trackUrl = 'https://audio.test/silence.wav';
function serveAudio(page, requests = []) {
    return page.route(trackUrl + '*', route => {
        const data = silence();
        const range = route.request().headers().range;
        const [, from, to] = range?.match(/bytes=(\d+)-(\d*)/) || [];
        const start = Number(from || 0);
        const end = Math.min(Number(to || data.length - 1), data.length - 1);
        requests.push({ range, start, end });
        return route.fulfill({
            status: range ? 206 : 200, contentType: 'audio/wav', body: data.subarray(start, end + 1),
            headers: { 'Accept-Ranges': 'bytes', ...(range && { 'Content-Range': `bytes ${start}-${end}/${data.length}` }) }
        });
    });
}

async function audio(browser) {
    const page = await audioPage(browser);
    await page.route('**/data/books/**', route => route.fulfill({ json: {
        pages: [{ page_number: 1, content: 'صفحة تجريبية' }]
    } }));
    await serveAudio(page);
    await page.addInitScript(() => {
        window.nativeReports = [];
        window.ReaderPlayback = { postMessage: value => nativeReports.push(JSON.parse(value)) };
    });
    let requests = 0;
    await page.route('**/audio.json', route => {
        if (++requests === 1) return route.fulfill({ status: 503 });
        return route.fulfill({ json: [
            { title: 'أ', reciter: 'قارئ', url: trackUrl }, { title: 'ب', url: trackUrl + '?b' },
            { title: 'local', url: './silence.wav' }, { title: 'blob', url: 'blob:https://audio.test/file' },
            { title: 'bad', url: 'javascript:void(0)' }, { title: 'bad', url: 'http://test.invalid/a.mp3' },
            { title: 'bad', url: 'https://a:b@test.invalid/audio' }, null
        ] });
    });
    await page.goto(base);
    await page.click('#openAudio');
    await page.click('#audioCatalog button');
    await page.click('.lecture-folder');
    await page.waitForSelector('.audio-item');
    assert.equal(await page.locator('.audio-item').count(), 2);
    assert.equal(await page.locator('audio').count(), 1);
    await page.locator('.lecture-play').first().click();
    await page.waitForFunction(() => navigator.mediaSession.metadata?.title === 'أ');
    await page.click('#navHomeBtn');
    await page.waitForFunction(() => libraryManifestReady);
    await page.evaluate(() => loadAndOpenBook('qmy_01'));
    await page.waitForFunction(() => activeAudio.currentTime > .3);
    assert.equal(await page.locator('audio:visible').count(), 0);
    assert.equal(await page.evaluate(() => activeAudio.paused), false);
    const command = action => page.evaluate(action => ReaderPlayback.onmessage({ data: JSON.stringify(action) }), action);
    await command({ action: 'pause' });
    await page.waitForFunction(() => nativeReports.at(-1).state === 'paused');
    await command({ action: 'seekto', seekTime: 5 });
    await command({ action: 'play' });
    await page.waitForFunction(() => activeAudio.currentTime > 5 && nativeReports.at(-1).state === 'playing');
    await page.goBack();
    await page.click('#openAudio');
    await page.locator('.lecture-play').last().click();
    await page.waitForFunction(() => navigator.mediaSession.metadata?.title === 'ب');
    assert.equal(await page.locator('audio').count(), 1);
    assert.equal(await page.evaluate(() => activeAudio.src), trackUrl + '?b');
    assert.ok(Number(await page.evaluate(url => localStorage['jal5is_audio_position:' + url], trackUrl)) >= 5);
    assert.equal(await page.locator('.audio-item').first().locator('.lecture-play').getAttribute('aria-label'), 'تشغيل');
    await page.waitForFunction(() => nativeReports.at(-1).title === 'ب');
    assert.equal(requests, 2);
    await command({ action: 'stop' });
    assert.equal(await page.evaluate(() => navigator.mediaSession.metadata), null);
    await page.close();
    console.log('PASS audio retry, URL filtering, navigation, transport, single player and session cleanup');
}

// Observe all documents, including the navigation from the library to settings.
async function watchStorage(page, allowed = []) {
    await page.addInitScript(allowed => {
        for (const [type, methods] of [[CacheStorage, ['open', 'delete']], [Cache, ['add', 'addAll', 'put', 'delete']],
            [IDBFactory, ['open', 'deleteDatabase']], [IDBObjectStore, ['add', 'put', 'delete', 'clear']],
            [IDBCursor, ['delete', 'update']]]) {
            for (const name of methods) {
                const original = type.prototype[name];
                type.prototype[name] = function (...args) {
                    if (!(type === CacheStorage && name === 'open' && allowed.includes(args[0]))) {
                        sessionStorage.unexpectedStorage = type.name + '.' + name;
                    }
                    return original.apply(this, args);
                };
            }
        }
    }, allowed);
    return async () => assert.deepEqual(await page.evaluate(async () =>
        [sessionStorage.unexpectedStorage, await caches.keys(), await indexedDB.databases()]), [undefined, allowed, []]);
}

async function settings(browser) {
    const ui = ['settings.html', 'settings.css', 'settings.js', 'tour.js', 'offline.js', 'index.html', 'main.js',
        'style.css', 'remote-control.js', 'reader-media.js', 'offline-store.js'].map(name => fs.readFileSync(path.join(root, name), 'utf8'));
    assert.doesNotMatch(ui.join('\n'), /[\p{Extended_Pictographic}\u2605\u2606\u2722-\u274b]|sparkle|fa-star|microphone/iu);
    assert.doesNotMatch(ui.slice(0, 5).join('\n'), /backdrop-filter|innerHTML/i);
    const page = await makePage(browser);
    const checkStorage = await watchStorage(page);
    const start = base + '?appVersion=1.0.0';
    await page.goto(start);
    await page.evaluate(() => applyPalettePreset('paper'));
    await page.click('#settingsLink');
    await page.waitForURL(base + 'settings.html');
    assert.deepEqual(await page.evaluate(() => [document.dir, getComputedStyle(document.documentElement).backgroundColor,
        document.querySelectorAll('main > section').length, document.querySelectorAll('audio, #homeView').length]),
        ['rtl', 'rgb(244, 236, 216)', 4, 0]);
    assert.ok(await page.isChecked('#resumeAudio'));
    // SHA-256 of the supplied UTF-8 paragraphs, without the outer quotation marks.
    const digests = {
        dedication: '257f09283925fe936535643127d32814a3926ccabd395569d6a43c1a4f7cf4f0',
        disclaimer: '630a10fe99dc2325ce90457c3f566c053d3e142271fdfd2d9fd81c7135b2d0a8',
        privacy: 'b0caf7fc2a82b202514c8e53676338dad14e5a32f76d74a0870255fb007590eb'
    };
    for (const [key, digest] of Object.entries(digests)) {
        await page.click('[data-about=' + key + ']');
        const text = await page.locator('#sheet[open] #aboutText:visible').textContent();
        assert.equal(require('node:crypto').createHash('sha256').update(text).digest('hex'), digest);
        await page.click('#closeSheet');
    }
    await page.click('#openGuide');
    const topics = page.locator('#guide details');
    assert.equal(await topics.count(), 11);
    for (const topic of await topics.all()) {
        await topic.locator('summary').click();
        assert.ok(await topic.locator('p').first().isVisible());
        assert.equal(await page.locator('details[open]').count(), 1);
    }
    const text = await page.textContent('#guide');
    for (const term of ['524', '١٢', '12', 'الجزء', 'المصادر فقط', 'لخّص النتائج', 'عن الصادق فقط',
        'في الكافي فقط', 'إيقاف', 'الصوتيات', 'حقيبة البحث', 'استوديو البطاقات', 'المفضلة', 'الإشعارات']) {
        assert.ok(text.includes(term), term);
    }
    assert.equal(await page.locator('#guide a').evaluate(a => a.href), base + 'authors/');
    await page.keyboard.press('Escape');
    await page.click('#back');
    await page.waitForURL(start);
    const override = '<img src=x onerror="window.injected=1">\nنص بديل';
    await page.route('**/remote-config.json*', route => route.fulfill({ json: {
        ...fixture, aboutPages: { dedication: override, privacy: ' ', disclaimer: 7 }
    } }));
    await page.click('#settingsLink');
    await page.click('[data-about=dedication]');
    await page.getByText('نص بديل', { exact: false }).waitFor();
    assert.equal(await page.textContent('#aboutText'), override);
    assert.equal(await page.locator('#aboutText *').count(), 0);
    await page.click('#closeSheet');
    await page.click('[data-about=disclaimer]');
    assert.match(await page.textContent('#aboutText'), /^أيّها القارئ/);
    await page.goBack();
    await page.waitForURL(start);
    await checkStorage();
    await page.close();
    console.log('PASS RTL settings, saved palette, exact defaults, text-only override, guide and both back paths');
}

async function tour(browser) {
    const page = await makePage(browser, 'block', true, true);
    const checkStorage = await watchStorage(page);
    const requests = [];
    page.on('request', req => {
        if (/\/(tour\.js|settings\.)/.test(req.url())) requests.push(new URL(req.url()).pathname);
    });
    let remote = { ...fixture, splash: { ...video, maxDurationMs: 15000 } };
    delete remote.tour; // Built-in default.
    await page.route('**/remote-config.json*', route => route.fulfill({ json: remote }));
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#launchScreen video.playing');
    assert.deepEqual(await page.locator('#launchScreen *').evaluateAll(nodes => nodes.map(n => n.tagName)),
        ['VIDEO', 'BUTTON', 'SPAN', 'BUTTON']);
    assert.equal(await page.locator('#welcomeTour, #sheet, #dynamicBooksContainer .book-card').count(), 0);
    assert.deepEqual(requests, []);
    await page.evaluate(() => { window.tourStart = readerSplashDone.then(() => performance.now()); });
    await page.click('#launchSkip');
    await page.waitForSelector('#launchScreen', { state: 'detached' });
    const ended = await page.evaluate(() => tourStart);
    const title = page.locator('#welcomeTour[open] h2');
    await title.waitFor();
    assert.ok(await page.evaluate(() => performance.getEntriesByType('resource')
        .find(r => r.name.endsWith('/tour.js')).startTime) >= ended + 2500);
    assert.deepEqual(requests, ['/jal5is/tour.js']);
    assert.equal(await page.evaluate(() => localStorage.jal5is_tour_seen), '1');
    assert.match(await title.textContent(), /مكتبة سيد الساجدين/);
    await page.getByRole('button', { name: 'تخطي', exact: true }).click();
    await title.waitFor({ state: 'detached' });
    remote = { ...fixture, tour: { enabled: true } };
    await page.reload();
    await delay(4700);
    assert.equal(await title.count(), 0);
    assert.equal(requests.length, 1);
    await page.click('#settingsLink');
    await page.click('#replayTour');
    await title.waitFor();
    const box = await title.boundingBox();
    const client = await page.context().newCDPSession(page);
    for (const [type, x] of [['touchStart', 75], ['touchMove', 160], ['touchMove', 230], ['touchEnd']]) {
        await client.send('Input.dispatchTouchEvent', {
            type, touchPoints: x ? [{ x, y: box.y + 10 }] : []
        });
    }
    await page.locator('#welcomeTour h2', { hasText: 'المساعد البحثي الذكي' }).waitFor();
    for (const target of ['الصوتيات', 'حقيبة البحث واستوديو البطاقات', 'الإعدادات']) {
        await page.getByRole('button', { name: 'التالي' }).click();
        assert.equal(await title.textContent(), target);
    }
    await page.getByRole('button', { name: 'إنهاء' }).click();
    await title.waitFor({ state: 'detached' });
    requests.length = 0;
    await page.evaluate(() => localStorage.removeItem('jal5is_tour_seen'));
    for (const query of ['?book=qmy_01', '?page=١', '?occ=2', '']) {
        if (!query) remote = { ...fixture, tour: { enabled: false } };
        await page.goto(base + query);
        await page.waitForFunction(() => libraryManifestReady);
        await delay(4700);
        assert.deepEqual(requests, [], query);
        assert.equal(await page.evaluate(() => localStorage.getItem('jal5is_tour_seen')), null);
    }
    await checkStorage();
    await page.close();
    console.log('PASS cold splash DOM and delayed idle fetch, first impression, skip, replay, swipe, deep links and remote disable');
}

function checkConsole(page) {
    page.on('console', message => {
        if (message.type() !== 'error') return;
        const url = message.location().url;
        if (url && !url.startsWith(base) && /net::ERR_FAILED/.test(message.text())) return;
        errors.push(message.text() + ' ' + url);
    });
}

async function capture(page, name) {
    if (process.env.READER_SCREENSHOTS) await page.screenshot({
        path: path.join(process.env.READER_SCREENSHOTS, name + '.png'), animations: 'disabled'
    });
}

async function audioPage(browser) {
    const page = await makePage(browser);
    // Audio checks need a ready shelf but no library data or book payloads.
    await page.route(/\/manifest(_\d+)?\.json$/, route => route.fulfill({
        json: { qmy_01: { id: 'qmy_01', title: 'كتاب تجريبي' } }
    }));
    return page;
}

async function catalogPage(browser) {
    const page = await audioPage(browser);
    page.on('console', msg => {
        if (msg.type() === 'error') errors.push(msg.text() + ' ' + msg.location().url);
    });
    // Stub third-party fonts, icons and cover art on the landing page.
    await page.route('https://**/*', route => {
        if (route.request().resourceType() === 'stylesheet') return route.fulfill({ contentType: 'text/css', body: '' });
        if (route.request().resourceType() === 'image') return route.fulfill({
            contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>'
        });
        return route.fallback();
    });
    return page;
}

async function offlineAudio(browser) {
    const page = await catalogPage(browser);
    await page.route('**/remote-config.json*', route => route.fulfill({ json: {
        ...fixture, audioUiConfig: { defaultExpanded: true }
    } }));
    await page.route('**/assets/covers/**', route => route.fulfill({
        contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>'
    }));
    await page.route('**/assets/reader/favicon.png', route => route.fulfill({ path: path.join(root, 'assets/reader/favicon.png') }));
    const archive = 'https://archive.org/download/lessons.1/folder%20one/%D8%A3%23.mp3?part=1';
    const second = 'https://audio.test/second.mp3';
    const tracks = [
        { id: 'a', title: 'مدخل إلى علوم القرآن', reciter: 'الشيخ أحمد', url: archive },
        { title: 'التدبّر في آيات الكتاب', speaker: 'السيد علي', url: second },
        { title: 'الوقف والابتداء', url: 'https://audio.test/third.wav' },
        { title: 'المحكم والمتشابه', url: 'https://audio.test/fourth.wav' }
    ].map(item => ({ ...item, category: 'دروس التفسير' }));
    const bytes = silence();
    const downloads = [];
    await page.route('**/audio.json', route => route.fulfill({ json: tracks }));
    await page.route(/^https:\/\/(archive\.org|audio\.test)\//, route => {
        downloads.push(route.request().url());
        return route.fulfill({ body: bytes, contentType: 'application/octet-stream',
            headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    await page.addInitScript(() => {
        window.reports = [];
        window.ReaderPlayback = { postMessage: body => reports.push(body) };
        window.created = [];
        window.revoked = [];
        const create = URL.createObjectURL, revoke = URL.revokeObjectURL;
        URL.createObjectURL = blob => {
            const url = create(blob);
            created.push([url, blob.type]);
            return url;
        };
        URL.revokeObjectURL = url => {
            revoked.push([url, document.querySelector('audio').src]);
            revoke(url);
        };
        const fetch = window.fetch;
        window.fetch = (url, opts) => {
            if (sessionStorage.noCatalog && String(url).endsWith('/audio.json')) return Promise.reject(TypeError());
            if (!String(url).startsWith('https://audio.test/')) return fetch(url, opts);
            window.mode = opts.mode;
            switch (window.failure) {
                case 'cancel':
                    window.started = (window.started || 0) + 1;
                    return new Promise((resolve, reject) => opts.signal.onabort = () => {
                        window.aborted = true;
                        reject(opts.signal.reason);
                    });
                case 'cors': return Promise.reject(TypeError('CORS'));
                case 'opaque': return Promise.resolve({ ok: true, status: 200, type: 'opaque' });
                case 'partial': return Promise.resolve(new Response('partial', { status: 206 }));
                case 'bad': return Promise.resolve(new Response('error', { status: 403 }));
            }
            return fetch(url, opts);
        };
        const put = Cache.prototype.put;
        Cache.prototype.put = async function (...args) {
            await put.apply(this, args);
            if (window.failure === 'quota') throw new DOMException('full', 'QuotaExceededError');
        };
        const read = Response.prototype.blob;
        window.blobs = 0;
        Response.prototype.blob = function () {
            blobs++;
            return read.call(this);
        };
    });
    await page.goto(base);
    await page.click('#openAudio');
    const rows = page.locator('.audio-item');
    const save = i => rows.nth(i).locator('.lecture-save');
    const play = i => rows.nth(i).locator('.lecture-play').click();
    const state = (i, value) => rows.nth(i).locator('.lecture-save[data-state=' + value + ']').waitFor();
    const setFailure = name => page.evaluate(name => { window.failure = name; }, name);
    const keys = () => page.evaluate(async () => (await (await caches.open('offline-audio-v1')).keys()).map(k => k.url));
    const index = () => page.evaluate(() => JSON.parse(localStorage['offline-audio-v1']));
    await setFailure('cancel');
    await save(1).click();
    await state(1, 'downloading');
    await save(1).click();
    await state(1, 'unsaved');
    assert.deepEqual(await page.evaluate(() => [started, aborted, mode]), [1, true, 'cors']);
    for (const error of ['cors', 'opaque', 'partial', 'bad', 'quota']) {
        await setFailure(error);
        await save(1).click();
        await page.getByText(error === 'quota' ? /مساحة التخزين ممتلئة/ : 'هذا الرابط لا يدعم الحفظ بدون إنترنت').waitFor();
        await state(1, 'unsaved');
        assert.deepEqual(await keys(), []);
    }
    await setFailure(null);
    for (let i = 0; i < tracks.length; i++) {
        await save(i).click();
        await state(i, 'saved');
    }
    assert.deepEqual(downloads, [second, archive.replace('/download/', '/cors/'), second, tracks[2].url, tracks[3].url]);
    assert.deepEqual(await keys(), tracks.map(t => t.url));
    const toggle = page.locator('.lecture-saved');
    await toggle.click();
    await page.locator('.lecture-saved-list').waitFor();
    assert.equal(await rows.count(), 4);
    await toggle.click();
    await page.locator('.lecture-folder').waitFor();
    assert.equal(await rows.count(), 4);
    const metadata = await index();
    assert.deepEqual(metadata[0], { url: archive, title: tracks[0].title, category: tracks[0].category,
        speaker: tracks[0].reciter, series: '', sizeBytes: bytes.length, savedAt: metadata[0].savedAt });
    assert.ok(metadata[0].savedAt > 0);
    assert.equal(await page.evaluate(() => blobs), 0);
    await page.evaluate(() => {
        const key = 'offline-audio-v1';
        const saved = JSON.parse(localStorage[key]);
        saved.push({ url: 'https://evicted.test/lost.mp3', sizeBytes: 99999999 });
        localStorage[key] = JSON.stringify(saved);
        localStorage.removeItem('jal5is_audio_catalog');
        sessionStorage.noCatalog = '1';
    });
    await page.reload();
    await page.waitForFunction(() => libraryManifestReady);
    await page.context().setOffline(true);
    await page.click('#openAudio');
    await rows.first().waitFor();
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    assert.equal(await toggle.locator('span').textContent(), '4');
    assert.equal(await toggle.locator('bdi').textContent(), '2.9 MB');
    assert.deepEqual(await index(), metadata);
    assert.equal(await page.evaluate(() => blobs), 0);
    await play(0);
    await page.waitForFunction(() => activeAudio?.readyState >= 2 && !activeAudio.paused);
    assert.equal(await page.evaluate(() => created[0][1]), 'audio/mpeg');
    await page.evaluate(() => { activeAudio.pause(); activeAudio.currentTime = 24; });
    await page.waitForFunction(url => Number(localStorage['jal5is_audio_position:' + url]) >= 24, archive);
    for (const [theme, preset] of [['light', 'paper'], ['dark', 'royal']]) {
        await page.evaluate(preset => applyPalettePreset(preset), preset);
        assert.ok(await page.locator('#audioView').evaluate(el => el.scrollWidth <= 360));
        await capture(page, 'saved-audio-' + theme);
    }
    // Delay the first cache read until after a newer source has started.
    await page.evaluate(() => {
        const match = Cache.prototype.match;
        Cache.prototype.match = async function (...args) {
            Cache.prototype.match = match;
            const response = await match.apply(this, args);
            await new Promise(resolve => { window.resumeRead = resolve; });
            return response;
        };
    });
    await play(1);
    await page.waitForFunction(() => !!window.resumeRead);
    await play(2);
    await page.waitForFunction(() => activeAudio?.readyState >= 2 && !activeAudio.paused);
    await page.evaluate(() => resumeRead());
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    assert.equal(await page.evaluate(() => blobs), 2);
    assert.deepEqual(await page.evaluate(() => [activeAudio.title, created.length, revoked.length,
        revoked[0][0] === created[0][0], revoked[0][1] === created[1][0], reports.some(r => r.includes('blob:'))]),
        [tracks[2].title, 2, 1, true, true, false]);
    await play(0);
    await page.waitForFunction(() => activeAudio?.currentTime >= 24 && !activeAudio.seeking);
    await save(0).click();
    assert.equal(await save(0).textContent(), 'حذف؟');
    assert.equal((await keys()).length, 4);
    await page.waitForFunction(() => !document.querySelector('.lecture-save').textContent);
    await save(0).click();
    assert.equal(await save(0).textContent(), 'حذف؟');
    await save(0).click();
    await page.waitForFunction(() => activeAudio === null);
    assert.equal(await page.evaluate(() => revoked.length), 3);
    assert.deepEqual(await keys(), tracks.slice(1).map(t => t.url));
    await page.context().setOffline(false);
    await page.evaluate(() => {
        const key = 'offline-audio-v1';
        const entries = JSON.parse(localStorage[key]).slice(1);
        entries[0].title = '<img src=x onerror=alert(1)>';
        entries[0].sizeBytes = 10485760;
        localStorage[key] = JSON.stringify(entries);
    });
    await page.reload();
    await page.click('#openAudio');
    await rows.first().waitFor();
    assert.equal(await page.evaluate(() => blobs), 0);
    assert.equal(await rows.first().locator('h3').textContent(), 'second.mp3');
    assert.equal(await rows.locator('img').count(), 0);
    assert.match(await toggle.textContent(), /10\.7 MB/);
    await play(0);
    await page.waitForFunction(() => activeAudio?.readyState >= 2 && !activeAudio.paused);
    await save(0).click();
    await save(0).click();
    await page.waitForFunction(() => activeAudio === null);
    assert.equal((await keys()).length, 2);
    await page.evaluate(() => sessionStorage.removeItem('noCatalog'));
    await page.addInitScript(() => { delete window.caches; });
    await page.reload();
    await page.click('#openAudio');
    await page.getByText('الحفظ بدون إنترنت غير متاح في هذا المتصفح.').waitFor();
    assert.equal(await rows.count(), 4);
    assert.equal(await rows.locator('.lecture-save').count(), 0);
    await page.close();
    console.log('PASS offline audio, CORS, cancel, quota, reconciliation, MIME, stale reads, resume and removal');
}

async function audioUi(browser) {
    const page = await catalogPage(browser);
    await serveAudio(page);
    let ui;
    const titles = ['مدخل إلى علوم القرآن', 'التدبّر في آيات الكتاب', 'المحكم والمتشابه', 'الوقف والابتداء', 'أسباب النزول'];
    const tracks = titles.map((title, i) => ({
        title, reciter: i ? 'الشيخ علي' : 'أَحْمَد', category: 'دروس في التفسير',
        series: i < 3 ? 'علوم القرآن' : '', duration: ['01:36', '32:18', '46:09', '1:34:30', '28:05'][i],
        url: trackUrl + '?' + i
    }));
    await page.route('**/audio.json', route => route.fulfill({ json: tracks }));
    await page.route('**/remote-config.json*', route => route.fulfill({ json: {
        ...fixture, audioUiConfig: ui, uiLabels: { audio: 'الصوتيات والمحاضرات' }, uiVisibility: { assistant: false }
    } }));
    const catalog = page.locator('#audioCatalog');
    const rows = catalog.locator('article');
    const search = catalog.getByRole('searchbox');
    const top = catalog.locator(':scope > .lecture-now');
    const saved = catalog.locator('.lecture-saved');
    const open = async options => {
        ui = options;
        await page.goto(base);
        await page.click('#openAudio');
        await search.waitFor();
        assert.equal(await page.locator('#audioView h1').textContent(), 'الصوتيات والمحاضرات');
        assert.equal(await page.locator('[data-ui=assistant]:visible').count(), 0);
    };
    const start = async () => {
        await rows.first().locator('.lecture-play').click();
        await page.waitForFunction(() => activeAudio?.readyState >= 2 && !activeAudio.paused);
        return page.locator('audio').elementHandle();
    };
    const continuous = async audio => {
        assert.equal(await page.locator('audio[preload=none]:not([controls])').count(), 1);
        assert.ok(await audio.evaluate(el => el === activeAudio && el.isConnected && !el.paused && el.currentTime > 0));
        assert.ok(await catalog.locator('.lecture-now').evaluate(el =>
            !['fixed', 'sticky', 'absolute'].includes(getComputedStyle(el).position)));
    };
    for (const layoutStyle of ['folders', 'cards', 'list']) {
        for (const [density, playerScale] of [['compact', .5], ['normal', 1], ['large', 2]]) {
            await open({ layoutStyle, density, playerScale, defaultExpanded: true,
                savedTabPosition: 'belowSearch', nowPlayingPosition: 'inline' });
            assert.equal(await catalog.getAttribute('data-layout'), layoutStyle);
            assert.equal(await catalog.getAttribute('data-density'), density);
            assert.equal(await catalog.locator('.lecture-search + .lecture-saved').count(), 1);
            assert.equal(await rows.count(), titles.length);
            assert.equal(await catalog.locator('.lecture-folder').count(), layoutStyle === 'folders' ? 2 : 0);
            const audio = await start();
            await rows.first().locator('.lecture-now').waitFor();
            assert.equal(await catalog.locator('.lecture-jump').count(), 2);
            assert.equal(await catalog.locator('.lecture-speed').count(), 1);
            assert.equal(await catalog.locator('.lecture-duration').count(), titles.length - 1);
            assert.equal(await catalog.locator('.lecture-save').count(), titles.length);
            assert.equal(await catalog.locator('.lecture-info p').count(), titles.length);
            const scale = Math.min(1.2, Math.max(.9, playerScale));
            const size = await catalog.locator('.lecture-controls .lecture-play').evaluate(b => b.offsetWidth);
            assert.equal(size, Math.round(Math.max(44, 48 * scale)));
            for (const theme of ['light', 'dark']) {
                await page.evaluate(theme => {
                    setReadingTheme('theme-' + theme);
                    applyPalettePreset(theme === 'light' ? 'paper' : 'royal');
                }, theme);
                assert.deepEqual(await catalog.evaluate(el => [document.documentElement, el, ...el.querySelectorAll('*')]
                    .filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
                    .map(n => n.className)), [], layoutStyle + ' ' + density + ' ' + theme);
                assert.ok(await catalog.locator('.lecture-controls button').evaluateAll(buttons =>
                    buttons.every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44) &&
                    buttons.every(b => Math.abs(b.offsetTop + b.offsetHeight / 2 -
                        (buttons[0].offsetTop + buttons[0].offsetHeight / 2)) <= 1)));
                if ((layoutStyle === 'cards' && density === 'large') || (layoutStyle === 'list' && density === 'compact')) {
                    await audio.evaluate(el => { el.currentTime = 35; });
                    await page.waitForFunction(() => activeAudio.currentTime >= 35 && !activeAudio.seeking);
                    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
                    await capture(page, 'audio-' + layoutStyle + '-' + theme);
                }
            }
            if (density !== 'large') continue;
            if (layoutStyle === 'folders') {
                const series = catalog.locator('.lecture-series .lecture-folder');
                await series.click();
                await top.locator('.lecture-scrub').waitFor();
                await continuous(audio);
                await series.click();
            }
            await search.fill('المحكم');
            await top.locator('.lecture-scrub').waitFor();
            await continuous(audio);
            await search.fill('');
            await rows.first().locator('.lecture-now').waitFor();
            await saved.click();
            await top.locator('.lecture-scrub').waitFor();
            await saved.click();
            await rows.first().locator('.lecture-scrub').waitFor();
            await continuous(audio);
        }
    }
    await open({ layoutStyle: 'unknown', density: [], defaultExpanded: 'true', playerScale: '1.2' });
    assert.equal(await catalog.getAttribute('data-layout'), 'folders');
    assert.equal(await catalog.getAttribute('data-density'), 'normal');
    assert.equal(await rows.count(), 0);
    assert.equal(await catalog.locator('.lecture-saved + .lecture-search').count(), 1);
    await page.evaluate(async url => {
        const cache = await caches.open('offline-audio-v1');
        await cache.put(url, new Response('cached'));
        await cache.put('https://audio.test/orphan.mp3', new Response('orphan'));
    }, tracks[1].url);
    for (const layoutStyle of ['folders', 'cards', 'list']) {
        await open({ layoutStyle, defaultExpanded: true, showOfflineSave: false, showSpeedControl: false,
            showSeekButtons: false, showSpeaker: false, showDuration: false });
        await start();
        await top.waitFor();
        assert.equal(await rows.locator('.lecture-save:visible, .lecture-jump, .lecture-speed, .lecture-info p, .lecture-duration').count(), 0);
        assert.doesNotMatch(await catalog.locator('.lecture-time').textContent(), /\//);
        await search.fill('احمد');
        await page.waitForFunction(() => document.querySelectorAll('.audio-item').length === 1);
        assert.equal(await rows.locator('h3').textContent(), titles[0]);
        await saved.click();
        assert.equal(await rows.count(), 2);
        assert.equal(await rows.locator('.lecture-save:visible').count(), 2);
        await saved.click();
        assert.equal(await rows.locator('.lecture-save:visible').count(), 0);
    }
    // The last valid snapshot is reused even when the network returns invalid JSON data.
    await page.route('**/remote-config.json*', route => route.fulfill({ json: {} }));
    await open(undefined);
    assert.equal(await catalog.getAttribute('data-layout'), 'list');
    await saved.click();
    for (const title of ['orphan.mp3', titles[1]]) {
        const remove = rows.filter({ hasText: title }).locator('.lecture-save');
        await remove.click();
        assert.equal(await remove.textContent(), 'حذف؟');
        await remove.click();
        await remove.waitFor({ state: 'hidden' });
    }
    assert.ok(await saved.isHidden());
    assert.equal(await rows.count(), titles.length);
    assert.equal(await page.evaluate(async () => (await (await caches.open('offline-audio-v1')).keys()).length), 0);
    await page.close();
    console.log('PASS audio layouts, density, scale, inline fallback, cache, visibility and two-tap deletion at 360px');
}

async function audioFolders(browser) {
    const page = await catalogPage(browser);
    await page.route('**/remote-config.json*', route => route.fulfill({ json: {
        ...fixture, audioUiConfig: { nowPlayingPosition: 'inline' }
    } }));
    const requests = [];
    await serveAudio(page, requests);
    const titles = ['مدخل إلى علوم القرآن', 'التدبّر في آيات الكتاب', 'أسباب النزول', 'المحكم والمتشابه', 'الوقف والابتداء'];
    const tracks = Array.from({ length: 120 }, (_, i) => ({
        id: 'lesson-' + i, url: trackUrl + '?' + i, title: titles[i] || 'المجلس ' + i,
        reciter: i < 5 ? 'الشيخ أحمد' : '', duration: i < 5 ? ['32:18', '01:36', '46:09', '1:34:30', '28:05'][i] : '',
        category: i < 105 ? 'دروس في التفسير' : i < 117 ? 'السيرة' : i < 119 ? 'الزيارات' : '',
        series: i < 5 ? 'علوم القرآن' : i < 105 ? 'تفسير السور' : ''
    }));
    tracks[119].title = 'إِضَاءَة على الهُدَى ١٢';
    await page.route('**/audio.json', route => route.fulfill({ json: tracks }));
    await page.goto(base);
    await page.evaluate(() => {
        localStorage['jal5is_audio_position:lesson-0'] = '141';
        localStorage['jal5is_audio_position:lesson-119'] = '28';
    });
    await page.click('#openAudio');
    const view = page.locator('#audioView');
    const folder = view.locator('.lecture-folder');
    const rows = view.locator('.audio-item');
    await folder.first().waitFor();
    assert.deepEqual(await folder.locator('small').allTextContents(),
        ['105 مقاطع', '5 مقاطع', '100 مقطع', '12 مقطعاً', 'مقطعان', 'مقطع واحد']);
    assert.equal(await folder.last().locator('span').textContent(), 'متفرقات');
    assert.equal(await rows.count(), 0);
    assert.equal(await view.locator('[aria-expanded=true]').count(), 0);
    assert.equal(await page.locator('audio[hidden][preload=none]:not([src])').count(), 1);
    const filter = view.getByRole('searchbox');
    const original = await filter.elementHandle();
    await filter.fill('ا');
    await delay(260);
    assert.equal(await rows.count(), 0);
    assert.equal(await view.locator('[aria-expanded=true]').count(), 0);
    await filter.fill('اضاءه علي الهدي 12');
    assert.equal(await rows.count(), 0);
    await rows.first().waitFor();
    assert.equal(await rows.count(), 1);
    assert.equal(await rows.first().locator('.lecture-progress').count(), 0);
    assert.equal(await folder.last().getAttribute('aria-expanded'), 'true');
    await filter.fill('لا يطابق أي مقطع');
    await view.getByText('لا توجد نتائج').waitFor();
    assert.ok(await original.evaluate(el => document.activeElement === el));
    await filter.fill('');
    await folder.first().click();
    assert.equal(await rows.count(), 0);
    await folder.nth(1).click();
    assert.deepEqual(await view.locator('article:visible h3').allTextContents(), titles);
    assert.equal(await rows.first().locator('.lecture-progress').count(), 1);
    assert.deepEqual(requests, []);
    const active = rows.nth(1);
    await active.locator('.lecture-play').click();
    await page.waitForFunction(() => activeAudio?.readyState >= 2 && !activeAudio.paused);
    assert.ok(requests.some(r => r.range));
    assert.equal(await active.locator('.lecture-play').count(), 1);
    assert.ok(await active.locator('h3').evaluate(el => el.offsetWidth > 200));
    assert.equal(await view.locator('select, audio[controls], [aria-label*="كتم"], [aria-label*="mute" i], input[type=file]').count(), 0);
    assert.equal(await view.locator('input[type=range][dir=ltr], .lecture-time[dir=ltr], .lecture-controls[dir=ltr]').count(), 3);
    assert.ok(await active.locator('button').evaluateAll(buttons => buttons.length === 5 && buttons.every(b =>
        b.offsetHeight >= 44 && b.offsetWidth >= 44 && /[أ-ي]/.test(b.ariaLabel))));
    await active.locator('.lecture-speed').click();
    await folder.nth(1).click();
    const now = view.locator('#audioCatalog > .lecture-now');
    await now.getByText('يُشغَّل الآن').waitFor();
    await folder.nth(1).click();
    assert.ok(await now.isHidden());
    await folder.first().click();
    assert.ok(await now.isVisible());
    assert.ok((await now.textContent()).includes(titles[1]));
    assert.equal(await now.locator('.lecture-play').getAttribute('aria-label'), 'إيقاف مؤقت');
    await now.locator('.lecture-play').click();
    await page.waitForFunction(() => activeAudio.paused);
    await filter.fill('السيرة');
    await rows.nth(11).waitFor();
    assert.equal(await now.locator('.lecture-play').getAttribute('aria-label'), 'تشغيل');
    assert.equal(await view.locator('article:visible').count(), 12);
    assert.ok(await view.locator('*').evaluateAll(nodes => nodes.every(n =>
        !['fixed', 'sticky'].includes(getComputedStyle(n).position))));
    await filter.fill('');
    await folder.first().click();
    assert.ok(await now.isHidden());
    const slider = active.locator('input[type=range]');
    assert.equal(await slider.evaluate(el => getComputedStyle(el).touchAction), 'pan-y');
    const box = await slider.boundingBox();
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + 20);
    await page.evaluate(() => activeAudio.dispatchEvent(new Event('timeupdate')));
    assert.ok(await page.evaluate(() => activeAudio.currentTime < 5));
    assert.ok(Math.abs(Number(await slider.inputValue()) - 48) < 1, await slider.inputValue());
    await page.mouse.up();
    await page.waitForFunction(() => !activeAudio.seeking && Math.abs(activeAudio.currentTime - 48) < 1);
    assert.match(await active.locator('.lecture-time').textContent(), /^00:4[78] \/ 01:36$/);
    await slider.evaluate(el => {
        el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 }));
        el.dispatchEvent(new PointerEvent('pointercancel'));
        activeAudio.currentTime = 35;
    });
    await page.waitForFunction(() => document.querySelector('.lecture-scrub').valueAsNumber === 35);
    for (const [theme, preset] of [['dark', 'royal'], ['light', 'paper']]) {
        await page.evaluate(preset => applyPalettePreset(preset), preset);
        assert.ok(await view.evaluate(el => el.scrollWidth <= 360));
        await page.evaluate(() => document.getElementById('audioView').scrollIntoView({ behavior: 'instant' }));
        await capture(page, 'audio-series-' + theme);
    }
    await folder.last().click();
    await rows.last().locator('.lecture-play').click();
    await page.waitForFunction(() => activeAudio.currentTime >= 28 && !activeAudio.seeking);
    assert.deepEqual(await page.evaluate(() => [activeAudio.defaultPlaybackRate, activeAudio.playbackRate]), [1.25, 1.25]);
    await rows.first().locator('.lecture-play').click();
    assert.equal(await rows.last().locator('.lecture-duration').textContent(), '01:36');
    assert.equal(await rows.last().locator('.lecture-progress').count(), 1);
    await folder.nth(2).click();
    const second = view.locator('.lecture-series').nth(1);
    assert.equal(await second.locator('article').count(), 100);
    await second.locator('.lecture-play').last().click();
    await page.waitForFunction(() => activeAudio?.title === 'المجلس 104' && activeAudio.readyState >= 2);
    await filter.fill('مج');
    await view.getByText('عرض المزيد').waitFor();
    assert.equal(await rows.count(), 50);
    assert.ok(await original.evaluate(el => document.activeElement === el));
    assert.ok(await now.isVisible());
    assert.match(await now.textContent(), /المجلس 104/);
    await view.getByText('عرض المزيد').click();
    assert.equal(await rows.count(), 100);
    assert.ok(await now.isHidden());
    await view.getByText('عرض المزيد').click();
    assert.equal(await rows.count(), 114);
    assert.ok(await view.getByText('عرض المزيد').isHidden());
    await filter.fill('');
    assert.equal(await rows.count(), 106);
    assert.equal(await folder.nth(3).getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('audio').count(), 1);
    await page.close();
    console.log('PASS 120 lectures, lazy folders, normalized search, custom controls, hidden playback and themes');
}

async function audioSeries(browser) {
    const page = await catalogPage(browser);
    const attack = '<img src=x onerror=window.injected=1>';
    const category = 'العقيدة ' + attack, series = 'مشتركة ' + attack;
    const tracks = [
        { category, series, title: attack, reciter: attack },
        { category, title: 'مباشر', series: '  ', speaker: 'مصطفى' },
        { category: 'الفقه', series, title: 'مستقل' },
        { category, series, title: 'الثاني' },
        { category: ' ', title: 'متفرقات' }
    ].map((item, i) => ({ ...item, url: trackUrl + '?' + i }));
    await page.route('**/audio.json', route => route.fulfill({ json: tracks }));
    await page.goto(base);
    await page.click('#openAudio');
    const catalog = page.locator('#audioCatalog');
    const categories = catalog.locator('.lecture-category');
    const folders = catalog.locator('.lecture-folder');
    const rows = catalog.locator('article h3');
    await categories.first().waitFor();
    assert.deepEqual(await folders.locator('span').allTextContents(), [category, series, 'الفقه', series, 'متفرقات']);
    await folders.first().click();
    assert.deepEqual(await rows.allTextContents(), ['مباشر']);
    await folders.nth(1).click();
    assert.deepEqual(await rows.allTextContents(), [attack, 'الثاني', 'مباشر']);
    assert.equal(await catalog.locator('article p').first().textContent(), attack);
    const filter = catalog.getByRole('searchbox');
    await filter.fill('مشتركه');
    await catalog.getByText('مستقل').waitFor();
    assert.deepEqual(await rows.allTextContents(), [attack, 'الثاني', 'مستقل']);
    assert.equal(await categories.nth(1).locator('article').count(), 1);
    await folders.first().click();
    await filter.fill('مصطفي');
    await catalog.getByText('مباشر').waitFor();
    assert.equal(await rows.count(), 1);
    await filter.fill('');
    assert.deepEqual(await rows.allTextContents(), [attack, 'الثاني', 'مباشر']);
    assert.equal(await folders.nth(2).getAttribute('aria-expanded'), 'false');
    assert.equal(await catalog.locator('img').count(), 0);
    assert.equal(await page.evaluate(() => window.injected), undefined);
    await page.close();
    console.log('PASS category-scoped series, mixed row order, escaped metadata, speaker and search state');
}

async function resumeSafety(browser) {
    const page = await audioPage(browser);
    checkConsole(page);
    await serveAudio(page);
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'mediaSession', { value: undefined });
        localStorage['jal5is_audio_position:saved'] = '42';
        window.writes = [];
        const put = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            if (key.startsWith('jal5is_audio_position:')) writes.push([key.split('?').at(-1), Number(value)]);
            put.call(this, key, value);
        };
    });
    await page.route('**/audio.json', route => route.fulfill({ json: ['saved', 'fresh'].map(id =>
        ({ id, title: id, url: trackUrl + '?' + id })) }));
    await page.goto(base);
    await page.click('#openAudio');
    const rows = page.locator('.audio-item');
    await page.click('.lecture-folder');
    await rows.first().waitFor();
    // Interrupt the resume seek before seeked. Simulate a player that still reports zero.
    await page.evaluate(() => {
        const audio = document.querySelector('audio');
        audio.addEventListener('loadedmetadata', () => {
            Object.defineProperty(audio, 'currentTime', { configurable: true, value: 0 });
            audio.pause();
            audio.dispatchEvent(new Event('pause'));
            document.querySelectorAll('.audio-item .lecture-play')[1].click();
            delete audio.currentTime;
        }, { once: true });
    });
    await rows.first().locator('.lecture-play').click();
    await page.waitForFunction(() => activeAudio.title === 'fresh' && activeAudio.readyState >= 2);
    assert.deepEqual(await page.evaluate(() => writes.filter(([id]) => id === 'saved')), []);
    await page.evaluate(() => { activeAudio.currentTime = 23; });
    await page.waitForFunction(() => Number(localStorage['jal5is_audio_position:https://audio.test/silence.wav?fresh']) >= 23);
    await page.evaluate(() => {
        const audio = activeAudio;
        audio.play = () => new Promise((resolve, reject) => { window.failPlay = reject; });
    });
    await rows.first().locator('.lecture-play').click();
    await page.getByText('جارٍ التحميل...').waitFor();
    await page.evaluate(() => failPlay(new Error('Playback failed')));
    await page.getByText('يتطلب اتصالاً بالإنترنت لتشغيل الصوت').waitFor();
    await page.evaluate(() => {
        const audio = document.querySelector('audio');
        delete audio.play;
        audio.addEventListener('loadstart', () => {
            audio.dispatchEvent(new Event('seeked'));
            document.dispatchEvent(new Event('visibilitychange'));
        }, { once: true });
    });
    await page.getByText('إعادة المحاولة').click();
    await page.waitForFunction(() => activeAudio?.currentTime >= 42 && !activeAudio.seeking);
    assert.ok(await page.evaluate(() => writes.every(([id, time]) => id !== 'saved' || time >= 42)));
    await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        writes.length = 0;
        document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.ok(await page.evaluate(() => writes.some(([id, time]) => id === 'saved' && time >= 42)));
    await page.evaluate(() => {
        activeAudio.pause();
        activeAudio.currentTime = 0;
    });
    await page.waitForFunction(() => !activeAudio.seeking);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    assert.ok(await page.evaluate(() => writes.every(([, time]) => time > 0)));
    await page.evaluate(() => {
        activeAudio.play = () => new Promise((resolve, reject) => { window.rejectStale = reject; });
    });
    await rows.last().locator('.lecture-play').click();
    await page.evaluate(() => { delete activeAudio.play; });
    await rows.first().locator('.lecture-play').click();
    await page.evaluate(() => rejectStale(new Error('Previous source')));
    await page.waitForFunction(() => activeAudio?.currentTime >= 42 && !activeAudio.paused);
    await page.evaluate(() => {
        activeAudio.pause();
        activeAudio.play = () => Promise.reject(new DOMException('Interrupted', 'AbortError'));
    });
    await rows.first().locator('.lecture-play').click();
    assert.equal(await page.locator('.lecture-retry').count(), 0);
    await page.close();
    console.log('PASS interrupted resume, first save, failed play, retry, stale rejection, hidden save and absent Media Session');
}

async function lectures(browser) {
    const page = await audioPage(browser);
    const checkStorage = await watchStorage(page, ['offline-audio-v1']);
    await serveAudio(page);
    await page.route('**/audio.json', route => route.fulfill({ json: [
        { id: 'one', title: 'مقدمة', reciter: 'أحمد', series: 'دروس', category: 'فقه', url: trackUrl },
        { id: 'two', title: 'الدرس الثاني', category: 'فقه', series: 'دروس', url: trackUrl + '?b' },
        { title: 'تفسير', category: 'القرآن', url: trackUrl + '?c' }
    ] }));
    const first = page.locator('audio').first();
    const position = id => page.evaluate(url => localStorage.getItem('jal5is_audio_position:' + url),
        id === 'one' ? trackUrl : trackUrl + '?b');
    await page.goto(base);
    await page.click('#openAudio');
    await first.waitFor({ state: 'attached' });
    assert.deepEqual(await page.locator('.lecture-folder span').allTextContents(), ['فقه', 'دروس', 'القرآن']);
    assert.equal(await page.locator('audio[preload=none]').count(), 1);
    const startFirst = async () => {
        await page.locator('.lecture-folder').first().click();
        await page.locator('.lecture-series .lecture-folder').click();
        await page.locator('.lecture-play').first().click();
        await page.waitForFunction(() => activeAudio?.readyState >= 2 && !activeAudio.seeking);
    };
    await startFirst();
    const controls = page.locator('.audio-item .lecture-controls');
    const speed = controls.locator('.lecture-speed');
    for (const rate of ['1x', '1.25x', '1.5x', '2x', '1x', '1.25x']) {
        assert.equal(await speed.textContent(), rate);
        await speed.click();
    }
    await page.waitForFunction(() => activeAudio.playbackRate === 1.5);
    await page.waitForFunction(url => Number(localStorage['jal5is_audio_position:' + url]) > 0, trackUrl);
    await first.evaluate(a => a.pause());
    await page.waitForFunction(url => Math.abs(activeAudio.currentTime - Number(localStorage['jal5is_audio_position:' + url])) < .01, trackUrl);
    const before = await first.evaluate(a => a.currentTime);
    await controls.getByLabel('تقديم 15 ثانية').click();
    assert.ok(Math.abs((await first.evaluate(a => a.currentTime)) - before - 15) < .01);
    await controls.getByLabel('رجوع 15 ثانية').click();
    assert.ok(Math.abs((await first.evaluate(a => a.currentTime)) - before) < .01);
    await controls.getByLabel('رجوع 15 ثانية').click();
    assert.equal(await first.evaluate(a => a.currentTime), 0);
    await controls.getByLabel('تقديم 15 ثانية').click();
    await first.evaluate(a => a.play());
    const filter = page.getByRole('searchbox', { name: 'تصفية الصوتيات' });
    await filter.fill('تفسير');
    await page.locator('.lecture-now .lecture-controls [aria-label="إيقاف مؤقت"]').waitFor();
    assert.equal(await page.locator('.audio-item:visible').count(), 1);
    assert.equal(await first.evaluate(a => a.paused), false);
    await filter.fill('احمد');
    await controls.waitFor();
    await filter.fill('دروس');
    await page.locator('.audio-item').nth(1).waitFor();
    assert.equal(await page.locator('.audio-item:visible').count(), 2);
    await filter.fill('غير موجود');
    await page.getByText('لا توجد نتائج').waitFor();
    await page.click('#navHomeBtn');
    assert.equal(await page.locator('audio:visible, .lecture-controls:visible').count(), 0);
    assert.equal(await page.locator('audio:not(#audioCatalog audio)').count(), 0);
    await page.reload();
    const saved = Number(await position('one'));
    assert.ok(saved >= 15 && saved < 25);
    await page.click('#openAudio');
    await startFirst();
    assert.ok(Math.abs(await first.evaluate(a => a.currentTime) - saved) < 1);
    await page.locator('.audio-item').nth(1).locator('.lecture-play').click();
    await page.waitForFunction(() => activeAudio.title === 'الدرس الثاني' && activeAudio.readyState >= 2 && activeAudio.currentTime < 2);
    await page.evaluate(() => { activeAudio.currentTime = 95.8; });
    await page.waitForFunction(() => activeAudio === null);
    assert.equal(await position('two'), null);
    assert.ok(Number(await position('one')) >= saved);
    await page.locator('.lecture-play').first().click();
    await page.waitForFunction(() => activeAudio?.currentTime >= 15 && !activeAudio.seeking);
    await first.evaluate(a => { a.currentTime = 95.8; });
    await page.waitForFunction(() => activeAudio === null);
    assert.equal(await position('one'), null);
    await page.click('#navHomeBtn');
    await page.click('#settingsLink');
    await page.uncheck('#resumeAudio');
    await page.reload();
    assert.equal(await page.isChecked('#resumeAudio'), false);
    await page.evaluate(url => localStorage.setItem('jal5is_audio_position:' + url, '12'), trackUrl);
    await page.click('#back');
    await page.click('#openAudio');
    await startFirst();
    assert.ok(await first.evaluate(a => a.currentTime < 2));
    await first.evaluate(a => { a.currentTime = 6; a.pause(); });
    await page.reload();
    assert.equal(await position('one'), '12');
    await checkStorage();
    await page.close();
    console.log('PASS grouped inline audio, filtering, speed, seeks, periodic/pause/exit resume, completion, opt-out and storage isolation');
}

async function offlinePicker(browser) {
    assert.equal(config.offlineDownloads.allowAll, false);
    const page = await makePage(browser, 'allow');
    checkConsole(page);
    const books = require('../offline-manifest.json').books.map(b => ({ ...b }));
    const special = books.find(b => b.id === 'add_01');
    special.category = 'إِضَاءَة على الهُدَى ١٢';
    special.title = 'آدَاب الزِّيَارَة ٣';
    books.sort((a, b) => a.title.localeCompare(b.title, 'ar'));
    const categories = [...new Set(books.map(b => b.category))];
    const downloads = [];
    page.on('request', req => {
        if (req.headers()['x-offline-download']) downloads.push(req.url());
    });
    await page.route('**/remote-config.json*', route => route.fulfill({ json: {
        ...fixture, offlineDownloads: { enabled: false, allowAll: true }
    } }));
    await page.route('**/offline-manifest.json', route => route.fulfill({ json: { books } }));
    await page.goto(base + 'settings.html');
    await page.evaluate(() => configReady);
    assert.ok(await page.isHidden('#downloads'));
    await page.locator('#webVersion').click({ clickCount: 7 });
    const choose = page.locator('#chooseDownload');
    const panel = page.locator('#downloadPicker');
    const rows = page.locator('#downloadOptions button');
    const search = panel.getByRole('searchbox');
    const download = page.locator('#downloadSelection');
    await choose.waitFor();
    assert.equal(await page.locator('#downloads select, #downloadAll, #downloads dialog').count(), 0);
    assert.doesNotMatch(await page.locator('#downloads').textContent(), /تحميل كل المكتبة/);
    assert.equal(await choose.textContent(), 'اختيار قسم أو كتاب');
    assert.ok(await download.isDisabled());
    assert.ok(await panel.isHidden());
    assert.equal(await rows.count(), 0);
    await page.evaluate(() => {
        for (const id of ['downloadSelection', 'resumeDownload', 'restoreDownloads']) document.getElementById(id).onclick();
    });
    await choose.click();
    assert.equal(await choose.getAttribute('aria-expanded'), 'true');
    assert.ok(await search.evaluate(el => el !== document.activeElement));
    assert.deepEqual(await rows.evaluateAll(nodes => nodes.map(n => n.value)), [...categories, ...books.map(b => b.id)]);
    assert.ok(await rows.evaluateAll(nodes => nodes.every(n => !n.disabled && n.offsetHeight >= 44)));
    assert.ok(await panel.evaluate(el => getComputedStyle(el).position === 'static' &&
        el.querySelector('#downloadOptions').scrollHeight > el.querySelector('#downloadOptions').clientHeight));
    await search.fill('اضاءه علي الهدي 12');
    assert.deepEqual(await panel.locator('button:visible').evaluateAll(nodes => nodes.map(n => n.value)),
        [special.category, special.id]);
    await search.fill('اداب الزياره 3');
    assert.equal(await panel.locator('button:visible').count(), 1);
    await search.fill('لا شيء هنا');
    await panel.getByText('لا توجد نتائج').waitFor();
    assert.ok(await download.isDisabled());
    await search.fill('تفسير القمي');
    await panel.locator('[value=qmy_01]').click();
    assert.ok(await panel.isHidden());
    assert.match(await choose.textContent(), /تفسير القمي/);
    assert.ok(await download.isEnabled());
    await choose.click();
    assert.equal(await rows.locator('svg:visible').evaluateAll(nodes => nodes.filter(el =>
        getComputedStyle(el).visibility === 'visible').length), 1);
    await search.fill('تفسير');
    await panel.locator('[data-field=category]:visible').first().click();
    assert.equal(await choose.textContent(), 'تفسير أهل البيت');
    assert.ok(await panel.isHidden());
    await choose.click();
    await search.fill('تفسير');
    await page.evaluate(() => document.getElementById('downloads').scrollIntoView());
    for (const theme of ['dark', 'light']) {
        if (theme === 'light') await page.evaluate(() => {
            localStorage.reading_theme = 'theme-sepia';
            applyTheme();
        });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await capture(page, 'picker-' + theme);
    }
    await search.press('Escape');
    assert.ok(await panel.isHidden());
    assert.deepEqual(downloads, []);
    assert.deepEqual(await page.evaluate(async () => [await caches.keys(), await indexedDB.databases()]), [[], []]);

    // Seed old queues both before and after some books completed. Neither may restart.
    const total = books.flatMap(b => b.files).length;
    for (const job of [
        { queue: books.map(b => b.id), total },
        { queue: ['qmy_01'], total },
        { queue: ['qmy_01', 'add_01'], total: 3 }
    ]) {
        await page.evaluate(({ queue, total }) => new Promise((resolve, reject) => {
            const open = indexedDB.open('jal5is-downloads-v1', 1);
            open.onupgradeneeded = () => open.result.createObjectStore('state');
            open.onsuccess = () => {
                const tx = open.result.transaction('state', 'readwrite');
                tx.objectStore('state').put({ books: {}, queue, total }, 'downloads');
                tx.oncomplete = resolve;
                tx.onabort = reject;
                open.result.close();
            };
        }), job);
        await page.reload();
        await choose.waitFor();
        assert.ok(await download.isDisabled());
        assert.ok(await page.isHidden('#resumeDownload'));
        await page.evaluate(() => document.getElementById('resumeDownload').click());
        assert.equal(await page.locator('#downloadAll').count(), 0);
        assert.equal(await page.evaluate(() => caches.has('offline-books-v1')), false);
    }
    assert.deepEqual(downloads, []);
    await page.close();
    console.log('PASS lazy inline picker, category and book order, filtering, selection, themes, empty and legacy full queues');
}

async function metadataFallback(browser) {
    const page = await makePage(browser);
    await page.route('**/data/books/**', route => route.fulfill({ json: {
        pages: [{ page_number: 1, content: 'صفحة تجريبية' }]
    } }));
    const track = { title: 'عنوان جديد', url: trackUrl, series: 'دروس' };
    const fresh = { ...fixture, offlineDownloads: { enabled: true, allowAll: false } };
    let valid = true;
    await page.route('**/remote-config.json*', route => route.fulfill({ json: valid ? fresh : { offlineDownloads: 'bad' } }));
    await page.route('**/audio.json', route => route.fulfill({ json: valid ?
        [track, null, { title: 'bad', url: 'javascript:void(0)' }] : [{ url: trackUrl }] }));
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'onLine', { get: () => false });
        if (!localStorage.jal5is_audio_catalog) localStorage.jal5is_audio_catalog = '[]';
    });
    for (valid of [true, false]) {
        await page.goto(base + '?book=qmy_01');
        await page.waitForSelector('#saveOffline:enabled');
        await page.evaluate(() => showView('audioView'));
        await page.locator('.lecture-folder').first().click();
        await page.locator('.lecture-series .lecture-folder').click();
        await page.getByText(track.title).waitFor();
        assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.jal5is_audio_catalog)), [track]);
        assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.jal5is_remote_config_cache)), fresh);
        await page.evaluate(() => {
            document.querySelector('audio').play = () => Promise.reject(new DOMException('Interrupted', 'AbortError'));
        });
        await page.click('.lecture-play');
        assert.equal(await page.locator('.lecture-retry').count(), 0);
    }
    await page.close();
    console.log('PASS validated config and audio snapshots, network wins despite offline hint, AbortError ignored');
}

async function reader(browser) {
    const page = await makePage(browser, 'allow');
    await page.goto(base + '?book=qmy_01&page=١&occ=٢');
    await page.waitForFunction(() => currentBookPages.length && location.search.includes('occ=2'));
    const paths = await page.evaluate(() => Object.values(allBooksManifest).map(book => book._bookPath));
    assert.ok(paths.length > 500);
    for (const file of paths) assert.ok(fs.existsSync(path.resolve(root, decodeURIComponent(file))), file);
    const pages = JSON.parse(fs.readFileSync(path.resolve(root, 'data/books/root/qmy_01.json'))).pages;
    assert.equal(await page.evaluate(() => currentBookPages[currentPageIndex - 1].content),
        pages.filter(p => Number(p.page_number) === 1)[1].content);
    await page.evaluate(() => {
        saveHighlight({ text: 'نص', color: 'hl-yellow', occurrence: 0 });
        prevPage();
    });
    await page.waitForFunction(() => location.search.includes('occ=1'));
    assert.equal(await page.evaluate(() => getStoredHighlights(currentBookPages[currentPageIndex - 1]).length), 0);
    await page.fill('#inlineJumpInput', '١');
    await page.press('#inlineJumpInput', 'Enter');
    await page.selectOption('#inlineOccurrence', '2');
    await page.waitForFunction(() => location.search.includes('occ=2'));
    const link = page.url();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.goto(base + 'settings.html');
    await page.locator('#webVersion').click({ clickCount: 7 });
    await page.click('#chooseDownload');
    await page.click('#downloadOptions [data-field=id][value=qmy_01]');
    assert.ok(await page.isHidden('#downloadPicker'));
    await page.click('#downloadSelection');
    await page.getByText(/اكتمل التحميل/).waitFor();
    await page.goto(link);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const save = page.locator('#readerTopBar #saveOffline');
    const stored = 'محفوظ بدون إنترنت';
    const absent = 'حفظ بدون إنترنت';
    await page.waitForFunction(label => document.querySelector('#saveOffline')?.getAttribute('aria-label') === label, stored);
    await save.click();
    await page.waitForFunction(() => document.querySelector('#saveOffline')?.getAttribute('aria-label') === 'اضغط مجدداً للحذف');
    await page.waitForFunction(label => document.querySelector('#saveOffline')?.getAttribute('aria-label') === label, stored);
    await page.evaluate(async () => {
        await loadAndOpenBook('add_01');
        await loadAndOpenBook('qmy_02');
    });
    await page.waitForSelector('#saveOffline[data-book=qmy_02][data-saved=true]:enabled');
    await page.evaluate(async () => {
        const state = await OfflineStore.database();
        window.savedState = state;
        await OfflineStore.database({ ...state, books: {} });
        dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    await page.waitForFunction(label => document.querySelector('#saveOffline')?.getAttribute('aria-label') === label, absent);
    await page.evaluate(async () => {
        await OfflineStore.database(savedState);
        const cache = await caches.open(OfflineStore.BOOKS);
        window.volume = await cache.match('./data/books/root/qmy_01.json');
        await cache.delete('./data/books/root/qmy_01.json');
        dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    await page.waitForSelector('#saveOffline[data-saved=false]:enabled');
    await page.evaluate(async () => {
        await (await caches.open(OfflineStore.BOOKS)).put('./data/books/root/qmy_01.json', volume);
        dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    await page.waitForFunction(label => document.querySelector('#saveOffline')?.getAttribute('aria-label') === label, stored);
    await page.goto(link);
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForFunction(() => currentPageIndex === 2 && currentBookPages.length > 0);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.reading_history_v2)[0].totalPages), pages.length);
    await page.evaluate(() => showView('audioView'));
    await page.waitForSelector('#audioCatalog .lecture-folder');
    assert.equal(await page.locator('#audioCatalog audio').count(), 1);
    await page.goto(base + 'settings.html');
    await page.click('#removeDownloads');
    await page.click('#deleteDownloads');
    await page.getByText(/حُذفت الكتب/).waitFor();
    assert.equal(await page.evaluate(() => caches.has('offline-books-v1')), false);
    await page.close();
    console.log('PASS repeated printed pages, highlight isolation, real worker, offline reload, progress and removal');
}

async function navigation(browser) {
    const page = await makePage(browser);
    await page.addInitScript(() => {
        const original = window.fetch;
        window.bookSignals = [];
        window.fetch = (url, options) => {
            if (String(url).includes('/data/books/')) window.bookSignals.push(options.signal);
            return original(url, options);
        };
    });
    await page.goto(base);
    await page.waitForFunction(() => libraryManifestReady);
    await page.click('[data-home-filter=favorites]');
    assert.equal(await page.locator('#homeCategoryPills .active').getAttribute('data-home-filter'), 'favorites');
    await page.click('[data-home-filter=all]');
    assert.deepEqual(await page.locator('.nav-item span').allTextContents(),
        ['الرواق', 'التصنيفات', 'البحث العلمي', 'الوسوم']);
    for (const width of [320, 390, 860]) {
        await page.setViewportSize({ width, height: 800 });
        const widths = await page.locator('.nav-item').evaluateAll(items => items.map(el => el.offsetWidth));
        assert.equal(new Set(widths).size, 1);
        assert.equal(await page.locator('.header-actions-v2 button:visible').count(), 3);
        assert.equal(await page.locator('.header-actions-v2 a[href="settings.html"]:visible').count(), 1);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    let reading = false;
    await page.route('**/data/books/**', async route => {
        if (!reading || !route.request().url().endsWith('qmy_01.json')) await gate;
        await route.continue();
    });
    await page.evaluate(() => {
        openSearchWithMode('fulltext');
        document.getElementById('searchInput').value = 'كتاب';
        submitGlobalSearch();
    });
    await page.waitForFunction(() => bookSignals.length >= 5);
    await page.click('#stopSearch');
    assert.ok(await page.evaluate(() => bookSignals.every(signal => signal.aborted)));
    reading = true;
    await page.evaluate(() => {
        submitGlobalSearch();
        showView('homeView');
        loadAndOpenBook('jml_01');
        return loadAndOpenBook('qmy_01', '', [], 0, 1, '', null, 2);
    });
    release();
    await page.waitForFunction(() => !pendingBookLoads.size && location.search.includes('occ=2'));
    assert.ok(await page.evaluate(() => currentBookId === 'qmy_01' && !activeTextSearch &&
        !lastSearchResultsCache.length && currentBookPages.length === 416));
    await page.goBack();
    await page.waitForSelector('#homeView.active');
    await page.goForward();
    await page.waitForFunction(() => currentBookPages.length && currentPageIndex === 2);
    await page.close();
    console.log('PASS responsive navigation, abort, stop/restart, out-of-order loads and forward history');
}

const researchScripts = ['assistant-language.js', 'assistant-engine.js', 'assistant-library.js',
    'assistant-index.js', 'assistant-search.js'];

function checkAssistantAssets() {
    const source = name => fs.readFileSync(path.join(root, name), 'utf8');
    const assistant = ['assistant.html', 'assistant.css', 'research-assistant.js', ...researchScripts]
        .map(source).join('\n');
    const launcher = source('index.html').match(/<button[^>]+id="openResearchAssistant"[\s\S]+?<\/button>/)[0];
    assert.doesNotMatch(assistant + launcher, /[\p{Extended_Pictographic}\u2605\u2606\u2722-\u274b]|sparkle|fa-star|backdrop-filter/iu);
    for (const name of fs.readdirSync(root).filter(name => /\.(html|js|css)$/.test(name))) {
        assert.doesNotMatch(source(name), /\b(?:webkit)?speech\w*recognition|\bgetUserMedia\b/i, name);
    }
    const index = path.join(root, 'assets/assistant-index');
    const shards = fs.readdirSync(index).filter(name => /^\d+\.json$/.test(name));
    assert.equal(shards.length, 512);
    const { books, version } = JSON.parse(source('assets/assistant-index/catalog.json'));
    assert.equal(books.length, 524);
    for (let i = 0; i < shards.length; i++) {
        const shard = JSON.parse(source('assets/assistant-index/' + i + '.json'));
        assert.ok(shard.index === i && shard.version === version && Object.keys(shard.rows).length);
    }
    console.log('PASS assistant icon and input checks, catalog and all 512 shard headers');
}

async function lazyAssistant(browser) {
    checkAssistantAssets();
    const page = await makePage(browser, 'allow', true);
    const requests = [];
    // Include installation fetches made by the worker.
    const record = req => {
        const name = new URL(req.url, base).pathname.slice('/jal5is/'.length);
        if (name.includes('assistant')) requests.push(name);
    };
    server.on('request', record);
    try {
        await page.addInitScript(() => {
            if (!sessionStorage.upgradeTest) {
                sessionStorage.upgradeTest = '1';
                for (const name of ['jal5is-app-shell-v8', 'jal5is-app-shell-v9', 'another-origin-app',
                    'jal5is-offline-books-v1', 'jal5is-app-shell-v11']) caches.open(name);
            }
        });
        const start = base + '?appVersion=1.0.0';
        await page.goto(start);
        await page.waitForFunction(() => libraryManifestReady && navigator.serviceWorker.controller);
        assert.deepEqual(await page.evaluate(async () => (await caches.keys()).sort()),
            ['another-origin-app', 'jal5is-offline-books-v1', 'jal5is-offline-shell-v12']);
        assert.equal(await page.evaluate(() => caches.has('offline-books-v1')), false);
        assert.deepEqual(requests.sort(), ['assistant.css', 'assistant.html', 'research-assistant.js']);
        requests.length = 0;
        assert.equal(await page.locator('#researchAssistant, #researchForm, script[src*="assistant"]').count(), 0);
        const books = JSON.parse(fs.readFileSync(path.join(root, 'assets/assistant-books.json'), 'utf8'));
        const reader = await page.evaluate(() => searchIndex.filter(b => !b.pdf).map(({ id, title }) => {
            const book = allBooksManifest[id];
            const { series, volume, _bookPath: path } = book;
            const author = book.author || book.writer || book.authors || book.author_name;
            return { id, title, series, volume, ...(author && { author }), path };
        }));
        assert.deepEqual(books, reader);
        const button = page.locator('#openResearchAssistant');
        const box = await button.boundingBox();
        const x = Math.round(box.x + box.width / 2);
        const y = Math.round(box.y + box.height / 2);
        const client = await page.context().newCDPSession(page);
        const touch = (type, x, y) => client.send('Input.dispatchTouchEvent', {
            type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }]
        });
        await touch('touchStart', x, y);
        await touch('touchMove', x + 60, y - 60);
        assert.ok((await button.boundingBox()).x > box.x + 50);
        await touch('touchMove', x + 120, y - 120);
        await touch('touchEnd');
        const moved = await button.boundingBox();
        assert.ok(Math.abs(moved.x - box.x - 120) < 2 && Math.abs(moved.y - box.y + 120) < 2);
        assert.equal(page.url(), start);
        assert.deepEqual(requests, []);
        await page.reload();
        await page.waitForFunction(() => libraryManifestReady);
        assert.deepEqual(await button.boundingBox(), moved);
        await button.tap();
        await page.waitForURL(base + 'assistant.html');
        assert.deepEqual(requests.slice().sort(), ['assistant.css', 'assistant.html', 'research-assistant.js']);
        assert.equal(await page.locator('dialog, #dynamicBooksContainer, script[src*="main.js"]').count(), 0);
        assert.deepEqual(await page.evaluate(() => [typeof AssistantLanguage, typeof AssistantEngine,
            typeof AssistantIndex, typeof AssistantSearch, typeof searchIndex]), Array(5).fill('undefined'));
        assert.equal(await page.locator('#researchForm button').count(), 2);
        assert.equal(await page.locator('#researchForm button:visible').count(), 1);
        await page.fill('#researchQuestion', 'ومنهم قوم نصاب');
        await page.press('#researchQuestion', 'Enter');
        await page.waitForSelector('#askLibrary:visible', { timeout: 60000 });
        assert.match(await page.locator('.research-card blockquote').first().textContent(), /منهم قوم نصاب/);
        assert.deepEqual(requests.filter(name => researchScripts.includes(name)), researchScripts);
        assert.ok(requests.includes('assets/assistant-index/catalog.json'));
        assert.ok(requests.some(name => /assistant-index\/\d+\.json$/.test(name)));
        assert.ok(await page.evaluate(async () => {
            const entries = await Promise.all((await caches.keys()).map(async k => (await caches.open(k)).keys()));
            return !entries.flat().some(req => req.url.includes('/assets/assistant-') || req.url.includes('/data/books/'));
        }));
        await page.getByRole('link', { name: 'العودة إلى المكتبة' }).click();
        await page.waitForURL(base + 'index.html');
        assert.deepEqual(await button.boundingBox(), moved);
        await page.click('#settingsLink');
        await page.click('#replayTour');
        await page.waitForSelector('#welcomeTour');
        assert.deepEqual(await page.evaluate(async () => {
            const entries = await Promise.all((await caches.keys()).map(async k => (await caches.open(k)).keys()));
            return entries.flat().map(req => req.url.split('/').pop())
                .filter(url => /settings\.|tour\.js|remote-config\.json/.test(url)).sort();
        }), ['remote-config.json', 'settings.css', 'settings.html', 'settings.js', 'tour.js']);
    } finally {
        server.off('request', record);
        await page.close();
    }
    console.log('PASS cold start, worker upgrade, metadata parity, touch drag, persistence, tap, deferred query and return');
}

async function assistantRetry(browser) {
    const page = await makePage(browser);
    await page.route('**/assistant-index.js*', route => route.abort(), { times: 1 });
    await page.goto(base + 'assistant.html');
    const query = 'ومنهم قوم نصاب';
    await page.fill('#researchQuestion', query);
    await page.click('#askLibrary');
    await page.getByText('تعذّر إكمال البحث. أعد المحاولة.').waitFor();
    assert.equal(await page.inputValue('#researchQuestion'), query);
    await page.click('#askLibrary');
    await page.waitForSelector('.research-card');
    assert.equal(await page.locator('script[src*="assistant-engine.js"]').count(), 1);
    await page.close();
    console.log('PASS retry after partial assistant download without duplicate scripts');
}

async function assistant(browser) {
    const page = await makePage(browser, 'allow');
    await page.addInitScript(() => {
        window.bookRequests = [];
        window.persistentWrites = [];
        const fetch = window.fetch;
        window.fetch = (url, options) => {
            if (String(url).includes('/data/books/')) {
                bookRequests.push({ url: String(url), signal: options.signal, cache: options.cache });
            }
            return fetch(url, options);
        };
        for (const [object, methods] of [[IDBObjectStore, ['add', 'put', 'clear', 'delete']],
            [IDBCursor, ['update', 'delete']], [Cache, ['put', 'add', 'addAll', 'delete']]]) {
            for (const method of methods) {
                const original = object.prototype[method];
                object.prototype[method] = function (...args) {
                    persistentWrites.push(object.name + '.' + method);
                    return original.apply(this, args);
                };
            }
        }
    });
    await page.goto(base);
    await page.waitForFunction(() => libraryManifestReady && navigator.serviceWorker.controller);
    assert.equal(await page.evaluate(() => searchIndex.length), 524);
    assert.equal(await page.locator('#floatingGuide, #guideSpeechBubble').count(), 0);
    await page.getByRole('button', { name: 'المساعد البحثي الذكي' }).click();
    await page.waitForURL(base + 'assistant.html');
    const input = page.locator('#researchQuestion');
    const turns = page.locator('.research-turn');
    const latest = turns.last();
    const cards = latest.locator('.research-card');
    const done = () => page.waitForSelector('#askLibrary:visible', { timeout: 30000 });
    const newChat = page.getByRole('button', { name: 'محادثة جديدة' });
    const layout = () => page.evaluate(() => {
        const bounds = selector => document.querySelector(selector).getBoundingClientRect();
        const chat = bounds('#researchAssistant');
        const composer = bounds('#researchForm');
        const thread = bounds('#researchThread');
        const header = bounds('#researchAssistant header');
        return chat.height === innerHeight && composer.bottom <= innerHeight &&
            innerHeight - composer.bottom <= 24 && thread.bottom <= composer.top &&
            thread.top >= header.bottom && header.top === 0 &&
            document.getElementById('researchThread').scrollWidth <= thread.width + 1;
    });
    assert.ok(await page.isVisible('#researchWelcome'));
    assert.equal(await input.getAttribute('placeholder'), 'اسأل المكتبة...');
    assert.ok(await page.isDisabled('#askLibrary'));
    assert.ok(await layout());

    // Stall real requests, abort all in-flight reads and immediately run a scoped question.
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    // The worker forwards cache misses, so stall the context's network request.
    await page.context().route('**/data/books/**', async route => {
        await gate;
        await route.continue();
    });
    await page.getByRole('button', { name: 'حقوق الجار' }).click();
    await page.click('#askLibrary');
    await page.waitForFunction(() => bookRequests.length > 0);
    assert.ok(await latest.locator('progress').evaluate(p => p.max > 0 && p.max < 524));
    assert.ok(await latest.locator('.research-typing').isVisible());
    assert.ok(await latest.locator('progress').isVisible());
    assert.equal(await latest.locator('.research-user').textContent(), 'حقوق الجار');
    assert.ok(await page.isHidden('#researchWelcome'));
    assert.ok(await page.isHidden('#askLibrary'));
    assert.equal(await input.inputValue(), '');
    await page.getByRole('button', { name: 'إيقاف' }).click();
    assert.ok(await page.evaluate(() => bookRequests.every(r => r.signal.aborted)));
    assert.equal(await cards.count(), 0);
    assert.match(await latest.locator('.research-status').textContent(), /توقّف البحث/);
    assert.ok(await latest.locator('.research-typing').isHidden());
    await page.evaluate(() => { window.bookRequests = []; });

    // Reset must invalidate the running turn, even if its requests finish later.
    await input.fill('حقوق الجار في بحار الأنوار');
    await input.press('Enter');
    await page.waitForFunction(() => bookRequests.length > 0);
    assert.equal(await turns.count(), 2);
    await newChat.click();
    assert.ok(await page.evaluate(() => bookRequests.every(r => r.signal.aborted)));
    release();
    assert.equal(await turns.count(), 0);
    assert.ok(await page.isVisible('#researchWelcome'));
    await page.evaluate(() => { window.bookRequests = []; });
    await page.getByRole('button', { name: 'أحاديث عن بر الوالدين في الكافي' }).click();
    assert.equal(await input.inputValue(), 'أحاديث عن بر الوالدين في الكافي');
    await input.fill('هل يوجد أحاديث حول بِـرّ الوالدين في الكافي؟');
    await input.press('Enter');
    await done();
    assert.ok(await page.evaluate(() => bookRequests.length > 0 && bookRequests.length < 8 &&
        bookRequests.every(r => /\/(kafi_0[1-7]|rwdh_08)\.json$/.test(r.url) && r.cache === 'no-store')));
    assert.match(await cards.first().locator('blockquote').textContent(), /بر الوالدين/);
    const answers = await cards.evaluateAll(nodes => nodes.map(node => {
        const url = new URL(node.querySelector('a').href);
        return {
            id: url.searchParams.get('book'), page: Number(url.searchParams.get('page')),
            occurrence: Number(url.searchParams.get('occ') || 1), citation: node.querySelector('cite').textContent,
            excerpt: node.querySelector('blockquote').textContent, marks: node.querySelectorAll('mark').length
        };
    }));
    for (const { id, page: number, occurrence, citation, excerpt, marks } of answers) {
        const book = require(path.resolve(root, 'data/books/root', id + '.json'));
        const source = book.pages.filter(p => Number(p.page_number) === number)[occurrence - 1];
        assert.ok(source && marks > 0 && citation.includes(book.title) && citation.includes('ص ' + number));
        assert.ok(await page.evaluate(({ html, excerpt }) => {
            const template = document.createElement('template');
            template.innerHTML = html;
            return template.content.textContent.includes(excerpt);
        }, { html: source.content, excerpt }));
    }

    assert.equal(await turns.count(), 1);
    assert.ok(await layout());
    const first = await turns.first().innerText();
    await page.evaluate(() => { window.bookRequests = []; });
    await input.fill('أريد روايات عن فضل الصدقة للشيخ الصدوق');
    assert.equal(await turns.first().innerText(), first);
    await input.press('Enter');
    await done();
    assert.match(await latest.locator('.research-status').textContent(), /الشيخ الصدوق/);
    assert.match(await cards.first().locator('blockquote').textContent(), /فضل الصدقة/);
    assert.ok(await page.evaluate(() => bookRequests.length > 0 && bookRequests.length < 18 &&
        bookRequests.every(r => r.cache === 'no-store' && !r.url.includes('kafi_'))));
    assert.ok(await cards.locator('a[href*="book=yhdrh_02"]').count());

    assert.equal(await turns.count(), 2);
    assert.equal(await turns.first().innerText(), first);
    assert.ok(await page.evaluate(() => {
        const thread = document.getElementById('researchThread');
        const user = document.querySelector('.research-turn:last-child .research-user').getBoundingClientRect();
        return thread.scrollHeight > thread.clientHeight && thread.scrollTop > 0 &&
            user.top >= thread.getBoundingClientRect().top && user.bottom < thread.getBoundingClientRect().bottom;
    }));
    for (const [width, height] of [[320, 640], [844, 390], [1100, 760]]) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction(() => document.getElementById('researchAssistant').offsetHeight === innerHeight);
        await page.locator('#researchThread').evaluate(el => { el.scrollTop = el.scrollHeight; });
        assert.ok(await layout(), 'Pinned composer and header at ' + width + 'px');
    }
    await input.fill('أريد روايات عن غغغغغغغغ في تفسير القمي');
    await page.click('#askLibrary');
    await done();
    assert.equal(await cards.count(), 0);
    assert.match(await latest.locator('.research-status').textContent(), /لم يُعثر على نص مطابق في كتب المكتبة الحالية/);
    await input.fill('ما هو معنى الواحد الأحد الصمد المتفرد في تفسير القمي؟');
    await input.press('Enter');
    await done();
    assert.equal(await turns.count(), 4);
    assert.equal(await turns.first().innerText(), first);
    const link = cards.locator('a[href*="book=qmy_01&page=1&occ=2&"]');
    assert.equal(await link.count(), 1);
    assert.match(await link.getAttribute('href'), /index\.html\?book=qmy_01&page=1&occ=2&quote=/);
    // Navigation creates a new Window. Inspect the assistant's own writes before leaving.
    assert.deepEqual(await page.evaluate(async () => [persistentWrites, await indexedDB.databases(),
        getOfflineBookIds(), await caches.has(OFFLINE_BOOKS_CACHE)]), [[], [], [], false]);
    await link.click();
    await page.waitForSelector('#readerView.active #pageContent mark.search-highlight');
    assert.equal(await page.isVisible('#researchAssistant'), false);
    assert.match(page.url(), /index\.html\?book=qmy_01&page=1&occ=2/);
    assert.equal(await page.evaluate(() => currentPageIndex), 2);
    assert.match((await page.locator('#pageContent mark.search-highlight').allTextContents()).join(' '), /الواحد الأحد الصمد المتفرد/);
    assert.deepEqual(await page.evaluate(async () => ({
        writes: persistentWrites, databases: await indexedDB.databases(), saved: getOfflineBookIds(),
        offline: await caches.has(OFFLINE_BOOKS_CACHE),
        cachedBooks: (await Promise.all((await caches.keys()).map(async key => (await caches.open(key)).keys())))
            .flat().filter(request => request.url.includes('/data/books/')).length
    })), { writes: [], databases: [], saved: [], offline: false, cachedBooks: 0 });
    await page.close();
    console.log('PASS chat thread, pinned composer, progress, stop/reset, scoped book/author, literal JSON excerpts, empty state, repeated page and no offline writes');
}

async function classicalResearch(browser) {
    const page = await makePage(browser);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    const books = [], shards = [], unexpected = [];
    page.on('request', request => {
        const url = new URL(request.url());
        if (!url.href.startsWith(base) || request.method() !== 'GET' || url.pathname.includes('manifest')) {
            unexpected.push(request.url());
        }
        if (url.pathname.includes('/data/books/')) books.push(path.basename(url.pathname, '.json'));
        if (/\/assistant-index\/\d+\.json$/.test(url.pathname)) shards.push(url.pathname);
    });
    await page.goto(base + 'assistant.html');
    const latest = page.locator('.research-turn').last();
    const cards = latest.locator('.research-card');
    const first = cards.first();
    const ask = async question => {
        books.length = shards.length = 0;
        await page.fill('#researchQuestion', question);
        await page.press('#researchQuestion', 'Enter');
        await page.waitForSelector('#askLibrary:visible', { timeout: 60000 });
        assert.doesNotMatch(await latest.locator('.research-status').textContent(), /تعذّر/);
    };
    await ask('طيني حديث عن ومنهم قوم نصاب');
    assert.ok(shards.length >= 1 && shards.length <= 4);
    assert.ok(books.length >= 3 && books.length < 30);
    assert.ok(books.includes('brh_01') && !books.includes('brhan_01'));
    const candidates = await page.evaluate(async () => {
        const terms = AssistantLanguage.words('ومنهم قوم نصاب').map(AssistantEngine.term);
        const { items } = AssistantLibrary.parseQuestion('ومنهم قوم نصاب');
        const { jobs } = await AssistantIndex.lookup(items, terms, 'auto', new AbortController().signal);
        return jobs.map(job => job.item.id);
    });
    assert.deepEqual(books.slice().sort(), candidates.sort());
    assert.match(await first.locator('blockquote').textContent(), /منهم قوم نصاب لا يقدرون على القدح فينا/);
    assert.equal(await first.locator('.research-tier').textContent(), 'تطابق عباري');
    assert.ok(await first.locator('.match-clitic').count());
    assert.equal(await cards.filter({ hasText: 'منهم قوم نصاب لا يقدرون' }).count(), 1);
    await latest.locator('.research-steps summary').click();
    assert.match(await latest.locator('.research-steps').innerText(), /منهم.*قوم.*نصاب/);
    await first.locator('.research-duplicates summary').click();
    assert.ok(await first.locator('.research-duplicates a[href*="book=ihtjaj_02"]').isVisible());
    assert.ok(await first.locator('.research-duplicates a[href*="book=tfsyr_alamam_alaskry"]').isVisible());
    await first.getByRole('button', { name: 'نسخ مع المصدر' }).click();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(text.startsWith(await first.locator('blockquote').textContent()));
    assert.ok(text.includes(await first.locator('cite').textContent()));
    assert.match(text, /index\.html\?book=brh_01&page=257/);
    await latest.getByRole('button', { name: 'تصدير النتائج كمراجع' }).click();
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^1\. [\s\S]+book=ihtjaj_02/);
    console.log('PASS first phrase, ' + shards.length + ' shards, ' + books.length +
        ' candidate JSONs, clustered citations, clipboard excerpt and report');

    await ask('يتعلمون علومنا');
    assert.match(await first.locator('blockquote').textContent(), /يتعلمون بعض علومنا الصحيحة/);
    assert.equal(await first.locator('.research-tier').textContent(), 'يجمع كل الكلمات');
    await ask('شنو ورد عن بر الوالدين في الكافي');
    const firstBatch = await cards.locator('blockquote').allTextContents();
    assert.ok(await cards.locator('.research-isnad').count());
    assert.ok(await cards.locator('.research-matn').count());
    assert.ok(await cards.locator('.research-speaker').count());
    await ask('المزيد');
    assert.ok(await cards.count());
    assert.ok((await cards.locator('blockquote').allTextContents()).every(t => !firstBatch.includes(t)));
    assert.equal(books.length, 0);
    await latest.getByRole('button', { name: 'المصادر فقط' }).click();
    await latest.locator('.research-bibliography li a').first().waitFor();
    assert.ok(await latest.locator('.research-bibliography li a').count());
    assert.equal(await cards.count(), 0);
    await ask('لخّص النتائج');
    assert.match(await latest.locator('.research-summary').textContent(), /الكتب.*الكافي.*الكلمات المشتركة/);
    await ask('عن الصادق فقط');
    const speakers = await cards.locator('.research-speaker').allTextContents();
    assert.ok(speakers.length && speakers.length === await cards.count());
    assert.ok(speakers.every(label => label.includes('الصادق')));
    assert.equal(books.length, 0);
    await ask('في الكافي فقط');
    assert.ok(books.length && books.every(id => /^(kafi_0[1-7]|rwdh_08)$/.test(id)));
    await ask('بالنص الحرفي فقط');
    assert.ok(await cards.count());
    assert.ok((await cards.locator('.research-tier').allTextContents()).every(t => t === 'تطابق عباري'));
    await ask('جيبلي حديث عن بر الوالدبن في الكافي');
    assert.match(await latest.locator('.research-correction').innerText(), /بحثت أيضاً عن: الوالدين/);
    assert.ok(await cards.locator('.match-typo').count());
    await ask('الواحد الأحد الصمد المتفرد في تفسير القمي');
    assert.deepEqual(books, ['qmy_01']);
    assert.ok(await first.locator('a[href*="occ=2"]').count());
    assert.deepEqual(unexpected, []);
    assert.deepEqual(await page.evaluate(async () => [await indexedDB.databases(), await caches.has(OFFLINE_BOOKS_CACHE), getOfflineBookIds()]), [[], false, []]);
    await page.close();
    console.log('PASS proximity, follow-ups, scope, speaker, isnad, typo, literal mode and candidate-only reads');
}

async function researchFallback(browser) {
    const page = await makePage(browser);
    await page.route('**/assets/assistant-index/**', route => route.fulfill({ status: 503 }));
    await page.goto(base + 'assistant.html');
    await page.fill('#researchQuestion', 'الواحد الأحد الصمد المتفرد في تفسير القمي');
    await page.press('#researchQuestion', 'Enter');
    await page.waitForSelector('#askLibrary:visible', { timeout: 30000 });
    assert.match(await page.textContent('.research-stage'), /دون الفهرس/);
    assert.match(await page.locator('.research-card blockquote').first().textContent(), /الواحد الأحد الصمد المتفرد/);
    // Small lexical fixtures exercise both matching layers independently of the catalog.
    const actual = await page.evaluate(() => {
        const { term, score, compile, oneEdit } = AssistantEngine;
        const { words, stem, clusters } = AssistantLanguage;
        function match(query, source, mode = 'expanded') {
            return score(source, compile(words(query).map(term), mode));
        }
        return [
            clusters.length >= 70, stem('وعد'), stem('وقت'), stem('وبالوالدين'),
            match('القدح', 'الطعن')?.marks[0].kind,
            match('غفر', 'استغفار')?.marks[0].kind,
            match('الصبر', 'الاحتساب')?.tier,
            match('الصبر', 'الاحتساب', 'literal'),
            match('ومنهم قوم نصاب', 'منهم قوم نصاب لا يقدرون على القدح فينا')?.tier,
            match('ومنهم قوم نصاب', 'قوم نصاب'),
            oneEdit('الوالدبن', 'الوالدين'), oneEdit('العلم', 'العالم'), oneEdit('علم', 'كلام')
        ];
    });
    assert.deepEqual(actual, [true, 'وعد', 'وقت', 'والد', 'synonym', 'root', 1, null, 3, null, true, true, false]);
    await page.close();
    console.log('PASS progressive fallback without shards, protected radicals, clitics, root and concept matching');
}

async function admin(browser) {
    const page = await makePage(browser);
    const written = [];
    const requests = [];
    let conflict = true;
    let current = config, sha = "config-1";
    const meta = (value, sha) => ({ sha, encoding: 'base64', content: Buffer.from(JSON.stringify(value)).toString('base64') });
    await page.route('https://api.github.com/**', async route => {
        const req = route.request();
        const url = new URL(req.url());
        const file = url.pathname.split('/contents/')[1];
        if (req.method() === 'GET') {
            if (file === 'remote-config.json') return route.fulfill({ json: meta(current, sha) });
            if (file === 'data/audio.json') return route.fulfill({ json: meta([], 'catalog-1') });
            if (file === 'manifest.json') return route.fulfill({ json: { encoding: 'none', sha: 'manifest-1' } });
            if (url.pathname.endsWith('/git/blobs/manifest-1')) return route.fulfill({ json: { books: {} } });
        }
        const data = req.postDataJSON();
        if (req.method() === 'POST') {
            requests.push([url.pathname, data]);
            return route.fulfill({ status: 204 });
        }
        written.push({ file, ...data });
        if (file === 'remote-config.json' && conflict) {
            conflict = false;
            return route.fulfill({ status: 409, json: {} });
        }
        if (file === 'remote-config.json') {
            current = JSON.parse(Buffer.from(data.content, 'base64'));
            sha = file + '-2';
        }
        return route.fulfill({ json: { content: { path: file, sha: file + '-2' } } });
    });
    page.on('dialog', dialog => dialog.accept());
    await page.goto(base + 'admin-panel/');
    await page.fill('#token', 'mock-credential');
    await page.click('#login-form button');
    await page.waitForSelector('#dashboard');
    const token = await page.evaluate(() => localStorage.getItem('atirah-admin-settings-v1'));
    assert.equal(JSON.parse(token).token, 'mock-credential');
    await page.click('[data-tab=library]');
    assert.equal((await page.textContent('#active-tab-title')).trim(), 'المكتبة');
    await page.click('#catalog-audio-card .card-toggle');
    await page.click('#catalog-add');
    await page.locator('.catalog-row input').first().fill('عنوان');
    await page.getByLabel('السلسلة / المجلد (اختياري)').fill('دروس');
    await page.fill('.catalog-row input[inputmode=url]', 'https://example.org/speech.mp3');
    await page.click('#publish-bottom');
    await page.waitForFunction(() => !document.getElementById('publish-bottom').disabled);
    assert.deepEqual(written.map(row => [row.file, row.sha]), [['data/audio.json', 'catalog-1']]);
    assert.equal(JSON.parse(Buffer.from(written[0].content, 'base64'))[0].series, 'دروس');

    await page.click('[data-tab=content]');
    await page.click('#splash-card .card-toggle');
    await page.setInputFiles('#splash-file', { name: 'bad.mov', mimeType: 'video/quicktime', buffer: Buffer.alloc(1) });
    await page.click('#publish-bottom');
    assert.equal(written.length, 1);
    await page.setInputFiles('#splash-file', { name: 'bad.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(128) });
    await page.click('#publish-bottom');
    await page.waitForFunction(() => document.getElementById('toast').textContent.includes('H.264'));
    assert.equal(written.length, 1);
    await page.setInputFiles('#splash-file', path.resolve(root, video.videoUrl));
    await page.click('#publish-bottom');
    await page.waitForSelector('#review[open]');
    assert.equal(await page.isVisible('#unsaved'), true);
    await page.click('#confirm-publish');
    await page.waitForSelector('#unsaved', { state: 'hidden' });
    assert.equal(written.length, 4);
    assert.match(written[1].file, /^assets\/splash\/[\da-f-]+\.mp4$/);
    assert.equal(written[2].sha, 'config-1');
    assert.equal(written[3].sha, 'config-1');
    const saved = JSON.parse(Buffer.from(written[3].content, 'base64'));
    assert.equal(saved.splash.videoUrl, written[1].file);
    assert.deepEqual(saved.analytics, config.analytics);
    await page.click('[data-tab=content]');
    await page.fill('#splash-seconds', '8');
    await page.click('#publish-bottom');
    await page.waitForSelector('#unsaved', { state: 'hidden' });
    assert.equal(written.at(-1).sha, 'remote-config.json-2');

    await page.click('[data-tab=content]');
    await page.click('#push-card .card-toggle');
    await page.fill('#push-title', 'العنوان');
    await page.fill('#push-body', 'النص');
    await page.fill('#push-url', 'http://example.org/');
    await page.click('#send-push');
    assert.equal(requests.length, 0);
    await page.fill('#push-url', 'https://example.org/');
    await page.click('#send-push');
    await page.waitForSelector('#push-status.is-success');
    assert.deepEqual(requests, [['/repos/jalisalkulayni-maker/jal5is/actions/workflows/send-push.yml/dispatches',
        { ref: 'main', inputs: { title: 'العنوان', body: 'النص', url: 'https://example.org/' } }]]);
    await page.click('[data-tab=library]');
    await page.click('.upload-book-card .card-toggle');
    await page.fill('#book-title', 'كتاب');
    const book = { pages: [{ page_number: 1, content: 'نص' }], toc: [{ page_number: 1, title: 'باب' }] };
    await page.setInputFiles('#book-json-file', { name: 'book.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(book)) });
    await page.click('#upload-book-button');
    await page.waitForSelector('#book-upload-status.is-success');
    assert.equal(written.at(-1).sha, 'manifest-1');
    assert.deepEqual(Object.values(JSON.parse(Buffer.from(written.at(-1).content, 'base64')).books)[0].toc, book.toc);
    assert.equal(await page.evaluate(() => localStorage.getItem('atirah-admin-settings-v1')), token);
    await page.close();
    console.log('PASS admin catalog, splash upload, conflict/retry, SHAs, book upload, mocked push and token retention');
}

async function studio(browser) {
    const page = await makePage(browser);
    await page.addInitScript(() => {
        window.stamps = 0;
        const original = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (...args) {
            if (args[0] === 'pathElya | Jali4s') window.stamps++;
            return original.apply(this, args);
        };
    });
    const text = 'نص الحديث المثبّت';
    await page.route('**/remote-config.json*', route => route.fulfill({ json: {
        ...fixture, pinnedHadith: { enabled: true, text, source: 'المصدر' }
    } }));
    await page.goto(base);
    await page.waitForFunction(value => document.getElementById('dailyHadithText').innerText === value, text);
    await page.click('.daily-hadith-card-btn');
    await page.waitForSelector('#artwork');
    await page.waitForFunction(() => stamps > 0);
    assert.equal(await page.inputValue('#hadithEditor'), text);
    const download = page.waitForEvent('download');
    await page.locator('#downloadPng').evaluate(button => button.click());
    assert.match((await download).suggestedFilename(), /\.png$/);
    await page.addStyleTag({ url: base + 'hadith-card-studio.css' });
    await page.addScriptTag({ url: base + 'hadith-card-studio.js' });
    await page.evaluate(text => { window.stamps = 0; HadithCardStudio.open({ text }); }, text);
    await page.waitForFunction(() => stamps > 0);
    await page.close();
    console.log('PASS pinned text, Studio transfer, PNG download and both canvas stamps');
}

async function main() {
    const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM,
        args: ['--autoplay-policy=no-user-gesture-required'] });
    try {
        await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
        base = 'http://127.0.0.1:' + server.address().port + '/jal5is/';
        for (const test of [splash, launchGuards, settings, tour, audio, lectures, offlineAudio, audioUi, audioFolders, audioSeries, resumeSafety, offlinePicker, metadataFallback, reader, navigation, lazyAssistant, assistantRetry,
            assistant, classicalResearch, researchFallback, admin, studio]) {
            if (!process.argv[2] || process.argv.includes(test.name)) await test(browser);
        }
        assert.deepEqual(errors, []);
    } finally {
        await browser.close();
        server.close();
    }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
