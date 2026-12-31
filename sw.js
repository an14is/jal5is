"use strict";

const APP_SHELL_PREFIX = "jal5is-app-shell-v";
const APP_SHELL_VERSION = 10;
const APP_SHELL_CACHE = APP_SHELL_PREFIX + APP_SHELL_VERSION;
const AUDIO_CATALOG = "./data/audio.json";
const APP_SHELL_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./library-data.js",
    "./main.js",
    "./reader-media.js",
    "./reader.webmanifest",
    "./assets/reader/icon-192.png",
    "./assets/reader/icon-512.png",
    "./assets/reader/favicon.png",
    "./assets/reader/apple-touch-icon.png",
    "./remote-control.js"
];
// Runtime requests only. Never download manifests during worker installation.
const LIBRARY_MANIFESTS = [
    "./manifest.json",
    "./data/manifests/root/manifest_2.json",
    "./data/manifests/data/manifest_2.json",
    "./data/manifests/data3/manifest.json",
    "./data/manifests/data3/manifest_3.json",
    "./data/manifests/data4/manifest_4.json",
    "./data/manifests/data5/manifest_5.json",
    "./data/manifests/data6/manifest_6.json"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(APP_SHELL_CACHE)
            .then(async cache => {
                const request = path => new Request(new URL(path, self.registration.scope), { cache: "reload" });
                await Promise.all([
                    cache.addAll(APP_SHELL_FILES.map(request)),
                    // A transient catalog error must not prevent offline reading.
                    cache.add(request(AUDIO_CATALOG)).catch(() => {})
                ]);
            })
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(key => {
                const version = key.slice(APP_SHELL_PREFIX.length);
                return key.startsWith(APP_SHELL_PREFIX) && /^\d+$/.test(version) && Number(version) < APP_SHELL_VERSION;
            }).map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

function isAppShellRequest(url) {
    if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return false;
    const relativePath = url.pathname.slice(new URL(self.registration.scope).pathname.length);
    // Settings and the tour are optional, network-only resources.
    if (["settings.html", "settings.js", "settings.css", "tour.js"].includes(relativePath)) return false;
    // Leave all research assets to the assistant page, including versioned scripts.
    if (relativePath.startsWith("assets/assistant-") || relativePath.startsWith("assistant")
        || relativePath === "research-assistant.js") return false;
    return APP_SHELL_FILES.includes("./" + relativePath)
        || LIBRARY_MANIFESTS.includes("./" + relativePath)
        || "./" + relativePath === AUDIO_CATALOG || relativePath === "remote-config.json"
        || /\.(?:js|css)$/i.test(relativePath);
}

async function networkFirst(event, cacheKey) {
    // Private browsing or a full/disabled store must not break online requests.
    const cache = await caches.open(APP_SHELL_CACHE).catch(() => null);
    if (!cache) return fetch(event.request);
    let response;
    try {
        response = await fetch(event.request);
    } catch (error) {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
        throw error;
    }
    if (!response.ok) return (await cache.match(cacheKey).catch(() => null)) || response;
    // Let the reader consume large manifests while their offline copies are written.
    event.waitUntil(cache.put(cacheKey, response.clone()).catch(error => {
        console.warn("App shell response could not be cached:", error);
    }));
    return response;
}

self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;
    const url = new URL(event.request.url);
    if (url.pathname.endsWith("/remote-config.json") && event.request.cache === "no-store") return;
    // Book JSON bypasses the worker. Only the explicit save action stores it.
    if (!isAppShellRequest(url)) return;
    url.search = "";
    event.respondWith(networkFirst(event, url.href));
});
