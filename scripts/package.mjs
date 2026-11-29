import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const distUrl = new URL('../dist/', import.meta.url);
const distPath = fileURLToPath(distUrl);
const standaloneName = 'Joaca-Pana-Vineri.html';

async function listFiles(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...await listFiles(`${directory}/${entry.name}`, relative));
    else if (entry.isFile()) files.push(relative.replaceAll('\\', '/'));
  }
  return files.sort();
}

const sourceFiles = (await listFiles(distPath)).filter(
  (file) => file !== 'sw.js' && file !== standaloneName,
);
const content = new Map();
for (const file of sourceFiles) content.set(file, await readFile(new URL(file, distUrl)));

const versionHash = createHash('sha256');
for (const file of sourceFiles) {
  versionHash.update(file);
  versionHash.update(content.get(file));
}
const cacheName = `pana-vineri-${versionHash.digest('hex').slice(0, 16)}`;
const cached = ['./', ...sourceFiles.map((file) => `./${file}`)];

const shell = cached.filter(file => file === './' || file === './index.html' || /\.(?:js|css|webmanifest|ico)$/.test(file) || /icon[^/]*\.png$/.test(file));
await writeFile(new URL('sw.js', distUrl), `const CACHE=${JSON.stringify(cacheName)};const ASSETS=${JSON.stringify(cached)};const SHELL=${JSON.stringify(shell)};
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const old=(await caches.keys()).filter(key=>key.startsWith('pana-vineri-')&&key!==CACHE);
  await Promise.all(old.map(key=>caches.delete(key)));
  await self.clients.claim();
  if(old.length){for(const client of await self.clients.matchAll({type:'window'})){
    if(client.url.startsWith(self.registration.scope))void client.navigate(client.url).catch(()=>{});
  }}
})()));
self.addEventListener('message',event=>{if(event.data==='WARM_OFFLINE')event.waitUntil(caches.open(CACHE).then(async cache=>{for(const asset of ASSETS){if(!await cache.match(asset))await cache.add(asset).catch(()=>{});}}));});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(req.mode==='navigate'){
      try{const response=await fetch(req,{cache:'no-cache'});if(response.ok){await cache.put('./index.html',response.clone()).catch(()=>{});return response;}throw new Error('navigation unavailable');}
      catch(error){const fallback=await cache.match('./index.html');if(fallback)return fallback;throw error;}
    }
    const hit=await cache.match(req,{ignoreVary:true});if(hit)return hit;
    const response=await fetch(req);if(response.status===200)await cache.put(req,response.clone()).catch(()=>{});return response;
  })());
});
`);

const mimeTypes = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};
const mediaFiles = sourceFiles.filter((file) => mimeTypes[extname(file).toLowerCase()]);

function inlineMedia(text) {
  let result = text;
  for (const file of mediaFiles) {
    const mime = mimeTypes[extname(file).toLowerCase()];
    const dataUri = `data:${mime};base64,${content.get(file).toString('base64')}`;
    for (const reference of [`../${file}`, `./${file}`, `/${file}`, file]) {
      result = result.replaceAll(reference, dataUri);
    }
  }
  return result;
}

const html = content.get('index.html').toString('utf8');
const cssFile = sourceFiles.find((file) => /^assets\/.*\.css$/.test(file));
const jsFile = sourceFiles.find((file) => /^assets\/.*\.js$/.test(file));
if (!cssFile || !jsFile) throw new Error('Build-ul Vite nu conține bundle-ul CSS și JavaScript așteptat.');

const css = inlineMedia(content.get(cssFile).toString('utf8'));
const js = inlineMedia(content.get(jsFile).toString('utf8'));
const standalone = html
  .replace(/<script type="module"[^>]*src="[^"]*"[^>]*><\/script>/, () => `<script type="module">${js.replaceAll('</script', '<\\/script')}</script>`)
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`)
  .replace(/<link rel="(?:icon|manifest|apple-touch-icon)"[^>]*>/g, '');

const unresolvedMedia = mediaFiles.filter((file) =>
  [`../${file}`, `./${file}`, `/${file}`].some((reference) => standalone.includes(reference)),
);
if (unresolvedMedia.length) {
  throw new Error(`Exportul standalone mai conține imagini externe: ${unresolvedMedia.join(', ')}`);
}

await writeFile(new URL(standaloneName, distUrl), standalone);
console.log(`Offline cache generated with ${sourceFiles.length} files; standalone media inlined.`);
