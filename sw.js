"use strict";

/**
 * Mestečko vedomostí · PWA Service Worker
 * - Same-origin GET requests only (never intercepts analytics or external links).
 * - Network-First with Cache Fallback for HTML/JS/MJS/CSS so new deploys apply immediately
 *   when online while still launching cleanly offline.
 * - Cache-First with background fill for heavy static media (.webp/.png/.jpg/.mp3/.wav/.json).
 */
const CACHE_NAME = "mestecko-pwa-v18";
const SHELL_URLS = [
  "./hra/index.html",
  "./hra/manifest.webmanifest",
  "./hra/assets/ikona-192.png",
  "./hra/js/banky-loader.js?v=astra-20261229-2",
  "./katalog.js?v=vyrez-20261228-1",
  "./ostrov.js?v=balon-20261228-1",
  "./assets2k/V0_start_leto.webp",
  "./assets2k/parcels/06_Site.webp",
];
const MEDIA_EXT = /\.(?:webp|png|jpe?g|svg|mp3|wav|woff2?|json|webmanifest|glb|bin|txt)$/i;

async function putFresh(cache, req, res) {
  await cache.put(req, res);
  const url = new URL(req.url);
  if (!url.search) return;
  const keys = await cache.keys();
  await Promise.all(
    keys
      .filter((k) => {
        const ku = new URL(k.url);
        return ku.origin === url.origin && ku.pathname === url.pathname && ku.search !== url.search;
      })
      .map((k) => cache.delete(k))
  );
}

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

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "PRECACHE_URLS" || !Array.isArray(data.urls)) return;
  const port = event.ports && event.ports[0];
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      const unique = [...new Set(data.urls.filter((raw) => typeof raw === "string" && raw.length > 0))];
      const okUrls = [];
      let cached = 0;
      let skipped = 0;
      let failed = 0;
      const batchSize = 6;
      for (let i = 0; i < unique.length; i += batchSize) {
        const chunk = unique.slice(i, i + batchSize);
        await Promise.all(chunk.map(async (raw) => {
          try {
            const u = new URL(raw, self.location.href);
            if (u.origin !== self.location.origin) return;
            u.hash = "";
            if (u.pathname.endsWith("/sw.js")) return;
            const req = new Request(u.href, { method: "GET", credentials: "same-origin" });
            if (await cache.match(req)) {
              skipped++;
              okUrls.push(u.href);
              return;
            }
            const res = await fetch(req);
            if (isCacheableResponse(res)) {
              await putFresh(cache, req, res.clone());
              cached++;
              okUrls.push(u.href);
            } else {
              failed++;
            }
          } catch {
            failed++;
          }
        }));
      }
      if (port) port.postMessage({ ok: failed === 0, cached, skipped, failed, total: unique.length, okUrls });
    }).catch(() => {
      if (port) port.postMessage({ ok: false, cached: 0, skipped: 0, failed: data.urls.length, total: data.urls.length, okUrls: [] });
    })
  );
});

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
        try {
          const res = await fetch(req);
          if (isCacheableResponse(res)) putFresh(cache, req, res.clone()).catch(() => {});
          return res;
        } catch (err) {
          const fallback = await cache.match(req, { ignoreSearch: true });
          if (fallback) return fallback;
          throw err;
        }
      })
    );
    return;
  }

  // Network-First for HTML/JS/CSS/navigation: always fresh when online, resilient offline.
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      try {
        const res = await fetch(req);
        if (isCacheableResponse(res)) putFresh(cache, req, res.clone()).catch(() => {});
        return res;
      } catch {
        const exact = await cache.match(req);
        if (exact) return exact;
        const fallbackQuery = await cache.match(req, { ignoreSearch: true });
        if (fallbackQuery) return fallbackQuery;
        if (req.mode === "navigate") {
          const indexUrl = new URL("./hra/index.html", self.location.href).href;
          const fallback = (await cache.match(indexUrl)) || (await cache.match("./hra/index.html"));
          if (fallback) return fallback;
        }
        throw new Error("Offline and not cached");
      }
    })
  );
});
