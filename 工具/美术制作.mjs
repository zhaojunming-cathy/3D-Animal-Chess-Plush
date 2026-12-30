// Native asset build and read-only validation. Blender and FFmpeg are separate tools.
import {blender,root} from '../源码/packages.mjs'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,readdirSync,writeFileSync,mkdirSync,renameSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import validator from 'gltf-validator'
process.chdir(root)
const task=process.argv[2]||'--check'
const threads=String(Math.max(1,Math.min(64,Number.parseInt(process.env.BLENDER_THREADS,10)||4)))
const run=(bin,args)=>execFileSync(bin,args,{cwd:root,stdio:'inherit',env:{...process.env,PYTHONUTF8:'1'}})
const model=(script,blend,args=[])=>run(blender,['-b','--factory-startup','-t',threads,...(blend?['美术/'+blend+'.blend']:[]),'--python-exit-code','1','-P','工具/'+script+'.py',...(args.length?['--',...args]:[])])
const node=(script,...args)=>run(process.execPath,['工具/'+script+'.mjs',...args])

async function check(){
 const checkGLB={}
 const manifest=JSON.parse(readFileSync('美术/八兽动画/动作清单.json','utf8'))
 const roles=Object.keys(manifest.roles)
 assert.equal(roles.length,8)
 for(const dir of ['会动的八兽','八兽动画','藏兽蛋','搭档道具']){
    for(const name of readdirSync('美术/'+dir).filter(s=>s.endsWith('.glb')).sort()){
       const path='美术/'+dir+'/'+name,bytes=readFileSync(path)
       const result=await validator.validateBytes(bytes,{uri:name,maxIssues:100})
       const {numErrors,numWarnings,messages}=result.issues
       const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)))
       const clips=json.animations?.map(a=>a.name)||[]
       const record=checkGLB[path]={errors:numErrors,warnings:numWarnings,clips,meshes:json.meshes.length}
       console.log('GLB',path,numErrors,'errors',numWarnings,'warnings',clips.length,'animations')
       assert.equal(numErrors,0,JSON.stringify(messages.slice(0,4)))
       if(numWarnings)record.details=messages.filter(m=>m.severity<=1)
       assert.ok(!(json.images||[]).some(o=>o.uri&&!o.uri.startsWith('data:')))
       assert.ok(!json.buffers.some(o=>o.uri&&!o.uri.startsWith('data:')))
       if(dir==='八兽动画'||dir==='会动的八兽'){
           const role=roles.find(k=>k.toLowerCase()===name.slice(0,-4).toLowerCase())
           assert.ok(role)
           assert.equal(numWarnings,0)
           assert.ok(json.meshes.some(m=>m.extras?.targetNames?.length===12&&m.extras.targetNames.includes('Joy')&&m.extras.targetNames.includes('Fear')))
           if(dir==='八兽动画'){
              assert.equal(clips.length,18)
              assert.deepEqual(clips,manifest.roles[role].map(entry=>entry.name))
           }
       }
    }
 }
 assert.equal(Object.keys(checkGLB).length,20)
 writeFileSync('检查/全部模型检查.json',JSON.stringify(checkGLB,null,2))
 model('开包检查')
 node('抽样姿态')
 model('核验动作','八兽动作室')
}
if(task==='--rebuild'){
 mkdirSync('美术',{recursive:true})
 model('表演工坊')
 model('八兽工坊')
 const omitStills=process.argv.includes('--no-stills')
 model('木灵群像',null,omitStills?['--no-stills']:[])
 if(!omitStills)node('原帧归档')
}
if(task==='--rebuild'||task==='--actions'){
 node('导出动作')
 node('编排')
 model('八兽动作')
}
if(['--check','--actions','--rebuild'].includes(task))await check()
else if(task==='--render'){
 const dir=resolve('检查/小虎实渲')
 const file=dir+'/.scene-sha256'
 const hash=createHash('sha256')
 for(const path of ['美术/狮虎初遇.blend','工具/渲染初遇.py'])hash.update(readFileSync(path))
 const digest=hash.digest('hex')
 if(existsSync(dir)&&(!existsSync(file)||readFileSync(file,'utf8')!==digest)){
   // Keep previous frames if the director or source scene changed.
   renameSync(dir,dir+'-'+Date.now())
 }
 mkdirSync(dir,{recursive:true})
 writeFileSync(file,digest)
 model('渲染初遇','狮虎初遇')
 node('影片声音')
}else if(task==='--stills'){
 model('动作剧照','八兽动作室')
 node('原帧归档')
}
else throw Error('请选择 --check、--actions、--rebuild、--stills 或 --render。')
