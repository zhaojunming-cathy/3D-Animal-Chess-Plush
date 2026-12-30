// Web only. Decode an immutable binary stream, while the same single-file game can
// still load every texture, sound and mesh from its embedded strings without fetch().
const basename=name=>new URL(name,location.href).href
async function download(meta,report){
 const {file,size,digest}=meta
 const ready=n=>{
   const part=Math.floor(100*n/size)
   report(.025+.373*n/size,'正在准备模型和声音　'+part+'%')
 }
 ready(0)
 const url=basename(file)
 const abort=new AbortController()
 let timeout,last=-1
 const watchdog=()=>{
   clearTimeout(timeout)
   timeout=setTimeout(()=>abort.abort(),32000)
 }
 try{
   watchdog()
   const reload=performance.getEntriesByType('navigation')[0]?.type==='reload'
   const result=await fetch(url,{signal:abort.signal,cache:reload?'reload':'default',credentials:'same-origin'})
   if(!result.ok)throw Error('Asset status '+result.status)
   let data
   if(!result.body?.getReader){
      data=new Uint8Array(await result.arrayBuffer())
   }else{
      data=new Uint8Array(size)
      const reader=result.body.getReader()
      let total=0
      while(true){
         const {done,value}=await reader.read()
         if(done)break
         if(value.byteLength>size-total){await reader.cancel();throw Error('Oversize asset pack')}
         data.set(value,total);total+=value.byteLength
         watchdog()
         const percent=Math.floor(total*100/size)
         if(percent!==last){last=percent;ready(total)}
      }
      if(total!==size)throw Error('Incomplete asset pack')
   }
   clearTimeout(timeout)
   if(data.length!==size)throw Error('Truncated asset pack')
   if(globalThis.crypto?.subtle){
      const hash=await crypto.subtle.digest('SHA-256',data)
      const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
      if(hex!==digest)throw Error('Asset pack mismatch')
   }
   ready(size)
   window.dispatchEvent(new CustomEvent('valley-assets',{detail:{url,data}}))
   return data
 }catch(reason){
   const e=Error('Assets unavailable')
   e.network=true;e.cause=reason;throw e
 }finally{clearTimeout(timeout)}
}

export async function materialise(pack,report){
 const raw=await download(pack.external,report)
 const part=([a,z])=>raw.subarray(a,z)
 // AudioBuffer decoding can detach the source ArrayBuffer. Give each sample a
 // private copy and leave the unsliced raw pack eligible for GC after loading.
 pack.sounds=pack.sounds.map(x=>part(x).slice())
 pack.lights=part(pack.lights)
 pack.chunks=pack.chunks.map(([kind,where])=>({kind,bytes:part(where)}))
 for(const d of pack.lod)d.list=part(d.list)
}
