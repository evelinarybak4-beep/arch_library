const key='ae-book-'+self.registration.scope+'-2'
const assets=['./','./app.js','./dogs.svg','./manifest.webmanifest','./192.png','./512.png']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(key)
 await cache.addAll(assets.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 const url=new URL(e.request.url)
 const navigate=e.request.mode==='navigate'
 const app=new URL('./app.js',self.registration.scope).href
 const cached=navigate?new URL('./',self.registration.scope).href:e.request
 e.respondWith((async()=>{
  const cache=await caches.open(key)
  if(!navigate&&url.href!==app){
   const hit=await cache.match(cached)
   if(hit)return hit
  }
  try{
   const res=await fetch(e.request,{cache:'no-cache'})
   if(res.ok&&(!navigate||url.pathname===new URL('./',self.registration.scope).pathname))await cache.put(cached,res.clone())
   return res
  }catch{
   return (await cache.match(cached))||Response.error()
  }
 })())
})
