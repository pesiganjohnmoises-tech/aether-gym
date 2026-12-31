// Aether Gym Ops service worker: network-only, so the app can be installed
// as a PWA without ever serving stale shift/cash data from cache.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith("/ops")) return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response("You are offline. Reconnect to load fresh gym data.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        }),
    ),
  );
});
