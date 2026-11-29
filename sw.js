const TARGET = "https://banometrie.howeconomicsworks.com/";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("pana-vineri-")).map(key => caches.delete(key)));
    await self.clients.claim();
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const refreshUrl = self.registration.scope + "?legacy-refresh=" + Date.now();
    for (const client of clients) {
      if (client.url.startsWith(self.registration.scope)) void client.navigate(refreshUrl).catch(() => {});
    }
  })());
});
self.addEventListener("fetch", event => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(new Request(event.request, { cache: "no-store" })).catch(() => Response.redirect(TARGET, 302)));
});
