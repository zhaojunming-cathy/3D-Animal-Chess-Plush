// Draw a keepsake from a fresh camera pass of the current live pose. All
// particles, texture seams, cast shadows and even the rotation come from the game.
import {NAMES} from './rules.mjs'
import {moods,moodTitle} from './expressions.js'
import {TALENTS} from './moves.js'
import {prompt} from './interaction.js'
const paper='#fff9e9',pine='#214e42',gold='#b78241',cinnabar='#b64625'
const song='"Songti SC","Noto Serif CJK SC","STSong","SimSun",serif'
const kai='"Kaiti SC","STKaiti","KaiTi","Songti SC","Noto Serif CJK SC",serif'
const round='"PingFang SC","Microsoft YaHei",sans-serif'
function square(g,x,y,w,h,r){
  g.beginPath();g.moveTo(x+r,y)
  g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r)
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r)
  g.closePath()
}
function caption(k,ex,clip){
 if(clip){
   const m=clip.move
   if(!m){
      const t=clip.time
      return ['狮虎初遇',t<2?'招手问好':t<2.88?'咦，谁来了':t<3.81?'一声狮吼':t<5.35?'小虎吓一跳':'和好如初']
   }
   const a=NAMES[Math.abs(m.actor)],b=NAMES[Math.abs(m.victim)]
   return [a+' · '+b,m.type==='upset'?'小鼠惊象':m.type==='clash'?'握爪言和':a+'胜出']
 }
 return [NAMES[k],ex.expression?moodTitle[moods.indexOf(ex.expression)]:ex.act===2?TALENTS[k]:ex.act?prompt[ex.act]:'自在山间']
}
export function portrait(gl,ex,clip){
 const k=ex?.k||0,wide=!!clip
 const [title,label]=caption(k,ex,clip)
 const out=document.createElement('canvas')
 const W=out.width=gl.width+80,H=out.height=gl.height+279
 const g=out.getContext('2d',{alpha:false})
 const text=(t,x,y,font,color,align='left',max=W)=>{
   g.fillStyle=color;g.font=font;g.textAlign=align;g.textBaseline='middle'
   g.fillText(t,x,y,max)
 }
 const path=(x,y,u,v,color,n=2)=>{
    g.strokeStyle=color;g.lineWidth=n;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 const light=g.createLinearGradient(0,0,W,H)
 light.addColorStop(0,'#fbf2d6');light.addColorStop(.4,'#fff9ec');light.addColorStop(1,'#f8edcd')
 g.fillStyle=light;g.fillRect(0,0,W,H)
 g.lineWidth=2;g.strokeStyle='#dec28b'
 square(g,18,18,W-36,H-36,35);g.stroke()
 g.save()
 square(g,40,40,W-80,gl.height,26);g.clip()
 g.drawImage(gl,40,40)
 const wash=g.createLinearGradient(0,40,0,216)
 wash.addColorStop(0,'#feecd929');wash.addColorStop(1,'#ffead600')
 g.fillStyle=wash;g.fillRect(40,40,W-80,178)
 g.restore()
 square(g,40,40,W-80,gl.height,26);g.strokeStyle='#b18956aa';g.stroke()
 // A small brass-edged wood seal hangs above the photo.
 const tx=105,ty=108
 g.save();g.translate(tx,ty);g.rotate(-.083)
 g.fillStyle=pine;square(g,-37,-38,74,76,20);g.fill()
 g.strokeStyle='#e8c992';g.lineWidth=2;square(g,-33,-34,66,68,17);g.stroke()
 text(wide?'影':'一二三四五六七八'[k-1],0,1,'900 44px '+kai,paper,'center')
 g.restore()
 // Lower margin uses the original leaf seal, with no profile names or timestamps.
 const base=H-166
 const titleFont='900 65px '+song
 text(title,73,base,titleFont,pine)
 const divider=73+g.measureText(title).width+35
 path(divider,base-25,divider,base+27,'#b6894a',3)
 text(label,divider+31,base+4,'700 38px '+song,'#786042')
 path(75,H-103,W-349,H-103,'#c9a36d88',2)
 const line=wide?'竹 影 木 灵   /   溪 谷 小 剧 场':'竹 影 木 灵   /   八 兽 谱     '+String(k).padStart(2,'0')+'   ·   08'
 text(line,75,H-67,'600 24px '+round,'#556d59')
 g.save();g.translate(W-293,H-103)
 g.strokeStyle='#8eaa72';g.lineWidth=4;g.beginPath();g.moveTo(9,28);g.quadraticCurveTo(8,-4,54,-31);g.stroke()
 for(let [x,y,w,h,r,c] of [[6,-6,24,10,1.21,'#94ad72'],[33,2,24,10,-.33,'#6e935a'],[47,-28,22,10,-.66,'#89a15b']]){
    g.beginPath();g.ellipse(x,y,w,h,r,0,2*Math.PI);g.fillStyle=c;g.fill()
 }
 g.restore()
 text('棋谷',W-208,H-106,'900 51px '+kai,pine)
 g.save();g.translate(W-84,H-110);g.rotate(.069)
 g.fillStyle=cinnabar;square(g,-26,-42,52,86,9);g.fill()
 g.strokeStyle='#ffdda3';g.lineWidth=1.7;square(g,-22,-38,44,78,7);g.stroke()
 text('奇',0,-17,'800 34px '+kai,paper,'center')
 text('遇',0,17,'800 34px '+kai,paper,'center')
 g.restore()
 return {name:'棋谷奇遇-'+title.replace(/[ ·]+/g,'与')+'-'+label+'.png',image:out.toDataURL('image/png')}
}
