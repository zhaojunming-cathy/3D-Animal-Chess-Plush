# Miniature set in the same sand-table as the game. The two lead carvings remain
# separate, editable rigs. Clouds, sparkles and three sound rings have their own tracks.
import random
scenery=folder('05 · 溪谷景深')
wood=bpy.data.materials.get('枫木')
if wood:
    nt=wood.node_tree;N=nt.nodes;wire=nt.links.new
    col=N.new('ShaderNodeTexCoord');col.location=(-960,230)
    scale=N.new('ShaderNodeVectorMath');scale.operation='MULTIPLY';scale.location=(-735,220)
    scale.inputs[1].default_value=(2.4,33.6,1.13)
    grain=N.new('ShaderNodeTexNoise');grain.location=(-542,150)
    grain.inputs['Scale'].default_value=4.5;grain.inputs['Detail'].default_value=3.34;grain.inputs['Distortion'].default_value=1.24
    ramp=N.new('ShaderNodeValToRGB');ramp.location=(-316,291)
    ramp.color_ramp.elements[0].color=(*linear('daa16a'),1)
    ramp.color_ramp.elements[1].color=(*linear('ffdaa7'),1)
    bump=N.new('ShaderNodeBump');bump.location=(-287,-143);bump.inputs['Strength'].default_value=.116;bump.inputs['Distance'].default_value=.008
    bs=next(o for o in N if o.type=='BSDF_PRINCIPLED')
    wire(col.outputs['Generated'],scale.inputs[0]);wire(scale.outputs[0],grain.inputs[0])
    wire(grain.outputs[0],ramp.inputs[0]);wire(ramp.outputs[0],bs.inputs['Base Color'])
    wire(grain.outputs[0],bump.inputs['Height']);wire(bump.outputs[0],bs.inputs['Normal'])
remove(bpy.data.objects['山岚']);remove(bpy.data.objects['棋河'])
with bpy.data.libraries.load(str(root/'美术'/'青岚溪谷.blend'),link=False) as (source,target):
    target.collections=[k for k in source.collections if k.startswith(('01 · 山岸','02 · 碧溪'))]
for col in target.collections:
    scenery.children.link(col)
world=bpy.data.objects['Qinglan'];world.scale*=40;world.location=(1.1,-2.6,-.82)
def glow(name,tint,power):
    m=shader(name,tint);bs=next(o for o in m.node_tree.nodes if o.type=='BSDF_PRINCIPLED')
    bs.inputs['Emission Color'].default_value=(*linear(tint),1.);bs.inputs['Emission Strength'].default_value=power
    return m
def painted(o):
    for mode in ('diffuse','glossy','transmission','volume_scatter','shadow'):setattr(o,'visible_'+mode,False)
    return o
skyMat=glow('浅青天','8dcfc9',.8)
dome=painted(block(scenery,'遥岚',(0,40,2),(200,.2,110),skyMat,0))
def ball(c,name,pos,scale,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=pos)
    ob=bpy.context.object;ob.name=name;ob.scale=scale;ob.data.materials.append(m)
    for p in ob.data.polygons:p.use_smooth=True
    arrange(ob,c)
    return ob
for j,(tint,y) in enumerate([('add4bd',37),('75ae99',31),('498979',26)]):
    m=glow('山色',tint,.61)
    for i in range(-4,5):
        height=11.7-2.3*j+sin(i*1.819+j*2.1)*2.84
        painted(ball(scenery,'竹屏',(i*6.7+2*j,y,-4.3),(6.6,2.43,height),m))
sun=painted(ball(scenery,'落日',(-7.7,31,5),(3.6,.48,3.6),glow('晚照','ffcf74',2.8)))
fx=folder('06 · 松花光点与金色声纹')
light=glow('萤金','ffbb58',3.28)
random.seed(266)
for i in range(34):
    x,y,z=random.uniform(-11,11),random.uniform(2.4,13),random.uniform(.41,6.5)
    r=random.uniform(.018,.063)
    spark=painted(ball(fx,'松花光点',(x,y,z),(r,r,r),light))
    for f in (1,70,140,210):
        spark.location=(x+sin(i*6.89+f*.023)*.54,y,z+cos(i*2.8+f*.025)*.36)
        spark.scale=(r*(.74+.25*sin(i*3.417+f*.13)),)*3
        spark.keyframe_insert('location',frame=f);spark.keyframe_insert('scale',frame=f)
for j in range(3):
    bpy.ops.mesh.primitive_torus_add(major_radius=1,minor_radius=.029,major_segments=72,minor_segments=10)
    ring=bpy.context.object;arrange(ring,fx);ring.data.materials.append(light);ring.name='金色声纹 · '+str(j+1)
    painted(ring);ring.rotation_euler=(.2,1.38,-.16)
    for f,k,r in ((92,0,.001),(93,.03,.23),(96,.22,.55),(100,.61,.81),(104,1,1.05),(106,1.16,1.16),(107,1.26,.001)):
        ring.location=(-1.29+k*2.37,-.94-.095*k,2.09+k*.23)
        ring.scale=(r,r,r)
        ring.keyframe_insert('location',frame=f+3*j);ring.keyframe_insert('scale',frame=f+3*j)
# One slow push; brief reaction close-up, a slight kick on release, then full frame.
cam=s.camera
cam.data.dof.use_dof=True;cam.data.dof.aperture_fstop=.26
cam.data.dof.aperture_blades=8
for f,x,z,dx,h,lens,dist in [
    (1,.1,4.14,.14,1.94,45,11.86),(29,.26,4.28,.31,2.06,46,11.84),(54,.15,4.31,.1,2.08,49,11.54),
    (68,-.31,4.08,-.14,2.19,51,11.73),(69,-.65,3.34,2.02,2.45,91,11.52),(80,-.49,3.38,2.11,2.57,96,11.35),(90,-.46,3.4,2.10,2.55,99,11.36),
    (91,.17,4.28,.15,2.16,49,11.6),(98,.06,4.2,.08,2.17,50,11.55),(102,-.06,4.32,.17,2.06,45,11.67),
    (114,-.13,4.62,.26,2.43,42.8,11.73),(130,.08,4.24,.1,2.06,45.6,11.91),(165,.13,4.16,.12,2.03,47,11.72),
    (187,.35,4.43,.08,2.08,45.9,11.63),(210,.1,4.14,.14,1.94,45,11.86)]:
    cam.location=(x,-12,z);cam.rotation_euler=(Vector((dx,0,h))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=lens*(.945 if lens<60 else 1);cam.data.dof.focus_distance=dist
    cam.keyframe_insert('location',frame=f);cam.keyframe_insert('rotation_euler',frame=f)
    cam.data.keyframe_insert('lens',frame=f);cam.data.dof.keyframe_insert('focus_distance',frame=f)
studio=camera(rig,(0,-12,4.38),(0,0,1.98),45.7,'表情校对 · 双人定机位')
studio.data.dof.use_dof=True;studio.data.dof.focus_distance=11.61;studio.data.dof.aperture_fstop=.19
s.render.filepath='//成片/初遇_';s.frame_set(83)
bpy.ops.object.select_all(action='DESELECT');R['face'].select_set(True);bpy.context.view_layer.objects.active=R['face']
R['face'].active_shape_key_index=7
# timeline after the main take holds both expression libraries
labels=['平静','开心','好奇','困倦','得意','蓄力','惊讶','害怕','委屈','大吼','眨眼','弯眼','侧听']
for i,k in enumerate(spec):
    f=240+i*24;s.timeline_markers.new('表情 / '+labels[i]+' · '+k,frame=f)
    for role in (L,R):
        for key in list(role['face'].data.shape_keys.key_blocks)[1:]:
            key.value=float(key.name==k)
            for t in (f,f+15):key.keyframe_insert(data_path='value',frame=t,group=key.name)
for screen in bpy.data.screens:
    for space in screen.areas:
        a=space.spaces.active
        if space.type=='VIEW_3D':
            a.overlay.show_overlays=False;a.region_3d.view_perspective='CAMERA'
            a.region_3d.view_camera_zoom=6.;a.clip_end=500
            a.shading.color_type='TEXTURE';a.shading.light='STUDIO';a.shading.show_cavity=True
        if space.type=='PROPERTIES' and screen.name=='Layout':a.context='DATA'
text=bpy.data.texts.new('阅读 · 镜头与关键帧')
text.write('竹影木灵 · 狮虎初遇\n\n1–210 帧，30 fps。按空格预演，F12 渲染当前画面。\n16 开心招手，65 听到动静，73 笑容收住，79 瞪眼，85 耳朵趴下，96 声纹，111 腾空，141 委屈，184 和好。\n调整 TigerExpression / LionExpression 的形态键。240 帧起每隔 24 帧有一组单独表情。\n运镜为「山间戏台」，如需并排对比，切换至「表情校对 · 双人定机位」。\n网页中的吃子结尾会根据对局结果转为乘叶离场。\n')
s.frame_set(84);bpy.ops.file.pack_all()
from 工程路径 import prepare_scene
prepare_scene()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'美术'/'狮虎初遇.blend'),compress=True)
if '--check' in args:
    for f in [86,100,61,9]:
        s.frame_set(f)
        render('检查/check%03d.png'%f,864,3)
if '--stills' in args:
    for f in [86,29,99,111,135,180]:
        s.frame_set(f)
        render('检查/cut%03d.png'%f,864,3)
