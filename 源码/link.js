import {plain} from './journey.mjs'
import {DECK,COVER,apply,initial} from './rules.mjs'
export const onLan=!!document.querySelector('meta[name=valley-peer][content="1"]')&&location.protocol==='http:'
const path=location.pathname+'/room'
const key='valley.lan.v1'
function cache(data){
 try{
   if(data)sessionStorage.setItem(key,JSON.stringify({...data,path}))
   else sessionStorage.removeItem(key)
 }catch{}
}
export function returnSeat(){
 if(!onLan)return null
 try{
    const old=JSON.parse(sessionStorage.getItem(key))
    if(old?.path===path&&old.ticket&&old.room)return {room:old.room,ticket:old.ticket}
 }catch{}
 return null
}
async function send(data){
 if(!onLan)throw Error('请从扫码页进入同网对战')
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6000)
 try{
    const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
      body:JSON.stringify(data),signal:controller.signal,cache:'no-store',redirect:'error',keepalive:data.act==='leave'})
    if(!response.ok)throw Error('服务没有响应')
    const answer=await response.json()
    if(!answer.ok)throw Object.assign(Error(answer.message),{code:answer.code})
    return answer
 }catch(e){
    if(e.code&&typeof e.code==='string')throw e
    throw Error('连不上房主电脑，请检查 Wi-Fi 和扫码服务')
 }finally{clearTimeout(timeout)}
}
// Records can be replayed using a placeholder order for all eggs that were never opened.
export function publicDeal(moves){
 const reserve=Array(16).fill(0),bag=new Set(DECK)
 for(let [a,b,value] of moves)if(a===b){
    if(reserve[a]||!bag.delete(value)||!Number.isInteger(a)||a<0||a>15)throw Error('房间棋谱有误')
    reserve[a]=value
 }
 const rest=[...bag]
 for(let i=0;i<16;i++)if(!reserve[i])reserve[i]=rest.pop()
 return {grid:Array(16).fill(COVER),reserve}
}
export function replayPublic(moves){
 const deck=publicDeal(moves)
 const states=[initial(deck)]
 for(const [a,b,p] of moves)states.push(apply(states.at(-1),{a,b},p))
 return {deck,states}
}
export async function connect(action,code,profile,hooks){
 const old=action==='sync'?returnSeat():null
 let response
 try{response=await send(old?{...old,act:'sync'}:{act:action,room:code,nick:profile.nick,avatar:profile.avatar})}
 catch(e){if(old&&e.code==='GONE')cache(null);throw e}
 const seat={room:response.room,ticket:response.ticket||old?.ticket}
 const side=response.side
 let stopped=false,seq=0,handled=0,timer=null,failed=0
 const link={code:seat.room,side,round:0,id:'',names:{1:'房主','-1':'等待加入'},avatars:{1:3,'-1':2},moves:[],
    seated:false,quiet:false,offline:false,ended:false,busy:false,again:false,otherAgain:false,
    get active(){return this.seated&&!this.ended&&!this.busy&&!this.offline},
    summary(){const {code,side,round,names,seated,quiet,offline,ended,busy,active,moves,again,otherAgain}=this
      return {code,side,round,names,seated,quiet,offline,ended,busy,active,ply:moves.length,again,otherAgain}},
    begin(){
       cache(seat);receive(response);response=null
       document.addEventListener('visibilitychange',wake);schedule()
    },
    move(a,b){if(link.active)request('move',{a,b,ply:link.moves.length,round:link.round})},
    rematch(){if(link.active&&!link.again)request('again',{round:link.round})},
    sync(){if(!stopped&&!link.busy)request('sync')},
    leave(){
       const gone=link.ended
       stop()
       if(!gone)send({...seat,act:'leave'}).catch(()=>{})
    }}
 function receive(info){
   const signature=link.id+' '+link.moves.length+' '+link.seated+' '+link.quiet+' '+link.offline+' '+link.again+' '+link.otherAgain
   const initial=!link.round,reset=link.id!==info.id,joined=!link.seated&&!!info.jade
   if(info.room!==seat.room||info.side!==side||info.round<link.round)throw Error('对局信息已过期')
   const moves=info.moves
   if(!Array.isArray(moves)||moves.length>920)throw Error('无法同步棋局')
   if(!reset&&moves.length<link.moves.length)return
   Object.assign(link,{moves,round:info.round,id:info.id,quiet:info.quiet,offline:false,seated:!!info.jade,again:info.again,otherAgain:info.otherAgain})
   link.names[1]=plain(info.red[0]);link.avatars[1]=info.red[1]
   if(info.jade){link.names[-1]=plain(info.jade[0]);link.avatars[-1]=info.jade[1]}
   const changed=signature!==link.id+' '+moves.length+' '+link.seated+' '+link.quiet+' '+link.offline+' '+link.again+' '+link.otherAgain
   if(changed)hooks.receive(link,{initial,reset,joined})
 }
 function stop(){
   stopped=true;clearTimeout(timer);document.removeEventListener('visibilitychange',wake)
   cache(null)
 }
 function wake(){if(!document.hidden)link.sync();else clearTimeout(timer)}
 function schedule(){
    clearTimeout(timer)
    if(stopped||document.hidden)return
    const delay=failed?Math.min(6500,750*failed):link.quiet?2200:link.seated?685:1000
    timer=setTimeout(link.sync,delay)
 }
 async function request(act,extra={}){
   if(stopped)return
   const n=++seq,writing=act!=='sync'
   if(writing){link.busy=true;hooks.busy(link)}
   clearTimeout(timer)
   try{
      const info=await send({act,...seat,...extra})
      if(stopped||handled>n)return
      handled=n;failed=0
      if(writing)link.busy=false
      receive(info)
   }catch(e){
      if(stopped||handled>n)return
      if(e.code==='GONE'){
         link.ended=true;stop();hooks.end(link,e.message)
      }else if(e.code){
         hooks.message(e.message)
      }else{
         failed++
         if(!link.offline){link.offline=true;hooks.busy(link)}
      }
   }finally{
      if(writing){link.busy=false;if(!stopped)hooks.busy(link)}
      if(!stopped&&n===seq){
         if(writing&&failed===0)timer=setTimeout(link.sync,125)
         else schedule()
      }
   }
 }
 return link
}
