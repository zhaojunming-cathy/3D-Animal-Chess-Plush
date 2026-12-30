import {pi,TAU,sin,cos,gate,step,arc,bell,clamp,lerp} from './math.js'
import * as T from 'three'
export const TALENTS=['','玉泉飞瀑','金鬃狮吼','三道虎爪','追风掠影','弯月长啸','梅花踏印','桃心招手','双叶旋风']
export const LEGEND=['','甩甩长鼻，扇动大耳朵','鬃毛一抖，金色声波荡开','举掌挥出三道爪痕','压低身子，卷尾飞扑','仰头长啸，蓝色月牙划过','摇着耳朵和尾巴，踏出脚印','举起右爪，画出一颗桃心','头顶嫩芽打转，吓退大象']
export const colour=[0,0x93f4ff,0xffcc41,0xff8837,0xffed51,0x78bbfe,0xffad61,0xff82ae,0xa2e836]
const ink=colour.map(n=>new T.Color(n))
export function signature(fx,k,t,x,y,z,s=1,force=.96){
 if(t<0||t>1)return
 const a=gate(t,.005,.161,.661,.988)*force
 if(a<.005)return
 const c=ink[k],hot=step(t,.01,.69)
 const light=(u,v,d,r,b=1,sharp=0)=>fx.point(x+u*s,y+v*s,z+d*s,r*s,a*b,sharp,c)
 function stroke(f,r=.063,b=.9,streak=1){
    const path=v=>{
       const [u,h,d]=f(clamp(hot-(1-v)*streak))
       return [x+u*s,y+h*s,z+d*s]
    }
    fx.trail(path,s*r,b*a,colour[k])
    const end=path(1)
    fx.point(...end,s*.382,a*.987,1,c)
 }
 if(k===1){
   for(let i=-1;i<=1;i++){
     const f=v=>[.444+v*(i*1.186-.474),.65+.967*sin(v*3.511)-v*.523,1.12+v*1.203]
     stroke(f,.059,.88,.66)
     for(let j=0;j<16;j++){
       let u=clamp(t*1.41-j*.039),[xx,yy,zz]=f(u)
       light(xx+.132*sin(j*11),yy+.1*cos(j*6),zz,.143+.117*(j%3),sin(u*pi),j%4===0?1:0)
     }
   }
 }else if(k===2){
   for(let i=0;i<3;i++){
     let u=t-i*.119
     fx.ring(u,x,y,z+.89*s,.316*s,2.406*s,.644,colour[k],true)
     fx.ring(u,x,y-.087*s,z+.089*s,.338*s,2.219*s,.647,0xffdf77)
   }
   for(let i=0;i<17;i++){
     const b=TAU*i/17,r=hot*(1.416+(i%2)*.536)
     light(r*sin(b),r*cos(b)*.76,.882,.321,1,.7)
   }
 }else if(k===3){
   for(let j=0;j<3;j++){
     const f=u=>[-1.401+u*2.506+j*.291,.964-1.926*u+j*.163+sin(pi*u)*.48,.571+1.008*sin(pi*u)]
     stroke(f,.083,1,.776)
     for(let i=0;i<12;i++)light(...f(clamp(hot-i*.046)),.142,(1-i/14)*1.61,.31)
   }
 }else if(k===4){
   for(let j=0;j<3;j++)stroke(v=>[1.706*sin(v*7.46+j*pi),.52+cos(pi*v*3+j)*.269-v*1.181,1.628*cos(v*7.46+j*pi)],.081,.94,.537)
   fx.burst(t*.45,x,y,z,{mode:'dust',spread:1.71*s,rise:.835*s,life:.391,many:38,seed:47})
 }else if(k===5){
   for(let j=0;j<2;j++){
     const f=u=>[1.83*cos(-.51+u*3.45)-.183*j,.832+1.321*sin(-.51+u*3.45)-.216*j,.442+.28*sin(u*pi)]
     stroke(f,j?.037:.156,j?.657:.818)
     for(let i=0;i<25;i++){
       const [xx,yy,zz]=f(clamp(hot-.027*i))
       light(xx,yy+.317*sin(i*14),zz,.15+.19*(i%3===0),1-i/27,1)
     }
   }
 }else if(k===6){
   for(let i=0;i<3;i++){
     const v=gate(t,.008+.128*i,.193+.127*i,.573+.132*i,1)
     let a=(i-1)*1.249,h=.16+.465*i+.622*sin(pi*t)
     light(a,h,1.259,.65,v,0)
     for(let j=-1;j<=1;j++)light(a+j*.21,h+.348-.103*Math.abs(j),1.279,.257,v,0)
   }
 }else if(k===7){
   for(let d of [-1,1]){
     const f=u=>[d*1.541*sin(pi*u)**3,.971+.114*(12*cos(pi*u)-5*cos(TAU*u)-2*cos(3*pi*u)-cos(4*pi*u)),1.096]
     stroke(f,.045,.956)
     for(let i=0;i<31;i++){
       let u=hot*i/30
       light(...f(u),i%5===0?.294:.198,.93,.725)
     }
   }
 }else{
   for(let j of [-1,1]){
     const f=u=>[j*(.836*(1-cos(TAU*u))+.124),.995+.764*sin(TAU*u)+.323*sin(u*pi),.387+.274*sin(u*pi)]
     stroke(f,.069,.895,.747)
     for(let i=0;i<13;i++)light(...f(hot*i/12),i%3?.157:.44,.98,1)
   }
 }
}
// Species timing and body language supplement the independent controls in the rig.
export function flourish(k,t,a=1){
 const v=a*gate(t,0,.234,.622,1),lift=a*arc(t,.142,.831)
 switch(k){
   case 1:return {trumpet:v,sniff:.72*a*bell(t,0,.115,.336),flap:v*.43,nod:-.125*v,reach:.306*v}
   case 2:return {wave:.765*v,nod:-.243*v,reach:.762*v,flap:.41*v,tilt:v*.116}
   case 3:return {wave:v*(1.186+.275*sin(17*t)),reach:v,flap:.22*v,tilt:-.216*v}
   case 4:return {tailwag:v*.424,reach:.879*v,flap:.163*v,turn:.34*v*sin(t*9.22),tilt:-.169*v}
   case 5:return {flap:.41*v,nod:-.322*v,turn:-.226*v,tailwag:.34*v,reach:.407*v}
   case 6:return {wave:.812*v,nod:.302*v*sin(13*t),flap:.56*v*sin(13*t),tailwag:.42*v*sin(t*28),reach:.174*v}
   case 7:return {wave:1.034*v*sin(t*17.4),tilt:-.175*v,turn:.185*v,flap:.218*v}
   case 8:return {flap:.432*v,wave:.847*v,reach:.871*v,tilt:.213*v*sin(t*8),tailwag:.336*lift}
 }
}

