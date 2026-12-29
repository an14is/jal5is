"use strict";

const APP_SHELL_CACHE = "jal5is-app-shell-v1";
const BOOKS_CACHE = "jal5is-offline-books-v1";
const APP_SHELL_FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./main.js",
    "./remote-control.js",
    "./timer.js",
    "./timer.css",
    "./remote-config.json"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(APP_SHELL_CACHE)
            .then(cache => cache.addAll(APP_SHELL_FILES.map(path => new Request(new URL(path, self.registration.scope), { cache: "reload" }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(key => key.startsWith("jal5is-app-shell-") && key !== APP_SHELL_CACHE).map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

function isAppShellRequest(url) {
    if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return false;
    const relativePath = url.pathname.slice(new URL(self.registration.scope).pathname.length);
    return relativePath === ""
        || relativePath === "index.html"
        || relativePath === "remote-config.json"
        || /\.(?:js|css)$/i.test(relativePath);
}

function isBookRequest(url) {
    if (url.origin !== self.location.origin || !/\.json$/i.test(url.pathname)) return false;
    const appPath = new URL(self.registration.scope).pathname;
    if (!url.pathname.startsWith(appPath)) return false;
    const relativePath = url.pathname.slice(appPath.length);
    return /^(?:data\/books|books)\/.+\.json$/i.test(relativePath);
}

async function networkFirst(request) {
    const cache = await caches.open(APP_SHELL_CACHE);
    try {
        const response = await fetch(request);
        if (response.ok) {
            try {
                await cache.put(request, response.clone());
            } catch (error) {
                console.warn("App shell response could not be cached:", error);
            }
        }
        if (response.ok) return response;
    } catch (error) {
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;
        throw error;
    }
    const fallback = await cache.match(request, { ignoreSearch: true });
    return fallback || fetch(request);
}

async function cacheFirstBook(request) {
    const cache = await caches.open(BOOKS_CACHE);
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
        try {
            await cache.put(request, response.clone());
        } catch (error) {
            console.warn("Book response could not be cached:", error);
        }
    }
    return response;
}

self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;
    const url = new URL(event.request.url);
    if (isBookRequest(url)) {
        event.respondWith(cacheFirstBook(event.request));
    } else if (isAppShellRequest(url)) {
        event.respondWith(networkFirst(event.request));
    }
});
