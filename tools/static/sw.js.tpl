// Silbenbau: offline-fähig. Version wird beim Bauen gesetzt.
const CACHE='silbenbau-__VERSION__';
const CORE=['./','index.html','manifest.webmanifest','fonts/andika-400.woff2','fonts/andika-700.woff2','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','sync.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('silbenbau-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request; const u=new URL(r.url); if(r.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/api/'))return;
  // Erst aus dem Speicher (sofort, auch offline), Audio u.ä. beim ersten Laden nachspeichern.
  e.respondWith(caches.open(CACHE).then(c=>c.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));
});
