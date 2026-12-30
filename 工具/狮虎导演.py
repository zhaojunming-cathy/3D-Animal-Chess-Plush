"""The dual performance is authored in Blender. Channel curves are sampled back out
for the real-time director. Values are relative to the neutral pivots, in radians."""
import random
from bisect import bisect_right
s.frame_end=210
for frame,label in [(1,'相遇'),(15,'笑眼挥爪'),(48,'听见了？'),(60,'狮子吸气'),(72,'笑容停住'),(79,'爪子忘了收'),(94,'一声小吼'),(103,'双耳垂下'),(111,'吓一跳'),(127,'落座'),(144,'不敢看'),(159,'发觉是玩笑'),(179,'相视而笑'),(210,'落幅')]:
    s.timeline_markers.new(label,frame=frame)
# hold the little paw high for half a second after the tiger stops smiling
faces=[
 [(1,'Base'),(10,'Curious'),(24,'Base'),(29,'Blink'),(32,'Base'),(41,'Base'),(49,'Proud'),(55,'Listen'),(66,'Puff'),(87,'Puff'),(92,'Blink'),(96,'Roar'),(109,'Roar'),(116,'Laugh'),(123,'Base'),(133,'Surprise'),(143,'Curious'),(157,'Upset'),(163,'Base'),(170,'Proud'),(184,'Joy'),(198,'Base'),(210,'Base')],
 [(1,'Drowsy'),(9,'Base'),(16,'Joy'),(57,'Joy'),(65,'Laugh'),(69,'Blink'),(73,'Listen'),(79,'Surprise'),(85,'Fear'),(96,'Fear'),(101,'Surprise'),(106,'Fear'),(122,'Fear'),(126,'Blink'),(130,'Upset'),(141,'Upset'),(147,'Listen'),(151,'Blink'),(155,'Curious'),(165,'Base'),(172,'Proud'),(184,'Joy'),(201,'Joy'),(210,'Drowsy')]
]
def line(*x):return list(zip(x[::2],x[1::2]))
channels=[dict(
 turn=line(1,-.12,18,.084,40,.24,51,.10,58,.24,79,.39,88,.33,95,.55,107,.53,118,.17,132,.37,149,.24,163,.17,184,-.05,210,-.12),
 tilt=line(1,.03,16,.10,37,-.15,48,-.21,62,-.04,83,-.096,95,-.129,113,-.054,130,.068,144,-.36,158,-.29,177,.025,193,-.15,210,.03),
 nod=line(1,.02,14,.12,29,-.09,44,.02,58,.16,72,-.18,88,-.23,94,.073,98,-.03,108,-.06,117,.14,130,-.02,144,.19,159,-.02,170,.075,184,-.08,210,.02),
 jump=line(1,0,12,.05,22,0,59,0,86,.04,89,0,96,.22,104,0,166,0,171,.26,177,0,183,.13,189,0,210,0),
 stretch=line(1,0,18,.034,32,-.028,44,.026,59,-.095,76,.076,83,.091,90,-.07,96,.097,105,.013,108,.034,119,-.058,126,.027,138,0,153,-.037,162,.024,166,-.071,171,.055,178,-.063,183,.05,190,-.03,210,0),
 wave=line(1,0,12,.17,21,.55,26,.24,31,.51,39,.0,59,.21,71,.09,84,.0,94,.3,103,.18,119,0,144,.47,151,.18,158,.27,167,.03,175,.47,188,.31,210,0),
 flap=line(1,.0,14,.21,23,.0,49,-.1,64,.1,86,-.135,96,.36,109,.26,118,-.08,128,.08,138,0,168,.24,176,-.09,194,.17,210,.0),
 reach=line(1,0,19,.2,42,.08,58,.0,76,-.06,88,0,93,.96,98,.81,105,.67,118,.04,130,0,141,.21,164,0,171,.52,182,.24,199,0),
 mane=line(1,0,15,.024,43,0,60,-.046,86,.044,91,-.022,97,.149,101,.06,106,.091,116,-.037,120,.01,146,0,155,-.031,177,.041,184,.02,210,0),
 tailwag=line(1,.0,18,.21,28,-.11,54,.24,72,-.27,89,.18,97,-.53,111,.13,119,.28,140,.02,158,-.31,179,.37,196,-.24,210,0)
 ),dict(
 turn=line(1,.095,14,.17,29,.022,45,.17,55,.064,62,.03,70,-.15,74,-.28,82,-.14,93,-.11,101,-.01,116,.12,128,-.11,141,.13,156,-.26,171,-.23,185,.16,210,.095),
 tilt=line(1,-.18,11,-.30,21,-.056,29,-.36,37,-.079,44,-.32,54,-.027,63,-.24,71,-.11,82,-.427,95,-.442,101,-.595,110,-.34,119,-.37,126,-.16,134,-.39,147,-.19,157,.049,168,-.23,184,-.33,192,-.098,210,-.18),
 nod=line(1,.06,12,.10,24,-.065,32,.04,41,-.03,53,.076,61,-.063,69,.095,75,-.05,87,.13,96,.127,102,-.194,114,.07,127,.24,137,.21,146,.16,156,-.033,164,.083,173,.01,186,-.04,210,.06),
 jump=line(1,0,20,.147,28,0,37,.087,47,.0,100,0,106,.60,111,.83,116,.76,127,0,133,.12,139,0,172,0,181,.36,190,.0,210,0),
 stretch=line(1,0,11,-.068,19,.051,27,-.058,36,.036,46,-.017,55,.022,64,-.015,73,.048,79,.076,86,-.006,96,.001,100,-.102,104,.122,112,.033,120,-.009,126,-.139,132,.059,138,-.05,148,-.027,169,.017,174,-.066,181,.071,190,-.063,197,.019,210,0),
 wave=line(1,-.42,9,-.21,16,.52,22,-.42,28,.73,34,-.48,40,.60,46,-.39,52,.64,58,-.36,65,.46,70,.18,74,.42,81,.414,95,.414,98,.411,103,.14,110,-.42,118,.17,128,-.12,136,0,163,0,173,.27,181,.63,188,-.41,196,.48,202,-.28,210,-.42),
 pawDrop=line(1,.52,14,0,65,0,94,0,99,.069,104,.37,110,.84,120,.79,126,1,132,.88,141,1,156,.98,166,.91,178,.03,189,0,204,.27,210,.52),
 flap=line(1,-.11,11,.2,18,-.05,29,.24,35,.06,44,.23,54,-.06,62,.2,68,-.21,75,.24,81,.04,91,0,101,-.18,113,.08,125,.2,132,-.22,146,.14,157,.21,166,-.09,175,.19,189,-.14,194,.09,210,-.11),
 droop=line(1,.14,13,0,60,0,69,.07,75,0,80,.15,86,.92,91,.81,97,.81,103,1,111,.87,119,.95,126,1,134,.83,141,.93,153,.56,160,.08,163,.17,171,0,201,0,210,.14),
 air=line(1,0,19,.15,29,0,37,.11,49,.0,99,0,106,1,116,.88,125,.13,128,0,176,.16,183,.36,193,.11,201,0),
 tailwag=line(1,-.03,12,-.26,21,.36,31,-.33,39,.39,51,-.22,62,.21,71,-.15,80,.12,95,.12,102,-.33,109,.22,123,-.43,132,.27,144,-.19,162,.18,177,-.23,194,.26,210,-.03)
 )]
def rot(x,y,z):return Quaternion((1,0,0),x)@Quaternion((0,0,1),y)@Quaternion((0,-1,0),z)
def controls(role,ix):
    tiger=ix==1;n=role['name'];by=role['lookup'];q=role['face'].data.shape_keys
    c=role['col']
    ctrl=bpy.data.objects.new(n+' · 调度',None);ctrl.empty_display_size=.01;c.objects.link(ctrl);ctrl.hide_render=True
    for f,label in faces[ix]:
        for key in list(q.key_blocks)[1:]:
            key.value=float(label==key.name);key.keyframe_insert(data_path='value',frame=f,group=key.name)
    q.animation_data.action.name=n+' · 眉眼与口型'
    for k,seq in channels[ix].items():
        for f,v in seq:
            ctrl[k]=float(v);ctrl.keyframe_insert(data_path='["'+k+'"]',frame=f,group='姿态 / '+k)
    ctrl.animation_data.action.name=n+' · 姿势节拍'
    for act in (q.animation_data.action,ctrl.animation_data.action):
        for fc in act.fcurves:
            for pt in fc.keyframe_points:
                pt.interpolation='BEZIER';pt.handle_left_type=pt.handle_right_type='AUTO_CLAMPED'
            fc.update()
    # Export the timing of Blender F-curves. The same motion also drives the editable pivots.
    data={}
    for key,fc in zip(list(q.key_blocks)[1:],q.animation_data.action.fcurves):
        data[key.name]=[round(max(0,min(1,fc.evaluate(i))),5) for i in range(1,211)]
    for fc in ctrl.animation_data.action.fcurves:
        k=fc.data_path[2:-2]
        data[k]=[round(fc.evaluate(i),5) for i in range(1,211)]
    pivot=bpy.data.objects.new(n+' · 起伏',None);c.objects.link(pivot);pivot.parent=role['root'];pivot.empty_display_size=.004
    for ob in list(role['root'].children):
        if ob!=by('Base') and ob!=pivot:ob.parent=pivot
    bases={}
    for ob in [pivot,*pivot.children_recursive]:
        if ob.type=='EMPTY':
            ob.rotation_mode='QUATERNION';bases[ob]=(ob.rotation_quaternion.copy(),ob.location.copy(),ob.scale.copy())
    def channel(ob,a,b,d,pos=(0,0,0),scale=(1,1,1)):
        q,l,size=bases[ob];ob.rotation_quaternion=q@rot(a,b,d);ob.location=l+Vector(pos)
        ob.scale=Vector([x*y for x,y in zip(size,scale)])
        ob.keyframe_insert('rotation_quaternion',frame=i,group='旋转')
        if pos!=(0,0,0) or ob==pivot or 'Ear' in ob.name:ob.keyframe_insert('location',frame=i,group='位移')
        if ob==pivot or 'Mane' in ob.name or 'Ear' in ob.name:ob.keyframe_insert('scale',frame=i,group='体积')
    for i in range(1,211,1):
        def value(k):return data[k][i-1] if k in data else 0
        wave,turn,tilt,nod,flap,jump,stretch,paw,air,droop,reach,mane,tail=[value(k) for k in ('wave','turn','tilt','nod','flap','jump','stretch','pawDrop','air','droop','reach','mane','tailwag')]
        sy=1+stretch
        channel(pivot,0,0,0,(0,0,(jump-.35*stretch)/40),(1/sy**.5,1/sy**.5,sy))
        channel(by('Head'),0,0,0)
        by('Head').rotation_quaternion=bases[by('Head')][0]@rot(0,turn,0)@rot(nod,0,tilt)
        by('Head').keyframe_insert('rotation_quaternion',frame=i,group='旋转')
        channel(by('Tail'),0,.21*air+.25*tail,tail)
        channel(by('Jade'),-.28*air,0,.14*wave+.068*sin(i*.24))
        if not tiger:channel(by('Mane'),0,0,.13*wave+.06*sin(i*.3),(0,0,0),(1+mane,)*3)
        for d,side in [(-1,'L'),(1,'R')]:
            channel(by('Ear'+side),-.81*droop,d*flap*.7,d*(.31*flap-.63*droop),(d*.00417*droop,-.0052*droop,-.0149*droop),(1+.094*droop,1-.14*droop,1-.34*droop))
            arm=by('Fore'+side);palm=by('Paw'+side)
            if tiger and d>0:
                channel(arm,.53*paw,-.17*air-.14*paw,.42*wave+.23*air-.958*paw)
                channel(palm,.27*paw,0,.35*wave-.19*paw)
            elif tiger:
                channel(arm,-.97*air,0,-.37*air)
                channel(palm,.36*air,0,0)
            else:
                ask=wave*(.72 if d>0 else .14)
                channel(arm,-ask-.75*reach,0,d*(.145*reach+.24*ask))
                channel(palm,.333*ask,0,0)
            channel(by('Hip'+side),-.37*air,0,d*.08*air)
    for ob in bases:
        if ob.animation_data:ob.animation_data.action.name='关节 · '+ob.name
    return data
motion={'fps':30,'last':210,'Lion':controls(L,0),'Tiger':controls(R,1)}
(root/'源码'/'遇见.json').write_text(json.dumps(motion,separators=(',',':')))
exec((here/'溪谷片场.py').read_text(),globals())
