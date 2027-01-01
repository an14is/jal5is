"use strict";

const APP_SHELL_VERSION = 11;
const SHELL = "jal5is-offline-shell-v" + APP_SHELL_VERSION;
const BOOKS = "offline-books-v1";
const scope = self.registration.scope;
const absolute = path => new URL(path, scope).href;
const shellFiles = [
    "index.html", "style.css?v=10", "library-data.js?v=11", "main.js?v=11",
    "reader-media.js?v=10", "remote-control.js?v=11",
    "settings.html", "settings.css?v=11", "settings.js?v=11", "offline.js?v=11",
    "offline-manifest.json", "data/audio.json",
    "manifest.json", "data/manifests/root/manifest_2.json", "data/manifests/data/manifest_2.json",
    "data/manifests/data3/manifest.json", "data/manifests/data3/manifest_3.json",
    "data/manifests/data4/manifest_4.json", "data/manifests/data5/manifest_5.json",
    "data/manifests/data6/manifest_6.json"
];
const shellURLs = new Set(shellFiles.map(absolute));

// Only an explicit download or an upgrade of an opted-in installation prepares
// this snapshot. addAll commits HTML, its exact script URLs and catalogs together.
async function prepareShell() {
    const cache = await caches.open(SHELL);
    const existing = new Set((await cache.keys()).map(request => request.url));
    if (shellFiles.every(path => existing.has(absolute(path)))) return;
    await cache.addAll(shellFiles.map(path => new Request(absolute(path), { cache: "reload" })));
}

self.addEventListener("message", event => {
    if (event.data !== "prepare-offline") return;
    event.waitUntil(prepareShell().then(
        () => event.ports[0].postMessage("ready"),
        error => event.ports[0].postMessage(error.name)
    ));
});

self.addEventListener("install", event => {
    event.waitUntil((async () => {
        // Keep the previous worker and snapshot if the replacement cannot be built.
        const legacy = "jal5is-offline-books-v1";
        if (await caches.has(BOOKS) || (await caches.has(legacy) && (await (await caches.open(legacy)).keys()).length)) {
            await prepareShell();
        }
        await self.skipWaiting();
    })());
});

self.addEventListener("activate", event => {
    // NEVER delete offline-books-v1 on activation. Only Settings may clear books.
    event.waitUntil((async () => {
        for (const name of await caches.keys()) {
            const match = /^jal5is-(?:app|offline)-shell-v(\d+)$/.exec(name);
            if (match && Number(match[1]) < APP_SHELL_VERSION) await caches.delete(name);
        }
        await self.clients.claim();
    })());
});

async function readBook(request, key) {
    const saved = await caches.match(key, { cacheName: BOOKS }).catch(() => null);
    if (!saved) return fetch(request);
    if (saved.headers.get("X-Offline-Encoding") !== "gzip") return saved;
    return new Response(saved.body.pipeThrough(new DecompressionStream("gzip")), {
        headers: { "Content-Type": "application/json; charset=utf-8" }
    });
}

async function networkFirst(request, key) {
    let response;
    try {
        response = await fetch(request);
        if (response.ok) return response;
    } catch { /* Use the last complete snapshot. */ }
    const saved = await caches.match(key, { cacheName: SHELL }).catch(() => null);
    if (saved) {
        const headers = new Headers(saved.headers);
        headers.set("X-Offline-Shell", "1");
        return new Response(saved.body, { headers });
    }
    return response || Response.error();
}

self.addEventListener("fetch", event => {
    const request = event.request;
    if (request.method !== "GET" || !request.url.startsWith(scope)) return;
    const url = new URL(request.url);
    const path = url.pathname.slice(new URL(scope).pathname.length);
    if (path.startsWith("data/books/") && path.endsWith(".json")) {
        // Explicit downloads must reach the network even when replacing an older copy.
        if (!request.headers.has("X-Offline-Download")) event.respondWith(readBook(request, absolute(path)));
        return;
    }
    if (path === "assistant.html" && request.mode === "navigate") {
        event.respondWith(fetch(request).catch(() => new Response(
            '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>المساعد البحثي</title><p>المساعد البحثي غير متاح بدون إنترنت.</p><a href="./">العودة إلى المكتبة</a></html>',
            { headers: { "Content-Type": "text/html; charset=utf-8" } }
        )));
        return;
    }
    const key = /\.(js|css)$/.test(path) ? request.url : absolute(path || "index.html");
    if (shellURLs.has(key)) event.respondWith(networkFirst(request, key));
});
