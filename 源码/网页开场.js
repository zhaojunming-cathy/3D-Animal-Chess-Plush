// This script is included by the static build only. Defer the large
// offline cache write until the exact-length response has been verified.
(()=>{
 const script=document.getElementById('code')
 const fail=()=>{
    const panel=document.getElementById('wait')
    if(panel.classList.contains('failed'))return
    panel.classList.add('failed')
    panel.querySelector('b').textContent='山谷还没准备好'
    panel.querySelector('small').textContent='下载中断了，请检查连接后重试'
    const button=document.createElement('button')
    button.id='launchAgain';button.type='button';button.textContent='重新加载'
    button.style.cssText='margin-top:18px;padding:12px 28px;border-radius:42px;background:#1c624f;color:#fff8e3;box-shadow:0 3px 0 #164b40;font-size:16px;font-weight:700'
    button.onclick=()=>location.reload()
    panel.appendChild(button)
    button.focus()
 }
 script.addEventListener('error',fail,{once:true})
 window.addEventListener('valley-error',fail,{once:true})
 if(!window.isSecureContext||!('serviceWorker' in navigator))return
 window.addEventListener('valley-assets',async e=>{
    try{
       const scope=new URL('./',location.href).href
       if('caches' in window){
          const cache=await caches.open('valley.'+scope+'.__VERSION__')
          const {url,data}=e.detail
          const old=await cache.match(url)
          if(!old||Number(old.headers.get('content-length'))!==data.length){
             await cache.put(url,new Response(data,{headers:{'Content-Type':'application/octet-stream','Content-Length':String(data.length)}}))
          }
       }
       await navigator.serviceWorker.register('./offline.js',{scope:'./',updateViaCache:'none'})
       await navigator.serviceWorker.ready
       document.documentElement.dataset.offline='ready'
    }catch{
       // Storage is optional. A quota denial must never interrupt a local game.
       document.documentElement.dataset.offline='disabled'
    }
 },{once:true})
})()
