// Blender's File text field can contain the absolute studio path. Filter only
// this ancillary field. The image payload and all non-path chunks are untouched.
import {root} from '../源码/packages.mjs'
import {readFileSync,writeFileSync,readdirSync,renameSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
function read(buf){
 const parts=[]
 assert.equal(buf.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
 let start=8
 while(start<buf.length){
    const len=buf.readUInt32BE(start),end=start+len+12
    const type=buf.toString('ascii',start+4,start+8)
    assert.ok(end<=buf.length)
    const data=buf.subarray(start+8,end-4)
    const key=['tEXt','iTXt','zTXt'].includes(type)?data.toString('latin1',0,data.indexOf(0)):''
    parts.push({type,key,bytes:buf.subarray(start,end)})
    start=end
 }
 assert.equal(parts.at(-1).type,'IEND')
 return parts
}
export function exportFrame(src,dst){
 const raw=readFileSync(src),parts=read(raw)
 const kept=parts.filter(p=>p.key!=='File')
 const content=Buffer.concat([raw.subarray(0,8),...kept.map(p=>p.bytes)])
 const image=arr=>Buffer.concat(arr.filter(p=>p.type==='IDAT').map(p=>p.bytes))
 assert.ok(image(read(content)).equals(image(parts)))
 assert.ok(!content.includes('/Users/')&&!content.includes('/home/')&&!content.includes(':\\Users\\'))
 if(src!==dst||parts.length!==kept.length){
    writeFileSync(dst+'.tmp',content)
    renameSync(dst+'.tmp',dst)
 }
 return parts.length!==kept.length
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 let validated=0,filtered=0
 for(const name of readdirSync(resolve(root,'预览')).filter(f=>/^(?:动作室|初遇|八兽)-.+\.png$/.test(f))){
   const p=resolve(root,'预览',name)
   if(exportFrame(p,p))++filtered
   ++validated
 }
 console.log('Checked',validated,'lossless frame payloads, removed',filtered,'local path fields')
}
