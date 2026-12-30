// Small standalone companion to the editable scenes. All points are sampled
// from the game’s real animation, all stills are original 1280 × 720 renders.
import {root} from '../源码/packages.mjs'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {exportFrame} from './原帧归档.mjs'
import assert from 'node:assert/strict'
process.chdir(root)
const shots=[
 [37,'招手','笑眼挥爪','小虎先歪头笑，再把肉垫翻向镜头。左边的小狮子已经悄悄看了过来。'],
 [65,'吸气','悄悄吸气','小狮子抿起嘴、鼓起脸，准备吼一声。小虎还在偷笑，爪子没有放下。'],
 [73,'侧听','笑容停住','一眨眼，笑意收住。小虎侧耳去听，前爪还停在打招呼的位置。'],
 [80,'受惊','忘了收爪','镜头推近。小虎的眼睛忽然睁圆，嘴巴变成了小小的圆形，掌心还朝着你。'],
 [96,'狮吼','一声小吼','镜头拉回双人位置。小狮子吼出一圈声纹，小虎压下耳朵，额角冒出一滴汗。'],
 [113,'跃起','吓了一跳','小虎这才把前爪收回来。身体离开底座，后脚和尾巴跟着弹起。'],
 [141,'委屈','有点委屈','落回底座后，小虎低下耳朵，嘴角往下撇。小狮子歪头打量自己的朋友。'],
 [184,'和好','相视而笑','小虎又抬起了爪子。两只一起笑起来，刚才紧绷的身体也放松了。']
]
const motion=JSON.parse(readFileSync('源码/遇见.json','utf8'))
for(let [frame,name] of shots){
 const original='检查/小虎实渲/shot_'+String(frame).padStart(4,'0')+'.png',dst='预览/初遇-'+name+'.png'
 if(existsSync(original))exportFrame(original,dst)
 if(!process.argv.includes('--draft'))assert.ok(existsSync(dst),'Missing still '+dst)
}
assert.ok(motion.last===210&&motion.fps===30)
const body=readFileSync('工具/表演台模板.html','utf8')
 .replace('__KEYFRAMES__',()=>JSON.stringify(shots))
 .replace('__ANIMATION__',()=>JSON.stringify(motion))
 .replace('__LOGO__',()=>readFileSync('素材/棋谷图标.svg').toString('base64'))
 .replace('__PORTRAITS__',()=>readFileSync('素材/portraits.png').toString('base64'))
writeFileSync('美术/狮虎表演台.html',body)
console.log('OK',shots.length,'beats',motion.last,'frames',Buffer.byteLength(body),'bytes')
