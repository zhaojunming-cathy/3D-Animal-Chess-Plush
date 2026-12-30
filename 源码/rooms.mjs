// A short-lived local referee. No files, user accounts, or cloud service.
import {randomInt,randomBytes} from 'node:crypto'
import {opening,initial,can,resolve} from './rules.mjs'
import {plain} from './journey.mjs'
const token=()=>randomBytes(24).toString('base64url')
const error=(code,message)=>({ok:false,code,message})
const member=(name,avatar,now)=>({name:plain(name)||'溪谷棋友',avatar:Number.isInteger(avatar)&&avatar>=1&&avatar<=8?avatar:3,ticket:token(),seen:now,again:false})
function reset(row){
 const deal=opening('duo',()=>randomInt(0x100000000)/0x100000000)
 row.round++;row.deal=deal;row.moves=[];row.s=initial(deal);row.id=token().toLowerCase()
 row.red.again=false
 if(row.jade)row.jade.again=false
}
function view(row,who,now,fresh){
 const you=who===1?row.red:row.jade,peer=who===1?row.jade:row.red
 return {ok:true,room:row.room,side:who,round:row.round,id:row.id,...(fresh?{ticket:you.ticket}:{}),
    red:[row.red.name,row.red.avatar],jade:row.jade?[row.jade.name,row.jade.avatar]:null,
    quiet:!!peer&&now-peer.seen>14000,again:you.again,otherAgain:!!peer?.again,
    moves:row.moves.map(m=>m.slice()),over:!!row.s.result}
}
export function referee(clock=Date.now){
 const rooms=new Map()
 function handle(data,peer='local'){
   const now=clock()
   for(const [id,row] of rooms)if(now-Math.max(row.red.seen,row.jade?.seen||0)>30*60000)rooms.delete(id)
   if(typeof data!=='object'||Array.isArray(data)||data===null)return error('INPUT','请重试')
   const {act,room,ticket,nick,avatar,round,ply,a,b}=data
   if(act==='create'){
      if(rooms.size>=128||[...rooms.values()].filter(r=>r.owner===peer&&!r.jade).length>=8)return error('FULL','等待中的房间太多了，稍后再试')
      let id
      do{id=String(randomInt(100000,1000000))}while(rooms.has(id))
      const row={room:id,round:0,red:member(nick,avatar,now),jade:null,owner:peer}
      reset(row);rooms.set(id,row)
      return view(row,1,now,true)
   }
   let row=rooms.get(room)
   if(!row)return error('GONE',act==='join'?'没有这个房间。请核对六位房间号。':'好友已离开，或房间已关闭。')
   if(act==='join'){
     if(row.jade)return error('FULL','这个房间已有两位棋手')
     row.jade=member(nick,avatar,now)
     if(row.jade.name===row.red.name)row.jade.name=Array.from(row.jade.name).slice(0,6).join('')+'·青'
     return view(row,-1,now,true)
   }
   const side=ticket===row.red.ticket?1:ticket&&ticket===row.jade?.ticket?-1:0
   if(!side)return error('GONE','当前设备没有这个房间的座位')
   const seat=side===1?row.red:row.jade
   seat.seen=now
   if(act==='leave'){rooms.delete(room);return {ok:true}}
   if(act==='move'){
      if(!row.jade)return error('WAIT','好友还未入座')
      if(round!==row.round||ply!==row.s.ply)return error('SYNC','棋局已更新')
      if(side!==row.s.side)return error('TURN','请等对方走棋')
      if(!can(row.s,{a,b}))return error('MOVE','这一步不符合规则')
      row.s=resolve(row.s,{a,b},row.deal)
      // Only the contents of the opened egg may cross the wire.
      row.moves.push(a===b?[a,b,row.s.last.actor]:[a,b])
   }else if(act==='again'){
      if(!row.jade||!row.s.result||row.round!==round)return error('SYNC','棋局已更新')
      seat.again=true
      if(row.red.again&&row.jade.again)reset(row)
   }else if(act!=='sync')return error('INPUT','未知操作')
   return view(row,side,now,false)
 }
 return {handle,clear(){rooms.clear()}}
}
export function serveGame(handle,req,res,reply,touch){
 const fail=(n,msg='未能连接房间')=>reply(res,n,'application/json; charset=utf-8',JSON.stringify(error('INPUT',msg)))
 const origin=req.headers.origin
 if(req.method!=='POST'||!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return fail(405)
 if(origin&&origin!=='http://'+req.headers.host)return fail(403)
 if(req.headers['sec-fetch-site']==='cross-site')return fail(403)
 if(+(req.headers['content-length']||0)>2048)return fail(413)
 const parts=[];let length=0
 req.on('data',buf=>{length+=buf.length;if(length<=2048)parts.push(buf)})
 req.on('error',()=>{if(!res.headersSent)fail(400)})
 req.on('end',()=>{
    if(res.headersSent)return
    if(length>2048)return fail(413)
    try{
      const data=JSON.parse(Buffer.concat(parts).toString('utf8'))
      const result=handle(data,req.socket.remoteAddress)
      if(result.ok)touch()
      reply(res,200,'application/json; charset=utf-8',JSON.stringify(result))
    }catch{fail(400)}
 })
}
