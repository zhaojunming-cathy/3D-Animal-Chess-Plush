import {can} from './rules.mjs'
import {response} from './rival.mjs'
import {thinkCode} from './loading.js'
// Start work while the opponent is looking at the board. A delayed answer
// may only be read against the object it came from, never after undo/restart.
export function planner(rng){
  let worker=null,url=null,serial=0,current=null,blocked=false
  function disable(){
     if(worker)worker.terminate()
     if(url)URL.revokeObjectURL(url)
     url=worker=null;blocked=true;current=null
  }
  function spawn(){
    try{
      if(!window.Worker||!thinkCode()){blocked=true;return}
      url=URL.createObjectURL(new Blob([thinkCode()],{type:'text/javascript'}))
      worker=new Worker(url,{name:'棋谷 · 想棋'})
      worker.onmessage=e=>{
         const {serial,move}=e.data
         if(current?.serial!==serial)return
         if(can(current.state,move))current.move=move
         else disable()
      }
      worker.onmessageerror=disable
      worker.onerror=e=>{e.preventDefault();disable()}
    }catch{disable()}
  }
  function request(state,difficulty,due){
    if(__FILM__||!difficulty)return due?response(state,difficulty,rng):null
    if(!blocked&&!worker)spawn()
    if(worker&&(current?.state!==state||current.difficulty!==difficulty)){
       current={state,difficulty,serial:++serial,begin:performance.now(),move:null}
       try{worker.postMessage({serial,state,difficulty})}catch{disable()}
    }
    if(!due)return null
    if(worker){
       if(current.move)return current.move
       if(performance.now()-current.begin<1580)return null
       disable()
    }
    return response(state,difficulty,rng)
  }
  return request
}
