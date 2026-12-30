"""An editable select sheet using exactly the shipped GLBs. Rebuild after 八兽工坊.py."""
import sys,os,math,bpy
from pathlib import Path
here=Path(__file__).resolve().parent;sys.path.insert(0,str(here))
from 表演工坊 import root,s,folder,camera,block,shader,lamp,render,arrange,Vector,Euler,Quaternion
from 面部雕刻 import spec
path=root/'美术'/'会动的八兽'
s.name='竹影木灵 · 八兽表情工坊'
roster=['Elephant','Lion','Tiger','Leopard','Wolf','Dog','Cat','Mouse']
labels=['一象','二狮','三虎','四豹','五狼','六狗','七猫','八鼠']
moods=['平静','开心','好奇','困倦','得意','蓄力','惊讶','害怕','委屈','小吼','眨眼','偷笑','侧听']
extra=dict(Surprise='LipRound',Curious='LipRound',Drowsy='LipRound',Puff='LipSmall',Listen='LipSmall',Fear='LipFrown',Upset='LipFrown',Joy='LipWide',Proud='LipWide',Roar='LipWide')
s.frame_end=24*len(spec);s.render.fps=24;s.render.resolution_x=1800;s.render.resolution_y=1000
stage=folder('00 · 木台与灯光');warm=shader('鸡翅木','ac613b');top=shader('榉木','fbcb95');moss=shader('青碧','419777',.37)
block(stage,'竹屏',(0,5,4),(90,.34,24),shader('薄荷绿','9ac7ab'),.05)
for row in range(2):
    block(stage,'木台',(0,1.85-4.44*row,3.79-4.04*row),(20.34,4.4,.36),warm)
    block(stage,'台沿',(0,1.85-4.44*row,3.984-4.04*row),(20.25,4.38,.13),top,.056)
    block(stage,'嵌翠',(0,1.85-4.44*row,3.67-4.04*row),(20.36,4.437,.085),moss,.038)
lamp(stage,'日光',(-9,-9,13),(0,0,4),2900,10,'fff0df')
lamp(stage,'轮廓',(4,3.9,12),(0,0,4),2700,6,'ffe4b0')
lamp(stage,'反光',(8,-8,7),(0,0,4),1630,7,'ecf3ff')
lamp(stage,'正面柔光',(1,-11,3),(0,0,4),680,5.5,'ffe2cc')
s.camera=camera(stage,(0,-31,7.19),(0,0,4.02),44,'八兽合影')
s.camera.data.type='ORTHO';s.camera.data.ortho_scale=17.9
for j,label in enumerate(moods):
    s.timeline_markers.new('%02d · '%j+label,frame=1+24*j)
for index,n in enumerate(roster):
    old=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path/(n.lower()+'.glb')),import_shading='NORMALS')
    obs=[o for o in s.objects if o not in old]
    c=folder(labels[index]+' · '+n)
    c.color_tag='COLOR_0'+str(index+1)
    animal=next(o for o in obs if not o.parent)
    for o in obs:
        arrange(o,c)
        if o.type=='EMPTY':o.empty_display_size=.003 if n in ('Lion','Tiger') else .06
    animal.location=((index%4-1.5)*4.22,1.873-4.44*(index//4),4.049-4.04*(index//4))
    animal.rotation_mode='XYZ';animal.rotation_euler.z=(1.5-index%4)*.041
    tiger=n=='Tiger'
    face=next(o for o in obs if o.name.startswith(n+'Expression'))
    for j,key in enumerate(spec):
        for ob in obs:
            if ob.type!='MESH' or not ob.data.shape_keys:continue
            for blockKey in list(ob.data.shape_keys.key_blocks)[1:]:
                if blockKey.name not in spec and not blockKey.name.startswith('Lip'):continue
                blockKey.value=float(blockKey.name in {key,extra.get(key)})
                for f in (1+24*j,17+24*j):
                    blockKey.keyframe_insert('value',frame=f,group=blockKey.name)
                ob.data.shape_keys.animation_data.action.name=labels[index]+' · '+ob.name
    for ob in obs:
        if ob.type!='EMPTY':continue
        leaf=ob.name.replace('.','')
        if leaf not in [n+'EarL',n+'EarR',n+'Head',n+'Tail',n+'Mane','ElephantTrunk']:continue
        ob.rotation_mode='QUATERNION';q=ob.rotation_quaternion.copy();l=ob.location.copy();scale=ob.scale.copy()
        for j,key in enumerate(spec):
            sad={'Fear':1,'Upset':.78,'Drowsy':.33,'Listen':.19}.get(key,0)
            bounce={'Joy':.66,'Surprise':1,'Curious':.24,'Roar':.79,'Proud':.62}.get(key,0)
            d=1 if leaf.endswith('R') else -1
            ob.location=l;ob.scale=scale
            if leaf==n+'Head':
                ob.rotation_quaternion=q@Euler((.14*sad-.068*bounce,-.093*bounce+.18*sad,.1 if key=='Curious' else 0)).to_quaternion()
            elif 'Ear' in leaf:
                if tiger:
                    ob.location=l+Vector((d*.00417*sad,-.0052*sad,-.0149*sad))
                    ob.scale=(1+.094*sad,1-.14*sad,1-.34*sad)
                    ob.rotation_quaternion=q@Euler((-.81*sad,.63*sad*d,0)).to_quaternion()
                else:ob.rotation_quaternion=q@Euler((-.19*sad,d*(.32*sad-.12*bounce),d*.156*bounce)).to_quaternion()
            elif 'Mane' in leaf:ob.scale=scale*(1+.077*bounce-.021*sad)
            else:ob.rotation_quaternion=q@Euler((-.13*bounce,.22*sad-.33*bounce,.04*bounce)).to_quaternion()
            for frame in (1+24*j,17+24*j):
                for prop in ('rotation_quaternion','scale','location'):ob.keyframe_insert(prop,frame=frame)
    if tiger:hero=face
s.frame_set(32)
bpy.ops.object.select_all(action='DESELECT');hero.select_set(True);bpy.context.view_layer.objects.active=hero
hero.active_shape_key_index=1
for screen in bpy.data.screens:
    for area in screen.areas:
        space=area.spaces.active
        if area.type=='VIEW_3D':
            space.overlay.show_overlays=False;space.region_3d.view_perspective='CAMERA';space.region_3d.view_camera_zoom=8.
            space.shading.color_type='TEXTURE';space.shading.light='STUDIO';space.shading.show_cavity=True
        if area.type=='PROPERTIES' and screen.name=='Layout':space.context='DATA'
bpy.data.texts.new('说明 · 材质与动作').write('本文件由游戏实际使用的八个 glTF 模型导入。每隔 24 帧切换一组表情，播放头在第 25 帧为开心，第 169 帧为害怕。选择任意 Expression 网格可编辑眼眉、口型等形态键。角色根节点内保留独立四肢、尾巴及挂饰关节。')
s.render.filepath='//渲染/八兽_'
bpy.ops.file.pack_all()
from 工程路径 import prepare_scene
prepare_scene()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'美术'/'八兽表情工坊.blend'),compress=True)
if '--no-stills' not in sys.argv:
    for f,key in [(30,'开心'),(173,'害怕'),(57,'好奇')]:
        s.frame_set(f);render('预览/八兽-'+key+'.png',1280,4)
