// Keep the Blender topology, animations and all high-detail attributes. Create
// an additional lower-resolution triangle list only for the distant board.
import {MeshoptSimplifier as opt} from 'meshoptimizer'
import {gzipSync} from 'node:zlib'
await opt.ready
export function indicesForBoard(b,gltf){
 const start=28+b.readUInt32LE(12)
 function access(i){
    const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView]
    let size=a.type==='VEC3'?3:1
    const ctor=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array,5121:Uint8Array})[a.componentType]
    if(!ctor||v.byteStride&&v.byteStride!==size*ctor.BYTES_PER_ELEMENT)throw Error('Unexpected accessor layout')
    return new ctor(b.buffer,b.byteOffset+start+(v.byteOffset||0)+(a.byteOffset||0),a.count*size)
 }
 let blocks=[],head=[],size=0,faces=0,saved=0
 gltf.meshes.forEach((mesh,m)=>mesh.primitives.forEach((prim,p)=>{
    const idx=new Uint32Array(access(prim.indices)),pos=access(prim.attributes.POSITION)
    faces+=idx.length/3
    if(prim.targets?.length===12||idx.length<168||pos.length>65535*3)return
    const factor=prim.targets?.length?.513:/face|head|toe|ear|paw|tail|pad|finger|muzzle/i.test(mesh.name)?.453:.348
    const target=3*Math.max(48,Math.round(idx.length*factor/3))
    const [result,err]=opt.simplify(idx,pos,3,target,prim.targets?.length?.014:.022)
    if(result.length>=idx.length*.946||result.length<126)return
    if(!Number.isFinite(err)||result.some(i=>i>=pos.length/3))throw Error('Invalid board topology')
    saved+=(idx.length-result.length)/3
    head.push([m,p,size,result.length])
    size+=result.length
    blocks.push(Buffer.from(new Uint16Array(result).buffer))
 }))
 return {head,list:gzipSync(Buffer.concat(blocks),{level:8}).toString('base64'),faces,small:faces-saved}
}
