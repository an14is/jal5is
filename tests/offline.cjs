// Run with Playwright available and CHROMIUM set to a system Chromium if needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'reader-offline-'));
const manifest = require('../offline-manifest.json');
const config = { ...require('../remote-config.json'), splash: { enabled: false }, analytics: {}, tour: { enabled: false } };
const errors = [], downloads = [];
let release, port = 0, context, page, base, hold = true, bump = false, busy = false;
const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://localhost').pathname.slice('/jal5is/'.length) || 'index.html';
    const file = path.resolve(root, name);
    if (!file.startsWith(root + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
        return res.writeHead(404).end();
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', ({ '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css',
        '.json': 'application/json' })[path.extname(name)] || 'application/octet-stream');
    if (name === 'remote-config.json') return res.end(JSON.stringify(config));
    if (name === 'offline-manifest.json') return res.end(JSON.stringify(manifest));
    if (name === 'sw.js' && bump) return res.end(fs.readFileSync(file, 'utf8')
        .replace('APP_SHELL_VERSION = 12', 'APP_SHELL_VERSION = 13'));
    if (req.headers['x-offline-download']) {
        downloads.push(name);
        if (hold && name.endsWith('qmy_02.json')) {
            release = () => res.end(fs.readFileSync(file));
            return;
        }
        if (busy) return res.writeHead(503).end();
    }
    res.end(fs.readFileSync(file));
});
async function listen() {
    await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
    port = server.address().port;
    base = 'http://127.0.0.1:' + port + '/jal5is/';
}
async function stop() {
    await new Promise(resolve => {
        server.close(resolve);
        server.closeAllConnections();
    });
}
async function launch() {
    context = await chromium.launchPersistentContext(profile, {
        headless: true, executablePath: process.env.CHROMIUM, viewport: { width: 360, height: 810 }
    });
    await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    page = context.pages()[0];
    page.setDefaultTimeout(18000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
        if (message.type() !== 'error') return;
        const url = message.location().url;
        if (/net::ERR_(FAILED|CONNECTION_REFUSED|INTERNET_DISCONNECTED)/.test(message.text())
            && (!server.listening || !url.startsWith(base))) return;
        if (busy && /503/.test(message.text()) && url.includes('/data/books/')) return;
        errors.push(message.text() + ' ' + url);
    });
}
async function coldStart() {
    await context.close();
    await stop();
    await launch();
    await page.goto(base + '?appVersion=1.0.0');
    await page.waitForFunction(() => libraryManifestReady && usingOfflineCatalog);
    await page.goto(base + 'index.html?book=qmy_01&page=1&occ=2');
    await page.waitForFunction(() => currentBookPages.length && currentPageIndex === 2);
    assert.equal(await page.evaluate(() => currentBookPages[1].content),
        require('../data/books/root/qmy_01.json').pages.filter(p => Number(p.page_number) === 1)[1].content);
    await page.click('#openTocBtn');
    await page.selectOption('#tocVolume', 'qmy_02');
    await page.fill('#tocJumpInput', '12');
    await page.press('#tocJumpInput', 'Enter');
    await page.waitForFunction(() => currentBookId === 'qmy_02' && currentBookPages.length &&
        printedPageNumber(currentBookPages[currentPageIndex - 1]) === 12);
    assert.ok(await page.evaluate(async () => (await (await fetch('data/books/root/qmy_01.json?v=999')).json()).pages.length));
    await page.evaluate(() => showView('searchView'));
    await page.waitForSelector('#searchOffline');
    await page.goto(base + 'assistant.html');
    await page.waitForSelector('#researchWelcome');
    await page.goto(base + 'settings.html');
    await page.waitForSelector('#removeDownloads');
}
async function choose(id) {
    await page.click('#chooseDownload');
    await page.click('#downloadOptions [data-field=id][value="' + id + '"]');
    assert.ok(await page.isHidden('#downloadPicker'));
    await page.click('#downloadSelection');
}
async function empty() {
    assert.deepEqual(await page.evaluate(async () => [await caches.keys(), await indexedDB.databases()]), [[bump ? 'jal5is-offline-shell-v13' : shellName], []]);
}

const shellName = 'jal5is-offline-shell-v12';
const save = 'حفظ بدون إنترنت', saved = 'محفوظ بدون إنترنت';
const needsNetwork = 'يتطلب اتصالاً بالإنترنت لتشغيل الصوت';

async function capture(name) {
    for (const theme of ['light', 'dark']) {
        await page.evaluate(light => {
            applyPalettePreset(light ? 'paper' : 'royal');
            setReadingTheme(light ? 'theme-light' : 'theme-dark');
        }, theme === 'light');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 360));
        if (process.env.READER_SCREENSHOTS) await page.screenshot({
            path: path.join(process.env.READER_SCREENSHOTS, name + '-' + theme + '.png'), animations: 'disabled'
        });
    }
}

async function assertShell() {
    const keys = await page.evaluate(async name => {
        const cache = await caches.open(name);
        return (await cache.keys()).map(req => req.url);
    }, shellName);
    const names = keys.map(key => key.slice(base.length)).sort();
    assert.deepEqual(names, [
        'index.html', 'settings.html', 'assistant.html', 'studio.html', 'style.css', 'library-data.js',
        'main.js', 'reader-media.js', 'remote-control.js', 'offline-store.js', 'settings.css', 'settings.js',
        'offline.js', 'tour.js', 'assistant.css', 'research-assistant.js', 'studio.css', 'studio.js',
        'offline-catalog.json', 'offline-manifest.json', 'data/audio.json', 'remote-config.json'
    ].sort());
    const bytes = names.reduce((sum, file) => sum + fs.statSync(path.resolve(root, file)).size, 0);
    assert.ok(bytes < 1000000);
    console.log('PASS shell allowlist and uncompressed release bytes:', bytes);
}

async function offline() {
    await context.setOffline(true);
    await stop();
    assert.equal(server.listening, false);
}

async function online() {
    await listen();
    await context.setOffline(false);
}

async function shellOnly() {
    const catalog = () => page.evaluate(() => searchIndex.map(({ id, title, category, group }) =>
        [id, title, category, group, allBooksManifest[id].total_pages, allBooksManifest[id]._bookPath]));
    const expected = await catalog();
    await assertShell();
    assert.deepEqual(downloads, []);
    await offline();
    await page.goto(base + 'settings.html?v=99');
    assert.ok(await page.evaluate(async () => {
        const response = await fetch('./data/audio.json?ts=123');
        return response.headers.get('Content-Type').includes('json') && Array.isArray(await response.json());
    }));
    await page.click('#openGuide');
    await page.waitForSelector('#guide');
    await page.goto(base + 'assistant.html?ts=123');
    await page.waitForSelector('#researchWelcome');
    await page.fill('#researchQuestion', 'العلم');
    await page.goto(base + 'studio.html');
    await page.waitForSelector('#artwork');
    assert.equal(await page.locator('#artwork').evaluate(el => el.width), 1080);
    await page.goto(base + '?appVersion=1.0.0');
    await page.waitForFunction(() => libraryManifestReady && usingOfflineCatalog);
    assert.deepEqual(await catalog(), expected);
    await page.click('#navCatalogBtn');
    assert.ok(await page.locator('.catalog-accordion-header').count() > 5);
    await page.locator('.catalog-accordion-header h4').first().click();
    await page.waitForSelector('#grid_acc_item_0 .book-card');
    await page.click('#navHomeBtn');
    await page.click('#openAudio');
    await page.waitForSelector('.lecture-search input');
    assert.doesNotMatch(await page.innerText('#audioCatalog'), /تعذّ?ر تحميل الصوتيات/);
    for (const folder of await page.locator('.lecture-folder').all()) {
        if (await folder.getAttribute('aria-expanded') === 'false') await folder.click();
    }
    const tracks = require('../data/audio.json');
    assert.deepEqual(await page.locator('.audio-item h3').allTextContents(), tracks.map(t => t.title));
    await page.fill('.lecture-search input', tracks[0].title);
    assert.equal(await page.locator('.audio-item:visible').count(), 1);
    await page.fill('.lecture-search input', '');
    const rows = page.locator('.audio-item');
    await rows.first().locator('.lecture-play').click();
    await rows.first().getByText(needsNetwork).waitFor();
    await capture('offline-audio');
    await page.evaluate(() => {
        const audio = document.querySelector('audio');
        window.calls = [];
        for (const method of ['load', 'play']) {
            const original = audio[method];
            audio[method] = function () { calls.push(method); return original.call(this); };
        }
    });
    await rows.first().locator('.lecture-retry').click();
    await rows.first().getByText(needsNetwork).waitFor();
    assert.deepEqual(await page.evaluate(() => calls), ['load', 'play']);
    await rows.last().locator('.lecture-play').click();
    assert.equal(await rows.first().locator('.lecture-retry, .lecture-status').count(), 0);
    await rows.last().getByText(needsNetwork).waitFor();
    await page.goto(base + 'index.html?book=add_01');
    await page.getByText('هذا الكتاب غير متاح بدون إنترنت').waitFor();
    assert.equal(await page.locator('#pageContent a').count(), 0);
    assert.ok(await page.isHidden('#saveOffline'));
    await page.goto(base + 'settings.html');
    await page.locator('#webVersion').click({ clickCount: 7 });
    await page.waitForSelector('#chooseDownload');
    await page.goto(base + 'index.html?book=add_01');
    await page.getByText('هذا الكتاب غير محفوظ للقراءة بدون إنترنت — يمكنك تحميله من الإعدادات').waitFor();
    assert.equal(await page.getAttribute('#pageContent a', 'href'), 'settings.html');
    await empty();
    await online();
    console.log('PASS first visit only, server stopped + offline, all pages, catalog parity, audio, retry and locked/unlocked text');
}

async function inBook() {
    const button = page.locator('#saveOffline');
    const expectLabel = text => page.waitForFunction(
        expected => document.querySelector('#saveOffline')?.getAttribute('aria-label') === expected, text);
    const url = base + 'index.html?book=qmy_02&page=12';
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(url);
    await page.waitForFunction(() => currentBookPages.length && !!navigator.serviceWorker.controller);
    await expectLabel(save);
    assert.equal(await button.getAttribute('title'), save);
    assert.equal(await button.getAttribute('data-book'), 'qmy_02');
    assert.deepEqual(await button.boundingBox().then(({ width, height }) => [width, height]), [44, 44]);
    assert.deepEqual(await page.locator('#readerTopBar').evaluate(bar => {
        const rects = [bar.querySelector('#saveOffline'), ...bar.querySelectorAll('.reader-top-actions button')]
            .map(button => button.getBoundingClientRect());
        return [bar.getBoundingClientRect().height, ...rects.map(rect => rect.height),
            ...rects.map(rect => Math.round(rect.top))];
    }), [58, 44, 44, 44, 44, 7, 7, 7, 7]);
    assert.equal(await button.locator('svg').count(), 3);
    assert.equal(await button.locator('svg:visible').count(), 1);
    assert.deepEqual(downloads, []);
    await capture('reader-save');
    await page.evaluate(() => {
        const put = Cache.prototype.put;
        Cache.prototype.put = function (...args) {
            Cache.prototype.put = put;
            throw new DOMException('Full', 'QuotaExceededError');
        };
    });
    await button.click();
    await page.getByText('مساحة التخزين ممتلئة — احذف بعض الكتب المحفوظة').waitFor();
    await expectLabel(save);
    await offline();
    await button.click();
    await page.getByText('تعذّر الحفظ — تحقق من الاتصال').waitFor();
    await online();
    const start = downloads.length;
    const held = page.waitForRequest('**/qmy_02.json');
    await button.click();
    await held;
    await expectLabel('جارٍ الحفظ...');
    assert.ok(await button.isDisabled());
    assert.equal(await button.getAttribute('title'), 'جارٍ الحفظ...');
    assert.equal(await page.evaluate(async () => (await OfflineStore.database())?.books.qmy_01), undefined);
    hold = false;
    release();
    await expectLabel(saved);
    assert.equal(await button.getAttribute('title'), saved);
    await page.waitForFunction(() => document.querySelector('#offlineStatus')?.textContent === 'تم الحفظ بدون إنترنت');
    assert.deepEqual(downloads.slice(start), ['data/books/root/qmy_01.json', 'data/books/root/qmy_02.json']);
    await capture('reader-saved');
    await page.goto(base + 'settings.html');
    await page.waitForSelector('#chooseDownload');
    assert.match(await page.textContent('#downloadUsage'), /اكتمل تحميل 1 /);
    await page.click('#chooseDownload');
    assert.match(await page.textContent('[data-field=id][value=qmy_01]'), /تم التحميل/);
    await offline();
    await page.goto(url);
    await page.waitForFunction(() => currentBookPages.length && currentBookId === 'qmy_02');
    await expectLabel(saved);
    await page.evaluate(() => { window.confirm = () => { window.confirmCalled = true; return true; }; });
    await button.click();
    await expectLabel('اضغط مجدداً للحذف');
    assert.equal(await page.locator('#offlineStatus').textContent(), 'اضغط مجدداً للحذف');
    assert.equal(await page.evaluate(async () => (await (await caches.open('offline-books-v1')).keys()).length), 2);
    await button.click();
    await expectLabel(save);
    assert.deepEqual(await page.evaluate(async () => [!!window.confirmCalled,
        (await (await caches.open('offline-books-v1')).keys()).length, (await OfflineStore.database()).books]),
        [false, 0, {}]);
    await page.reload();
    await page.waitForSelector('.offline-unavailable');
    await assertShell();
    await page.goto(base + 'settings.html');
    await page.click('#removeDownloads');
    await page.click('#deleteDownloads');
    await page.getByText(/حُذفت الكتب/).waitFor();
    await empty();
    await online();
    hold = true;
    downloads.length = 0;
    console.log('PASS reader saves exact unit, quota/network, manifest last, Settings sync, true offline reading and inline removal');
}

async function test() {
    await listen();
    await launch();
    await page.goto(base + 'index.html');
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.waitForFunction(() => navigator.serviceWorker.controller && libraryManifestReady);
    await empty();
    const files = manifest.books.flatMap(b => b.files);
    assert.deepEqual(files.map(f => f.path).sort(),
        await page.evaluate(() => searchIndex.filter(b => !b.pdf).map(b => allBooksManifest[b.id]._bookPath).sort()));
    for (const f of files) assert.equal(fs.statSync(path.resolve(root, f.path)).size, f.size);
    await shellOnly();
    await inBook();
    await page.evaluate(() => localStorage.removeItem('jal5is_test_downloads'));
    await page.goto(base + 'settings.html');
    await page.evaluate(() => configReady);
    assert.ok(await page.isHidden('#downloads'));
    await page.locator('#webVersion').click({ clickCount: 7 });
    await page.waitForSelector('#chooseDownload');
    assert.equal(await page.locator('#downloadAll').count(), 0);
    await empty();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.evaluate(() => {
        window.persistCalls = 0;
        navigator.storage.persist = async () => { persistCalls++; return false; };
    });
    console.log('PASS manifest parity, cold start, flag default and seven taps without creating storage');

    const secondVolume = page.waitForRequest('**/qmy_02.json');
    await choose('qmy_01');
    await secondVolume;
    assert.equal(await page.evaluate(() => persistCalls), 1);
    await page.waitForFunction(() => document.querySelector('progress').value === 1);
    await page.reload();
    await page.waitForSelector('#resumeDownload');
    assert.match(await page.textContent('#downloadUsage'), /اكتمل تحميل 0 /);
    const count = downloads.length;
    hold = false;
    await page.waitForTimeout(600);
    assert.equal(downloads.length, count);
    await page.click('#resumeDownload');
    await page.getByText(/اكتمل التحميل/).waitFor();
    assert.equal(downloads.filter(n => n.endsWith('qmy_01.json')).length, 1);
    assert.deepEqual(await page.evaluate(async () => {
        const cache = await caches.open('offline-books-v1');
        const entries = await cache.keys();
        return [entries.length, (await cache.match(entries[0])).headers.get('X-Offline-Encoding')];
    }), [2, 'gzip']);
    console.log('PASS no partial completion or automatic restart, manual resume skips saved volume and streams gzip');

    await coldStart();
    console.log('PASS server stopped, Chromium relaunched, catalog, occurrence, volume jump, search and assistant');
    await listen();
    bump = true;
    await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
    await page.waitForFunction(async () => !(await caches.has('jal5is-offline-shell-v12')) &&
        await caches.has('jal5is-offline-shell-v13') && await caches.has('offline-books-v1'));
    await coldStart();
    console.log('PASS activation preserves offline-books-v1 and cold reading across a worker bump');

    await listen();
    config.offlineDownloads = { enabled: true, allowAll: false };
    await page.evaluate(() => localStorage.removeItem('jal5is_test_downloads'));
    await page.reload();
    await page.waitForSelector('#chooseDownload');
    assert.equal(await page.locator('#downloadAll').count(), 0);
    await page.evaluate(() => {
        Cache.prototype.put = () => { throw new DOMException('Quota', 'QuotaExceededError'); };
    });
    await choose('add_01');
    await page.getByText(/حرّر مساحة/).waitFor();
    assert.match(await page.textContent('#downloadUsage'), /اكتمل تحميل 1 /);
    await page.reload();
    await page.waitForSelector('#resumeDownload');
    busy = true;
    const before = downloads.length;
    await page.click('#resumeDownload');
    await page.getByText(/تعذّر الاتصال/).waitFor();
    assert.equal(downloads.length - before, 4);
    busy = false;
    await page.click('#resumeDownload');
    await page.getByText(/اكتمل التحميل/).waitFor();
    console.log('PASS allowAll, simulated quota preserves finished title, bounded 503 retries and resume');

    manifest.books.find(b => b.id === 'add_01').version = 'next';
    await page.reload();
    await page.getByText(/يوجد تحديث لبعض/).waitFor();
    await page.evaluate(async () => (await caches.open('offline-books-v1')).delete('./data/books/root/add_01.json'));
    await page.reload();
    await page.getByText(/أزال النظام/).waitFor();
    await page.click('#restoreDownloads');
    await page.getByText(/اكتمل التحميل/).waitFor();
    config.offlineDownloads.enabled = false;
    await page.reload();
    await page.waitForSelector('#removeDownloads');
    assert.ok(await page.isHidden('#chooseDownload'));
    await coldStart();
    assert.equal(await page.locator('#downloadAll').count(), 0);
    await page.click('#removeDownloads');
    await page.click('#cancelRemoval');
    assert.ok(await page.evaluate(() => caches.has('offline-books-v1')));
    await page.click('#removeDownloads');
    await page.click('#deleteDownloads');
    await page.getByText(/حُذفت الكتب/).waitFor();
    await empty();
    assert.deepEqual(errors, []);
    console.log('PASS update and eviction notices, re-download, flag-off reading and confirmed deletion offline');

    {
        await listen();
        config.offlineDownloads = { enabled: true, allowAll: true };
        await page.reload();
        const start = downloads.length;
        await page.waitForSelector('#chooseDownload');
        assert.equal(await page.locator('#downloadAll').count(), 0);
        assert.ok(await page.isDisabled('#downloadSelection'));
        const group = manifest.books.find(b => b.id === 'qmy_01').category;
        const expected = manifest.books.filter(b => b.category === group).flatMap(b => b.files);
        assert.ok(expected.length > 2 && expected.length < files.length);
        await page.click('#chooseDownload');
        await page.click('#downloadOptions [data-field=category][value="' + group + '"]');
        hold = true;
        const held = page.waitForRequest('**/qmy_02.json');
        await page.click('#downloadSelection');
        await held;
        await page.waitForFunction(() => document.querySelector('progress').value > 0);
        await page.click('#pauseDownload');
        await page.waitForSelector('#resumeDownload');
        hold = false;
        await page.click('#resumeDownload');
        await page.getByText(/اكتمل التحميل/).waitFor({ timeout: 600000 });
        assert.deepEqual([...new Set(downloads.slice(start))].sort(), expected.map(f => f.path.replace(/^\.\//, '')).sort());
        assert.equal(await page.evaluate(async () => (await (await caches.open('offline-books-v1')).keys()).length), expected.length);
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.jal5is_downloaded_volumes).length), expected.length);
        assert.deepEqual(errors, []);
        console.log('PASS allowAll ignored, category download with explicit pause and resume', expected.length, 'volumes');
    }
}

test().catch(async error => {
    console.error(error, errors, await page?.locator('#downloadStatus').textContent({ timeout: 500 }).catch(() => ''));
    process.exitCode = 1;
}).finally(async () => {
    await context?.close();
    if (server.listening) await stop();
    fs.rmSync(profile, { recursive: true, force: true });
});
