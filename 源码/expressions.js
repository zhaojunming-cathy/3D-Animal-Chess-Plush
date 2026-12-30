import frames from './遇见.json' with {type:'json'}
import {bell,clamp,gate,lerp,sin} from './math.js'
export const moods=['Joy','Curious','Drowsy','Proud','Puff','Surprise','Fear','Upset','Roar','Blink','Laugh','Listen']
export const moodTitle=['开心','好奇','困倦','得意','蓄力','惊讶','害怕','委屈','小吼','眨眼','偷笑','侧耳']
export function sampleTake(which,f,amount=1){
 const take=frames[which],u=clamp(f-1,0,frames.last-1),j=Math.floor(u),k=Math.min(j+1,frames.last-1)
 const q={expression:{}}
 for(const name in take){
    const a=take[name],v=amount*lerp(a[j],a[k],u-j)
    if(moods.includes(name))q.expression[name]=v
    else q[name]=v
 }
 return q
}
export function expressionWeights(name,t,opt){
 let {expression,blink=0,shock=0,wave=0}=opt
 if(typeof expression==='string')expression={[expression]:1}
 if(!expression){
   const f=bell((t+(name==='Tiger'?1.5:0))%6.1,.3,1.58,2.72)
   const cheer=name==='Tiger'||name==='Cat'||name==='Mouse'
   let joy=clamp((cheer?.56:0)+.3*f+.69*Math.abs(wave))
   if(cheer&&f>.12)joy=clamp(joy+.29*f)
   const focus=clamp(opt.interest||0)
   expression={Joy:joy*(1-focus),Curious:focus*.81,Listen:focus*.19}
 }
 let total=0
 for(const key in expression)total+=Math.max(0,expression[key]||0)
 const squint=clamp(blink)*(1-clamp(expression.Joy||0))*(1-clamp(shock))
 const fac=(1-squint)*(1-clamp(shock))/Math.max(1,total)
 const w={}
 for(const k of moods)w[k]=Math.max(0,(expression[k]||0)*fac)
 w.Blink+=squint;w.Surprise+=clamp(shock)
 return w
}
// Simple named beats for individual animal interactions.
export function petFace(id,t,u=1){
 switch(id){
  case 1:return {Curious:bell(t,.01,.165,.5),Joy:gate(t,.29,.52,.87,1.2)}
  case 2:return {Proud:bell(t,0,.33,.9),Laugh:gate(t,.47,.81,1.15,1.57)}
  case 3:return {Laugh:gate(t,0,.2,.71,1.16),Joy:bell(t,.5,.79,1.38)}
  case 4:return {Surprise:bell(t,0,.21,.49),Joy:gate(t,.22,.48,1.06,1.48)}
  case 5:return {Listen:bell(t,.01,.26,.66),Curious:bell(t,.28,.65,1.14)}
  case 6:return {Curious:bell(t,0,.25,.48),Proud:gate(t,.21,.49,.67,1.13)}
  case 7:return {Puff:gate(t,0,.22,.39,.56),Roar:bell(t,.43,.566,.8),Surprise:bell(t,.66,.84,1.09),Laugh:bell(t,.9,1.23,1.66)}
  case 8:return {Drowsy:bell(t,0,.26,.47),Joy:gate(t,.23,.48,1.28,1.94)}
  case 9:return {Fear:bell(t,0,.26,.77),Upset:bell(t,.39,.8,1.14)}
  case 10:return {Surprise:bell(t,.02,.29,.67),Laugh:bell(t,.32,.67,1.12)}
 }
 return null
}
export function hatchFace(k,t){
 return {Listen:bell(t,.22,.578,.7),Curious:gate(t,.567,.738,.934,1.11),Surprise:bell(t,.91,1.146,1.293),
   Blink:bell(t,1.368,1.47,1.546),Drowsy:k===3?gate(t,1.485,1.57,1.73,1.884):0,
   Joy:gate(t,k===3?1.76:1.453,k===3?1.937:1.67,2.218,2.54),
   Proud:k===2?bell(t,2.076,2.28,2.52):0}
}

// The same beats are used by the interactive gallery and the portable 60 fps clips.
export function skillEmotion(k,t){
 const a=gate(t,.04,.23,.39,.627),b=gate(t,.36,.609,1.086,1.531),c=bell(t,1.353,1.824,2.38)
 switch(k){
   case 1:return {Puff:a,Joy:.84*b,Laugh:c}
   case 2:return {Puff:a,Roar:b,Proud:c}
   case 3:return {Curious:a,Joy:b,Listen:c}
   case 4:return {Listen:a,Roar:b,Proud:c}
   case 5:return {Puff:a,Roar:b,Listen:c}
   case 6:return {Curious:a,Laugh:b,Joy:c}
   case 7:return {Proud:a,Joy:b,Laugh:c}
   case 8:return {Puff:a,Surprise:b*.46,Joy:.54*b,Proud:c}
 }
}
