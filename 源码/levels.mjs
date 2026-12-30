import {team,position,initial,resolve,positionName,SHORT,NAMES,legal,beats,COVER,keyOf} from './rules.mjs'
export const CHAPTERS=[
 {name:'青岚溪谷',intro:'从一声鼠叫，到第一场护送。',color:'#91d493'},
 {name:'云上叠山',intro:'借同级兑子开路，照顾身后的队友。',color:'#ffbe72'},
 {name:'月照松涧',intro:'看清追兵的脚步，给弱小的伙伴留一条路。',color:'#94ccff'}
]
function chapter(n,title,layout,cover,limit,goal,story,clue){
 const deal=position(layout,cover)
 const [type,first,second]=goal
 return {id:n,title,chapter:Math.floor((n-1)/6),deal,limit,type,first,second,story,clue}
}
export const LEVELS=[
 chapter(1,'一声惊象',[-2,-7,-3,5, -4,-1,4,-6, 3,8,-5,-8, 1,6,7,2],[2,4,11,13],2,
   ['duel',8,1],'大象挡在木桥前，小鼠却自告奋勇。','点红色 8，再点它上方的青色 1。'),
 chapter(2,'裂壳新声',[0,0,-6,0, 3,7,0,-3, -8,2,-1,8, 0,-4,1,0],[4,5,9,11],5,
   ['duel',3,6],'青狗占了桥头。藏着老虎的那枚蛋就在左边第二排。','先翻 A2 的红虎，再选一条靠近青狗的路。'),
 chapter(3,'绕过竹篱',[-6,0,-3,-5, 0,0,-4,0, 6,-8,7,0, 4,0,0,8],[],3,
   ['reach',8,7],'池边有块暖石，小鼠要去那里晒太阳。','目标是 D2。小鼠不能吃青狼，留意它的脚步。'),
 chapter(4,'隔级夺路',[-1,7,-5,0, -6,2,-8,6, 5,3,-2,0, 8,0,-7,4],[1,7,12],4,
   ['duel',2,5],'狮子要把灰狼赶下石阶，路上还有鼠和狗。','狮子可以跨级吃狼。先想想动手后谁会来追。'),
 chapter(5,'双猫让道',[0,-4,-2,0, 3,0,-7,-5, 2,7,0,6, 1,0,0,-8],[],5,
   ['trade',7],'狭桥上只能有一对猫相遇，不能让它们先被别人带走。','两只猫相遇会同时退场，谁主动都可以。'),
 chapter(6,'荷塘守卫',[-2,-5,0,-7, -6,3,0,0, 8,0,4,-3, 5,0,1,-1],[],5,
   ['guard',8,2],'小鼠要带回莲子。护住它，让青方两子退场。','大象和老虎都能出击。先消除小鼠身边的威胁。'),
 chapter(7,'过桥借火',[-6,-1,0,0, 0,-3,0,6, 7,0,4,-7, 1,-8,2,3],[5,8],5,
   ['reach',6,1],'小狗要把灯送到 B1，青象正好守在那里。','先把小狗移到右上角，再让队友引开青象。'),
 chapter(8,'护犊归山',[-3,4,-7,-4, 0,0,-6,0, 7,-5,0,2, 8,1,-8,0],[],5,
   ['guard',1,3],'青鼠盯着大象。护住大象，让青方三子退场。','不要让青鼠先碰到红象。用一枚轻棋把它赶走。'),
 chapter(9,'断桥双影',[-7,0,-4,-6, -1,-8,5,0, 4,0,8,7, 2,-2,3,1],[4,6],5,
   ['pair',4,7],'枫叶落满浅滩，青豹和青猫分守两端。','指定目标是青豹、青猫，两枚都要退场。'),
 chapter(10,'猎影疾行',[-2,-8,0,-7, 0,0,-4,0, 7,-5,4,6, 1,8,-6,0],[],6,
   ['duel',4,7],'花豹只有一次绕行的机会。别让其他棋子抢先吃猫。','观察青猫可能跑向的格子，再把花豹送过去。'),
 chapter(11,'逆流而上',[0,0,-4,0, 6,0,0,0, -8,0,0,5, 7,0,3,0],[],6,
   ['sweep'],'桥上只剩青豹和青鼠，能把它们都赶走吗？','红虎是对付青豹的主力，别轻易让它离场。'),
 chapter(12,'枫下无伤',[0,1,-5,0, 2,0,-7,3, 0,-6,0,8, 0,-8,-1,0],[],6,
   ['clean',3],'要漂亮地赢下三次交锋。每一只伙伴都得留在棋盘上。','同级兑子也会损失伙伴。先让红虎吃掉旁边的青猫。'),
 chapter(13,'暗香寻踪',[0,-6,-4,1, -3,7,0,-8, -1,0,5,0, 3,8,2,0],[1,4,5,13],6,
   ['duel',8,1],'小鼠还在沉睡，青象快把莲灯踩灭了。','红鼠在 B4 的蛋中。先算好青象会走到哪儿。'),
 chapter(14,'月门引路',[-4,0,0,-6, -3,0,-5,0, 0,5,0,2, 7,0,0,8],[],7,
   ['reach',7,2],'小猫要穿过月门。对面所有亮着的棋都比它强。','小猫不一定要先走。狮子可以提前清路。'),
 chapter(15,'灯河两岸',[-8,0,0,-2, 4,-4,0,0, -1,0,7,3, 0,2,8,0],[],7,
   ['pair',1,2],'青象和青狮守在两岸，鼠与狮要互相掩护。','留住能对付青象和青狮的棋子，必要时兑掉同级。'),
 chapter(16,'雪尾守灯',[0,0,-7,-6, 0,0,0,-3, 0,5,0,0, -8,2,0,7],[],7,
   ['guard',5,3],'护住狼尾上的萤火，让三只青兽退场。','青虎可以追狼，红狮可以赶走青虎。'),
 chapter(17,'星火不灭',[7,0,2,-6, -8,-5,0,0, -3,0,0,4, 0,-7,0,8],[],7,
   ['clean',3],'敌人散落各处。既要追得快，也不能丢一枚棋子。','围住一条退路再逼近，检查每步的反击。'),
 chapter(18,'满月归舟',[-8,0,-3,0, 0,0,0,-7, -1,0,3,0, 0,8,1,6],[],9,
   ['sweep'],'只剩最后一程。送所有青兽离开月下的木舟。','青象克制你的大多数伙伴。给红鼠留出路。')
]
export const getLevel=n=>LEVELS[Number(n)-1]
export const goalText=l=>{
 const {type,first:k,second:b}=l
 return ({
   duel:'用红'+SHORT[k]+'吃青'+SHORT[b],
   reach:'送红'+SHORT[k]+'到 '+(type==='reach'?positionName(b):''),
   pair:'让青'+SHORT[k]+'、青'+SHORT[b]+'退场',
   guard:'保住红'+SHORT[k]+'，让青方退场 '+b+' 枚',
   trade:'让两只'+SHORT[k]+'同归于尽',
   clean:'红方无损吃掉 '+k+' 枚',
   sweep:'让青方全部退场'
 })[type]
}
export const levelStatus=(s,l)=>{
 const p=(l.start??=initial(l.deal)),down=p.counts[-1]-s.counts[-1]
 const have=x=>!!s.hidden[x]||s.board.includes(x)
 const {type,first:k,second:b}=l
 switch(type){
   case 'duel':return s.last?.who===1&&s.last.actor===k&&s.last.victim===-b?1:(!have(k)||!have(-b)?-1:0)
   case 'reach':return s.board[b]===k?1:have(k)?0:-1
   case 'pair':return !have(-k)&&!have(-b)?1:0
   case 'trade':return s.last?.type==='clash'&&Math.abs(s.last.actor)===k?1:(!have(k)||!have(-k)?-1:0)
   case 'guard':return !have(k)?-1:down>=b?1:0
   case 'clean':return p.counts[1]!==s.counts[1]?-1:down>=k?1:0
   case 'sweep':return s.counts[-1]?0:1
 }
 return 0
}
export function advance(s,m,deal,l){
 const next=resolve(s,m,deal)
 if(!l)return next
 const v=levelStatus(next,l)
 // A hand is one red decision and its jade reply. Test the objective after either.
 if(v>0)next.result={win:1,why:goalText(l)+'，目标达成'}
 else if(v<0)next.result={win:-1,why:l.type==='clean'?'红方损失了棋子':'任务棋子已退场'}
 else if(next.result)next.result={win:-1,why:'对局结束前未完成目标'}
 else if(next.ply>=l.limit*2)next.result={win:-1,why:'已用完本关步数'}
 return next
}
export function mark(s,l){
 if(l.type==='reach')return [l.second]
 const codes=l.type==='duel'?[l.first,-l.second]:l.type==='pair'?[-l.first,-l.second]:l.type==='guard'?[l.first]:l.type==='trade'?[l.first,-l.first]:[]
 return codes.map(x=>s.board.indexOf(x)).filter(a=>a!==-1)
}


// Challenges have a consistent opponent. The AI evaluates only public squares.
// The given, fixed egg pattern is available to the player in the level notes.
export function reply(s,l){
 const b=s.board,steps=legal(b,-1)
 const weight=[0,11,10,8,7,6,5,4,6,0]
 function hazard(x,i,vacant){
    let risk=0
    for(const j of neighbours[i])if(j!==vacant&&beats(b[j],x))risk=Math.max(risk,b[j]===-x?.51:1)
    return risk
 }
 let best=null,rating=-Infinity
 for(let {a,b:d} of steps){
    const actor=b[a],target=b[d],k=-actor,clash=actor===-target
    let val=0
    if(a===d)val=1.85+.357*neighbours[a].length
    else{
      if(target)val+=clash?4.47:16.05+weight[target]*.931
      let danger=hazard(actor,a),after=clash?0:hazard(actor,d,a)
      val+=danger*(5+weight[k]*.24)-after*(8.815+weight[k]*.59)
      val+=neighbours[d].length*.376
      let min=9
      for(let i=0;i<16;i++){
        if(i!==d&&beats(actor,b[i])){
          const dist=distance(i,d)
          min=Math.min(dist,min)
          if(dist===1&&!clash)val+=1.658
        }
      }
      val-=.538*min
      if(!target&&s.history.includes(keyOf(b.map((p,i)=>i===a?0:i===d?actor:p),1)))val-=12.5
    }
    val+=((l.id*389+d*59+a*21)%41)*.0093
    if(val>rating){rating=val;best={a,b:d}}
 }
 return best
}
import {edges as neighbours} from './rules.mjs'
const distance=(i,j)=>Math.abs(i%4-j%4)+Math.abs((i>>2)-(j>>2))
export function solve(start,l,maxNodes=3000){
 if(start.result||start.side<0)return null
 const list=[{s:start,route:[]}],seen=new Set(),code=(s)=>s.board.join(',')
 for(let n=0;n<list.length&&n<maxNodes;n++){
   const {s,route}=list[n]
   const moves=legal(s.board,1)
   moves.sort((a,b)=>priority(s,b)-priority(s,a))
   for(let m of moves){
     let a=advance(s,m,l.deal,l)
     if(!a.result)a=advance(a,reply(a,l),l.deal,l)
     if(a.result){
        if(a.result.win===1)return route.concat(m)
        continue
     }
     const key=code(a)
     if(seen.has(key))continue
     seen.add(key)
     list.push({s:a,route:route.concat(m)})
   }
 }
 return null
 function priority(s,m){
    if(m.a===m.b)return 7
    const x=s.board[m.a],y=s.board[m.b]
    return (x===l.first?3:0)+(y?7:0)+(l.type==='reach'&&x===l.first?5-distance(m.b,l.second):0)
 }
}
export const notation=m=>positionName(m.a)+(m.a===m.b?'翻':'→'+positionName(m.b))
