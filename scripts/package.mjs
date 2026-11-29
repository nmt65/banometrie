import { createHash } from 'node:crypto';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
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
const unusedLegacy = new Set([
  'icon-192.png','icon-512.png','icon-maskable-512.png',
  'painted/bank.png','painted/heroine.png','painted/welcome.png','painted/world-avatars.png',
  'voices/avatar-0.mp3','voices/avatar-1.mp3','voices/avatar-1-male-v2.mp3','voices/avatar-2.mp3',
  'voices/avatar-3.mp3','voices/avatar-3-male-v2.mp3','voices/avatar-4.mp3','voices/avatar-5.mp3',
  'voices/avatar-5-male-v2.mp3','voices/clothes.mp3',
  'robots.txt','sitemap.xml','social-preview.png',
]);
const offlineFiles=sourceFiles.filter(file=>!unusedLegacy.has(file)&&(!file.endsWith('.png')||!sourceFiles.includes(file.replace(/\.png$/,'.webp'))));
const cached = ['./', ...offlineFiles.map((file) => `./${file}`)];

const htmlEntryFiles=new Set([...content.get('index.html').toString('utf8').matchAll(/(?:src|href)=["']\.\/?([^"']+)["']/g)].map(match=>`./${match[1]}`));
const shell = cached.filter(file => file === './' || file === './index.html' || htmlEntryFiles.has(file));
const assetSizes=Object.fromEntries(cached.map(file=>[file,file==='./'?content.get('index.html')?.length||0:content.get(file.slice(2))?.length||0]));
await writeFile(new URL('sw.js', distUrl), `const CACHE=${JSON.stringify(cacheName)};const ASSETS=${JSON.stringify(cached)};const SHELL=${JSON.stringify(shell)};const SIZES=${JSON.stringify(assetSizes)};const jobs=new Map();
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const old=(await caches.keys()).filter(key=>key.startsWith('pana-vineri-')&&key!==CACHE);
  await Promise.all(old.map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
async function snapshot(cache){let cached=0,cachedBytes=0;for(const asset of ASSETS){if(await cache.match(asset)){cached++;cachedBytes+=SIZES[asset]||0;}}return {cached,total:ASSETS.length,cachedBytes,totalBytes:Object.values(SIZES).reduce((sum,size)=>sum+size,0)};}
function reply(source,type,data={}){source?.postMessage({type,...data});}
self.addEventListener('message',event=>{
  const type=event.data?.type;const source=event.source;const id=source?.id||'unknown';
  if(type==='ACTIVATE_UPDATE'){self.skipWaiting();return;}
  if(type==='OFFLINE_CANCEL'){const job=jobs.get(id);if(job)job.cancelled=true;return;}
  if(type==='OFFLINE_STATUS'){event.waitUntil(caches.open(CACHE).then(async cache=>reply(source,'OFFLINE_STATUS',await snapshot(cache))));return;}
  if(type!=='OFFLINE_DOWNLOAD'||jobs.has(id))return;
  const job={cancelled:false};jobs.set(id,job);
  event.waitUntil((async()=>{const cache=await caches.open(CACHE);try{
    for(const asset of ASSETS){
      if(job.cancelled){reply(source,'OFFLINE_CANCELLED',await snapshot(cache));return;}
      if(!await cache.match(asset)){
        const response=await fetch(asset,{cache:'no-cache'});
        if(!response.ok)throw new Error('Nu am putut descărca '+asset+'.');
        await cache.put(asset,response);
      }
      if(job.cancelled){reply(source,'OFFLINE_CANCELLED',await snapshot(cache));return;}
      reply(source,'OFFLINE_PROGRESS',await snapshot(cache));
    }
    reply(source,'OFFLINE_COMPLETE',await snapshot(cache));
  }catch(error){const message=error?.name==='QuotaExceededError'?'Spațiul de stocare al browserului este plin. Eliberează puțin spațiu și încearcă din nou.':error instanceof Error&&error.message?error.message:'Descărcarea offline a eșuat.';reply(source,'OFFLINE_ERROR',{...(await snapshot(cache)),message});}finally{jobs.delete(id);}})());
});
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
await rm(new URL(standaloneName,distUrl),{force:true});
console.log(`Offline cache generated with ${offlineFiles.length} files (${Object.values(assetSizes).reduce((sum,size)=>sum+size,0)} bytes).`);
