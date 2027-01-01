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
let port = 0, context, page, base, hold = true, bump = false, busy = false;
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
        .replace('APP_SHELL_VERSION = 11', 'APP_SHELL_VERSION = 12'));
    if (req.headers['x-offline-download']) {
        downloads.push(name);
        if (hold && name.endsWith('qmy_02.json')) return;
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
    await page.getByText(/المساعد البحثي غير متاح/).waitFor();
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
    assert.deepEqual(await page.evaluate(async () => [await caches.keys(), await indexedDB.databases()]), [[], []]);
}

async function test() {
    await listen();
    await launch();
    await page.goto(base);
    await page.waitForFunction(() => navigator.serviceWorker.controller && libraryManifestReady);
    await empty();
    const files = manifest.books.flatMap(b => b.files);
    assert.deepEqual(files.map(f => f.path).sort(),
        await page.evaluate(() => searchIndex.filter(b => !b.pdf).map(b => allBooksManifest[b.id]._bookPath).sort()));
    for (const f of files) assert.equal(fs.statSync(path.resolve(root, f.path)).size, f.size);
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
    await page.waitForFunction(async () => !(await caches.has('jal5is-offline-shell-v11')) &&
        await caches.has('jal5is-offline-shell-v12') && await caches.has('offline-books-v1'));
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
