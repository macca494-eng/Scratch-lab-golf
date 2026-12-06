'use strict';

const scope=new URL(self.registration.scope);
const prefix='scratchlab-shell:'+scope.pathname+':';
const cacheName=prefix+'v7-tap-in-counts-as-holed';
const home=new URL('./index.html',scope).href;
const assets=['./index.html','./app.js','./performance.js','./style.css','./performance.css','./manifest.webmanifest','./icon.svg','./apple-touch-icon.png','./icon-192.png','./icon-512.png','./tour-putting.jpg']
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
