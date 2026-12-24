const prefix='merithali-'+self.registration.scope+'-'
const key=prefix+'7'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./index.html','./app.js','./food.js','./features.js','./manifest.webmanifest','./icon.svg','./mobile.js','./icon-180.png','./icon-192.png','./icon-512.png'])))
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.onfetch=e=>e.respondWith(caches.open(key).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))

