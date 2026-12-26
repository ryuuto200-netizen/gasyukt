// Only keep the static application shell. External links and study data are excluded.
const prefix='gasyukt:'+self.registration.scope;
const version=prefix+'v1.0.1';
const files=['index.html','style.css','model.js','app.js','deck.js','manifest.webmanifest','icon.svg','touch.png'].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  for(const url of files){
    const r=await fetch(url,{cache:'reload'});
    if(!r.ok||r.redirected||(!url.endsWith('index.html')&&r.headers.get('content-type')?.includes('text/html')))throw Error('Asset unavailable');
    await cache.put(url,r);
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=e.request.url===self.registration.scope?files[0]:e.request.url;
  if(!files.includes(url))return;
  e.respondWith(caches.open(version).then(c=>c.match(url)).then(r=>r||fetch(e.request)));
});
