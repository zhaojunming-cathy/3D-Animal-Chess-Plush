import {position} from './rules.mjs'
import {bank} from './daily-bank.mjs'
import {getLevel} from './levels.mjs'
export const dayCode=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
export const dayNumber=code=>Math.floor(Date.parse(code+'T12:00:00Z')/86400000)
export function dailyIndex(code=dayCode()){
 const n=dayNumber(code)
 return Number.isSafeInteger(n)?((n%bank.length)+bank.length)%bank.length:0
}
export function daily(code=dayCode()){
 const i=dailyIndex(code),[grid,type,first,second,route]=bank[i]
 const chapter=dayNumber(code)%3
 return {daily:true,code,id:1001+i,chapter:chapter>=0?chapter:0,deal:position(grid),title:'每日一局',limit:route.length+1,
   type,first,second,route,story:'明棋残局。红方先走，用 '+route.length+' 步达成目标可得三星。',clue:'留意回合顺序，下一步青方的应对会影响路线。'}
}
export function puzzle(id,code){
 if(id>1000){
   if(typeof code!=='string'||!/^\d{4}-\d\d-\d\d$/.test(code)||!Number.isSafeInteger(dayNumber(code)))return null
   const l=daily(code);return l.id===id?l:null
 }
 return getLevel(id)||null
}
