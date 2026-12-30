import {load} from './loading.js'
import {createStage} from './action.js'
load().then(assets=>{
 const canvas=document.querySelector('canvas')
 const stage=createStage(canvas,assets)
 const w=innerWidth,h=innerHeight,port=w<h
 stage.size(w,h,port?{x:w*.007,y:h*.528-w*.477,w:w*.986,h:w*.957}:{x:w*.17,y:h*.104,w:w*.66,h:h*.771})
 const board=[-1,-2,-3,-4,-5,-6,-7,-8,1,2,3,4,5,6,7,8],mixed=[-2,-7,9,5,9,-1,4,-6,3,8,-5,9,1,6,7,2]
 const boards=[board,mixed,Array(16).fill(9),mixed,mixed,board,mixed]
 window.frameAt=(i,t)=>{
    stage.view.elevation=.92;stage.quality(i!==5);stage.theme(i===5?1:i===6?2:0);stage.shell(i===5?2:i===6?1:0)
    stage.view.yaw=i===6?.45:0
    const m=i===3?{actor:8,victim:-1,type:'upset',a:9,b:5}:i===4?{actor:-3,victim:0,a:2,b:2,type:'flip'}:null
    if(i>6)stage.gallery(i-6,t,0,2,t);else stage.render(boards[i],m,t,i===1?9:-1,1,true,t)
    console.log(JSON.stringify(stage.info()))
    return canvas.toDataURL().split(',')[1]
 }
}).catch(e=>{window.err=e.stack;console.error(e.stack)})
