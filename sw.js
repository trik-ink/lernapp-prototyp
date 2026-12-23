const prefix='schreibtest-',version='09',cacheName=prefix+version+'-'+self.registration.scope;
const root=new URL(self.registration.scope);
const files=['index.html','glyphs.js','recognition.js','app.js','manifest.webmanifest','icon.png','icon-512.png'].map(f=>new URL(f,root).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(files.map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name.endsWith(self.registration.scope)&&name!==cacheName)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 const url=new URL(request.url);if(url.origin!==root.origin)return;
 if(request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===new URL('index.html',root).pathname)){
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(files[0]).then(res=>res||fetch(request))));return;
 }
 url.search='';url.hash='';
 if(files.includes(url.href))event.respondWith(caches.open(cacheName).then(cache=>cache.match(url.href).then(res=>res||fetch(request))));
});
