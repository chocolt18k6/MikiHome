"""Miki motion I/O for Blender 5.3. This module never executes input text.

Public calls: describe(rig,face), decode(rig,packet), load_motion(path).
Grip, ankle rotation, head and facial channels remain independent of the solver.
The transport below is JSON. No camera, IMU, network or tracking SDK is used.
"""
import bpy, math, json, sys
from pathlib import Path
from mathutils import Vector,Quaternion,Matrix
I=Matrix.Identity(3)
# glTF X left on the character, +Y up, +Z forward -> Blender.
B=Matrix(((1,0,0),(0,0,-1),(0,1,0)))
FACE=('Smile','A','I','U','E','O','Blink','JoyBlink','Wink.L','Wink.R','Alert','Pout','Gasp')
DIGITS=('Thumb','Index','Middle','Ring','Little')
HUMAN={'Root':'root','Hips':'hips','Spine':'spine','Chest':'chest','UpperChest':'upperChest','Neck':'neck','Head':'head'}
for side,pre in [('.L','left'),('.R','right')]:
    for k,v in [('Thigh','UpperLeg'),('Shin','LowerLeg'),('Foot','Foot'),('Clavicle','Shoulder'),('UpperArm','UpperArm'),('Forearm','LowerArm'),('Hand','Hand'),('Eye','Eye')]:
        HUMAN[k+side]=pre+v
    for name in DIGITS:
        links=('Metacarpal','Proximal','Distal')if name=='Thumb'else('Proximal','Intermediate','Distal')
        for j,suffix in enumerate(links,1):HUMAN[name+str(j)+side]=pre+name+suffix
CAPTURE='Miki.Motion/1'
FACE_ALIAS={'eyeBlinkLeft','eyeBlinkRight','mouthSmileLeft','mouthSmileRight','jawOpen',
            'mouthFunnel','mouthPucker','mouthPressLeft','mouthPressRight','browInnerUp'}
EYE_ALIAS={'eyeLook'+op+side for op in ('Up','Down','In','Out') for side in ('Left','Right')}
def actors():
    sc=bpy.context.scene
    arm=next(o for o in sc.objects if o.type=='ARMATURE' and 'Hair dynamics'in o)
    face=next(o.data.shape_keys for o in sc.objects if o.type=='MESH'and 'Face • Miki head'in o.name)
    return arm,face
def describe(rig,face):
    def vec(v):return [round(f,8)for f in B.transposed()@v]
    def row(b):
        return dict(name=b.name,parent=b.parent.name if b.parent else None,
                    head=vec(b.head_local),tail=vec(b.tail_local),
                    humanoid=HUMAN.get(b.name),deform=b.use_deform,
                    bindBlenderWxyz=list(b.matrix_local.to_quaternion()))
    return dict(format='Miki.Rig/1',source=CAPTURE,metres=True,xyzw=True,axes=['left','up','front'],
                joints=[row(b)for b in rig.data.bones],face=list(FACE),rest='Miki.glb',
                nameMap={v:k for k,v in HUMAN.items()},shapeKeys=[k.name for k in face.key_blocks][1:])
def valid(v,n,what):
    if not isinstance(v,(list,tuple))or len(v)!=n or not all(type(x)in(float,int) and math.isfinite(x) and abs(x)<1.e16 for x in v):
        raise ValueError('Invalid '+what)
    return v
def unitq(v):
    x,y,z,w=valid(v,4,'xyzw quaternion')
    if x*x+y*y+z*z+w*w<1.e-12:raise ValueError('Zero rotation quaternion')
    return Quaternion((w,x,y,z)).normalized()
def saturate(x):
    x=float(x)
    if not math.isfinite(x):raise ValueError('Non-finite coefficient')
    return min(1.,max(0.,x))
def gain(x):
    v=saturate((float(x)-.15)/.55)
    return v*v*(3-2*v)
def expressions(values):
    f={str(k):saturate(v)for k,v in values.items()}
    w={k:f.get(k,0.)for k in FACE}
    # For separate lid captures use a common blink and residual winks.
    # No additive double closing of the same eye.
    if 'eyeBlinkLeft'in f or 'eyeBlinkRight'in f:
        a=f.get('eyeBlinkLeft',0.);b=f.get('eyeBlinkRight',0.)
        w['Blink']=max(w['Blink'],min(a,b))
        w['Wink.L']=max(w['Wink.L'],a-b)
        w['Wink.R']=max(w['Wink.R'],b-a)
    w['Smile']=max(w['Smile'],.5*(f.get('mouthSmileLeft',0.)+f.get('mouthSmileRight',0.)))
    for k,channel in [('A','jawOpen'),('O','mouthFunnel'),('U','mouthPucker'),('Pout','mouthPressLeft'),('Alert','browInnerUp')]:
        w[k]=max(w[k],f.get(channel,0.))
    w['Pout']=max(w['Pout'],f.get('mouthPressRight',0.))
    lids=max(1.,w['Blink']+w['JoyBlink']+max(w['Wink.L'],w['Wink.R']))
    for k in ('Blink','JoyBlink','Wink.L','Wink.R'):w[k]/=lids
    lips=max(1.,sum(w[k]for k in ('A','I','U','E','O','Gasp')))
    for k in ('A','I','U','E','O','Gasp'):w[k]/=lips
    return w
def reference(rig):
    bones=rig.data.bones
    order=[]
    def visit(b):
        if b.name in HUMAN:order.append(b.name)
        for child in b.children:visit(child)
    visit(bones['Root'])
    assert set(order)==set(HUMAN)
    return order,{n:bones[n].parent.name if n!='Root' else None for n in order}
def decode(rig,packet):
    if not isinstance(packet,dict):raise ValueError('Expected a motion object')
    if not isinstance(packet.get('loop',False),bool):raise ValueError('loop must be true or false')
    if packet.get('format')!=CAPTURE:raise ValueError('Expected '+CAPTURE)
    fps=float(packet.get('fps',30))
    if not (1.<=fps<=240.):raise ValueError('FPS must be between 1 and 240')
    frames=packet.get('frames')
    if not isinstance(frames,list)or not 0<len(frames)<=100000:raise ValueError('Missing or excessive frame count')
    mode=packet.get('space','local')
    if mode not in ('local','world'):raise ValueError('Unknown rotation space')
    scale=float(packet.get('scale',1.))
    if not .000001<scale<10000:raise ValueError('Invalid scale')
    matrix=packet.get('basis',[[1,0,0],[0,1,0],[0,0,1]])
    if not isinstance(matrix,(list,tuple))or len(matrix)!=3:raise ValueError('Basis must be 3x3')
    M=B@Matrix([valid(row,3,'basis')for row in matrix])
    if max(abs(x)for row in (M.transposed()@M-I)for x in row)>.00005:
        raise ValueError('Expected orthonormal basis')
    def orient(q):return (M@unitq(q).to_matrix()@M.transposed()).to_quaternion()
    mapping={**{n:n for n in HUMAN},**{v:n for n,v in HUMAN.items()}}
    remap=packet.get('map',{})
    if not isinstance(remap,dict):raise ValueError('Invalid joint map')
    for src,dst in remap.items():
        if dst not in mapping:raise ValueError('Unknown target '+str(dst))
        mapping[src]=mapping[dst]
    order,parents=reference(rig)
    def named(values):
        if not isinstance(values,dict):raise ValueError('Expected named samples')
        a={}
        for key,v in values.items():
            suffix='End' if key.endswith('End')else''
            canon=mapping.get(key.removesuffix('End'))
            if canon is not None:
                if canon+suffix in a:raise ValueError('Two sources for '+canon+suffix)
                a[canon+suffix]=v
        return a
    neutral={k:orient(v)for k,v in named(packet.get('reference',{})).items()}
    ref={None:Quaternion()}
    for k in order:
        ref[k]=neutral.get(k,Quaternion())
        if mode=='local':ref[k]=ref[parents[k]]@ref[k]
    old={k:Quaternion()for k in order};origin=None;root=Vector()
    oldface=expressions({});samples=[]
    bones=rig.data.bones
    primary={'Hips':'Spine','Spine':'Chest','Chest':'UpperChest','UpperChest':'Neck','Neck':'Head'}
    for side in ('.L','.R'):
        for a,b in [('Thigh','Shin'),('Shin','Foot'),('Clavicle','UpperArm'),('UpperArm','Forearm'),('Forearm','Hand'),('Hand','Middle1')]:primary[a+side]=b+side
        for d in DIGITS:
            for j in (1,2):primary[d+str(j)+side]=d+str(j+1)+side
    def hint(k):
        if k=='Hips':return ('Thigh.R','Thigh.L')
        if k in ('Chest','UpperChest'):return ('UpperArm.R','UpperArm.L')
        if k=='Head':return ('Eye.R','Eye.L')
        if k.startswith(('Hand','Forearm')):return ('Little1'+k[-2:],'Index1'+k[-2:])
    def direction(a,b,c,d,reach=False):
        # Swing onto the measured bone, then use a second vector if observed.
        # Collinear markers retain the inherited twist.
        spin=a.cross(b);axis=b.normalized()
        x=Quaternion(spin.normalized(),math.atan2(spin.length,a.dot(b)))if spin.length>1.e-11 else a.rotation_difference(b)
        if c is None:return x
        c=x@c;c-=axis*c.dot(axis);d-=axis*d.dot(axis)
        if min(c.length,d.length)<1.e-5:return x
        theta=math.atan2(c.cross(d).dot(axis),c.dot(d))
        if reach:
            # The elbow plane becomes undefined near full extension.
            # Fade the twist estimate there and bound shoulder rotation.
            alpha=gain(reach-.045)
            theta=min(.80,max(-.80,theta))*.50*alpha
        return Quaternion(axis,theta)@x
    anchors={k:B@Vector(valid(v,3,'hint axis'))for k,v in named(packet.get('hints',{})).items()}
    recognized=False
    for f,frm in enumerate(frames):
        if not isinstance(frm,dict):raise ValueError('Invalid frame '+str(f))
        rotations=named(frm.get('rotations',{}))
        if any(k not in HUMAN for k in rotations):raise ValueError('End markers belong in points')
        cloud={k:M@Vector(valid(v,3,'3D point'))*scale for k,v in named(frm.get('points',{})).items()}
        conf=named(frm.get('confidence',{}))
        guides={k:M@Vector(valid(v,3,'transverse direction'))for k,v in named(frm.get('directions',{})).items()}
        if not isinstance(frm.get('face',{}),dict):raise ValueError('Expected named expression channels')
        face_input=frm.get('face',{})
        facial=FACE_ALIAS.intersection(face_input) or set(FACE).intersection(face_input)
        look=EYE_ALIAS.intersection(face_input)
        if face_input and not (facial or look):raise ValueError('No supported facial channels at frame '+str(f))
        if rotations or 'root'in frm or facial or look:recognized=True
        if 'Hips'in cloud and 'root' not in frm:recognized=True
        if 'root' in frm:
            vector=M@Vector(valid(frm['root'],3,'root'))*scale
            root=root.lerp(vector,gain(conf.get('Root',1.)))
        elif 'Hips'in cloud:
            if origin is None:origin=cloud['Hips'].copy()
            root=root.lerp(cloud['Hips']-origin,gain(conf.get('Hips',1.)))
        if not all(math.isfinite(x)for x in root):raise ValueError('Invalid displacement')
        q={};absolute={None:Quaternion()}
        coeff={str(k):saturate(v)for k,v in frm.get('face',{}).items()}
        for k in order:
            p=parents[k];pr=absolute[p];v=old[k]
            certainty=conf.get(k,1.)
            if k in rotations:
                s=orient(rotations[k])
                v=(pr.inverted()@s if mode=='world'else ref[p]@s)@ref[k].inverted()
            elif k in cloud and k!='Root':
                dst=k+'End' if k+'End'in cloud else primary.get(k)
                if dst in cloud:
                    recognized=True
                    end=bones[k].tail_local if dst==k+'End'else bones[dst].head_local
                    a=pr@(end-bones[k].head_local)
                    b=cloud[dst]-cloud[k]
                    certainty=min(certainty,conf.get(dst,1.))
                    if min(a.length,b.length)>1.e-6:
                        c=d=None;pair=hint(k)
                        if pair and all(x in cloud and conf.get(x,1.)>=.5 for x in pair):
                            i,j=pair;c=pr@(bones[j].head_local-bones[i].head_local);d=cloud[j]-cloud[i]
                        arm=False
                        if k.startswith('UpperArm')and 'Hand'+k[-2:] in cloud and conf.get('Hand'+k[-2:],1.)>.5:
                            c=pr@Vector((0,-1,0))
                            d=cloud['Hand'+k[-2:]]-cloud[dst]
                            arm=max(1.e-7,1.-b.normalized().dot(d.normalized()))
                        if k in guides and k in anchors:
                            c=pr@anchors[k];d=guides[k].copy();arm=False
                        v=pr.inverted()@direction(a,b,c,d,arm)@pr
                    else:certainty=0.
            if k.startswith('Eye.') and k not in rotations and k+'End' not in cloud:
                side='Left'if k.endswith('.L')else'Right'
                if any(name.endswith(side)for name in look):
                    certainty=min(certainty,frm.get('faceConfidence',1.))
                    up=coeff.get('eyeLookUp'+side,0.)-coeff.get('eyeLookDown'+side,0.)
                    right=(coeff.get('eyeLookIn'+side,0.)-coeff.get('eyeLookOut'+side,0.))*(1 if side=='Right'else-1)
                    v=Quaternion((0,0,1),.24*right)@Quaternion((1,0,0),-.16*up)
            if old[k].dot(v)<0:v=-v
            mix=gain(certainty);q[k]=(old[k].slerp(v,mix)if mix<1. else v.copy()).normalized()
            absolute[k]=pr@q[k]
        if facial or ('face'in frm and not face_input):
            dst=expressions(coeff)
            mix=gain(frm.get('faceConfidence',1.));oldface={k:oldface[k]+mix*(v-oldface[k])for k,v in dst.items()}
        if not all(math.isfinite(x)for item in q.values() for x in item):raise ValueError('Bad pose at '+str(f))
        samples.append((root.copy(),q,oldface.copy()))
        old=q
    if not recognized:raise ValueError('No recognized tracks')
    return samples,fps


def action_bag(ob,title,frames,fps,loop=False):
    act=bpy.data.actions.new(title)
    slot=act.slots.new(id_type=ob.id_type,name=ob.name)
    layer=act.layers.new('Motion')
    strip=layer.strips.new(type='KEYFRAME')
    bag=strip.channelbag(slot,ensure=True)
    act.use_fake_user=True
    act.use_frame_range=True;act.frame_start=1.;act.frame_end=max(2.,float(frames+int(loop)))
    act['Frames']=frames;act['Sample rate']=float(fps);act['Looped']=bool(loop)
    return act,bag
def add_keys(bag,path,values,group,loop=False):
    data=list(values)
    if loop:data.append(data[0])
    for i in range(len(data[0])):
        f=bag.fcurves.new(path,index=i)
        k=f.keyframe_points;k.add(len(data))
        seq=[x for j,row in enumerate(data) for x in (j+1.,float(row[i]))]
        k.foreach_set('co',seq)
        for pt in k:pt.interpolation='LINEAR'
        f.update()
        if group:
            g=bag.groups.get(group)or bag.groups.new(group)
            f.group=g
def fcurve_quat(bag,pb,quats,loop):
    values=[]
    for v in quats:
        if values and v.dot(values[-1])<0:v=-v
        values.append(v.normalized())
    pb.rotation_mode='QUATERNION'
    # A 360-degree spin can end at -q. Continue on the same hemisphere
    # for the loop key to prevent a zero quaternion between the last keys.
    if loop:values.append(-values[0] if values[-1].dot(values[0])<0 else values[0])
    add_keys(bag,pb.path_from_id('rotation_quaternion'),values,pb.name,False)
def make_face(face,title,values,fps,loop):
    act,bag=action_bag(face,title,len(values),fps,loop)
    for k in FACE:
        data=[(f.get(k,0.),)for f in values]
        add_keys(bag,face.key_blocks[k].path_from_id('value'),data,'Expression',loop)
    return act
def make_fk(rig,face,name,samples,fps,loop):
    act,bag=action_bag(rig,name,len(samples),fps,loop)
    act['Driver mode']='FK'
    for n in HUMAN:
        b=rig.pose.bones[n];axes=b.bone.matrix_local.to_quaternion()
        q=[axes.inverted()@rot[n]@axes for _,rot,_ in samples]
        fcurve_quat(bag,b,q,loop)
        if n=='Root':
            add_keys(bag,b.path_from_id('location'),[axes.inverted()@pt for pt,_,_ in samples],b.name,loop)
    expr=make_face(face,act.name+' • Face',[s[-1]for s in samples],fps,loop)
    act['Face track']=expr.name;act['Expression action']=expr
    return act,expr
def make_baked(rig,face,name,matrices,order,expressions,fps=24.,loop=True):
    # World skin transforms -> Blender local rotation and translation.
    # Disconnected plait segments deliberately carry translations.
    act,bag=action_bag(rig,name,len(matrices),fps,loop)
    act['Driver mode']='Baked'
    for index,n in enumerate(order):
        if n.startswith(('Elbow.','Underarm.')):continue
        pb=rig.pose.bones[n];bind=pb.bone.matrix_local.copy();inv=bind.inverted()
        j=order.index(pb.parent.name) if pb.parent else None
        delta=[inv@(Matrix(m[j]).inverted() if j is not None else Matrix.Identity(4))@Matrix(m[index])@bind for m in matrices]
        fcurve_quat(bag,pb,[d.to_quaternion()for d in delta],loop)
        if n=='Root' or max(d.translation.length for d in delta)>.000002:
            add_keys(bag,pb.path_from_id('location'),[d.translation for d in delta],n,loop)
    expr=make_face(face,act.name+' • Face',expressions,fps,loop)
    act['Face track']=expr.name;act['Expression action']=expr
    return act,expr
def detach(rig,face):
    for data in (rig,face):
        anim=data.animation_data_create()
        if anim.action:anim.action.use_fake_user=True
        anim.action=None
    for b in rig.pose.bones:
        for c in b.constraints:
            if c.name.startswith('Studio • '):c.influence=0.;c.mute=True
        b.matrix_basis=Matrix.Identity(4)
    for ob in rig.children:
        if ob.get('Motion control'):ob.hide_set(True)
    for k in list(face.key_blocks)[1:]:k.value=0.
def play(rig,face,act=None,expr=None,frames=None,fps=None,physics=None):
    sc=bpy.context.scene
    detach(rig,face)
    if act:
        frames=int(frames or act.get('Frames',max(2,int(act.frame_range[1])-1)))
        fps=float(fps or act.get('Sample rate',24.))
        if physics is None:physics=act.get('Driver mode')!='Baked'
        expr=expr or act.get('Expression action') or bpy.data.actions.get(act.get('Face track',act.name+' • Face'))
    else:
        frames=frames or 240;fps=fps or 24.
        if physics is None:physics=False
    for key in ('Hair dynamics','Costume dynamics'):rig[key]=1. if physics else 0.
    sc.render.fps=round(fps);sc.render.fps_base=round(fps)/fps
    sc.frame_start=1;sc.frame_end=frames
    if act:
        rig.animation_data.action=act
        rig.animation_data.action_slot=act.slots[0]
    if expr:
        face.animation_data.action=expr
        face.animation_data.action_slot=expr.slots[0]
    rig.update_tag()
    sc.frame_set(1)
    bpy.context.view_layer.update()
def recall(rig,face,action):
    if action.get('Driver mode')=='FK':
        # Independent from the last demonstration, including scene wind.
        set_wind(bpy.context.scene,int(action['Frames']),'capture')
    play(rig,face,action)
def load_motion(path):
    path=Path(path)
    if path.stat().st_size>96*1024*1024:raise ValueError('Motion file too large')
    with path.open('r',encoding='utf-8-sig')as f:packet=json.load(f)
    rig,face=actors()
    samples,fps=decode(rig,packet)
    title=str(packet.get('name',path.stem)).replace('\x00','').strip().encode('utf8')[:37].decode('utf8','ignore')
    action,expr=make_fk(rig,face,'Take • '+title,samples,fps,bool(packet.get('loop',False)))
    recall(rig,face,action)
    return action
# Standalone module only. Embedded text receives the sensor preset directly.
base=str(Path(__file__).resolve().parent)
if base not in sys.path:sys.path.insert(0,base)
from wind_set import set_wind
def command():
    import argparse
    ap=argparse.ArgumentParser(description='Insert a motion clip in a copy of the current Miki rig')
    ap.add_argument('capture');ap.add_argument('output')
    args=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
    path=Path(args.output).resolve()
    if path.suffix.lower()!='.blend' or path.exists() or path==Path(bpy.data.filepath).resolve():
        raise ValueError('Choose a new .blend file')
    act=load_motion(args.capture)
    print('Imported',act.name,act['Frames'])
    assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
if __name__=='__main__'and bpy.app.background and '--' in sys.argv:command()

