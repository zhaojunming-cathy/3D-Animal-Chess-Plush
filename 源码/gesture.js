import {clamp} from './math.js'
import {team} from './rules.mjs'
export function gestures(node,{down,hit,drag,view,release,special,slide,live,allow,hold}){
 const pointers=new Map()
 let start=null,orbit=null,held=false,timer=null,stroked=false
 const span=()=>[...pointers.values()].reduce(([a,b],p)=>[a+p.x/pointers.size,b+p.y/pointers.size],[0,0])
 function begin(){
   const [x,y]=span(),{yaw,elevation}=view()
   orbit={x,y,yaw,elevation}
 }
 function clear(){clearTimeout(timer);stroked=false;pointers.clear();start=null;orbit=null;held=false}
 node.addEventListener('contextmenu',e=>e.preventDefault())
 node.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    e.preventDefault();down()
    if(special()||!live()){clear();return}
    const x=e.clientX,y=e.clientY
    pointers.set(e.pointerId,{x,y})
    node.setPointerCapture(e.pointerId)
    if(pointers.size>1){clearTimeout(timer);start=null;begin();return}
    const id=hit(x,y)
    start={id,x,y}
    if(id>=0&&hold)timer=setTimeout(()=>{
       if(held||!start||pointers.size!==1||!live())return
       if(hold(id,x,y)){stroked=true;orbit=null}
    },425)
    if(id<0||!allow(id)||e.shiftKey)begin()
 })
 node.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return
    const x=e.clientX,y=e.clientY
    pointers.set(e.pointerId,{x,y})
    if(stroked)return
    if(orbit){
      const [a,b]=span()
      if(Math.hypot(a-orbit.x,b-orbit.y)<7&&!held)return
      held=true
      const scale=Math.max(280,Math.min(innerWidth,innerHeight))
      slide(clamp(orbit.yaw-(a-orbit.x)*2.05/scale,-.88,.88),clamp(orbit.elevation+(b-orbit.y)*1.3/scale,.654,1.271))
    }else if(start&&Math.hypot(x-start.x,y-start.y)>11&&!held){
       held=true;drag(start.id)
    }
 })
 node.addEventListener('pointerup',e=>{
    if(!pointers.has(e.pointerId))return
    const {clientX:x,clientY:y}=e
    pointers.delete(e.pointerId);clearTimeout(timer)
    if(stroked){clear();return}
    if(pointers.size){begin();return}
    if(orbit&&held)release(-2,-2)
    else if(start){const end=held?hit(x,y):start.id;if(!held||end!==start.id)release(start.id,end,x,y)}
    clear()
 })
 function cancel(e){if(pointers.has(e.pointerId)){clear();release(-2,-2)}}
 node.addEventListener('pointercancel',cancel)
 node.addEventListener('lostpointercapture',cancel)
 window.addEventListener('blur',clear)
 return clear
}
export function rotate(node,get,set,hit,react,look){
 let d=null
 node.addEventListener('contextmenu',e=>e.preventDefault())
 node.addEventListener('pointerdown',e=>{
    if(d||e.target.closest('button,.exhibit')||e.button!==0)return
    e.preventDefault()
    d={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:get(),hit:hit(e.clientX,e.clientY),mode:''}
    node.setPointerCapture(e.pointerId)
 })
 node.addEventListener('pointermove',e=>{
    if(!d){if(e.pointerType==='mouse')look(e.clientX,e.clientY);return}
    if(d.id!==e.pointerId)return
    const dx=e.clientX-d.x,dy=e.clientY-d.y
    if(!d.mode&&Math.hypot(dx,dy)>8){
       d.mode=d.hit?.zone==='head'&&Math.abs(dy)>Math.abs(dx)*1.12?'rub':'spin'
       if(d.mode==='rub')react({id:3,side:d.hit.side,zone:'head'})
    }
    if(d.mode==='spin')set(d.yaw+dx*6.147/Math.min(innerWidth,innerHeight))
 })
 node.addEventListener('pointerup',e=>{
    if(!d||e.pointerId!==d.id)return
    if(!d.mode&&d.hit)react(d.hit)
    d=null
 })
 node.addEventListener('pointerleave',()=>look())
 for(const name of ['pointercancel','lostpointercapture'])node.addEventListener(name,()=>{d=null})
}
