// Cached files are scoped to this installation. LAN play uses a different origin.
const prefix='valley.'+self.registration.scope+'.'
const store=prefix+'__VERSION__'
const files=['index.html','__GAME__','app.webmanifest','apple-touch-icon.png','leaf-192.png','leaf-512.png','valley-mask.png']
const url=name=>new URL(name,self.registration.scope).href
const media=url('__MEDIA__')
const own=[...files.map(url),media]
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
    const cache=await caches.open(store)
    // An earlier build may already own the exact same immutable asset file.
    const old=await caches.match(media)
    if(!await cache.match(media)){
       const response=old||await fetch(new Request(media,{cache:'force-cache'}))
       if(!response.ok)throw Error('Unavailable assets')
       const buffer=await response.arrayBuffer()
       if(buffer.byteLength!==Number('__BYTES__'))throw Error('Incomplete assets')
       const hash=await crypto.subtle.digest('SHA-256',buffer)
       if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')!=='__DIGEST__')throw Error('Asset mismatch')
       await cache.put(media,new Response(buffer,{headers:{'Content-Type':'application/octet-stream','Content-Length':String(buffer.byteLength)}}))
    }
    await cache.addAll(files.map(path=>new Request(url(path),{cache:path==='__GAME__'?'force-cache':'reload'})))
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
   for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==store)await caches.delete(name)
   await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET')return
 const current=new URL(request.url)
 if(current.origin!==location.origin)return
 const page=request.mode==='navigate'&&(current.pathname===new URL(self.registration.scope).pathname||current.pathname===new URL(own[0]).pathname)
 if(!page&&!own.includes(current.href))return
 event.respondWith((async()=>{
    const c=await caches.open(store)
    const cached=await c.match(page?own[0]:current.href)
    return cached||fetch(request)
 })())
})
