import {SHORT,NAMES} from './rules.mjs'
import {$,icon,face,MODES} from './hud.js'
import {dayCode} from './daily.mjs'
import {rankFor,ranks,badges} from './journey.mjs'
import {moods,moodTitle} from './expressions.js'
const key=(k,id,label,cls='')=>'<button class="'+cls+'" data-go="'+k+'" aria-label="'+label+'" title="'+label+'">'+icon(id)+'</button>'
const chip=(id,glyph,text,extra='')=>'<button data-go="'+id+'">'+icon(glyph)+'<span>'+text+'</span>'+extra+'</button>'
const row=(id,glyph,text,mark=false)=>'<button data-go="'+id+'"><i>'+icon(glyph)+(mark?'<em></em>':'')+'</i>'+text+'</button>'
export function village(read,command,show){
 const container=$('village'),theatre=$('theatre'),app=$('app')
 const logo=document.querySelector('#toHome .brand').outerHTML
 const options=[null,...moods]
 function home(){
    const {j,pref,pending}=read()
    const rank=rankFor(j.xp),back=!!pending,first=!j.tutorial
    let action=back?'return':first?'teach':'quick'
    const invite=back?'继续对弈':first?'敲开第一颗蛋':'快速开局'
    const sub=back?pending:first?'狮虎初遇 · 新手引导':'随机翻蛋 · 人机对弈'
    const daily=!j.dates.includes(dayCode()),claim=badges.some(b=>b[3](j)&&!j.claimed.includes(b[0]))
    container.innerHTML='<div class="morning"></div><div class="hillTop">'+
    '<button data-go="profile" class="account" aria-label="棋手档案">'+face(j.avatar)+'<span><b>'+j.nick+'</b><small>'+ranks[rank]+'</small></span></button>'+
    '<button data-go="shop" class="currency" aria-label="我的竹叶，打开木作铺">'+icon('leaf')+'<strong>'+j.leaves+'</strong></button>'+
    '<div class="topControls">'+key('help','book','玩法说明')+key('sound',pref.sound?'music':'mute',pref.sound?'关闭声音':'开启声音')+
    key('settings','sliders','游戏设置')+(document.fullscreenEnabled?key('full','fold',document.fullscreenElement?'退出全屏':'全屏','onlyWide'):'')+'</div></div>'+
    '<div class="heroCopy"><div class="brandLockup"><div class="slogan"><i></i>'+logo+'山间动物棋<i></i></div>'+
    '<h2>竹影木灵<span>棋谷</span></h2></div>'+
    '<div class="homeStart"><button class="startMain" data-go="'+action+'"><i>'+icon(back?'play':first?'egg':'leaf')+'</i><span><b>'+invite+'</b><small>'+sub+'</small></span>'+icon('arrow')+'</button>'+
    '<div class="pickMode">'+chip('solo','person','人机对弈')+chip('playmates','pair','好友对战')+'</div></div></div>'+
    '<button class="shortFilm" data-go="show">'+icon('play')+'狮虎小剧场</button>'+
    '<nav class="valleyLinks" aria-label="山谷玩法">'+
    row('levels','flag','山谷闯关')+row('today','day','每日一局',daily)+row('cast','paw','八兽谱')+
    row('honors','medal','成就',claim)+row('shop','palette','木作铺')+row('records','scroll','棋局簿')+'</nav>'
    container.hidden=false
 }
 function switchTo(where){
    const lobby=where==='home',watching=where==='clip',album=where==='album'
    app.dataset.place=where;container.hidden=!lobby;theatre.hidden=!watching;$('album').hidden=!album
    $('boardUI').hidden=lobby||watching||album
    $('app').classList.toggle('showcase',album)
    if(where!=='play')$('cinema').hidden=true
    if(lobby)home()
 }
 async function click(e){
    const node=e.target.closest('[data-go]');if(!node)return
    const k=node.dataset.go
    if(k==='full'){
       try{
          if(document.fullscreenElement)await document.exitFullscreen()
          else await document.documentElement.requestFullscreen()
       }catch{command('say','可在浏览器菜单中选择全屏')}
       return
    }
    if(k==='sound'){command('option','sound',!read().pref.sound);home();return}
    // The dialog cancels the previous scene's voices before its own click.
    if(k==='levels'){show('levels',read().j.stars?Math.min(2,Math.floor(read().j.cleared/6)):0);command('press');return}
    if(['profile','shop','help','settings','solo','playmates','honors','today','records'].includes(k)){
       show(k);command('press');return
    }
    if(k==='cast'){command('gallery',3);return}
    if(k==='teach'){command('lesson');return}
    command(k)
 }
 container.addEventListener('click',click)
 theatre.addEventListener('click',click)
 theatre.addEventListener('input',e=>{
    if(e.target.id==='seekTake')command('seek',e.target.valueAsNumber/1000)
 })
 document.addEventListener('fullscreenchange',()=>{if(!container.hidden)home()})
 let length=7
 function film(duel=null,seconds=7){
   length=seconds
   const who=duel?Math.abs(duel.actor):2,other=duel?Math.abs(duel.victim):3,equal=who===other
   const title=!duel?'狮虎初遇':equal?NAMES[who]+' · 同级兑子':who+' '+SHORT[who]+'  对  '+other+' '+SHORT[other]
   const outcome=!duel?'':equal?'同级相遇，双方一起退场':who===8?'小鼠能吃象，象不能吃鼠':NAMES[who]+'吃掉'+NAMES[other]+'，占领这一格'
   theatre.setAttribute('aria-label',title)
   theatre.innerHTML='<div class="showTop">'+key('backstage','close','退出小剧场','round')+'<b>'+title+'</b>'+
      key('pausetake','pause','暂停','round')+'</div>'+
      '<div class="filmDone" hidden>'+(duel?'<strong>'+outcome+'</strong>':'')+chip('replay','new','再看一遍')+(duel?chip('rivals','pair','换个对手'):chip('teach','egg','亲自敲蛋'))+'</div>'+
      '<div class="reelBar"><i></i></div>'+
      '<div class="framePick" hidden>'+key('frameBack','arrow','上一帧','round reverse')+
      '<div class="track"><input type="range" aria-label="定位表演时刻" id="seekTake" min="0" max="'+Math.round(seconds*1000)+'" step="1"><output for="seekTake"></output></div>'+
      key('frameNext','arrow','下一帧','round')+key('photo','camera','保存剧照','round shutter')+'</div>'
 }
 function reel(t,paused,end){
    theatre.querySelector('.reelBar i').style.transform='scaleX('+Math.min(1,t/length)+')'
    const button=theatre.querySelector('[data-go="pausetake"]')
    if(button.dataset.paused!==String(paused)){
      button.dataset.paused=String(paused)
      button.innerHTML=icon(paused?'play':'pause');button.setAttribute('aria-label',paused?'播放':'暂停')
      button.title=paused?'播放':'暂停'
    }
    button.hidden=end;theatre.querySelector('.filmDone').hidden=!end
    const bar=theatre.querySelector('.framePick')
    bar.hidden=end||!paused
    if(!bar.hidden){
      const track=bar.querySelector('input')
      track.value=Math.round(t*1000)
      track.setAttribute('aria-valuetext',t.toFixed(2)+' 秒')
      bar.querySelector('output').textContent=t.toFixed(2)+' s'
    }
 }
 function mood(shift=0){
    let ex=read().exhibit
    if(!ex)return
    const index=(options.indexOf(ex.expression||null)+shift+options.length)%options.length
    ex.expression=options[index]
    $('emotion').textContent=index?moodTitle[index-1]:'自然'
    $('emotion').setAttribute('aria-label','切换表情，当前为'+$('emotion').textContent)
    if(shift)command('mood')
 }
 $('emotionPrev').onclick=()=>mood(-1)
 $('emotionNext').onclick=$('emotion').onclick=()=>mood(1)
 return {switchTo,home,film,reel,mood}
}
