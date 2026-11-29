import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const target = "https://banometrie.howeconomicsworks.com/";
const outputDirectory = resolve(process.argv[2] || "outputs/legacy-redirect");

const html = `<!doctype html>
<html lang="ro">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <title>Banometrie s-a mutat</title>
  <style>body{font:18px system-ui,sans-serif;display:grid;min-height:100vh;place-items:center;margin:0;background:#fffaf0;color:#10233f}main{max-width:34rem;padding:2rem;text-align:center}a{color:#ad6500}</style>
</head>
<body>
  <main><p>Banometrie s-a mutat. Îți transferăm progresul păstrat pe acest dispozitiv…</p><noscript><a href="${target}">Continuă pe noua adresă</a></noscript></main>
  <script>
    (() => {
      const destination = ${JSON.stringify(target)};
      const maxLength = 512000;
      try {
        const rawSave = localStorage.getItem("pana-vineri-v1");
        if (!rawSave) return location.replace(destination);
        const payload = { save: JSON.parse(rawSave) };
        const seed = localStorage.getItem("pv-question-seed");
        if (seed && seed.length <= 128 && !/[\\u0000-\\u001f\\u007f]/.test(seed)) payload.seed = seed;
        const rawAssessments = localStorage.getItem("pv-assessments");
        if (rawAssessments !== null) {
          try { payload.assessments = JSON.parse(rawAssessments); } catch {}
        }
        const encoded = encodeURIComponent(JSON.stringify(payload));
        location.replace(encoded.length <= maxLength ? destination + "#pv-transfer=" + encoded : destination);
      } catch {
        location.replace(destination);
      }
    })();
  </script>
</body>
</html>
`;

const serviceWorker = `const TARGET = ${JSON.stringify(target)};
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
`;

await mkdir(outputDirectory, { recursive: true });
await Promise.all([
  writeFile(resolve(outputDirectory, "index.html"), html, "utf8"),
  writeFile(resolve(outputDirectory, "sw.js"), serviceWorker, "utf8"),
]);

console.log(outputDirectory);
