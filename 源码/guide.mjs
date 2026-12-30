// Recreate the optional spoiler sheet from verified legal play and fixed puzzle replies.
import {LEVELS,CHAPTERS,advance,reply,goalText,notation} from './levels.mjs'
import {paths} from './paths.mjs'
import {initial,describe,sideName,team,positionName,SHORT} from './rules.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
let page='# 十八关 · 三星走法\n\n下文包含解法。独立挑战时，可以先看关卡里的目标和棋盘。\n\n坐标按棋盘的初始朝向标记，最上行从 A1 到 D1，最下行从 A4 到 D4。箭头表示从左侧坐标走到右侧坐标。步数只计红方，青方每次按本关的策略回应。以下每关列出一条能拿到三星的路线。\n'
function line(s){
 const a=s.last
 return notation(a)+'　'+describe(a)
}
for(let l of LEVELS){
 if(l.id%6===1)page+='\n## '+CHAPTERS[l.chapter].name+'\n'
 let s=initial(l.deal),moves=paths[l.id-1]
 page+='\n### '+String(l.id).padStart(2,'0')+'　'+l.title+'\n\n'+goalText(l)+'。限 '+l.limit+' 步，示范路线 '+moves.length+' 步。\n\n'+l.story+'\n\n'
 const eggs=l.deal.reserve.map((q,i)=>q?positionName(i)+' '+sideName(team(q))[0]+SHORT[Math.abs(q)]:'').filter(Boolean)
 if(eggs.length)page+='固定蛋位为 '+eggs.join('、')+'。\n\n'
 page+='| 步数 | 红方 | 青方 |\n| --- | --- | --- |\n'
 for(const [i,[a,b]] of moves.entries()){
   s=advance(s,{a,b},l.deal,l)
   const red=line(s)
   let teal='已达成目标'
   if(!s.result){
     s=advance(s,reply(s,l),l.deal,l)
     teal=line(s)
   }
   page+='| '+(i+1)+' | '+red+' | '+teal+' |\n'
 }
 assert.equal(s.result.win,1)
}
writeFileSync(new URL('../检查/闯关路线.md',import.meta.url),page)
console.log('Verified',LEVELS.length,'solutions')
