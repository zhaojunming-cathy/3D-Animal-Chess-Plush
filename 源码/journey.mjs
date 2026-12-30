import {dayCode,dayNumber} from './daily.mjs'
import {name,team} from './rules.mjs'
export const trims=[
 {id:'maple',name:'原木晴川',price:0,paint:['#f4ce95','#ba673a','#823e27'],desc:'枫木棋格与山芽蛋'},
 {id:'jade',name:'青竹落露',price:18,paint:['#e6f2ce','#6ba48c','#235a51'],desc:'青玉收边，竹叶随风飘过棋盘'},
 {id:'peach',name:'桃花小渡',price:32,paint:['#ffe5d4','#f09a8c','#8a4947'],desc:'桃木棋盘，落花随溪水漂流'},
 {id:'honey',name:'琥珀流光',price:48,paint:['#ffdda0','#d48c35','#713922'],desc:'琥珀嵌金，傍晚的萤火在身边闪烁'},
 {id:'moon',name:'月影流银',price:65,paint:['#d7eaf7','#759cbb','#263d62'],desc:'月白棋格与星光，银蓝色棋台'}
]
export const ranks=['溪谷新客','山芽学徒','木桥棋友','竹林弈手','溪谷名家','八兽棋王']
export const xpBars=[0,40,110,220,380,600]
export const rankFor=n=>xpBars.reduce((k,x,i)=>n>=x?i:k,0)
export const badges=[
 ['sprout','敲开春天','完成狮虎初遇',j=>j.tutorial,6,'egg'],
 ['roar','林中回声','用狮子吃掉老虎',j=>j.roar,6,'paw'],
 ['rare','小小勇士','让小鼠惊退大象',j=>j.upset,9,'sun'],
 ['peace','握爪言和','一次同级相遇',j=>j.clash,4,'pair'],
 ['family','八兽齐聚','在棋盘上见到全部八种动物',j=>j.seen.length>=8,8,'book'],
 ['rival','一局开门红','赢一局完整的人机对弈',j=>j.wins>=1,12,'flag'],
 ['level','初登云山','完成六道闯关题',j=>j.cleared>=6,14,'flag'],
 ['three','摘星人','闯关累计获得 36 颗星',j=>j.stars>=36,18,'star'],
 ['pro','游刃有余','在高手难度战胜电脑',j=>j.master,16,'cube'],
 ['daily','晨间小憩','首次完成每日一局',j=>j.solved>0,8,'day'],
 ['streak','三日有约','连续三天解开每日一局',j=>j.longest>=3,18,'day'],
 ['all','满山星光','以三星通过全部十八关',j=>j.stars===54,30,'star']
]
const integer=(n,b=0,max=1e7)=>Number.isInteger(n)&&n>=0&&n<=max?n:b
const unique=(a,ok,cap=365)=>Array.isArray(a)?[...new Set(a.filter(ok))].slice(-cap):[]
export function cleanProfile(x){
 const j=x&&typeof x==='object'?x:{}
 const trim=unique(j.owned,k=>trims.some(t=>t.id===k))
 if(!trim.includes('maple'))trim.unshift('maple')
 const data={nick:plain(j.nick)||'小满',avatar:integer(j.avatar,3,8)||3,owned:trim,wear:trim.includes(j.wear)?j.wear:'maple',
   seen:unique(j.seen,k=>Number.isInteger(k)&&k>0&&k<9),claimed:unique(j.claimed,k=>badges.some(a=>a[0]===k)),
   dates:unique(j.dates,d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isSafeInteger(dayNumber(d))),
   rewarded:unique(j.rewarded,k=>typeof k==='string'&&/^[0-9a-z._-]{1,92}$/.test(k),200),
   archive:Array.isArray(j.archive)?j.archive.filter(v=>typeof v==='object'&&v&&['ai','open','duo','pair','welcome','quest','lesson','daily','lan'].includes(v.mode)&&Array.isArray(v.moves)&&v.moves.length<921&&[-1,0,1].includes(v.win)&&typeof v.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(v.date)).slice(0,16):[]}
 for(let k of ['leaves','xp','games','wins','draws','lost','captures','matches','stars','cleared','solved','longest','chain','victoryChain','bestWin'])data[k]=integer(j[k],k==='leaves'?10:0)
 for(let k of ['tutorial','roar','clash','upset','master','intro','watched'])data[k]=j[k]===true
 return data
}
export function plain(s){return typeof s==='string'?Array.from(s.replace(/[<>&"'\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,8).join(''):''}
export function recordSeen(j,s,side=1){
  const m=s.last
  if(!m)return
  for(const p of [m.actor,m.victim])if(p&&Math.abs(p)<=8&&!j.seen.includes(Math.abs(p)))j.seen.push(Math.abs(p))
  if(m.who!==side&&side!==0)return
  if(m.type==='upset')j.upset=true
  if(m.type==='clash')j.clash=true
  if(Math.abs(m.actor)===2&&Math.abs(m.victim)===3)j.roar=true
}
export function grant(j,key,leaves,xp){
 if(j.rewarded.includes(key))return {leaves:0,xp:0}
 j.leaves+=leaves;j.xp+=xp;j.rewarded.push(key)
 if(j.rewarded.length>200)j.rewarded.shift()
 return {leaves,xp}
}
export function claim(j,key){
 const b=badges.find(r=>r[0]===key)
 if(!b||j.claimed.includes(key)||!b[3](j))return 0
 j.claimed.push(key);j.leaves+=b[4];j.xp+=5
 return b[4]
}
export function takeSkin(j,id){
 const item=trims.find(t=>t.id===id)
 if(!item)return false
 if(!j.owned.includes(id)){
    if(j.leaves<item.price)return false
    j.leaves-=item.price;j.owned.push(id)
 }
 j.wear=id
 return true
}
export function complete(j,{key,s,states,level,mode,progress,stars,difficulty,deck,side=1,assisted=false,stamp=dayCode()}){
 const token='game.'+key
 if(!s.result||j.rewarded.includes(token))return null
 const won=s.result.win===side,draw=s.result.win===0,isSolo=['ai','open','lesson'].includes(mode)
 const player=isSolo?1:side
 const captures=states.filter(v=>v.last?.victim&&(v.last.who===player||player===0)).length
 let leaves=0,xp=0
 if(level){
    if(won&&level.daily){
      if(!j.dates.includes(level.code)){
        leaves=8+stars*2;xp=10+stars*2
        const delta=dayNumber(level.code)-dayNumber(j.dates.at(-1))
        j.chain=delta===1?j.chain+1:1;j.longest=Math.max(j.longest,j.chain)
        j.solved++;j.dates.push(level.code)
        if(j.dates.length>365)j.dates.shift()
      }
    }else if(won){
      const prev=progress[level.id]?.stars||0
      leaves=Math.max(0,stars-prev)*3;xp=Math.max(0,stars-prev)*6
    }
 }else{
    j.matches++
    const standard=isSolo&&mode!=='lesson'
    if(standard){
      j.games++;j.wins+=+won;j.draws+=+draw;j.lost+=+(!won&&!draw)
      j.victoryChain=won?j.victoryChain+1:0;j.bestWin=Math.max(j.bestWin,j.victoryChain)
      if(difficulty===2&&won&&!assisted)j.master=true
    }
    if(s.ply>=4){leaves=standard?(won?9+2*difficulty:draw?5:3):4;xp=standard?(won?24:draw?14:9):10}
 }
 j.captures+=captures
 const archive={key,mode,side,date:stamp,level:level?.id||0,code:level?.code||'',stars,difficulty,win:s.result.win,
    deck:[...deck],moves:states.slice(1).map(v=>[v.last.a,v.last.b]),assisted}
 j.archive.unshift(archive);j.archive.length=Math.min(j.archive.length,16)
 return grant(j,token,leaves,xp)
}
export function syncStars(j,progress){
 const a=Object.entries(progress).filter(([id])=>+id<=18).map(([,r])=>r.stars||0)
 j.stars=a.reduce((n,s)=>n+s,0);j.cleared=a.filter(Boolean).length
}
export function markDaily(j,code=dayCode()){
 if(!j.dates.length)return 0
 const delta=dayNumber(code)-dayNumber(j.dates.at(-1))
 return delta>1?0:j.chain
}
