// Import only facial weights, keeping the web camera, motions and timing intact.
import {blender,root} from '../源码/packages.mjs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {existsSync,readFileSync,writeFileSync,renameSync,copyFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {moods} from '../源码/expressions.js'
const args=process.argv.slice(2),apply=args.includes('--apply'),verify=args.includes('--test')
assert.ok(!(apply&&verify))
const file=resolve(args.find(v=>!v.startsWith('--'))||resolve(root,'美术/狮虎初遇.blend'))
if(!file.toLowerCase().endsWith('.blend')||!existsSync(file))throw Error('请指定一个狮虎表演的 .blend 文件')
process.chdir(root)
execFileSync(blender,['-b','--factory-startup','--disable-autoexec','-t',String(process.env.BLENDER_THREADS||2),file,
 '--python-exit-code','1','-P','工具/表情回传.py','--',...(verify?['--test']:[])],{stdio:'inherit'})
const json=path=>JSON.parse(readFileSync(path,'utf8'))
const target='源码/遇见.json',candidate='检查/表情回传.json'
const old=json(target),next=json(candidate),summary=json('检查/回传摘要.json')
assert.equal(next.last,210);assert.equal(next.fps,30)
for(const name of ['Lion','Tiger']){
 assert.deepEqual(Object.keys(old[name]),Object.keys(next[name]))
 for(const key of Object.keys(next[name])){
    const data=next[name][key]
    assert.ok(data.length===210&&data.every(Number.isFinite))
    if(moods.includes(key))assert.ok(data.every(v=>v>=0&&v<=1))
    else assert.deepEqual(data,old[name][key])
 }
}
if(!apply)console.log('候选文件已写入',candidate,'保留游戏原数据')
else if(summary.different===0)console.log('表情数据一致，保留游戏原文件')
else{
 const dst='检查/表情备份'
 mkdirSync(dst,{recursive:true})
 const stamp=Date.now(),bak=dst+'/遇见-'+stamp+'.json',tmp='源码/.遇见-'+stamp+'.json'
 copyFileSync(target,bak)
 writeFileSync(tmp,JSON.stringify(next))
 renameSync(tmp,target)
 console.log('表情数据已更新，原文件备份在',bak)
 console.log('执行 npm run build:web 重建游戏。执行 npm run models:actions 重建独立动画和动作室。')
}
