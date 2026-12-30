import {duration,actionSounds,prompt,cue} from './interaction.js'
import {load} from './loading.js'
import {createStage} from './action.js'
import {TYPE,COVER,team,name,SHORT,NAMES,sideName,positionName,choices,legal,can,initial,opening,savedDeal,validate,describe,runtime,eq,beats,kind,edges,OPENINGS,apply} from './rules.mjs'
import {LEVELS,CHAPTERS,goalText,getLevel,advance,reply,solve} from './levels.mjs'
import {paths} from './paths.mjs'
import {decide} from './mind.mjs'
import {planner} from './ponder.js'
import {hud,$,icon,face,layout,presets,MODES} from './hud.js'
import {menu} from './menu.js'
import {gestures,rotate} from './gesture.js'
import {audio,effectOf} from './audio.js'
import {clamp,step,lerp,rand,phase,pi,sin} from './math.js'
import {village} from './hub.js'
import {lionTiger,theatreSeconds,stagedCues,reelCues,flourishCues,quickCues} from './score.mjs'
import {connect,returnSeat,publicDeal,replayPublic} from './link.js'
import {portrait} from './postcard.js'
import {checkpoint,backup,unpack} from './checkpoint.mjs'
import {daily,puzzle,dayCode} from './daily.mjs'
import {cleanProfile,complete,grant,claim,takeSkin,badges,trims,recordSeen,syncStars,plain} from './journey.mjs'
const params=new URLSearchParams(location.search)
const KEY='zhuying.adventure.v4',PREVIOUS=KEY+'.undo'
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const film=__FILM__,rng=film?rand(+(params.get('seed')||79)):Math.random
let pref={quality:'auto',feature:!reduced,drama:reduced?'fast':'first',sound:true,speed:reduced?2:1,view:0,season:0,shell:0,difficulty:1,
          effects:84,music:48,nature:40,touch:true,labels:true}
let j=cleanProfile(null),matchKey='',suspended=false,remembered=null,difficulty=1,prize=null,localOK=true,recent=null
let place='home',returnPlace='home',clip=null,revAt=null,replay=false,lessonOff=false,returnAlbum='home',homeAt=0,day='',room=null
let mode='welcome',back='ai',progress={},slots={},marks=0,level=null,deal,s,states=[],assisted=false
let stage,ready=false,screen,renderScale=1,budget=1,paused=false,review=-1
let selected=-1,peek=-1,tip=null,focusStart=0,alertTill=0,camera=null
let botAt=null,anim=null,exhibit=null,manual=0,at=0,clockStart=0,stamp=null
let pet=null
let lastDraw=-100,redraw=true,stats=[]
const sounds=[],ui=hud(tap),computer=planner(rng)
const bus=audio(()=>pref.sound&&!film&&!document.hidden,()=>pref)
const paper=menu(read,command)
const hub=village(read,command,(...a)=>paper.show(...a))
const human=()=>mode==='duo'||mode==='pair'
const cpu=()=>s&&!room&&!human()&&s.side===-1&&!s.result
const guided=()=>mode==='lesson'&&!lessonOff&&s.ply<3&&!s.result&&review<0
const live=()=>ready&&place==='play'&&!anim&&!paper.page&&!exhibit&&review<0&&!s.result&&!cpu()&&(!room||room.active&&room.side===s.side&&s.ply===room.moves.length)
const uid=()=>Date.now().toString(36)+'.'+Math.floor(Math.random()*0x7fffffff).toString(36)
const storage=()=>{
 if(film)return
 try{localStorage.setItem(KEY,JSON.stringify({pref,recent,back,progress,slots,j}));localOK=true}
 catch{if(ready&&localOK)say('浏览器未允许本地保存，本次可继续游玩');localOK=false}
}
const keyFor=(m,l)=>l?.daily?'daily':l?'quest'+l.id:m
function pending(){
 if(!recent)return ''
 const slot=slots[recent.slot]
 if(!slot||slot.ended||!slot.moves?.length||slot.code&&slot.code!==dayCode())return ''
 return (slot.id?slot.code?'每日一局':getLevel(slot.id)?.title:MODES[recent.mode])+' · 第 '+(slot.moves.length+1)+' 手'
}
function read(){return {s,states,level,mode,back,marks,progress,pref,slots,j,prize,difficulty,assisted,place,exhibit,pending:pending(),room,localOK,review}}
function say(txt,span=2.26){
 const n=$('announcement')
 n.textContent=txt;n.classList.add('show');alertTill=at+span;redraw=true
}
function sound(id,speed=1,col=1.5,gain=1){
 if(film)sounds.push({id,speed,col,t:manual,gain})
 else bus.play(id,speed,col,gain)
}
function hear(seq,elapsed,speed=1){
  while(seq?.length&&elapsed>=seq[0].t){
    const e=seq.shift()
    if(elapsed-e.t<.245*speed)sound(e.id,Math.min(1.43,speed)*(e.speed||1),e.col??1.5,e.gain??1)
  }
}
function remember(){
 if(!s||remembered||room)return
 const slot=keyFor(mode,level)
 slots[slot]={key:matchKey,id:level?.id||0,code:level?.code||'',deck:deal.reserve,ended:!!s.result,
    moves:states.slice(1).map(t=>({a:t.last.a,b:t.last.b})),assisted,difficulty,lessonOff}
 if(!s.result&&s.ply)recent={mode,slot,id:level?.id||0}
 else if(recent?.slot===slot)recent=null
 if(level&&!level.daily)slots.quest={id:level.id}
 storage()
}
function restore(){
 if(film)return
 try{
   const saved=JSON.parse(localStorage.getItem(KEY)||'null')
   if(!saved)return
   ;({j,back,progress,slots,recent}=checkpoint(saved))
   const p=saved.pref||{}
   for(let k of ['sound','feature','touch','labels'])if(typeof p[k]==='boolean')pref[k]=p[k]
   if([1,1.5,2].includes(p.speed))pref.speed=p.speed
   if(['auto','low','high'].includes(p.quality))pref.quality=p.quality
   if(['fast','first','all'].includes(p.drama))pref.drama=p.drama
   for(let k of ['effects','music','nature'])if(Number.isFinite(p[k]))pref[k]=clamp(p[k],0,100)
   for(let k of ['season','view','shell','difficulty'])if([0,1,2].includes(p[k]))pref[k]=p[k]
 }catch{localOK=false}
}
function transfer(action,state){
 if(place!=='home'||room||remembered)return false
 try{
   const current={j,back,progress,slots,recent}
   if(action==='backup')return backup(current)
   if(action==='previous')return !!localStorage.getItem(PREVIOUS)
   if(action==='undoBackup')return unpack(localStorage.getItem(PREVIOUS))
   if(action!=='import')return false
   const incoming=checkpoint(state,true)
   // Neither parse errors nor quota errors must replace the current game.
   localStorage.setItem(PREVIOUS,backup(current))
   localStorage.setItem(KEY,JSON.stringify({...incoming,pref}))
   ;({j,back,progress,slots,recent}=incoming)
   localOK=true;level=null;mode='ai';marks=0;prize=null;pet=null;anim=null
   loadPosition('ai',null,false)
   scene();update();draw()
   say('存档已恢复 · 可以从棋手档案撤回',3)
   return true
 }catch{return false}
}
function loadPosition(m,l,resume){
    const rec=slots[keyFor(m,l)]
    const keep=resume&&rec&&(!l||l.id===rec.id&&rec.moves&&(!l.daily||rec.code===l.code))
    const d=l?l.deal:keep?savedDeal(m,rec.deck):opening(m,rng)
    validate(d,!l)
    const a=[initial(d)]
    if(keep){
       if(!Array.isArray(rec.moves)||rec.moves.length>920)throw Error('Invalid move history')
       for(const move of rec.moves)a.push(advance(a[a.length-1],move,d,l))
    }
    states=a;s=a.at(-1);deal=d;assisted=!!(keep&&rec.assisted)
    difficulty=keep&&[0,1,2].includes(rec.difficulty)?rec.difficulty:pref.difficulty
    lessonOff=!!(keep&&rec.lessonOff)
    matchKey=keep&&typeof rec.key==='string'?rec.key:uid()
}
function focusOff(){
 selected=peek=-1;tip=null;alertTill=0;$('announcement').classList.remove('show')
}
function scene(){
 const id=place==='play'&&level?level.chapter:pref.season
 $('app').dataset.season=id
 stage.theme(id);stage.shell(pref.shell)
 stage.trim?.(j.wear)
}
function switchPlace(where){
 place=where;hub.switchTo(where);paused=false;stamp=null;redraw=true;lastDraw=-100
}
function toHome(){
 if(room){if(s.result||room.ended)depart();else paper.show('leave');return}
 if(remembered)closeReview()
 if(anim)finish(false)
 if(exhibit)exhibit=null
 if(clip)clip=null
 review=-1;replay=false;focusOff();camera=null;pet=null;botAt=null;bus.halt()
 homeAt=at;switchPlace('home');scene();update()
 if(!localOK)say('本次浏览器没有开启本地保存')
}
function start(m='welcome',id=0,resume=false,skip=false){
 if(room)return
 if(remembered)closeReview()
 exhibit=null;clip=null;prize=null;replay=false;room=null
 pet=null;bus.halt();focusOff();anim=null;botAt=null;review=-1;marks=0
 if(camera){Object.assign(stage.view,{yaw:camera.yaw,elevation:camera.elevation});camera=null}
 level=m==='daily'?daily():getLevel(id)||null
 if(level){m=level.daily?'daily':'quest'}else if(OPENINGS.includes(m)){back=m}else{m='ai';back=m}
 mode=m;day=dayCode()
 try{loadPosition(m,level,resume)}
 catch{delete slots[keyFor(m,level)];loadPosition(m,level,false)}
 switchPlace('play')
 scene();angle(pref.view,true)
 if(!skip&&!s.ply){
   anim={last:{type:'deal'},start:at,duration:runtime('deal',pref.speed),next:null}
   if(!reduced)anim.across=[stage.view.yaw,stage.view.elevation]
   sound(0,pref.speed)
 }else if(cpu())botAt=at+.681
 if(level&&s.result?.win===1)marks=rating()
 remember();update()
}
function lessonPoint(){
 if(!guided())return -1
 return s.ply===0?13:s.ply===2?(selected===13?14:13):-1
}
function alignHand(){
 const i=lessonPoint()
 const visible=i>=0&&!anim&&place==='play'&&!camera&&!paper.page
 $('teachHand').hidden=!visible
 if(!visible||!ui.projected?.[i])return
 const {mid,edge,head}=ui.projected[i],xy=i===13&&s.ply===0?mid:head
 $('teachHand').style.left=(xy[0]+edge*.156)+'px'
 $('teachHand').style.top=(xy[1]-edge*.028)+'px'
}
function update(){
 if(!stage||!s)return
 if(place==='home'){hub.home();redraw=true;return}
 if(place!=='play'){redraw=true;return}
 const current=review>=0?states[review]:s
 $('app').dataset.phase=review>=0?'review':anim?anim.last.type:s.result?'end':cpu()?'cpu':'turn'
 $('app').dataset.ply=current.ply
 const guide=guided()
 ui.update({s:current,turnCount:s.ply,level,mode,stage,pref,selected,peek,tip,active:anim?.last,bot:!!cpu(),review:review>=0,human:human(),guide,j,difficulty,room})
 $('app').dataset.lesson=guide?'yes':'no'
 $('lessonTools').hidden=!guide||!!anim||!!cpu()
 $('undoBtn').disabled||=guide||!!room||!!s.result&&!level
 $('hintBtn').disabled||=guide||!!room
 const movie=!!anim?.last.scene||anim?.last.type==='upset'&&pref.feature
 $('cinema').hidden=!movie
 $('boardUI').style.opacity=movie?'0':''
 $('boardUI').inert=!!movie
 if(movie){
    const m=anim.last
    $('cinema').querySelector('b').textContent=m.type==='flip'?'山芽轻响':m.type==='upset'?'小鼠惊象':lionTiger(m)?'狮虎初遇':m.type==='clash'?'同级相遇':name(m.actor)+'出招'
 }
 if(!movie&&ready)ui.align(stage.projections())
 if(review>=0){
   $('revPrev').disabled=review===0;$('revNext').disabled=review>=states.length-1
   $('revPlay').innerHTML=icon(replay?'pause':'play')
   $('resume').textContent=remembered?'退出回放':'回到对局'
 }
 alignHand();redraw=true
}
function appoint(start,end){
 if(!live()||!can(s,{a:start,b:end}))return false
 if(guided()&&!(s.ply===0&&start===13&&end===13||s.ply===2&&start===13&&end===14))return false
 if(room){room.move(start,end);return true}
 const next=advance(s,{a:start,b:end},deal,level)
 perform(next)
 return true
}
function perform(next){
 pet=null;focusOff()
 const event=next.last,id=effectOf(event,pref.feature)
 const story=guided()&&pref.drama!=='fast'
 const pair=lionTiger(event),regular=event.type==='take'||event.type==='clash'
 const scene=!room&&((regular||event.type==='flip')&&(story||pref.drama==='all')||pair&&pref.drama==='first'&&!states.some(v=>v.last&&lionTiger(v.last)))
 const last=scene?{...event,scene:true}:event
 const duration=scene?theatreSeconds(last):runtime(last.type,1,pref.feature)
 anim={last,start:at,duration:duration/pref.speed,next}
 if(scene||event.type==='take'){anim.cues=scene?stagedCues(last,duration):quickCues(event);bus.warm(anim.cues);hear(anim.cues,0,pref.speed)}
 else sound(id,pref.speed,last.b%4)
 botAt=null
 update()
}
function rating(){
 const n=Math.ceil(s.ply/2),optimal=(level.route||paths[level.id-1]).length
 return Math.min(assisted?2:3,n<=optimal?3:n<=optimal+1?2:1)
}
function finish(show=true){
 if(!anim)return
 const next=anim.next
 if(anim.across){const [yaw,elevation]=anim.across;Object.assign(stage.view,{yaw,elevation});stage.refresh()}
 if(anim.start+anim.duration>at+.12)bus.halt()
 anim=null
 if(next){
   states.push(next);s=next
   recordSeen(j,s,human()?0:room?.side??1)
   if(mode==='lesson'&&s.ply===3&&!lessonOff){
     j.tutorial=true;grant(j,'lesson',8,12);lessonOff=true
     if(show)say('学会啦！接着下完这一局吧',2.6)
   }
   if(level&&s.result?.win===1)marks=rating()
   if(s.result){
      prize=complete(j,{key:matchKey,s,states,level,mode,progress,stars:marks,difficulty,deck:deal.reserve,assisted,side:room?.side??1})
   }
   if(level&&!level.daily&&s.result?.win===1){
      const n=Math.ceil(s.ply/2),prev=progress[level.id]
      progress[level.id]={turns:Math.min(n,prev?.turns||99),stars:Math.max(prev?.stars||0,marks)}
      syncStars(j,progress)
   }
   if(room)storage();else remember()
 }
 botAt=cpu()?at+(guided()?.832:.67)/pref.speed:null
 if(!exhibit){stage.T.aim();ui.align(stage.projections())}
 update()
 if(s.result&&show){
   sound(s.result.win===(room?.side??1)||human()&&s.result.win?11:12)
   paper.show('end')
 }
}
function select(i,tell=true){
 focusOff()
 if(!live())return
 selected=i;focusStart=at
 sound(9,1,i%4)
 const valid=choices(s.board,i,s.side)
 if(!valid.length&&tell){
   const p=s.board[i],e=edges[i]
   if(Math.abs(p)===1&&e.some(j=>s.board[j]===-team(p)*8))say('象不能吃鼠，试试其他动物')
   else if(e.some(j=>s.board[j]===COVER))say('旁边有蛋挡路，可以先翻蛋')
   else say('四邻没有可走的格子，换一只试试')
 }
 update()
}
function tap(i){
 if(!ready||place!=='play'||exhibit||paper.page||review>=0)return
 if(s.result){paper.show('end');return}
 if(anim){if(anim.last.scene||anim.last.type==='upset'||anim.last.type==='deal')finish();return}
 if(cpu())return
 if(room&&!live()){say(room.active?'等对手走完这一手':'等待两位棋手就座');return}
 if(guided()&&i!==lessonPoint()&&!(i===13&&selected===13)){say(s.ply===0?'先敲发光的那枚蛋':selected===13?'点右边的小虎':'先选中红狮');return}
 if(i<0){focusOff();update();return}
 const p=s.board[i]
 if(p===COVER){appoint(i,i);return}
 if(selected===i){focusOff();update();return}
 if(selected>=0&&appoint(selected,i))return
 if(team(p)===s.side){select(i);return}
 if(p){
    if(selected>=0){
       const x=s.board[selected]
       if(!edges[selected].includes(i))say('只能吃上下左右相邻的棋子')
       else if(Math.abs(x)===1&&Math.abs(p)===8)say('小鼠克大象，象不能吃鼠')
       else say(name(x)+'吃不了'+name(p))
       sound(10)
       return
    }
    focusOff();peek=i;focusStart=at;sound(9,1.09,i%4)
 }else if(selected>=0)say('点爪印，只走相邻一格')
 else{focusOff();say(s.board.includes(COVER)?'点一枚蛋或选择己方动物':'请先选己方动物')}
 update()
}
function undo(){
 if(!s.ply||room||review>=0||anim||guided()||s.result&&!level)return
 prize=null;assisted=true
 focusOff();botAt=null
 do{states.pop();s=states.at(-1)}while(cpu()&&states.length>1)
 sound(10);remember();update()
}
function hint(){
 if(!live()||guided()||room)return
 assisted=true
 focusOff()
 let m=null
 if(level){
    const route=(level.route||paths[level.id-1]).map(([a,b])=>({a,b})),i=s.ply/2
    if(route.slice(0,i).every((a,j)=>eq(a,states[j*2+1].last)))m=route[i]
    if(!m||!can(s,m))m=solve(s,level,1750)?.[0]
    if(!m){say('这条路线较难，试试悔棋或重开',2.782);update();return}
    assisted=true;remember()
 }else {m=decide(s,rng);remember()}
 if(!m)return
 if(m.a!==m.b)select(m.a,false)
 else sound(9)
 tip=m;update()
}
function enterAlbum(k=1){
 if(place!=='album')returnAlbum=place
 if(!TYPE.includes(k))k=1
 if(anim)finish(false)
 focusOff();pet=null;bus.halt()
 exhibit={k,angle:.039,act:0,since:at,auto:true,side:1,gaze:0,dy:0,cues:[]}
 switchPlace('album');hub.mood(0);labelAction(0)
 ui.exhibit(k);redraw=true
}
function exitAlbum(){
 bus.halt();exhibit=null
 if(returnAlbum==='home'){toHome();return}
 switchPlace('play')
 stage.T.aim();ui.align(stage.projections());lastDraw=-100
 if(cpu())botAt=at+.64
 update()
}
function labelAction(v){
 $('swipe').textContent=v?(v===7?'阿嚏！':prompt[v]+' · '+name(exhibit.k)):'点耳朵、爪子或鼻尖，左右拖动看背面'
 for(const b of document.querySelectorAll('[data-act]'))b.classList.toggle('on',Number(b.dataset.act)===v)
}
function act(v,side=1,where='button'){
 if(!exhibit)return
 bus.halt()
 exhibit.expression=null;hub.mood(0)
 Object.assign(exhibit,{act:v,since:at,side,where,cues:v===2?flourishCues(exhibit.k):actionSounds(v)})
 if(v===1||v===2||where==='button')Object.assign(exhibit,{angle:.022,auto:false})
 if(v===1)sound(effectOf({type:'flip',actor:exhibit.k}),.913)
 if(v===2)bus.warm(exhibit.cues)
 labelAction(v);redraw=true
}
function angle(target,now=false){
 const [yaw,elevation]=presets[target]
 if(now){
    Object.assign(stage.view,{yaw,elevation})
    camera=null;stage.T.aim()
    ui.align(stage.projections());stage.refresh()
 }else camera={yaw,elevation,q:stage.view.yaw,p:stage.view.elevation,start:at}
 redraw=true
}
function resize(){
 if(!stage)return
 screen=layout()
 let {w,h,rect}=screen
 const area=w*h
 const maximum=pref.quality==='high'?3550000:pref.quality==='low'?535000:1470000
 const pixel=film?(window.devicePixelRatio||1):Math.min(Math.min(2.6,devicePixelRatio||1),Math.sqrt(maximum*budget/area))
 renderScale=pixel
 stage.quality(pref.quality!=='high')
 stage.size(w,h,rect,pixel)
 ui.align(stage.projections());alignHand()
 redraw=true
}
const emptyStage=Array(16).fill(0)
function showClip(rival=0){
 if(place!=='clip')returnPlace=place==='album'?'album':place==='play'?'play':'home'
 if(anim)finish(false)
 let move=null
 if(exhibit&&TYPE.includes(rival)){
    const k=exhibit.k,win=beats(k,-rival)
    const actor=win?k:-rival,victim=win?-rival:k
    move={actor,victim,a:win?5:6,b:win?6:5,type:kind(actor,victim),scene:true}
 }
 const seconds=move?theatreSeconds(move):7
 clip={time:0,cues:move?stagedCues(move,seconds):reelCues.slice(),paused:false,end:false,move,rival,seconds}
 bus.halt();bus.warm(clip.cues)
 switchPlace('clip');hub.film(move,seconds);hub.reel(0,false,false)
 if(move)hear(clip.cues,0)
}
function seekTake(second){
 if(!clip||!Number.isFinite(second))return
 bus.halt()
 const t=clip.time=clamp(second,0,clip.seconds)
 clip.paused=true;clip.end=false
 const full=clip.move?stagedCues(clip.move,clip.seconds):reelCues
 clip.cues=full.filter(e=>e.t>=t)
 hub.reel(t,true,false);redraw=true
}
function takePhoto(){
 if(paper.page||!(place==='album'&&exhibit||place==='clip'&&clip))return
 if(clip&&!clip.paused)seekTake(clip.time)
 let snap
 try{
    const board=$('board'),w=clip?1420:1000,h=clip?871:1071
    stage.T.size(w,h,{x:0,y:0,w,h},1)
    if(clip){
       if(clip.move)stage.render(emptyStage,clip.move,clip.time/clip.seconds,-1,0,true,clip.time,null,true)
       else stage.showClip(clip.time)
    }else{
       const time=reduced?at*.498:at
       const {act,k,angle,since,auto}=exhibit
       const u=act?clamp((at-since)/duration(k,act)):0
       stage.gallery(k,time,angle+(auto?.191*sin((at-since)*.725):0),act,u,{...exhibit,postcard:true})
    }
    snap=portrait(board,exhibit,clip)
 }catch{say('这张照片没有拍好，稍后再试')}
 finally{
    const {w,h,rect}=screen
    stage.T.size(w,h,rect,renderScale)
    draw()
 }
 if(snap)paper.show('postcard',snap)
}
function closeClip(){
 clip=null;bus.halt()
 if(returnPlace==='album'&&exhibit){
   switchPlace('album');exhibit.since=at;exhibit.act=0;exhibit.cues=[];labelAction(0);return
 }
 if(returnPlace!=='play'){toHome();return}
 switchPlace('play');stage.T.aim();ui.align(stage.projections());update()
}
function recall(index){
 const r=j.archive[index]
 if(!r||room)return
 const old={s,states,level,mode,deal,marks,assisted,difficulty,place,matchKey,lessonOff,prize,review}
 try{
    const l=puzzle(r.level,r.code)
    if(r.level&&!l)throw Error('missing diagram')
    const m=r.mode==='lan'?'duo':r.mode
    const d=l?l.deal:savedDeal(m,r.deck)
    const stack=[initial(d)]
    for(let [a,b] of r.moves)stack.push(advance(stack.at(-1),{a,b},d,l))
    remembered=old;level=l;states=stack;s=stack.at(-1);deal=d;mode=m
    marks=r.stars;difficulty=r.difficulty;assisted=r.assisted
    review=0;replay=false;botAt=null;switchPlace('play');focusOff();scene();angle(pref.view,true);update()
 }catch{say('未能读取这份棋谱，当前对局已保留')}
}
function closeReview(){
 replay=false;revAt=null
 if(remembered){
   const old=remembered;remembered=null
   ;({s,states,level,mode,deal,marks,assisted,difficulty,matchKey,lessonOff,prize,review}=old)
   switchPlace(old.place);scene()
   if(old.place==='home'){homeAt=at;paper.show('records');return}
 }else review=-1
 if(cpu())botAt=at+.652
 update()
}
function reviewStep(n){
 review=clamp(n,0,s.ply);revAt=at+.959
 if(review===s.ply)replay=false
 focusOff();update()
}
let joining=0
async function joinGame(action,code){
 if(room||place!=='home')return
 const attempt=++joining
 paper.show('joining')
 try{
   const link=await connect(action,code,j,{
     receive:receiveRoom,
     busy:link=>{if(link===room)update()},
     message:say,
     end:link=>{
        if(link!==room)return
        if(anim)finish(false)
        while(s.ply<link.moves.length)stepRoom(true)
        if(!s.result)paper.show('lost')
        else if(paper.page==='end'||paper.page==='network')paper.show('end')
        update()
     }
   })
   if(attempt!==joining||paper.page!=='joining'){link.leave();return}
   paper.close()
   room=link;room.begin()
 }catch(e){
   if(attempt!==joining)return
   if(room){room.leave();room=null;toHome()}
   paper.show('network')
   if($('roomError'))$('roomError').textContent=e.message
 }
}
function receiveRoom(link,{reset,initial,joined}){
 if(link!==room)return
 if(reset){
   if(paper.page)paper.close()
   mode='lan';level=null;marks=0;review=-1;replay=false;assisted=false
   prize=null;anim=null;botAt=null;camera=null;exhibit=null;pet=null;focusOff()
   matchKey='lan.'+link.id
   const restored=replayPublic(link.moves)
   deal=restored.deck;states=restored.states;s=states.at(-1)
   switchPlace('play');scene();angle(pref.view,true);update()
   if(s.result){
      prize=complete(j,{key:matchKey,s,states,level,mode,progress,stars:0,difficulty,deck:deal.reserve,assisted,side:link.side})
      storage();paper.show('end')
   }else if(!link.seated)paper.show('network')
   else if(s.ply)say('已回到第 '+(s.ply+1)+' 手')
   else{sound(0);say(initial?'已入座 · 你执'+sideName(link.side):'新一局开始 · 红方先手')}
   return
 }
 if(joined){
   if(paper.page==='network')paper.close()
   sound(11,1.25,1.5,.65);say('好友已入座 · 红方先走')
 }
 if(paper.page==='end'||paper.page==='network')paper.show(paper.page)
 update()
 if(!paused&&!anim)stepRoom()
}
function stepRoom(immediate=false){
 if(!room||review>=0||anim||s.ply>=room.moves.length||s.result)return
 const [a,b,p]=room.moves[s.ply]
 deal=publicDeal(room.moves)
 perform(apply(s,{a,b},p))
 if(immediate)finish(false)
}
function depart(){
 if(!room)return
 if(anim)finish(false)
 if(review<0)while(!s.result&&s.ply<room.moves.length)stepRoom(true)
 room.leave();room=null;toHome()
}
function command(key,v,p){
 if(['backup','previous','undoBackup','import'].includes(key))return transfer(key,v)
 if(key==='connect'){joinGame(v,p);return}
 if(key==='depart'){depart();return}
 if(key==='rematch'&&room){room.rematch();paper.show('end');return}
 if(key==='opened'){paused=true;bus.halt();return}
 if(key==='closed'){joining++;paused=false;stamp=null;redraw=true;alignHand();return}
 if(key==='press'){sound(9,.97);return}
 if(key==='say'){say(v);return}
 if(key==='show'||key==='replay'){showClip(key==='replay'?clip?.rival:0);return}
 if(key==='rivals'){if(clip)closeClip();if(exhibit)paper.show('rivals');return}
 if(key==='spar'&&exhibit){showClip(+v);return}
 if(key==='backstage'){closeClip();return}
 if(key==='photo'){takePhoto();return}
 if(key==='seek'){seekTake(v);return}
 if(clip&&['frameBack','frameNext'].includes(key)){seekTake((Math.round(clip.time*30)+(key==='frameNext'?1:-1))/30);return}
 if(key==='pausetake'&&clip){clip.paused=!clip.paused;bus.halt();hub.reel(clip.time,clip.paused,clip.end);return}
 if(key==='home'){toHome();return}
 if(key==='return'&&recent&&pending()){start(recent.mode,recent.id,true);return}
 if(key==='lesson'){start('lesson');return}
 if(key==='quick'){if(slots.ai&&!slots.ai.ended&&slots.ai.moves?.length)start('ai',0,true);else start('ai');return}
 if(key==='restart')start(mode,level?.id)
 if(key==='play'||key==='resumeMode'||key==='garden')start(key==='garden'?back:v,0,key!=='play')
 if(key==='level'||key==='continue')start('quest',+v,key==='continue')
 if(key==='daily')start('daily',0,v==='resume')
 if(key==='review'){replay=false;reviewStep(+v)}
 if(key==='recall'){recall(+v);return}
 if(key==='gallery'&&!room)enterAlbum(+v)
 if(key==='mood'){
    Object.assign(exhibit,{auto:false,act:0,cues:[],since:at})
    labelAction(0);redraw=true;sound(9,1.17)
 }
 if(key==='pen'){
    j.nick=plain(v)||'小满';j.avatar=TYPE.includes(+p)?+p:j.avatar;storage();update();say('棋手档案已保存');return
 }
 if(key==='claim'){
    if(claim(j,v)){sound(11,1.16,1.5,.63);storage();update()}return
 }
 if(key==='dye'){
    if(takeSkin(j,v)){sound(9,1.15);storage();scene();update();draw()}return
 }
 if(key==='claimAll'){
    let n=0;for(const b of badges)n+=claim(j,b[0])
    if(n){sound(11);storage();update()}return
 }
 if(key==='option'){
    pref[v]=p
    if(v==='view')angle(p,true)
    if(v==='sound'){bus.focus();if(p){bus.start();sound(9)}}
    if(['music','nature','effects'].includes(v)){bus.levels();storage();return}
    if(v==='quality'){budget=1;stats=[];resize()}
    if(v==='season'||v==='shell')scene()
    storage();update();draw()
 }
}
function draw(){
 if(!ready)return
 const time=reduced?at*.498:at
 if(place==='home'){
    const t=at-homeAt,sec=(reduced?42:36-21*Math.cos((t+.32)*2*pi/4.15))/30
    stage.showClip(sec,'home',reduced?0:.028*sin(t*.671),time)
 }else if(clip){
    if(clip.move)stage.render(emptyStage,clip.move,clip.time/clip.seconds,-1,0,true,clip.time,null,true)
    else stage.showClip(clip.time)
    hub.reel(clip.time,clip.paused,clip.end)
 }else if(exhibit){
    const {act,k,angle,since,auto}=exhibit
    const u=act?clamp((at-since)/duration(k,act)):0
    while(exhibit.cues.length&&at-since>=exhibit.cues[0].t){
       const evt=exhibit.cues.shift()
       if(at-since-evt.t<.266)sound(evt.id,evt.speed??(1+(k-4)*.021),evt.col??1.5,evt.gain??1)
    }
    stage.gallery(k,time,angle+(auto?.191*sin((at-since)*.725):0),act,u,exhibit)
    if(u>=1){exhibit.act=0;labelAction(0)}
 }else{
    const u=anim?clamp((at-anim.start)/anim.duration):Math.min(1.01,(at-focusStart)*1.36)
    if(anim?.across){
       const [yaw,elevation]=anim.across,k=1-step(u,0,.964)
       stage.view.yaw=yaw-.371*k;stage.view.elevation=elevation-.28*k
    }
    const lift=step(at-focusStart,0,.147),i=selected>=0?selected:peek
    if(pet){pet.t=at-pet.start;if(pet.t>1.61)pet=null}
    stage.render(review>=0?states[review].board:s.board,anim?.last,u,i,lift,pref.feature,time,pet)
    if(camera||redraw&&stage.view.zoom<.003){ui.align(stage.projections());alignHand()}
 }
 redraw=false;lastDraw=at
}
function pump(dt,force=false){
 if(!ready||document.hidden&&!film)return
 if(!paused)at+=dt
 if(alertTill&&at>=alertTill){alertTill=0;$('announcement').classList.remove('show')}
 if(!paused&&clip&&!clip.paused&&!clip.end){
    clip.time=clamp(clip.time+dt,0,clip.seconds)
    hear(clip.cues,clip.time)
    if(clip.time>=clip.seconds){clip.end=true;redraw=true;if(!clip.move){j.watched=true;storage()}}
 }
 if(!paused&&place==='play'&&review>=0&&replay&&at>=revAt)reviewStep(review+1)
 if(place==='play'&&!paused&&review<0){
    if(camera){
       const c=camera,v=step(at,c.start,c.start+.642)
       stage.view.yaw=lerp(c.q,c.yaw,v);stage.view.elevation=lerp(c.p,c.elevation,v)
       if(v>=1){camera=null;stage.refresh()}
       redraw=true
    }
    if(anim?.cues)hear(anim.cues,(at-anim.start)*pref.speed,pref.speed)
    if(anim&&at>=anim.start+anim.duration)finish()
    if(room&&!anim&&!s.result)stepRoom()
    if(cpu()&&!anim&&botAt!==null){
       const due=at>=botAt
       let m
       if(level||guided()&&s.ply===1){if(due)m=level?reply(s,level):{a:14,b:14}}
       else m=computer(s,difficulty,due)
       if(due&&m&&can(s,m))perform(advance(s,m,deal,level))
    }
 }
 const rate=anim||camera||pet||exhibit?.act||clip?59.95:reduced?12:pref.quality==='low'?20:30.02
 const hold=clip&&(clip.paused||clip.end)||reduced&&place==='home'
 if(force||redraw||!paused&&!hold&&at-lastDraw>=1/rate-.0018)draw()
}
function loop(t){
 const delta=stamp===null?0:clamp((t-stamp)/1000,0,.128)
 stamp=t
 if(!paused&&!document.hidden&&pref.quality==='auto'&&!exhibit){
   if(t-clockStart>1950&&delta>.003){
     stats.push(delta)
     if(stats.length>=72){
        const sorted=stats.sort((a,b)=>a-b)
        if(sorted[42]>.049&&budget>.48){budget*=.71;resize()}
        stats.length=0
     }
   }
 }
 pump(delta)
 requestAnimationFrame(loop)
}
function bindings(){
 const board=$('board')
 // A cold AudioContext can take longer than the browser's tap threshold.
 // Let the browser commit button clicks before booting audio. The board
 // and 3D gallery consume pointer-up directly, including after a drag.
 const unlockSound=()=>{if(ready)bus.start()}
 document.addEventListener('click',unlockSound,{passive:true,capture:true})
 $('grid').addEventListener('pointerup',unlockSound,{passive:true,capture:true})
 $('album').addEventListener('pointerup',e=>{
    if(!e.target.closest('button,.exhibit'))unlockSound()
 },{passive:true,capture:true})
 const buttons={
    toHome,
    skipLesson:()=>{lessonOff=true;remember();focusOff();update();say('自由对弈开始')},
    revPrev:()=>{replay=false;reviewStep(review-1)},
    revNext:()=>{replay=false;reviewStep(review+1)},
    revPlay:()=>{if(review>=s.ply)reviewStep(0);replay=!replay;revAt=at+.23;update()},
    audio:()=>command('option','sound',!pref.sound),
    help:()=>paper.show('help'),
    settings:()=>paper.show('settings'),
    north:()=>paper.show('listing',-1),
    south:()=>paper.show('listing',1),
    roomBtn:()=>paper.show('network'),netLog:()=>paper.show('log'),exitRoom:toHome,
    mode:()=>room?paper.show('network'):level?.daily?paper.show('today'):level?paper.show('goal',level.id):paper.show('new'),
    logBtn:()=>paper.show('log'),
    newBtn:()=>paper.show('new'),
    levelsBtn:()=>paper.show('levels',level?.chapter||0),
    undoBtn:undo,hintBtn:hint,
    albumBtn:()=>enterAlbum(Math.abs(s.board[selected]||1)),
    view:()=>{
      pref.view=(pref.view+1)%3;angle(pref.view)
      storage();say(['立体视角 · 拖动盘外旋转','侧看 · 拖动盘外旋转','俯视 · 再点回立体'][pref.view],1.634)
    },
    resume:closeReview,
    duelPick:()=>paper.show('rivals'),exitAlbum:exitAlbum,photoBtn:takePhoto,
    stunt:()=>act(2),birth:()=>act(1)
 }
 for(const [id,fn] of Object.entries(buttons)){
    $(id).addEventListener('click',()=>{
      if(!ready)return
      if(anim&&(anim.last.scene||anim.last.type==='upset'&&pref.feature)){finish();return}
      if(anim)finish(false)
      fn()
      if(!['audio','undoBtn','hintBtn','stunt','birth'].includes(id))sound(9,.963)
    })
 }
 // A touch that opens a close-up can synthesize a click on its newly visible overlay.
 let skipTarget
 $('cinema').onpointerdown=e=>{skipTarget=e.isPrimary?anim:null}
 $('cinema').onpointercancel=()=>{skipTarget=null}
 $('cinema').onclick=e=>{if(anim&&(e.detail===0||skipTarget===anim))finish();skipTarget=null}
 $('cinema').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&anim){e.preventDefault();finish()}}
 $('cast').innerHTML=TYPE.map(k=>'<button aria-label="看'+name(k)+'" data-rank="'+k+'">'+face(k)+'<span>'+SHORT[k]+'</span></button>').join('')
 $('cast').addEventListener('click',e=>{
    const b=e.target.closest('button[data-rank]')
    if(!b)return
    sound(9,.97)
    enterAlbum(+b.dataset.rank)
 })
 $('touches').addEventListener('click',e=>{
    const b=e.target.closest('button[data-act]')
    if(b)act(+b.dataset.act)
 })
 rotate($('album'),()=>exhibit?.angle||0,a=>{if(exhibit){exhibit.angle=a;exhibit.auto=false;redraw=true}},
    (x,y)=>exhibit&&stage.partAt(exhibit.k,x,y),
    ({id,side,zone})=>act(id,side,zone),
    (x,y)=>{if(exhibit){
       exhibit.gaze=x==null?0:clamp((x/innerWidth-.5)*2.26,-1,1)
       exhibit.dy=y==null?0:clamp((y/innerHeight-.445)*2.9,-1,1)
       redraw=true
    }}
 )
 gestures($('grid'),{
   down:()=>{},hit:ui.hit,view:()=>stage.view,drag:i=>select(i,false),live:()=>live()||anim?.last.type==='deal',
   special:()=>{
     if(s.result&&review<0){paper.show('end');return true}
     if(anim?.last.type==='deal'){finish(false);return true}
     else if(anim?.last.scene||anim?.last.type==='upset'){finish();return true}
     return false
   },
   allow:i=>team(s.board[i])===s.side,
   hold:(i,x)=>{
     if(!live()||!team(s.board[i])||review>=0||guided()||!pref.touch)return false
     pet={i,side:x<ui.projected[i].mid[0]?-1:1,t:0,start:at}
     sound(cue('shimmer'),.96,i%4)
     redraw=true
     return true
   },
   slide:(yaw,elevation)=>{
     camera=null;Object.assign(stage.view,{yaw,elevation})
     stage.T.aim();ui.align(stage.projections());redraw=true
   },
   release:(a,b,x,y)=>{
     if(a===-1&&b===-1&&!reduced&&stage.disturb(x,y,at))sound(cue('drop'),.838,3*x/innerWidth,.337)
     if(a===-2){stage.refresh();redraw=true;return}
     if(a!==b){
        if(b>=0&&selected===a&&!appoint(a,b))say('请拖到相邻爪印或吃子标记')
        return
     }
     
     tap(a)
   }
 })
 document.addEventListener('keydown',e=>{
   if(paper.page||!ready)return
   bus.start()
   if(clip){
      if(e.key==='Escape')closeClip()
      else if(e.key===' '&&!clip.end){e.preventDefault();command('pausetake')}
      else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();command(e.key==='ArrowLeft'?'frameBack':'frameNext')}
      else if(e.key.toLowerCase()==='p'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();takePhoto()}
      return
   }
   if(place==='home')return
   if(review>=0&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();replay=false;reviewStep(review+(e.key==='ArrowLeft'?-1:1));return}
   if(e.key==='Escape'){
      if(exhibit)exitAlbum()
      else if(review>=0)buttons.resume()
      else if(anim)finish()
      else if(selected>=0||peek>=0){focusOff();update()}
      else toHome()
   }
   if(exhibit&&['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();enterAlbum(1+((exhibit.k+(e.key==='ArrowRight'?0:6))%8))
   }
 })
 window.addEventListener('resize',resize)
 window.visualViewport?.addEventListener('resize',resize)
 document.addEventListener('visibilitychange',()=>{
    stamp=null
    bus.focus()
    if(!document.hidden){redraw=true;if(place==='home')hub.home()}
 })
 board.addEventListener('webglcontextlost',e=>{
    e.preventDefault();bus.halt();paused=true
    $('wait').hidden=false;$('wait').querySelector('b').textContent='正在恢复棋盘'
 })
 board.addEventListener('webglcontextrestored',()=>location.reload())
}
function snapshot(){
 return {
    mode,level:level?.id,board:s.board,side:s.side,hidden:s.hidden,counts:s.counts,ply:s.ply,last:s.last,result:s.result,
    selected,peek,bot:cpu(),anim:anim?.last,stage:anim?phase(at,anim.start,anim.start+anim.duration):null,
    page:paper.page,review,album:exhibit,duel:clip?.move,pet,focusStart,at:film?manual:at,pref,view:stage.view,points:ui.projected,progress,tip,scale:renderScale,
    stats:{...stage.info()},sounds,place,j,lesson:guided(),clip:clip?.time||0,difficulty,audio:bus.info(),room:room?.summary?.()
 }
}
function progressStage(value,message){
 const card=$('wait')
 card.style.setProperty('--progress',String(value))
 card.querySelector('small').textContent=message
}
const yieldToUI=()=>new Promise(resolve=>setTimeout(resolve,0))
async function init(){
 $('welcomeCast').innerHTML=TYPE.map((k,i)=>face(k).replace('style="','style="--nth:'+i+';')).join('')
 restore()
 if(OPENINGS.includes(params.get('mode')))mode=params.get('mode')
 let id=Number(params.get('level'))||0
 if(!getLevel(id))id=mode==='quest'?slots.quest?.id||1:0
 for(let k of ['season','view','shell'])if(params.has(k)&&[0,1,2].includes(+params.get(k)))pref[k]=+params.get(k)
 if(film){pref.speed=1;pref.feature=true;if(params.has('fast'))pref.drama='fast'}
 if(!film)await yieldToUI()
 const assets=await load(progressStage,bus.prepare)
 progressStage(.652,'正在铺开棋盘')
 if(!film)await yieldToUI()
 stage=createStage($('board'),assets)
 resize();angle(pref.view,true)
 bindings()
 progressStage(.831,'正在点亮山谷')
 if(!film)await yieldToUI()
 const direct=OPENINGS.includes(params.get('mode'))||!!getLevel(id)||params.has('daily')
 if(direct){
    // A bookmark, an installed shortcut, a refresh, and WebGL restoration should
    // never replace a position that the player has already started.
    const directMode=params.has('daily')?'daily':mode
    const slot=slots[params.has('daily')?'daily':id?'quest'+id:mode]
    const resume=params.has('resume')||(!film&&!!slot?.moves?.length&&!slot.ended)
    start(directMode,id,resume,params.has('skip')&&film)
 }else{
    level=null;mode='ai';loadPosition('ai',null,false)
    switchPlace('home');scene()
 }
 ready=true
 if(TYPE.includes(+params.get('gallery')))enterAlbum(+params.get('gallery'))
 update();draw()
 if(!film){
   // Prime the wood and shell shaders before the first move is accepted.
   if(anim?.last.type==='deal'){
     const [y,e]=anim.across||[stage.view.yaw,stage.view.elevation]
     Object.assign(stage.view,{yaw:y,elevation:e})
     stage.render(s.board,null,0,-1,0,false,0)
     anim.start=at
   }
   draw()
 }
 progressStage(1,'可以开局了')
 $('wait').hidden=true;$('app').dataset.ready='yes'
 if(s.result&&place==='play')paper.show('end')
 if(params.has('clip'))showClip()
 else if(place==='home'&&returnSeat())joinGame('sync')
 if(film)window.film={advance(time){const dt=Math.max(0,time-manual);manual=time;pump(dt,true);return snapshot()},now:snapshot,
    profile(){
       const rows={}
       stage.T.scene.traverseVisible(o=>{
          if(!o.geometry||!o.layers.test(stage.T.cam.layers))return
          const m=o.material,g=o.geometry
          let kind=m.defines?.RIG?'rig.'+(m.uniforms.painted.value?'uv':m.uniforms.grain.value.image.width>2?'wood':'paint'):o.morphTargetInfluences?'morph.'+o.morphTargetInfluences.length:m.uniforms?.carve?.value?'tiles':m.uniforms?.dye?(o.isInstancedMesh?'eggs':'other'):m.transparent?'fx':m.name||m.type
          const count=(g.index?.count||g.attributes.position?.count||0)/3*(o.isInstancedMesh?o.count:1)
          const row=rows[kind]||={n:0,tri:0};row.tri+=Math.round(count);row.n++
       })
       return rows
    },
    previewTrim(theme){stage.trim(theme);draw()},
    showcase(t,m){stage.showClip(t,m)},inspectShot(move,u){const b=Array(16).fill(9);b[move.a]=move.actor;b[move.b]=move.victim||9;stage.render(b,{...move,scene:true},u,-1,0,true,u*5)},
    image(){return $('board').toDataURL('image/jpeg',.946).split(',')[1]},
    start:(m,id,skip=true)=>{start(m,id,false,skip);draw()},frame:draw,
    partAt:(x,y)=>exhibit&&stage.partAt(exhibit.k,x,y)}
 else{clockStart=performance.now();requestAnimationFrame(loop)}
}
init().catch(e=>{
 if(__WEB__&&e?.network){
    window.dispatchEvent(new CustomEvent('valley-error'))
    return
 }
 console.error(e)
 $('wait').classList.add('failed')
 $('wait').querySelector('b').textContent='棋盘暂时没载入'
 $('wait').querySelector('small').textContent='需要支持 WebGL 2 的浏览器，请重新打开或试试新版 Safari、Chrome。'
 if(__FILM__)window.error=e.stack
})
