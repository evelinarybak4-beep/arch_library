const key='ae-book-1'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./app.js','./dogs.svg','./manifest.webmanifest','./192.png','./512.png'])))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 if(new URL(e.request.url).origin===location.origin)
 e.respondWith(caches.open(key).then(async c=>(await c.match(e.request.mode==='navigate'?'./':e.request))||fetch(e.request)))
}
