import {audioIndex,number} from './score.mjs'
import {sound} from './loading.js'
export function effectOf(m,feature=true){
 const k=Math.abs(m.actor)
 if(m.type==='flip')return [0,1,13,2,14,15,16,17,3][k]
 if(m.type==='upset'&&feature)return 8
 return ({deal:0,walk:4,clash:7})[m.type]??[0,5,18,6,19,20,21,22,23][k]
}
export function audio(canPlay,read){
 let engine,master,bgm,sfx,environment,epoch=0,primed=false,recorder
 const active=new Set(),loops=new Map(),samples=[],loading=[]
 function sample(id,decoder=engine){
   if(loading[id])return loading[id]
   try{
     loading[id]=decoder.decodeAudioData(sound(id)).then(x=>samples[id]=x).catch(()=>{
        loading[id]=null
        return null
     })
     return loading[id]
   }catch{return Promise.resolve(null)}
 }
 // Decode the short opening sounds alongside the GLBs. This context has no
 // output and can never play. The real device opens only on a user gesture.
 function prepare(){
   if(__FILM__||!canPlay())return
   try{
     const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext
     if(!Offline)return
     const decoder=new Offline(2,1,44100)
     for(const id of [9,0,42,1,2,3,13,14,15,16,17])sample(id,decoder)
   }catch{} // A restricted browser falls back to on-demand decoding.
 }
 const set=(node,val,fade=.05)=>{if(node&&engine)node.gain.setTargetAtTime(val,engine.currentTime,fade)}
 function levels(){
   if(!engine)return
   const p=read()
   set(master,canPlay()?.89:0,.035)
   set(sfx,p.effects/100,.041)
   set(bgm,p.music/100,.54)
   set(environment,p.nature/100,.46)
 }
 async function bed(id,target){
    if(loops.has(id))return
    loops.set(id,true)
    const wave=samples[id]||await sample(id)
    if(!wave||!engine){loops.delete(id);return}
    const player=engine.createBufferSource()
    player.buffer=wave;player.loop=true
    player.connect(target);player.start();loops.set(id,player)
 }
 function start(){
   if(!canPlay())return
   try{
     if(!engine){
       engine=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
       master=engine.createGain()
       const protect=engine.createDynamicsCompressor()
       protect.threshold.value=-6;protect.knee.value=5;protect.ratio.value=5;protect.release.value=.18
       master.gain.value=.88;master.connect(protect);protect.connect(engine.destination)
       sfx=engine.createGain();bgm=engine.createGain();environment=engine.createGain()
       bgm.gain.value=.0;environment.gain.value=.0
       for(const node of [sfx,bgm,environment])node.connect(master)
       if(__FILM__&&engine.createMediaStreamDestination){
          recorder=engine.createMediaStreamDestination();protect.connect(recorder)
       }
       for(let i of [9,10,8,4,1,2,3,6,7,11,12,42,43,44,46])sample(i)
     }
     if(engine.state!=='running')engine.resume().catch(()=>{})
     if(!primed){
        primed=true
        levels()
        bed(audioIndex.bamboo,bgm);bed(audioIndex.brook,environment)
     }
   }catch{}
 }
 function halt(){
    epoch++
    for(let node of active)try{node.stop()}catch{}
    active.clear()
 }
 function focus(){
    if(!engine)return
    if(!canPlay()){
       halt();levels()
       if(document.hidden)engine.suspend().catch(()=>{})
    }else{
       if(engine.state!=='running')engine.resume().catch(()=>{})
       levels()
    }
 }
 function warm(cues){if(engine)for(let {id} of cues)sample(number(id))}
 async function play(which,speed=1,col=1.5,gain=1){
    if(!canPlay()||!engine)return
    const id=number(which),saved=epoch,t=performance.now()
    const wave=samples[id]||await sample(id)
    if(!wave||!canPlay()||epoch!==saved||performance.now()-t>345)return
    const voice=engine.createBufferSource(),control=engine.createGain()
    control.gain.value=gain;voice.buffer=wave;voice.playbackRate.value=speed;voice.connect(control)
    if(engine.createStereoPanner){
       const pan=engine.createStereoPanner();pan.pan.value=Math.max(-1,Math.min(1,(col-1.5)*.22))
       control.connect(pan);pan.connect(sfx)
    }else control.connect(sfx)
    active.add(voice);voice.onended=()=>{active.delete(voice);voice.disconnect();control.disconnect()}
    voice.start()
 }
 return {start,prepare,play,halt,levels,focus,warm,info:()=>({state:engine?.state||'silent',live:active.size,beds:[...loops].filter(([k,v])=>v!==true).length,decoded:samples.filter(Boolean).length})}
}
