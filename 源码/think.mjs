// This worker sees exactly the same public state as a human player.
// In particular it never receives a reserve, a level solution or a profile.
import {response} from './rival.mjs'
self.onmessage=({data:{serial,state,difficulty}})=>{
  try{self.postMessage({serial,move:response(state,difficulty)})}
  catch{self.postMessage({serial,move:null})}
}
