import {COVER,team,SHORT,NAMES,sideName,name,choices,kind,positionName,describe} from './rules.mjs'
import {CHAPTERS,goalText,mark} from './levels.mjs'
import {clamp} from './math.js'
import {LEGEND,TALENTS} from './moves.js'

export const $=id=>document.getElementById(id)
export const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
export const tag=id=>String(id).padStart(2,'0')
export const face=k=>'<i class="woodFace" aria-hidden="true" style="background-position:'+((k-1)%4*100/3)+'% '+(k>4?100:0)+'%"></i>'
export const MODES={welcome:'初遇八兽',open:'明棋对弈',pair:'双人明棋',duo:'双人翻蛋',ai:'随机翻蛋',lesson:'狮虎初遇',daily:'每日棋局',lan:'同网对战'}
export const presets=[[0,.92],[.32,.701],[.004,1.219]]
const px=s=>s.toFixed(2)+'px'
export function layout(){
 const {clientWidth:w,clientHeight:h}=$('app')
 const sizes=getComputedStyle($('safe'))
 const [l,r,t,b]=['Left','Right','Top','Bottom'].map(s=>parseFloat(sizes['padding'+s])||0)
 const W=w-l-r,H=h-t-b,land=W/H>1.154
 document.documentElement.classList.toggle('land',land)
 const rem=land?clamp(Math.min(W/106.8,H/66),7.8,14):clamp(Math.min(W/39.4,H/74.5),8.17,15)
 document.documentElement.style.fontSize=px(rem)
 const style=$('app').style
 let rect
 if(land){
   const wing=Math.max(Math.min(W*.182,rem*24.52),rem*9.63)
   const foot=rem*(H<501?6.12:8.43)
   const top=t+Math.max(7,H*.104)
   rect={x:l+wing,y:top,w:W-2*wing,h:H-(top-t)-foot}
   const gap=(W-Math.min(rect.w,rect.h*1.194))*.5
   const side=Math.max(rem*8.976,gap*.526)
   style.setProperty('--wingL',px(l+side));style.setProperty('--wingR',px(r+side))
 }else{
   const height=Math.min(H-rem*31.83,W*.957)
   const width=Math.min(W*.987,height*1.335)
   const center=Math.max(rem*14.751+height*.5,Math.min(H*.528,H-rem*17.27-height*.5))
   rect={x:l+(W-width)/2,y:t+center-height*.5,w:width,h:height}
 }
 style.setProperty('--playtop',px(rect.y));style.setProperty('--playbase',px(rect.y+rect.h))
 return {w,h,rect,land,rem}
}
export function hud(tap){
 const elements=[],grid=$('grid'),layers=$('counters')
 for(let i=0;i<16;i++){
    const e=document.createElement('button'),o=document.createElement('div')
    e.className='cell';e.dataset.index=i
    e.addEventListener('click',evt=>{if(evt.detail===0)tap(i)})
    e.addEventListener('keydown',evt=>{
       const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[evt.key]
       if(!step)return
       evt.preventDefault()
       if(step===1&&i%4===3||step===-1&&i%4===0)return
       elements[i+step]?.e.focus()
    })
    o.className='marker'
    o.innerHTML='<div class="token"></div><div class="target"></div><div class="walk">'+icon('paw')+'</div><div class="pin">'+icon('flag')+'</div>'
    const [token,target,walk,pin]=o.children
    grid.append(e);layers.append(o)
    elements.push({e,o,token,target,walk,pin})
 }
 let projected=[],current=null
 const at=(item,x,y)=>{item.style.left=px(x);item.style.top=px(y)}
 function align(views){
   projected=views
   for(let i=0;i<16;i++){
      const {corners,edge,mid,head,badge}=projected[i]
      const {e,o,token,walk,target,pin}=elements[i]
      const xs=corners.map(a=>a[0]),ys=corners.map(a=>a[1])
      const x=Math.min(...xs),y=Math.min(...ys)
      at(e,x,y);e.style.width=px(Math.max(...xs)-x);e.style.height=px(Math.max(...ys)-y)
      e.style.clipPath='polygon('+corners.map(([u,v])=>px(u-x)+' '+px(v-y)).join(',')+')'
      o.style.fontSize=px(clamp(edge*.171,11.4,26.6))
      at(token,...badge);at(walk,...mid)
      const point=[mid[0]*.245+corners[0][0]*.755,mid[1]*.245+corners[0][1]*.755]
      at(target,...point);at(pin,...point)
   }
 }
 function hit(x,y){
    let closest=-1,min=.321
    // A tap on the protruding top of a piece belongs to that piece.
    for(let i=0;i<projected.length;i++){
       const {head,badge,edge}=projected[i]
       if(current?.board[i]){
          if(current.board[i]!==COVER&&Math.hypot(x-badge[0],y-badge[1])<edge*.144)return i
          const d=Math.hypot(x-head[0],y-head[1])/edge
          if(d<min){min=d;closest=i}
       }
    }
    if(closest!==-1)return closest
    return projected.findIndex(({corners})=>corners.every(([u,v],i)=>{
      const [r,s]=corners[(i+1)%4]
      return (x-u)*(s-v)-(y-v)*(r-u)<.3
    }))
 }
 function update({s,level,mode,selected=-1,tip,active,bot,review,stage,pref,human,peek=-1,turnCount,guide,j,difficulty,room}){
    current=s
    const {board,side,ply,counts,last,result}=s,red=side>0
    for(let [id,colour] of [['north',-1],['south',1]]){
      $(id).querySelector('strong').textContent=counts[colour]
      $(id).classList.toggle('current',!result&&colour===side)
    }
    $('audio').innerHTML=icon(pref.sound?'music':'mute')
    $('audio').setAttribute('aria-pressed',String(pref.sound))
    $('tagSouth').textContent=human?'红方':'我';$('tagNorth').textContent=human?'青方':'电脑'
    $('north').querySelector('b').textContent=room?room.names[-1]:human?'青方棋手':level?'守关人':['团团','青竹客','松风师父'][difficulty]
    $('south').querySelector('b').textContent=room?room.names[1]:human?'红方棋手':j.nick
    if(room){
      $('tagSouth').textContent=room.side===1?'我':'对手';$('tagNorth').textContent=room.side===-1?'我':'对手'
    }
    $('south').querySelector('i').innerHTML=room?face(room.avatars[1]):human?'':face(j.avatar)
    $('north').querySelector('i').innerHTML=room?face(room.avatars[-1]):''
    $('meta').classList.toggle('quest',!!level)
    $('mode').innerHTML=room?icon('network')+room.code+icon('arrow'):icon(level?'flag':mode==='ai'||mode==='duo'?'egg':'sun')+(level?(level.daily?'每日':tag(level.id)+' · '+level.title):MODES[mode])+icon('arrow')
    $('logBtn').innerHTML=icon('scroll')+(level?goalText(level)+' · '+Math.ceil(ply/2)+'/'+level.limit:'第 '+(ply+(result?0:1))+' 手 · 棋谱')
    $('undoBtn').disabled=!turnCount||review||!!active
    $('hintBtn').disabled=!!(active||result||bot||review)
    $('review').hidden=!review
    document.querySelector('.tools').hidden=!!room||review
    $('netBar').hidden=!room||review
    const status=$('networkStatus')
    status.hidden=!room||review||room.active&&!room.quiet
    status.textContent=!room?'':room.ended?'房间已结束':room.offline?'连接中断 · 正在重连':room.busy?'正在落子':!room.seated?'等好友加入 · '+room.code:room.quiet?'好友暂时离线':''
    $('grid').setAttribute('aria-busy',String(!!active||bot))
    const targets=[],selections=[],marks=level&&!review?mark(s,level):[]
    const moves=choices(board,selected,side)
    for(const {b} of moves)targets[b]=board[b]?kind(board[selected],board[b])==='clash'?'trade':'capture':'step'
    const signs=[]
    for(let i=0;i<16;i++){
      const {e,o,token,target}=elements[i],p=board[i]
      const busy=active?.type==='deal'||active&&(active.a===i||active.b===i)
      const name=team(p)?sideName(team(p))+NAMES[Math.abs(p)]+' '+Math.abs(p):p===9?'未翻的蛋':'空格'
      e.setAttribute('aria-label',positionName(i)+' '+name+(targets[i]?' 可'+({step:'移动',trade:'兑子',capture:'吃掉'})[targets[i]]:''))
      e.setAttribute('aria-pressed',String(selected===i))
      e.style.cursor=review||active?'default':p||targets[i]?'pointer':'grab'
      token.classList.toggle('blue',p<0)
      token.textContent=team(p)&&!busy&&pref.labels?Math.abs(p):''
      o.className='marker '+(targets[i]||'')+(marks.includes(i)?' mission':'')
      target.textContent=targets[i]==='trade'?'兑':'吃'
      if(active)continue
      if(last&&(last.b===i||last.a===i))signs[i]=[2,last.who===1?0xbd4a26:0x107c74]
      if(marks.includes(i))signs[i]=[2,0xffe275]
      if(i===peek)signs[i]=[2,0xc4fffa]
      if(targets[i])signs[i]=targets[i]==='step'?[1,0xffd33b]:[2,targets[i]==='trade'?0x7a347b:0xdd2518]
      if(i===selected||tip&&(tip.a===i||tip.b===i))signs[i]=[1,0xffcb29]
    }
    if(guide&&!active)signs[ply===0?13:ply===2&&selected===13?14:13]=[1,0xffdc4b]
    stage.signs(signs)
    let turn=human?sideName(side)+'走棋':'轮到你了'
    let sub=level?goalText(level):mode==='welcome'&&ply===0?'试试红鼠吃青象，或翻蛋':board.includes(COVER)?'翻一枚蛋，或选己方动物':'选己方动物，走一步或吃子'
    const mine=board[selected]
    if(peek>=0){
      turn=sideName(team(board[peek]))[0]+name(board[peek])
      const n=choices(board,peek,-side).filter(m=>board[m.b]).map(m=>SHORT[Math.abs(board[m.b])])
      sub=n.length?'相邻可吃或兑 '+n.join('、'):'这是对方的棋子'
    }
    if(selected>=0){
      turn='选中'+name(mine)
      const captures=moves.filter(m=>board[m.b]),walk=moves.length-captures.length
      sub=moves.length?captures.length?(mine===8&&captures.some(m=>board[m.b]===-1)?'点青象，看看鼠吃象':(walk?'点标记吃子，或走到爪印':'点标记吃子或同级兑子')):'点爪印走一步':'四邻受阻，换一只或翻蛋'
      if(!moves.length&&!board.includes(COVER))sub='四邻受阻，换一只棋子'
    }
    if(tip){
      turn='建议走法'
      sub=tip.a===tip.b?'翻开金框里的蛋':'让'+name(board[tip.a])+(board[tip.b]?'去碰'+name(board[tip.b]):'走到金框爪印处')
    }
    if(bot){turn=(level?'守关人':['团团','青竹客','松风师父'][difficulty])+'思考中';sub=last?describe(last):'等一等对手'}
    if(room&&!active&&selected<0&&peek<0){turn=room.ended?'房间已关闭':room.busy?'正在落子':!room.active?'等待连接':side===room.side?'轮到你了':'等待对手';sub=sideName(room.side)+' · '+(last?describe(last):'红方先走')}
    if(guide&&!active){
      if(!ply){turn='敲开山芽蛋';sub='点亮起的蛋，唤醒红狮'}
      if(ply===1){turn='轮到青方';sub='每回合翻一枚蛋或走一步'}
      if(ply===2){turn=selected===13?'二狮吃三虎':'试试吃子';sub=selected===13?'点右边的青虎，小数字能吃大数字':'点亮起的红狮，选中它'}
    }
    if(active){turn=active.type==='deal'?'八兽入谷':describe(active);sub=active.type==='deal'?'红方先手':sideName(active.who)+(active.type==='flip'?'翻蛋':'行棋')}
    if(result){turn=result.win===0?'和棋':level?result.win===1?'闯关成功':'再试一次':sideName(result.win)+'胜';sub=result.why}
    if(review){turn='棋谱 · 第 '+ply+' 手';sub=last?describe(last):'初始棋局'}
    $('turn').textContent=turn;$('hintLine').textContent=sub
 }
 function exhibit(k){
    $('species').textContent=k+' · '+NAMES[k]
    $('power').textContent=TALENTS[k]+'  ·  '+LEGEND[k]
    for(let b of $('cast').children)b.classList.toggle('picked',+b.dataset.rank===k)
 }
 return {align,hit,update,exhibit,get projected(){return projected}}
}
