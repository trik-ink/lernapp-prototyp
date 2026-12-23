const key='schreibtest-04-'+self.registration.scope
const home=new URL('index.html',self.registration.scope).href
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.add(new Request(home,{cache:'reload'}))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.mode==='navigate' && [home,self.registration.scope].includes(e.request.url.split('?')[0]))
 e.respondWith((async()=>{let c=await caches.open(key);try{let r=await fetch(e.request);if(r.ok){await c.put(home,r.clone());return r}}catch{}return await c.match(home)||Response.error()})())
})
