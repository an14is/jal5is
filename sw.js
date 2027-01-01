"use strict";
importScripts("./offline-store.js");

const APP_SHELL_VERSION = 12;
const SHELL = "jal5is-offline-shell-v" + APP_SHELL_VERSION;
const BOOKS = OfflineStore.BOOKS;
const scope = self.registration.scope;
const absolute = path => new URL(path, scope).href;
// The same allowlist governs install and runtime writes. The full online
// manifests contain large tables of contents, so only cache their shelf view.
const shellFiles = new Set([
    "index.html", "settings.html", "assistant.html", "studio.html",
    "style.css", "library-data.js", "main.js", "reader-media.js", "remote-control.js",
    "offline-store.js", "settings.css", "settings.js", "offline.js", "tour.js",
    "assistant.css", "research-assistant.js", "studio.css", "studio.js",
    "offline-catalog.json", "offline-manifest.json", "data/audio.json", "remote-config.json"
]);

async function validShellResponse(path, response) {
    if (!response.ok || response.status === 206) return false;
    const type = response.headers.get("Content-Type") || "";
    if (!path.endsWith(".json")) return path.endsWith(".html") || !type.includes("text/html");
    if (!type.includes("json")) return false;
    const data = await response.clone().json();
    if (path === "remote-config.json") return !!OfflineStore.validateConfig(data);
    if (path === "data/audio.json") return !!OfflineStore.validateAudioList(data);
    if (path === "offline-manifest.json") return Array.isArray(data?.books) && data.books.length;
    return Array.isArray(data) && data.length;
}

self.addEventListener("install", event => {
    event.waitUntil((async () => {
        // An incomplete replacement must never take control from a working worker.
        const cache = await caches.open(SHELL);
        await Promise.all([...shellFiles].map(async path => {
            const key = absolute(path);
            const response = await fetch(key, { cache: "reload" });
            if (!await validShellResponse(path, response)) throw Error("Invalid shell file: " + path);
            await cache.put(key, response);
        }));
        await self.skipWaiting();
    })());
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        for (const name of await caches.keys()) {
            const match = /^jal5is-(?:app|offline)-shell-v(\d+)$/.exec(name);
            if (match && Number(match[1]) < APP_SHELL_VERSION) await caches.delete(name);
        }
        await self.clients.claim();
    })());
});

async function networkFirst(request, path, book) {
    const key = absolute(path);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
        const response = await fetch(request, { signal: controller.signal, cache: "no-store" });
        if (book) {
            if (response.ok && response.headers.get("Content-Type")?.includes("json")) return response;
        } else if (await validShellResponse(path, response)) {
            clearTimeout(timer);
            // Quota pressure must not prevent use of a successful online response.
            try {
                const cache = await caches.open(SHELL);
                await cache.put(key, response.clone());
            } catch { /* Keep the previous snapshot. */ }
            return response;
        }
    } catch { /* Timeout, offline, or malformed metadata. */ }
    finally { clearTimeout(timer); }

    const name = book ? BOOKS : SHELL;
    if (!await caches.has(name)) return Response.error();
    const cache = await caches.open(name);
    const saved = await cache.match(key, { ignoreSearch: request.mode === "navigate" });
    if (!saved) return Response.error();
    if (book) {
        // A paused download may already have written individual volumes.
        // Expose the unit only once the final manifest commit and all files survive.
        const shell = await caches.open(SHELL);
        const manifest = await shell.match(absolute("offline-manifest.json"));
        const catalog = await manifest?.json();
        const unit = catalog?.books.find(b => b.files.some(file => absolute(file.path) === key));
        if (!unit) return Response.error();
        const { state, present } = await OfflineStore.snapshot([unit]);
        if (!OfflineStore.complete(unit, state, present)) return Response.error();
        if (saved.headers.get("X-Offline-Encoding") !== "gzip") return saved;
        return new Response(saved.body.pipeThrough(new DecompressionStream("gzip")), {
            headers: { "Content-Type": "application/json; charset=utf-8" }
        });
    }
    const headers = new Headers(saved.headers);
    headers.set("X-Offline-Shell", "1");
    return new Response(saved.body, { headers });
}

self.addEventListener("fetch", event => {
    const request = event.request;
    if (request.method !== "GET" || request.destination === "audio" || !request.url.startsWith(scope)) return;
    const path = new URL(request.url).pathname.slice(new URL(scope).pathname.length) || "index.html";
    const book = path.startsWith("data/books/") && path.endsWith(".json");
    // Explicit downloads must never fall back to an older saved volume.
    if (book && request.headers.has("X-Offline-Download")) return;
    if (book || shellFiles.has(path)) event.respondWith(networkFirst(request, path, book));
});
