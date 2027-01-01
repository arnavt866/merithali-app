const prefix='merithali-'+self.registration.scope+'-'
const key=prefix+'10'
const assets=['./','./index.html','./app.js','./food.js','./features.js','./manifest.webmanifest','./icon.svg','./mobile.js','./icon-180.png','./icon-192.png','./icon-512.png']
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(key)
 // Fetch a complete fresh release before switching. Never replace the previous cache on failure.
 await cache.addAll(assets.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 await self.clients.claim()
 const keys=await caches.keys()
 await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))
})())
self.onfetch=e=>{
 if(e.request.method!=='GET')return
 e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))
}
