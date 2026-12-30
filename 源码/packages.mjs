// A release runs entirely from its packed HTML. Only the developer tools below have dependencies.
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
export const root=fileURLToPath(new URL('../',import.meta.url))
export const modules=resolve(root,'node_modules')
export const fromModules=name=>createRequire(import.meta.url)(resolve(modules,name))
export const ffmpeg=process.env.FFMPEG_BIN||[resolve(modules,'.bin/ffmpeg'),resolve(modules,'@ffmpeg-installer',process.platform+'-'+process.arch,process.platform==='win32'?'ffmpeg.exe':'ffmpeg'),'/opt/homebrew/bin/ffmpeg','/usr/local/bin/ffmpeg'].find(existsSync)||'ffmpeg'
export const blender=process.env.BLENDER_BIN||['/Applications/Blender.app/Contents/MacOS/Blender','/opt/homebrew/bin/blender','/usr/bin/blender'].find(existsSync)||'blender'
for(let name of ['检查','预览'])mkdirSync(resolve(root,name),{recursive:true})
