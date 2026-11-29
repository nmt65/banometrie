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

await writeFile(new URL('sw.js', distUrl), `const CACHE=${JSON.stringify(cacheName)};const ASSETS=${JSON.stringify(cached)};
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('pana-vineri-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==location.origin)return;event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request,{ignoreVary:true})).then(hit=>hit||fetch(event.request)));});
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
