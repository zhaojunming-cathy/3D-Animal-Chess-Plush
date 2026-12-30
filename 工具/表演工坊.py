# Blender 4.5+.   blender -b --factory-startup -t 4 --python-exit-code 1 -P 工具/表演工坊.py
import os,sys,bpy,bmesh,math,json
from mathutils import Vector,Euler,Quaternion,Matrix
from pathlib import Path
from math import sin,cos,pi
here=Path(__file__).resolve().parent;sys.path.insert(0,str(here))
root=here.parent
from 面部雕刻 import face_mask,restore_carving,export_mask,spec,linear
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.name='竹影木灵 · 狮虎初遇';s.render.engine='CYCLES'
s.cycles.samples=10;s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=2;s.cycles.use_denoising=True
s.render.resolution_x=1600;s.render.resolution_y=900;s.render.resolution_percentage=100
s.render.fps=30;s.frame_start=1;s.frame_end=210;s.render.image_settings.file_format='PNG'
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=bpy.data.worlds.new('溪谷 · 天光');s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.68,.81,1,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=.47
bpy.context.preferences.filepaths.save_version=0
def folder(name):
    c=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c
def arrange(ob,col):
    for o in list(ob.users_collection):o.objects.unlink(ob)
    col.objects.link(ob)
def remove(ob):
    for c in list(ob.children):remove(c)
    bpy.data.objects.remove(ob,do_unlink=True)
def shader(name,tint,rough=.5,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=next(o for o in m.node_tree.nodes if o.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*linear(tint),1)
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    m.diffuse_color=(*linear(tint),1)
    return m
def plate_pen(n):
    return shader(n+' · 棋座','cf4b39' if n=='Lion' else '0b917c',.38)
def cast(n):
    tiger=n=='Tiger';c=folder('02 · 青虎 · 糯糯' if tiger else '01 · 红狮 · 栗栗')
    bpy.ops.import_scene.gltf(filepath=str(root/'素材'/(n.lower()+'.glb')),import_shading='NORMALS')
    main=bpy.data.objects[n];by=lambda k:bpy.data.objects[n+k]
    head=by('Head')
    for part in ['EyeL','EyeR','Smile']:remove(by(part))
    if tiger:
        f=next(x for x in by('Muzzle').children if x.type=='MESH')
        bm=bmesh.new();bm.from_mesh(f.data)
        erase=[p for p in bm.faces if f.data.materials[p.material_index].name.startswith('Ink')]
        bmesh.ops.delete(bm,geom=erase,context='FACES')
        bm.to_mesh(f.data);bm.free();f.data.update()
    p=plate_pen(n)
    for o in by('Base').children_recursive:
        if o.type=='MESH':
            for i,mat in enumerate(o.data.materials):
                if not mat.name.startswith('Brass'):o.data.materials[i]=p
    bpy.context.view_layer.update()
    base=next(o for o in head.children if 'painted maple' in o.name)
    restore_carving(head,base)
    face=face_mask(n,head,base)
    if tiger:export_mask(face,root/'素材'/'灵眸.glb')
    face.parent=head
    for o in [main,*main.children_recursive]:
        arrange(o,c)
        if o.type=='EMPTY':
            o.empty_display_type='PLAIN_AXES';o.empty_display_size=.002;o.show_in_front=False
    main.location.x=(1 if tiger else -1)*2.02
    main.rotation_mode='XYZ';main.rotation_euler.z=-.18 if tiger else .23
    print('cast',n,len(face.data.vertices),len(face.data.shape_keys.key_blocks))
    return dict(name=n,root=main,face=face,head=head,lookup=by,col=c)
def setface(role,k):
    for key in list(role['face'].data.shape_keys.key_blocks)[1:]:key.value=float(key.name==k)
def lamp(c,name,pos,where,power,size,tint):
    l=bpy.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=size;l.color=linear(tint)
    ob=bpy.data.objects.new(name,l);c.objects.link(ob);ob.location=pos
    ob.rotation_euler=(Vector(where)-ob.location).to_track_quat('-Z','Y').to_euler();return ob
def camera(c,pos=(0,-14,4.9),where=(0,0,2.0),lens=42,name='山间戏台'):
    d=bpy.data.cameras.new(name);ob=bpy.data.objects.new(name,d);c.objects.link(ob)
    ob.location=pos;ob.rotation_euler=(Vector(where)-ob.location).to_track_quat('-Z','Y').to_euler()
    d.lens=lens;d.clip_start=.05;d.clip_end=400
    return ob
def block(c,name,loc,size,mat,r=.10):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    ob=bpy.context.object;ob.name=name;ob.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    ob.data.materials.append(mat);arrange(ob,c)
    if r>0:
        mod=ob.modifiers.new('柔边','BEVEL');mod.width=r;mod.segments=4
        ob.modifiers.new('阔面','WEIGHTED_NORMAL')
    return ob
def stage():
    c=folder('03 · 棋台与远山')
    grain=shader('枫木','f6c28c');ink=shader('晚竹','467769')
    block(c,'山岚',(0,14,3),(99,.25,55),ink)
    for i in range(-2,2):
        for j in range(3):
            block(c,'格 %i / %i'%(i+3,j+1),((i+.5)*4.04,j*4.04,-.144),(4.015,4.015,.29),grain,.092)
    block(c,'棋盘',(0,4.04,-.56),(16.6,12.6,.76),shader('胡桃木','8f4a2e'),.18)
    block(c,'棋河',(0,8,-1.84),(80,80,.16),shader('青碧','448e88'),.03)
    c=folder('04 · 摄影与布光')
    lamp(c,'日光',(-4.8,-5.8,8.5),(0,0,1.68),1300,5.1,'fff0da')
    lamp(c,'溪面反光',(4,-5,5),(0,0,1.85),620,5.5,'e9f5ff')
    lamp(c,'暖色轮廓',(-1,4.5,6.5),(0,0,2.35),1700,4.2,'ffdfa0')
    lamp(c,'柔光',(0,-7.5,1.25),(0,0,2.3),190,4.2,'ffe5d4')
    s.camera=camera(c,(0,-12,4.4),(0,0,1.97),46)
    return c
def render(path,w=880,samples=3):
    s.render.resolution_x=w;s.render.resolution_y=int(w*9/16)
    s.cycles.samples=samples
    s.render.filepath=str(root/path)
    bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    L=cast('Lion');R=cast('Tiger');rig=stage()
    if '--test' in args:
        for i,(a,b) in enumerate([('Base','Joy'),('Puff','Fear'),('Roar','Surprise')]):
            setface(L,a);setface(R,b)
            render('检查/duo%d.png'%i)
    else:
        exec((here/'狮虎导演.py').read_text(),globals())
