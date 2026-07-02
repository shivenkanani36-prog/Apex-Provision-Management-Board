/* Shop Board — service worker (v3: minimal & bulletproof) */
const CACHE = "shop-board-v3";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Wipe ALL old caches so we start clean
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
      // Pre-cache the bare minimum
      const c = await caches.open(CACHE);
      await c.addAll(["/", "/index.html"]).catch(() => {});
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Don't intercept cross-origin (Firebase, fonts, etc.)
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      (async () => {
        try {
          return await fetch(req);
        } catch {
          const c = await caches.open(CACHE);
          const cached = (await c.match("/index.html")) || (await c.match("/"));
          if (cached) return cached;
          return new Response(
            "<!doctype html><meta charset=utf-8><title>Apex</title><body style='font-family:sans-serif;padding:24px;'>Offline. Reconnect and try again.</body>",
            { status: 200, headers: { "Content-Type": "text/html" } }
          );
        }
      })()
    );
    return;
  }

  // Static assets: just go straight to network (cache-first is rarely worth it for an SPA)
  // No event.respondWith() = browser handles normally, no 504 risk
});