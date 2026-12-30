// Creates an opt-in test copy only. The shipped app, player storage, and LAN
// launcher stay separate. Invoking this without --serve never opens a listener.
import {readFileSync,copyFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,dirname,relative} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../',import.meta.url))
const dir=resolve(root,'检查','真机试跑')
const fname='竹影木灵-棋谷奇遇.html'
const from=name=>readFileSync(resolve(root,name),'utf8')
const clone=(path,set=new Set())=>{
  if(set.has(path))return
  set.add(path)
  mkdirSync(dirname(resolve(dir,path)),{recursive:true})
  copyFileSync(resolve(root,path),resolve(dir,path))
  if(!path.endsWith('.mjs'))return
  for(const entry of from(path).matchAll(/from\s*['"](\.\/[^'"]+\.mjs)['"]/g)){
     const next=relative(root,resolve(root,dirname(path),entry[1]))
     assert.ok(next.startsWith('源码'))
     clone(next,set)
  }
}
export function prepare(){
 const main=from(fname),start=main.lastIndexOf('<script>'),end=main.lastIndexOf('</script>')
 assert.ok(start>0&&end>start)
 const script=main.slice(start+8,end)
 assert.ok(!/window\.(localStorage|sessionStorage)\b/.test(script))
 const digest=createHash('sha256').update(main).digest('hex')
 const overlay=from('工具/试跑面板.html').replaceAll('__BUILD__',digest)
 // Block access to existing player state. The original compiler output is
 // kept byte-for-byte inside its own new function, with disposable storage.
 const call='(function(localStorage,sessionStorage){\n'+script+'\n})(probeMemory(),probeMemory())'
 const html=main.slice(0,start)+overlay+'\n<script>'+call+main.slice(end)
 mkdirSync(dir,{recursive:true})
 clone('源码/phone.mjs')
 clone('素材/pond.jpg')
 writeFileSync(resolve(dir,fname),html)
 return {dir,file:resolve(dir,fname),digest}
}
export async function serve(test=false){
 const report=prepare()
 const {openPhone}=await import(pathToFileURL(resolve(report.dir,'源码/phone.mjs')).href)
 const server=await openPhone({auto:!test,test})
 return {report,server}
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.includes('--serve')){
    const {server}=await serve()
    console.log('真机试跑 · 使用同一可信 Wi-Fi 扫码。测试结束后按 Control + C。')
    console.log('本机扫码管理页  '+server.localLink)
    console.log('测试地址  '+server.link)
    for(const signal of ['SIGINT','SIGTERM','SIGHUP'])process.once(signal,server.stopAll)
 }else console.log('已生成独立测试页  '+prepare().file)
}
