'use strict';

const scope=new URL(self.registration.scope);
const prefix='scratchlab-shell:'+scope.pathname+':';
const cacheName=prefix+'v12-merged-putting-games';
const home=new URL('./index.html',scope).href;
const assets=['./index.html','./app.js','./performance.js','./style.css','./performance.css','./manifest.webmanifest','./icon.svg','./apple-touch-icon.png','./icon-192.png','./icon-512.png','./tour-putting.jpg',
    './artwork/100-ft-challenge.webp',
    './artwork/3-putt-defence.webp',
    './artwork/6ft-start-line.webp',
    './artwork/birdie-conversion.webp',
    './artwork/breaking-putts.webp',
    './artwork/footage-100.webp',
    './artwork/lag-ladder.webp',
    './artwork/pressure-9.webp',
    './artwork/pressure-circle.webp',
    './artwork/pressure-finish.webp',
    './artwork/quick-practice.webp',
    './artwork/round-18.webp',
    './artwork/scoring-zone.webp',
    './artwork/start-line-calibration.webp']
  .map(path=>new URL(path,scope).href);

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets)));
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const navigation=request.mode==='navigate'&&
    [scope.pathname,new URL(home).pathname].includes(new URL(request.url).pathname)&&
    new URL(request.url).origin===scope.origin;
  const key=navigation?home:request.url;
  if(!assets.includes(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try{
      const response=await fetch(request);
      if(response.ok){
        try{await cache.put(key,response.clone())}catch{}
      }
      return response;
    }catch(error){
      const saved=await cache.match(key);
      if(saved)return saved;
      throw error;
    }
  })());
});
