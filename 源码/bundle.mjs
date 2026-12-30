import {indicesForBoard} from './lod.mjs'
import {cuts} from './score.mjs'
import {modules,fromModules} from './packages.mjs'
const {build}=fromModules('esbuild')
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
const folder=dirname(fileURLToPath(import.meta.url))
process.chdir(folder)

const sample=process.argv.includes('--sample')
const preview=sample||process.argv.includes('--probe')||process.argv.includes('--lineup'),film=process.argv.includes('--film')
const gestures=['sneeze','inhale','shimmer','wave','clap','whoa','wind','pop','stars','jade','sniff','crack','leap','landL','landT','roar','wing','drop']
const parts=[],pack={lod:[],lights:read('../素材/lights.bin').toString('base64'),models:[],sounds:preview?[]:Array.from({length:24},(_,i)=>read('../素材/effect-'+i+'.mp3').toString('base64')),garden:preview?read('../素材/garden.jpg').toString('base64'):null}
if(!preview)for(const id of gestures)pack.sounds.push(read('../素材/触碰/'+id+'.wav').toString('base64'))
if(!preview)for(const [id] of cuts)pack.sounds.push(read('../声音/音效/'+id+'.mp3').toString('base64'))
function part(buf){
 let k=parts.findIndex(t=>t.equals(buf))
 if(k<0){k=parts.length;parts.push(buf)}
 return k
}
for(let s of ['elephant','lion','tiger','leopard','wolf','dog','cat','mouse']){
 const b=read('../美术/会动的八兽/'+s+'.glb'),k=b.readUint32LE(12),gl=JSON.parse(b.subarray(20,20+k))
 pack.lod.push(indicesForBoard(b,gl))
 const list=[];let left=0
 const chunks=gl.images.map(i=>gl.bufferViews[i.bufferView]).sort((a,b)=>a.byteOffset-b.byteOffset)
 for(let v of chunks){
   const j=k+28+(v.byteOffset||0)
   list.push(part(b.subarray(left,j)),part(b.subarray(j,j+v.byteLength)));left=j+v.byteLength
 }
 list.push(part(b.subarray(left)));pack.models.push(list)
}
pack.chunks=parts.map(b=>{
 let z=gzipSync(b,{level:7})
 return z.length<b.length*.9?'g'+z.toString('base64'):'r'+b.toString('base64')
})
if(!preview&&!film){
  const ai=await build({absWorkingDir:folder,entryPoints:['think.mjs'],nodePaths:[modules],bundle:true,minify:true,format:'iife',target:['es2020'],write:false})
  pack.think=ai.outputFiles[0].text
}
export const sourcePack=pack
export async function compile(assets,web=false){
const js=await build({absWorkingDir:folder,entryPoints:[sample?'sample.js':process.argv.includes('--lineup')?'lineup.js':preview?'probe.js':'main.js'],define:{__FILM__:String(film),__WEB__:String(web)},nodePaths:[modules],bundle:true,minify:true,format:'iife',target:['es2020'],write:false})
return js.outputFiles[0].text.replace('__assetpack__',()=>JSON.stringify(assets))
}
const program=await compile(pack)
let html=preview?'<meta name="viewport" content="width=device-width"><body style="margin:0;background:#115444"><canvas id="game" style="width:100%;display:block"></canvas><script>/*bundle*/</script></body>':read('stage.html','utf8').replace('/*style*/',()=>read('game.css','utf8')+'\n'+read('valley.css','utf8')+'\n'+read('village.css','utf8'))
html=html.replace('/*bundle*/',()=>program).replace('</head>',()=>'<!--\n'+read(modules+'/three/LICENSE','utf-8')+'\n'+read(modules+'/fflate/LICENSE','utf-8')+'-->\n</head>')
html=html.replaceAll(/@@(garden|players)@@/g,(_,key)=>'data:image/jpeg;base64,'+read('../素材/'+key+'.jpg').toString('base64'))
if(!preview)html=html.replaceAll('@@cast@@',()=> 'data:image/png;base64,'+read('../素材/portraits.png').toString('base64'))
write(preview?'../检查/probe.html':film?'../检查/film.html':'../竹影木灵-棋谷奇遇.html',html)
console.log('HTML',Math.round(Buffer.byteLength(html)/1024),'KB')
