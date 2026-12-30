// A public position knows the number of unseen pieces of each kind. Only the referee owns the deal.
export const COVER=9, RED=1, JADE=-1
export const TYPE=[1,2,3,4,5,6,7,8]
export const SHORT=['','象','狮','虎','豹','狼','狗','猫','鼠']
export const NAMES=['','大象','狮子','老虎','花豹','灰狼','小狗','小猫','小鼠']
export const DECK=Object.freeze([...TYPE,...TYPE.map(k=>-k)])
export const edges=Array.from({length:16},(_,i)=>[i-4,i+4,i%4!==3?i+1:-1,i%4?i-1:-1].filter(n=>n>=0&&n<16))
export const team=p=>!p||p===COVER?0:Math.sign(p)
export const name=p=>NAMES[Math.abs(p)]
export const sideName=s=>s>0?'红方':'青方'
export const keyOf=(grid,side)=>grid.join(',')+'/'+side
export const isFlip=m=>m.a===m.b
export const eq=(x,y)=>x&&y&&x.a===y.a&&x.b===y.b
export const positionName=i=>'ABCD'[i%4]+(1+(i>>2))
export const kind=(p,q)=>!q?'walk':Math.abs(p)===Math.abs(q)?'clash':Math.abs(p)===8&&Math.abs(q)===1?'upset':'take'
export const dominates=(a,b)=>a===8&&b===1||a<b&&!(a===1&&b===8)
export const beats=(p,q)=>!!team(p)&&team(q)===-team(p)&&(p===-q||dominates(Math.abs(p),Math.abs(q)))
export function choices(board,source,side){
 const p=board[source]
 if(!Number.isInteger(source)||source<0||source>15||team(p)!==side||side!==1&&side!==-1)return []
 return edges[source].filter(i=>!board[i]||beats(p,board[i])).map(i=>({a:source,b:i}))
}
export function legal(board,side,flips=true){
 let out=[]
 for(let i=0;i<board.length;i++){
   if(flips&&board[i]===COVER)out.push({a:i,b:i})
   else if(team(board[i])===side)out.push(...choices(board,i,side))
 }
 return out
}
export function shuffle(rng=Math.random){
 let a=[...DECK]
 for(let i=a.length-1;i>0;i--){
   const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export function position(layout,closed=[]){
 if(closed.some(i=>!layout[i]))throw Error('Empty egg')
 return {grid:layout.map((p,i)=>closed.includes(i)?COVER:p),reserve:layout.map((p,i)=>closed.includes(i)?p:0)}
}
// A preset is a permutation of the same deck. The red mouse can reach the jade elephant immediately.
export const START=[-2, -7, -3, 5,  -4, -1, 4, -6,  3, 8, -5, -8,  1, 6, 7, 2]
export const DIAGRAM=[-1,-2,-3,-4, -5,-6,-7,-8, 1,2,3,4, 5,6,7,8]
export const OPENINGS=['welcome','ai','duo','open','pair','lesson']
export function opening(mode='ai',rng=Math.random){
 if(mode==='welcome')return position(START,[2,4,11,13])
 if(mode==='open'||mode==='pair')return position(DIAGRAM)
 if(mode==='lesson'){
    const reserve=shuffle(rng)
    for(let [i,p] of [[13,2],[14,-3]]){
       const j=reserve.indexOf(p)
       ;[reserve[i],reserve[j]]=[reserve[j],reserve[i]]
    }
    return {grid:Array(16).fill(COVER),reserve}
 }
 if(!['ai','duo'].includes(mode))throw Error('Unknown match')
 return {grid:Array(16).fill(COVER),reserve:shuffle(rng)}
}
export function validate(deal,full=false){
 const {grid,reserve}=deal
 if(grid.length!==16||reserve.length!==16)throw Error('Expected a 4x4 position')
 const seen=new Set()
 for(let i=0;i<16;i++){
   const egg=grid[i]===COVER
   if(!egg&&reserve[i]!==0)throw Error('Extra hidden code')
   const code=egg?reserve[i]:grid[i]
   if(!egg&&code===0)continue
   if(!DECK.includes(code)||seen.has(code))throw Error('Unknown or duplicate piece '+code)
   seen.add(code)
 }
 if(full&&seen.size!==DECK.length)throw Error('Incomplete deal')
 return DECK.filter(p=>!seen.has(p))
}
export function initial({grid,reserve},side=RED){
 const counts={'1':0,'-1':0},hidden=Object.fromEntries(DECK.map(p=>[p,0]))
 validate({grid,reserve})
 for(let i=0;i<16;i++){
   const code=grid[i]===COVER?reserve[i]:grid[i]
   if(grid[i]===COVER){if(!(code in hidden))throw Error('Invalid egg');hidden[code]++}
   if(code){if(!TYPE.includes(Math.abs(code)))throw Error('Invalid piece');counts[team(code)]++}
 }
 return {board:grid.slice(),side,hidden,counts,history:[keyOf(grid,side)],quiet:0,ply:0,last:null,result:null}
}
export function can(s,m){
 if(s.result||!m||![m.a,m.b].every(i=>Number.isInteger(i)&&i>=0&&i<16))return false
 return isFlip(m)?s.board[m.a]===COVER:choices(s.board,m.a,s.side).some(z=>z.b===m.b)
}
export function apply(s,m,opened){
 if(!can(s,m))throw Error('Illegal action')
 const {a,b}=m,board=s.board.slice(),hidden={...s.hidden},counts={...s.counts}
 const actor=board[a],victim=board[b],who=s.side,side=-who
 let action={a,b,who,actor,victim:0,type:'flip'}
 if(a===b){
   if(!hidden[opened])throw Error('Unseen piece count exceeded')
   board[a]=opened;hidden[opened]--
   action.actor=opened
 }else{
   action.victim=victim
   action.type=kind(actor,victim)
   board[a]=0;board[b]=actor
   if(victim)counts[side]--
   if(actor===-victim){board[b]=0;counts[who]--}
 }
 const key=keyOf(board,side),quiet=action.type==='walk'?s.quiet+1:0
 const history=quiet?[...s.history,key]:[key]
 let result=null
 if(!counts[1]&&!counts[-1])result={win:0,why:'最后两枚同归于尽'}
 else if(!counts[side]||!counts[who])result={win:counts[who]?who:side,why:'对方的棋子已全部退场'}
 else if(!legal(board,side).length)result={win:who,why:'对方无棋可走'}
 else if(history.filter(k=>k===key).length>=3)result={win:0,why:'同一局面出现三次'}
 else if(quiet>=24)result={win:0,why:'连续 24 手未翻蛋或吃子'}
 return {board,side,hidden,counts,history,quiet,ply:s.ply+1,last:action,result}
}
export function resolve(s,m,deal){
 return apply(s,m,isFlip(m)?deal.reserve[m.a]:undefined)
}
export function savedDeal(mode,deck){
 const deal=opening(mode)
 if(mode==='ai'||mode==='duo'||mode==='lesson'){
   if(!Array.isArray(deck)||deck.length!==16||!deck.every(Number.isInteger)||deck.slice().sort().join(',')!==DECK.slice().sort().join(','))throw Error('Invalid deal')
   if(mode==='lesson'&&(deck[13]!==2||deck[14]!==-3))throw Error('Invalid starting lesson')
   deal.reserve=[...deck]
 }
 validate(deal,true)
 return deal
}
export function describe(m){
 const h=name(m.actor),v=name(m.victim)
 if(m.type==='flip')return '翻出'+sideName(team(m.actor))[0]+SHORT[Math.abs(m.actor)]
 if(m.type==='walk')return h+'移到 '+positionName(m.b)
 if(m.type==='clash')return '两只'+h+'同时退场'
 if(m.type==='upset')return '小鼠惊退大象'
 return h+'吃掉'+v
}
export const lengths={deal:1.22,flip:1,walk:.53,take:1.44,clash:1.09,upset:2.66}
export function runtime(type,speed=1,feature=true){
 return (type==='upset'&&!feature?1.44:lengths[type])/speed
}
