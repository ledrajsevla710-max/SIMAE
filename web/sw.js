// Only cache the static, fictional demo shell; never images, credentials, or API data.
const CACHE='gnosia-static-v0.2.0-admin2';
const STATIC=['./','./index.html','./app.js','./admin.js','./model.js','./scanner.js','./omr.js','./style.css','./logo.svg','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png'].map(x=>new URL(x,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 for(const url of STATIC){const response=await fetch(url,{cache:'reload'});if(!response.ok||response.redirected)throw new Error('Falha ao preparar a prévia offline');await cache.put(url,response);}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('gnosia-static-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET'||!STATIC.includes(request.url))return;
 event.respondWith((async()=>{try{return await fetch(request);}catch{const cache=await caches.open(CACHE);return (await cache.match(request))||Response.error();}})());
});
