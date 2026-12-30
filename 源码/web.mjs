import {root} from './packages.mjs'
import {sourcePack,compile} from './bundle.mjs'
import {launch} from './browser.mjs'
import {mkdirSync,writeFileSync,readFileSync,readdirSync,unlinkSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const dir=resolve(root,'网页发行')
mkdirSync(dir,{recursive:true})
const write=(file,contents)=>writeFileSync(resolve(dir,file),contents)
const app=readFileSync(resolve(root,'竹影木灵-棋谷奇遇.html'),'utf8')
const sprite=readFileSync(resolve(root,'素材/棋谷图标.svg'),'utf8')
const manifest={
 id:'./',name:'竹影木灵 · 棋谷奇遇',short_name:'竹影木灵',lang:'zh-CN',
 description:'在山水木雕棋盘上敲蛋、孵化，带领八只小木灵对弈。可离线单机或同屏双人游玩。',
 categories:['games','entertainment'],start_url:'./',scope:'./',display:'standalone',orientation:'any',
 theme_color:'#184d40',background_color:'#e7f2e6',
 icons:[{src:'leaf-192.png',sizes:'192x192',type:'image/png'},
        {src:'leaf-512.png',sizes:'512x512',type:'image/png'},
        {src:'valley-mask.png',sizes:'512x512',type:'image/png',purpose:'maskable'}],
 shortcuts:[
   {name:'每日一局',url:'./?daily=1',description:'挑战每日残局'},
   {name:'小虎打招呼',url:'./?clip=1',description:'观看狮虎初遇'},
   {name:'八兽谱',url:'./?gallery=3',description:'摸摸木灵和试演对阵'}
 ]
}
const start=app.lastIndexOf('<script>'),end=app.lastIndexOf('</script>')
if(start<0||end<start||app.includes('valley-peer" content="1"'))throw Error('Unexpected document')
// Keep the single-file launcher intact. For static hosting, move each binary
// segment into one versioned stream. Model offsets, not base64, travel in JS.
const pieces=[]
let bytes=0
function part(s){
 const buffer=Buffer.from(s,'base64')
 const start=bytes
 pieces.push(buffer);bytes+=buffer.byteLength
 return [start,bytes]
}
const pack={
  ...sourcePack,
  lod:sourcePack.lod.map(entry=>({...entry,list:part(entry.list)})),
  chunks:sourcePack.chunks.map(s=>[s[0],part(s.slice(1))]),
  lights:part(sourcePack.lights),
  sounds:sourcePack.sounds.map(part)
}
const bin=Buffer.concat(pieces)
const digest=createHash('sha256').update(bin).digest('hex')
const asset='springs-'+digest.slice(0,16)+'.bin'
pack.external={file:asset,size:bytes,digest}
const program=await compile(pack,true)
const boot=readFileSync(resolve(root,'源码/网页开场.js'),'utf8')
const service=readFileSync(resolve(root,'源码/offline.js'),'utf8')
const version=createHash('sha256').update(app).update(program).update(boot).update(sprite).update(JSON.stringify(manifest)).update(service).update('startup-2').digest('hex').slice(0,15)
const fname='valley-'+version+'.js'
const html=(app.slice(0,start)+'<script src="./'+fname+'" defer id="code"></script>\n<script>'+boot.replaceAll('__VERSION__',version)+'</script>'+app.slice(end+9)).replace('</head>',`<link rel="manifest" href="./app.webmanifest">
<link rel="apple-touch-icon" href="./apple-touch-icon.png">
<meta name="description" content="竹影木灵。山间动物棋，敲开山芽蛋，在迷你溪谷与八只木灵一起对弈。">
</head>`)
write('index.html',html)
write('app.webmanifest',JSON.stringify(manifest,null,2))
for(const file of readdirSync(dir)){
 if(/^valley-[a-f\d]{15}\.js$/.test(file)&&file!==fname||/^springs-[a-f\d]{16}\.bin$/.test(file)&&file!==asset)unlinkSync(resolve(dir,file))
}
write(asset,bin)
write(fname,program)
write('offline.js',service.replaceAll('__VERSION__',version).replaceAll('__GAME__',fname).replaceAll('__MEDIA__',asset).replaceAll('__BYTES__',String(bytes)).replaceAll('__DIGEST__',digest))
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:512,height:512},deviceScaleFactor:1})
 await p.goto(pathToFileURL(resolve(root,'素材/棋谷图标.svg')).href)
 for(const [file,s,mask] of [['leaf-512.png',512,false],['valley-mask.png',512,true],['leaf-192.png',192,false],['apple-touch-icon.png',180,false]]){
    await p.setViewportSize({width:s,height:s})
    await p.evaluate(([s,mask])=>{
       const icon=document.documentElement
       icon.setAttribute('width',s);icon.setAttribute('height',s)
       icon.setAttribute('viewBox',mask?'-24 -24 560 560':'0 0 512 512')
       icon.style.backgroundColor='#256653'
    },[s,mask])
    await p.screenshot({path:resolve(dir,file),type:'png'})
 }
}finally{await b.close()}
console.log('Prepared',version,dir,Math.round(Buffer.byteLength(html)/1024),'KB before game code',Math.round(Buffer.byteLength(program)/1024),'KB JS',Math.round(bytes/1024),'KB binary')
