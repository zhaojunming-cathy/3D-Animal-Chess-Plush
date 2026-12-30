"""Blender 4.5 LTS. Build an editable 60 fps cast, from the shipping files."""
import bpy,math,json,os,sys
from pathlib import Path
from mathutils import Vector,Quaternion
from collections import defaultdict
root=Path(__file__).resolve().parents[1]
dst=root/'美术'
lab=root/'检查'
lab.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
D=bpy.data
sc=bpy.context.scene
sc.name='竹影木灵 · 八兽动作室'
sc.render.fps=60
sc.render.fps_base=1
sc.unit_settings.system='METRIC'
sc.unit_settings.length_unit='CENTIMETERS'
sc.sync_mode='FRAME_DROP'
manifest=json.loads((dst/'八兽动画'/'动作清单.json').read_text())
keys=list(manifest['roles'])
cn=dict(zip(keys,['一象','二狮','三虎','四豹','五狼','六狗','七猫','八鼠']))
tags=['COLOR_06','COLOR_03','COLOR_02','COLOR_01','COLOR_07','COLOR_05','COLOR_04','COLOR_08']
names=['呼吸张望','选中回应','摸头蹭手','挥爪招呼','耳朵轻颤','回头摇尾','山芽破壳','原地跳','向左一格','向右归位','开心庆祝','吃惊','打喷嚏','各显神通','碰个爪','追蝴蝶','吃子占格','招手与受惊']
order=[6,3,0,1,2,4,5,12,7,8,9,11,13,10,15,14,17,16]
begin,span={},{}
frame=1
for no,i in enumerate(order):
    begin[i]=frame
    span[i]=round(max(items[i]['duration'] for items in manifest['roles'].values())*60)
    sc.timeline_markers.new('%02d  %s'%(no+1,names[i]),frame=frame)
    frame+=span[i]+1
sc.frame_start=1
sc.frame_end=frame-1
sc.use_preview_range=False
def holder(label,tag='NONE'):
    c=D.collections.new(label)
    sc.collection.children.link(c)
    c.color_tag=tag
    return c
def link(c,n,geo=None):
    o=D.objects.new(n,geo);c.objects.link(o)
    if geo is None:
        o.empty_display_type='PLAIN_AXES';o.empty_display_size=.003
    return o
def key(owner,path,fr,val,index=-1):
    if index==-1:setattr(owner,path,val)
    else:getattr(owner,path)[index]=val
    owner.keyframe_insert(data_path=path,index=index,frame=fr)
def visibility(o,start,end):
    # On stage changes are held. Parenting preserves every original channel.
    for f,v in [(start-1,1.e-5),(start,1.),(end,1.),(end+1,1.e-5)]:key(o,'scale',f,(v,v,v))
    for c in o.animation_data.action.fcurves:
        for p in c.keyframe_points:p.interpolation='CONSTANT'
    o.animation_data.action.name=o.name+' · 出场'
def placeTracks(pool,mapping,role,actionset):
    ids=list(pool)+[o.data.shape_keys for o in pool if o.type=='MESH' and o.data.shape_keys]
    counts=defaultdict(int)
    aliases={}
    for o in ids:
        ad=o.animation_data
        if not ad:continue
        ad.action=None
        ad.use_nla=True
        for t in ad.nla_tracks:
            s=t.strips[0]
            name=t.name.split('.')[0]
            if name not in mapping:
                t.mute=True
                continue
            idx=mapping[name]
            t.mute=False;t.is_solo=False
            s.extrapolation='NOTHING'
            s.blend_type='REPLACE'
            s.use_auto_blend=False;s.blend_in=0.;s.blend_out=0.
            s.frame_start_ui=begin[idx]
            assert abs(s.frame_start-begin[idx])<.01,(t.name,s.frame_start)
            t.name='%02d %s'%(order.index(idx)+1,names[idx])
            s.name=role+' · '+name
            counts[name]+=1
            aliases[s.action]=role+' · '+name
    for act,label in aliases.items():act.name=label
    for act in actionset:
        if act not in aliases:act.use_fake_user=False
    assert all(n in counts for n in mapping),(role,dict(counts))
    return dict(counts)
def importPack(file,tag,collection,loc,active,interval=None):
    old=set(D.objects);oldActions=set(D.actions)
    bpy.ops.import_scene.gltf(filepath=str(file),import_shading='NORMALS')
    pool=[o for o in D.objects if o not in old]
    controls=[o for o in pool if o.parent is None]
    pivot=link(collection,tag+' · 整体')
    pivot.location=loc
    assert len(controls)==1,(tag,len(controls))
    table={}
    for o in pool:
        for c in list(o.users_collection):c.objects.unlink(o)
        collection.objects.link(o)
        short=o.name
        table[short]=o
        o.name=tag+' · '+short
        if o.type=='MESH':
            o.data.name=o.name
            if o.data.shape_keys:o.data.shape_keys.name=o.name
        elif o.type=='EMPTY':o.empty_display_size=.0019
    for o in controls:o.parent=pivot
    counts=placeTracks(pool,active,tag,set(D.actions)-oldActions)
    if interval:visibility(pivot,*interval)
    print('NLA',tag,len(pool),sum(counts.values()),len(counts),flush=True)
    return pivot,table,counts
def lin(hex):
    x=tuple(int(hex[j:j+2],16)/255 for j in (0,2,4))
    return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in x)+(1.,)
def paint(name,col,rough=.56,metal=.0,wood=False):
    m=D.materials.new(name)
    m.use_nodes=True;m.diffuse_color=lin(col)
    nt=m.node_tree
    p=nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=lin(col)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if wood:
        uv=nt.nodes.new('ShaderNodeTexCoord');uv.location=(-1030,210)
        mp=nt.nodes.new('ShaderNodeVectorMath');mp.operation='MULTIPLY';mp.location=(-805,173);mp.inputs[1].default_value=(3.5,1.14,.93)
        im=nt.nodes.new('ShaderNodeTexImage');im.image=D.images.get('basswood');im.location=(-565,188)
        tint=nt.nodes.new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY';tint.location=(-218,148)
        tint.inputs[0].default_value=.87;tint.inputs[1].default_value=lin(col)
        nt.links.new(uv.outputs['Generated'],mp.inputs[0]);nt.links.new(mp.outputs[0],im.inputs[0])
        nt.links.new(im.outputs[0],tint.inputs[2]);nt.links.new(tint.outputs[0],p.inputs['Base Color'])
    return m
def colourStand(node,m):
    for o in [node]+list(node.children_recursive):
        if o.type!='MESH':continue
        for s in o.material_slots:
            if s.material and not any(x in s.material.name for x in ('Brass','Gold')):s.material=m
def seat(role):
    idx=layout.index(role)
    return ((idx%4-1.5)*.108,.056 if idx<4 else -.056,.101 if idx<4 else 0)
layout=[r for pair in manifest['pairs'] for r in pair]
eggSet=holder('09 · 山芽蛋','COLOR_04')
flightSet=holder('10 · 追逐蝴蝶','COLOR_05')
woodSet=holder('11 · 木作陈列台','COLOR_03')
studio=holder('12 · 山谷与柔光','COLOR_06')
vermilion=paint('落日朱','BE5232',.37,.041)
jade=paint('青山绿','2E7875',.364,.044)
actors={};reports={};shells={};props=[]
for k,r in enumerate(keys):
    coll=holder('%02d · %s  %s'%(k+1,cn[r],r),tags[k])
    active={spec['name']:j for j,spec in enumerate(manifest['roles'][r])}
    pivot,table,counts=importPack(lab/'编排'/(r+'.glb'),cn[r],coll,seat(r),active)
    actors[r]=table;reports[r]=counts
    colourStand(table[r+'_piece'],vermilion if layout.index(r)%2==0 else jade)
    # Both motion clips carry local displacement. The rightward jump starts where the leftward jump ends.
    x=seat(r)[0]
    for f,value in [(1,x),(begin[9]-1,x),(begin[9],x-.108),(begin[9]+span[9],x-.108),(begin[9]+span[9]+1,x)]:
        key(pivot,'location',f,value,0)
    for fc in pivot.animation_data.action.fcurves:
        for p in fc.keyframe_points:p.interpolation='CONSTANT'
    pivot.animation_data.action.name=cn[r]+' · 双跳接续'
    sel='Hatch'
    s,parts,_=importPack(dst/'藏兽蛋/MountainBud.glb',cn[r]+'蛋',eggSet,seat(r),{sel:6},(1,begin[6]+93))
    shells[r]=parts
for i,pair in enumerate(manifest['pairs']):
    loc=seat(pair[0])
    action='Chase'
    props.append(importPack(dst/'搭档道具/Butterfly.glb','青蝶 %d'%(i+1),flightSet,(loc[0]+.054,*loc[1:]),{action:15},(begin[15],begin[15]+span[15]))[0])
# The imported glTFs share identical pre-baked basswood grain and normal images.
for im in list(D.images):
    if im.name.startswith(('basswood.','fibre-normal.')):
        target=D.images.get(im.name.split('.')[0])
        if target and im.packed_file and target.packed_file and im.packed_file.data==target.packed_file.data:
            im.user_remap(target);D.images.remove(im)
for c in list(D.collections):
    if c not in (woodSet,studio) and not c.objects and not c.children:D.collections.remove(c)
print('All roles ready',len(D.objects),len(D.images),flush=True)
# The soft bevel keeps a highlight on the edge even in a phone-sized image.
def slab(n,xyz,dims,r,mat):
    x,y,z=[a/2 for a in dims]
    geo=D.meshes.new(n)
    geo.from_pydata([(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)],[],
        [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    geo.update();obj=link(woodSet,n,geo);obj.location=xyz;geo.materials.append(mat)
    bevel=obj.modifiers.new(name='圆角',type='BEVEL');bevel.width=r;bevel.segments=5;bevel.harden_normals=True
    wn=obj.modifiers.new(name='平滑木面',type='WEIGHTED_NORMAL');wn.keep_sharp=True
    return obj
maple=paint('白枫木','FFD8A7',.544,wood=True)
oak=paint('胡桃木','985338',.447,wood=True)
moss=paint('苔色木漆','86A78B',.519,wood=True)
beech=paint('榉木','D8A06D',.439,wood=True)
for i in range(2):
    Y=.056 if i==0 else -.056
    Z=.101 if i==0 else 0
    for j,(z,t,r,inset,m) in enumerate([(0,.0091,.0035,0,maple),(-.0088,.004,.0013,.0014,oak),(-.0127,.00934,.0029,.002,moss),(-.02175,.0049,.00183,.0057,beech)]):
        slab(('上' if i==0 else '下')+'层 · '+m.name,(0,Y,Z+z-t/2),(.665-inset,.109-inset,t),r,m)
def lamp(name,pos,power,width,col,aim=(0.,0.,.093)):
    data=D.lights.new(name,'AREA');data.energy=power;data.color=col;data.shape='DISK';data.size=width
    ob=link(studio,name,data)
    ob.location=pos
    ob.rotation_euler=(Vector(aim)-ob.location).to_track_quat('-Z','Y').to_euler()
lamp('01 · 朝阳',(-.284,-.365,.502),3.394,.287,(1.,.918,.796))
lamp('02 · 溪面柔光',(.351,-.191,.39),1.242,.366,(.918,.936,1.))
lamp('03 · 暖边',(.11,.296,.433),3.765,.318,(1.,.816,.589))
lamp('04 · 眼神光',(-.045,-.363,.199),.438,.251,(1.,.9,.811))
sc.world=D.worlds.new('山谷 · 柔光')
sc.world.use_nodes=True
bg=sc.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.866,.942,.847,1)
bg.inputs[1].default_value=.33
cam=D.cameras.new('八兽全景');cam.type='ORTHO';cam.ortho_scale=.5125;cam.clip_start=.0003;cam.clip_end=4.
eye=link(studio,'山间棋谷 · 镜头',cam);sc.camera=eye
focus=Vector((0.,0.,.105))
sensor=Vector((0.,-1.,.238)).normalized()
eye.location=focus+.831*sensor
eye.rotation_euler=(-sensor).to_track_quat('-Z','Y').to_euler()
for f,v in [(1,0),(begin[8]+12,0),(begin[8]+48,-.108),(begin[9]+11,-.108),(begin[9]+48,0),(sc.frame_end,0)]:
    key(eye,'location',f,v,0)
eye.animation_data.action.name='镜头 · 跳跃跟随'
for f,v in [(1,.531),(begin[3],.514),(begin[8]-37,.514),(begin[8],.551),(begin[9]+64,.551),(begin[11],.561),(begin[13],.532),(begin[14]-36,.531),(begin[14]+53,.508),(begin[14]+158,.508),(begin[16],.563),(sc.frame_end,.521)]:
    key(cam,'ortho_scale',f,v)
cam.animation_data.action.name='全景留白'
plane=D.meshes.new('远景 · 画幅')
plane.from_pydata([(-.5,-.5,0),(.5,-.5,0),(.5,.5,0),(-.5,.5,0)],[],[(0,1,2,3)])
plane.update()
uv=plane.uv_layers.new(name='山谷');uv.data.foreach_set('uv',[0,0,1,0,1,1,0,1])
obj=link(studio,'山谷 · 远景',plane);obj.parent=eye;obj.location=(0,0,-1.344)
for c in ('diffuse','glossy','transmission','volume_scatter','shadow'):setattr(obj,'visible_'+c,False)
photo=D.images.load(str(root/'素材/garden.jpg'));photo.pack()
aspect=photo.size[0]/photo.size[1]
width=max(.578,aspect*.352)
obj.scale=(width,width/aspect,1)
m=D.materials.new('谷间薄雾')
m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
im=nt.nodes.new('ShaderNodeTexImage');im.image=photo;im.location=(-523,0)
em=nt.nodes.new('ShaderNodeEmission');em.inputs[1].default_value=1.246;em.location=(-182,0)
output=nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(im.outputs[0],em.inputs[0]);nt.links.new(em.outputs[0],output.inputs['Surface'])
plane.materials.append(m)
sc.render.engine='CYCLES';sc.cycles.samples=36;sc.cycles.use_denoising=True;sc.cycles.use_adaptive_sampling=True
sc.cycles.max_bounces=6;sc.cycles.diffuse_bounces=3;sc.cycles.glossy_bounces=3
sc.render.resolution_x=1800;sc.render.resolution_y=1080;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
sc.render.filepath='//渲染/八兽_'
sc.view_settings.view_transform='Khronos PBR Neutral';sc.view_settings.exposure=-.273
sc['八兽动作室']='60 fps · 在时间线上定位动作标记。选中部件后进入非线性动画编辑器，可以独立调整每段动作。'
sc['配对']='鼠和象、虎和狮、豹和狼、狗和猫。每对中心间距为 10.8 厘米。'
sc['片段表']=json.dumps({names[i]:begin[i] for i in order},ensure_ascii=False)
tips=D.texts.new('打开先读.txt')
tips.write('竹影木灵 · 八兽动作室\n\n空格播放，时间线包含 18 个动作标记。每秒 60 帧。\n')
for i in order:tips.write('%4d — %4d    %s\n'%(begin[i],begin[i]+span[i],names[i]))
tips.write("""
每只动物的集合可以独立隐藏。整体节点控制每枚棋子的位置。
挂接的 glTF 动作保留了部件旋转中心和形态键。可以在非线性动画编辑器里
选中一条动作，按 Tab 调整某个部件或表情的曲线。动画和木纹贴图都已打包。
09 是山芽蛋，10 是追逐的蝴蝶，11 是木台，12 是光照和远景。
山谷采用摄影机背板。网页中的星光、水花和音效由游戏实时生成。
""")
for screen in D.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            v=a.spaces.active;v.clip_start=.0004;v.clip_end=12
            v.overlay.show_overlays=False;v.show_gizmo=False
            v.region_3d.view_perspective='CAMERA';v.region_3d.view_camera_zoom=5
            v.region_3d.view_location=focus;v.region_3d.view_distance=.67
            v.shading.type='MATERIAL';v.shading.use_scene_world=True;v.shading.use_scene_lights=True
        elif a.type=='PROPERTIES':a.spaces.active.context='SCENE'
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=eye
sc.frame_set(begin[17]+71)
bpy.context.view_layer.update()
assert len(actors)==8 and len(shells)==8 and len(props)==4
assert all(len(m)==18 for m in reports.values())
for im in D.images:
    if im.source=='FILE' and not im.packed_file:im.pack()
assert all(i.packed_file for i in D.images if i.source=='FILE')
assert all(abs(actors[r][r+'_Mount'].matrix_world.translation.x-seat(r)[0])<.0002 for r in keys)
report={'rate':sc.render.fps,'frames':sc.frame_end,'begin':begin,'span':span,'roles':reports,'images':len(D.images),'objects':len(D.objects)}
(lab/'工程索引.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
print('Saving',sc.frame_current,len(D.actions),'actions',len(D.objects),'objects',flush=True)
sys.path.insert(0,str(Path(__file__).resolve().parent))
from 工程路径 import prepare_scene
prepare_scene()
bpy.ops.wm.save_as_mainfile(filepath=str(dst/'八兽动作室.blend'),compress=True)
