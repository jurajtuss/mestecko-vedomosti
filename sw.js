"use strict";

/**
 * Mestečko vedomostí · PWA Service Worker
 * - Same-origin GET requests only (never intercepts analytics or external links).
 * - Network-First with Cache Fallback for HTML/JS/MJS/CSS so new deploys apply immediately
 *   when online while still launching cleanly offline.
 * - Cache-First with background fill for heavy static media (.webp/.png/.jpg/.mp3/.wav/.json).
 */
const CACHE_NAME = "mestecko-pwa-v54";
const SHELL_URLS = [
  "./hra/index.html",
  "./hra/manifest.webmanifest",
  "./hra/assets/ikona-192.png",
  "./hra/js/banky-loader.js?v=vlna-a-20261230-1",
  "./hra/js/pravidla/zapis-ochrana.js?v=audit-v52-balik1-20270101-1",
  "./hra/js/pravidla/sviatky-texty.js?v=sviatky-84-20270101-1",
  "./hra/js/pravidla/sviatky-sveta.js?v=audit-v52-balik2-20270101-1",
  "./hra/js/kronika.js?v=audit-v52-balik2-20270101-1",
  "./hra/js/vyskusaj-rodica.js?v=audit-v52-balik1-20270101-1",
  "./hra/js/slavnosti.js?v=audit-p1-ux-20270101-1",
  "./hra/js/dom-interakcie.js?v=sviatky-49-20270101-1",
  "./hra/js/pravidla/hudba.js?v=audit-p0-hudba-futbal-20270101-1",
  "./hra/js/umelecka-skola.js?v=audit-v52-balik1-20270101-1",
  "./hra/js/pravidla/atelier.js?v=audit-v52-balik2-20270101-1",
  "./hra/js/atelier.js?v=audit-v52-balik2-20270101-1",
  "./hra/js/pravidla/laboratorium.js?v=balik3-prepojenie-20270101-1",
  "./hra/js/laboratorium.js?v=audit-v52-balik1-20270101-1",
  "./katalog.js?v=garaz-20261229-1",
  "./ostrov.js?v=audit-v52-balik2-20270101-1",
  "./assets2k/V0_start_leto.webp",
  "./assets2k/parcels/06_Site.webp",
  "./assets2k/sviatky/plaz_svetla.webp?v=vlna-d1b-20261231-1",
  "./assets2k/sviatky/plaz_jar.webp?v=vlna-d1b-20261231-1",
  "./assets2k/sviatky/plaz_tradicia.webp?v=vlna-d1b-20261231-1",
  "./assets2k/sviatky/plaz_zima.webp?v=vlna-d1b-20261231-1",
];
const SCOPE_PATH = new URL("./", self.location.href).pathname;
function isMainGameNav(pathname) {
  return pathname === SCOPE_PATH ||
    pathname === SCOPE_PATH + "hra" ||
    pathname === SCOPE_PATH + "hra/" ||
    pathname === SCOPE_PATH + "hra/index.html";
}
function offlineRouteResponse() {
  const backHref = SCOPE_PATH + "hra/index.html";
  const html = `<!doctype html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · Mestečko vedomostí</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:20px;background:#f7f1e2;color:#2c2216;font:600 16px/1.45 system-ui,sans-serif;text-align:center}main{max-width:420px;background:#fffaf0;border:2px solid #d4b982;border-radius:16px;padding:22px}a,button{display:inline-block;margin-top:14px;padding:10px 18px;border-radius:12px;border:0;background:#0d7a66;color:#fff;font:700 16px system-ui,sans-serif;text-decoration:none;cursor:pointer}</style></head><body><main><h1>Offline</h1><p>Táto minihra zatiaľ nie je uložená bez internetu. Tvoje mesto zostáva v poriadku.</p><p>This minigame is not saved offline yet. Your town is safe.</p><a id="back" href="${backHref}">Späť do mesta · Back to town</a></main><script>try{if(window.parent&&window.parent!==window){window.parent.postMessage({protocol:"mestecko-football-save-v7",type:"offline"},"*");}}catch{}</script></body></html>`;
  return new Response(html, {
    status: 503,
    statusText: "Service Unavailable",
    headers: { "Content-Type": "text/html; charset=utf-8", "X-Mesto-Offline": "1" },
  });
}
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
          if (isMainGameNav(url.pathname)) {
            const indexUrl = new URL("./hra/index.html", self.location.href).href;
            const fallback = (await cache.match(indexUrl)) || (await cache.match("./hra/index.html"));
            if (fallback) return fallback;
          }
          return offlineRouteResponse();
        }
        throw new Error("Offline and not cached");
      }
    })
  );
});
