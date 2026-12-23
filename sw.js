"use strict";

/**
 * Mestečko vedomostí · PWA Service Worker
 * - Same-origin GET requests only (never intercepts analytics or external links).
 * - Network-First with Cache Fallback for HTML/JS/MJS/CSS so new deploys apply immediately
 *   when online while still launching cleanly offline.
 * - Cache-First with background fill for heavy static media (.webp/.png/.jpg/.mp3/.wav/.json).
 */
const CACHE_NAME = "mestecko-pwa-v1";
const SHELL_URLS = [
  "./hra/index.html",
  "./hra/manifest.webmanifest",
  "./hra/assets/ikona-192.png",
];
const MEDIA_EXT = /\.(?:webp|png|jpe?g|svg|mp3|wav|woff2?|json|webmanifest)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(SHELL_URLS.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k.startsWith("mestecko-pwa-") && k !== CACHE_NAME)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isCacheableResponse(res) {
  return Boolean(res && res.ok && res.type === "basic");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never pre-fill or cache Range requests (Safari audio seeking sends Range headers)
  if (req.headers.has("range")) return;

  const isMedia = MEDIA_EXT.test(url.pathname) && req.mode !== "navigate";

  if (isMedia) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (isCacheableResponse(res)) cache.put(req, res.clone()).catch(() => {});
        return res;
      })
    );
    return;
  }

  // Network-First for HTML/JS/CSS/navigation: always fresh when online, resilient offline.
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      try {
        const res = await fetch(req);
        if (isCacheableResponse(res)) cache.put(req, res.clone()).catch(() => {});
        return res;
      } catch {
        const cached = await cache.match(req, { ignoreSearch: req.mode === "navigate" });
        if (cached) return cached;
        if (req.mode === "navigate") {
          const fallback = await cache.match("./hra/index.html");
          if (fallback) return fallback;
        }
        throw new Error("Offline and not cached");
      }
    })
  );
});
