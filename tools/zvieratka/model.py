"""Blender 4.3.2 • offline výroba. blender -b -t 6 -P tools/zvieratka/model.py -- --output /tmp/dielna
Scény majú vlastné kamery, kostry a svetlo. V súbore nie sú externé textúry."""
import bpy, math, sys, argparse, json
from math import sin,cos,pi,acos,atan2
from mathutils import Vector, Euler
from pathlib import Path
cli=argparse.ArgumentParser()
cli.add_argument('--output',type=Path,required=True)
cli.add_argument('--sample',action='store_true')
cli.add_argument('--build',action='store_true')
args=cli.parse_args(sys.argv[sys.argv.index('--')+1:])
out=args.output.resolve();out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
D=bpy.data
tau=pi*2
def linear(h):
    return [((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]+[1]
def mat(label,h,fiber=False):
    m=D.materials.new(label);m.use_nodes=True;m.diffuse_color=linear(h)
    n=m.node_tree.nodes;link=m.node_tree.links.new;bs=n.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=m.diffuse_color
    bs.inputs['Roughness'].default_value=.83 if fiber else .42
    bs.inputs['Specular IOR Level'].default_value=.13 if fiber else .31
    if fiber:
        tex=n.new('ShaderNodeTexNoise');tex.location=(-550,0);tex.inputs['Scale'].default_value=12
        tex.inputs['Detail'].default_value=3
        val=n.new('ShaderNodeValToRGB');val.location=(-300,0);r=val.color_ramp
        for e,v,f in zip(r.elements,[.22,.78],[.52,1.19]):
            e.position=v;e.color=[min(1,x*f) for x in linear(h)[:3]]+[1]
        link(tex.outputs['Fac'],val.inputs[0]);link(val.outputs[0],bs.inputs['Base Color'])
    if label=='odlesk':
        bs.inputs['Emission Color'].default_value=(1,1,1,1);bs.inputs['Emission Strength'].default_value=.85
    return m
fur=mat('gaštanová','b05721',1);honey=mat('svetlý prameň','d5853c',1);dark=mat('uši','87401f',1)
white=mat('krémová srsť','ffefcf',1);beige=mat('teplý tieň','edd1a5',1);black=mat('oko','211417')
nose=mat('ňufák','311d1c');pink=mat('jazyk','ed8385');spark=mat('odlesk','ffffff')
gold=mat('medová srsť','efac55',1);apricot=mat('broskyňová','ffc97d',1);feet=mat('labky','f4b998')
def v(x):return Vector(x)
def item(name,data):
    o=D.objects.new(name,data);sc.collection.objects.link(o);return o
def mesh(name,verts,faces,material,bone):
    me=D.meshes.new(name);me.from_pydata(verts,[],faces);me.materials.append(material)
    for p in me.polygons:p.use_smooth=True
    ob=item(name,me);ob.parent=rig;ob.parent_type='BONE';ob.parent_bone=bone
    # Bones start at the origin and have their local Y axis along scene Y.
    ob.location.y=-arm.bones[bone].length
    return ob
def oval(bone,origin,radii,m,rot=(0,0,0),name='',taper=0):
    import bmesh
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=14,radius=1)
    r=Euler(rot).to_matrix()
    for a in bm.verts:
        x,y,z=a.co; a.co=v(origin)+r@v((x*radii[0]*(1+z*taper),y*radii[1]*(1+z*taper),z*radii[2]))
    bm.verts.index_update();me=mesh(name or bone,[a.co[:] for a in bm.verts],[[a.index for a in p.verts] for p in bm.faces],m,bone)
    bm.free();return me
def lock(bone,points,radii,m,name='prameň'):
    pts=[v(p) for p in points];vv=[];ff=[];N=10
    for i,c in enumerate(pts):
        d=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
        a=d.cross(v((0,1,0))).normalized();b=d.cross(a)
        for k in range(N):
            u=k*tau/N;vv.append(c+(cos(u)*a+sin(u)*b)*radii[i])
            if i:
                j=(i-1)*N+k;l=(i-1)*N+(k+1)%N
                ff.append((j,l,l+N,j+N))
    mesh(name,vv,ff,m,bone)
def begin(kind,w,h,scale,base):
    global sc,arm,rig
    sc=bpy.context.scene if kind=='psik' else D.scenes.new(kind)
    sc.name=kind;bpy.context.window.scene=sc
    sc.render.engine='CYCLES';sc.cycles.samples=40 if args.sample else 80;sc.cycles.use_denoising=False;sc.cycles.max_bounces=2
    sc.cycles.use_adaptive_sampling=False;sc.cycles.seed=334
    sc.render.use_persistent_data=True;sc.render.film_transparent=True
    sc.render.resolution_x=w;sc.render.resolution_y=h;sc.render.resolution_percentage=100
    sc.render.fps=24;sc.view_settings.view_transform='Standard'
    sc.world=D.worlds.new(kind);sc.world.use_nodes=True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.69,.75,.9,1)
    sc.world.node_tree.nodes['Background'].inputs[1].default_value=.68
    cam=item('Orto · '+kind,D.cameras.new(kind));sc.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=scale
    cam.location=(0,-12,2.4);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.shift_y=(base-h/2)/w
    for label,pos,size,power,col in [('okno',(-4,-4,6),4,520,(1,.89,.73)),('odrazené',(4,-4,3),5,135,(1,.93,.84)),('slnko',(2,3,4),3,400,(1,.80,.54))]:
        l=item(label,D.lights.new(label,'AREA'));l.location=pos;l.data.energy=power;l.data.size=size;l.data.color=col
        l.rotation_euler=(v((0,0,.7))-v(pos)).to_track_quat('-Z','Y').to_euler()
    arm=D.armatures.new(kind);rig=item('Kostra · '+kind,arm);rig.show_in_front=True;arm.display_type='STICK'
    bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
    def bone(name,parent=None):
        b=arm.edit_bones.new(name);b.head=(0,0,0);b.tail=(0,.10,0)
        if parent:b.parent=arm.edit_bones[parent]
    bone('smer')
    for s in ['trup','boky','krk','hlava','chvost']:bone(s,'smer')
    for side in ['L','P']:
        for name in ['ucho','oko']:bone(name+side,'hlava')
        for leg in ['predna','zadna']:
            for n in ('rameno','holen','tlapka'):bone(n+leg+side,'smer')
    bpy.ops.object.mode_set(mode='OBJECT')
def pose(b,xyz=(0,0,0),rot=(0,0,0),size=(1,1,1)):
    p=rig.pose.bones[b];p.rotation_mode='XYZ';p.location=xyz;p.rotation_euler=rot;p.scale=size
    for prop in ['location','rotation_euler','scale']:p.keyframe_insert(prop,frame=frame,group=b)
def face(dog):
    h='hlava';C=fur if dog else gold
    oval(h,(0,0,0),(.394,.39,.39) if dog else (.377,.338,.343),C)
    if dog:
        oval(h,(-.17,0,.085),(.241,.105,.289),white,(0,.27,0),'lysinka',-.36)
        oval(h,(-.355,0,-.157),(.213,.231,.113),beige)
        oval(h,(-.413,0,-.142),(.185,.222,.079),nose)
        oval(h,(-.509,0,-.206),(.122,.090,.043),pink,(0,-.51,0))
        oval(h,(-.347,0,.007),(.074,.087,.202),white)
    else:
        oval(h,(-.115,0,-.114),(.312,.33,.23),white)
    for side,f in zip(['L','P'],[-1,1]):
        if dog:
            oval(h,(-.354,f*.099,-.064),(.239,.171,.132),white)
            oval(h,(-.283,f*.219,.159),(.084,.082,.046),honey)
            oval(h,(-.324,f*.209,.075),(.067,.080,.081),dark)
        else:
            oval(h,(-.140,f*.225,-.084),(.197,.13,.173),apricot)
            for i in range(3):
                lock(h,[(-.337,f*.152,-.102),(-.39,f*.25,-.11+.024*i),(-.418,f*.433,-.11+.043*(i-1))],[.008,.005,.001],white,'fúzik')
        eye='oko'+side
        oval(eye,(0,0,0),(.057,.066,.071) if dog else (.055,.067,.067),black)
        oval(eye,(-.048,f*.029,.024),(.018,.014,.017),spark)
        ear='ucho'+side
        if dog:
            oval(ear,(.018,f*.035,-.23),(.223,.135,.387),dark,(0,-.105,0),taper=-.17)
            for j in range(13):
                a=(j-6)*.204
                x=.206*sin(a);y=f*.113*cos(a);z=-.47-.108*cos(a)+.031*sin(4*j)
                lock(ear,[(x*.52,y*.36,.06),(x*.91,f*.031+y,-.11),(x+.018*sin(j),f*.04+y,-.30),(x+.042,f*.027+.91*y,z+.055),(x+.014,f*.032+.77*y,z)],[.038,.052,.049,.036,.004],[fur,dark,fur,fur,honey][j%5])
        else:
            oval(ear,(0,0,0),(.084,.116,.118),honey)
            oval(ear,(-.045,f*.023,0),(.059,.09,.092),feet)
    oval(h,(-.564,0,.002) if dog else (-.419,0,-.07),(.083,.112,.073) if dog else (.046,.06,.044),nose if dog else pink)
def body(dog):
    if dog:
        oval('trup',(0,0,0),(.762,.32,.382),fur)
        oval('trup',(-.306,0,-.05),(.438,.34,.432),white)
        oval('trup',(-.054,0,-.235),(.497,.295,.176),white)
        oval('boky',(0,0,0),(.363,.325,.359),fur)
        oval('krk',(0,0,0),(.34,.317,.532),white)
        for j in range(15):
            a=(j-7)*.21
            lock('krk',[(-.21*cos(a),.25*sin(a),.21),(-.30*cos(a),.29*sin(a),-.021),(-.34*cos(a),.309*sin(a),-.24),(-.268*cos(a),.26*sin(a),-.46+.072*sin(j*12.7))],[.06,.08,.063,.003],white if j%4 else beige)
        lock('chvost',[(0,0,0),(.15,0,-.045),(.36,0,-.105),(.553,0,-.077)],[.103,.116,.118,.10],fur,'chvost')
        lock('chvost',[(.384,0,-.103),(.54,0,-.078),(.71,0,.01),(.815,0,.144)],[.113,.141,.129,.012],white,'koniec')
    else:
        oval('trup',(0,0,0),(.739,.404,.459),gold)
        oval('trup',(-.034,0,-.134),(.673,.40,.363),white)
        oval('trup',(.20,0,.162),(.473,.301,.313),apricot)
        oval('boky',(0,0,0),(.383,.39,.383),gold)
        oval('chvost',(0,0,0),(.09,.077,.081),feet)
    for s,f in zip('LP',(-1,1)):
        for rear in [False,True]:
            code=('zadna' if rear else 'predna')+s
            upper,lower,paw=[p+code for p in ('rameno','holen','tlapka')]
            a,b=lengths(dog,rear)
            thick=(.193 if rear else .130) if dog else (.136 if rear else .080)
            oval(upper,(0,0,-a*.37),(thick*1.14,thick,a*.81),fur if dog and rear else gold if not dog and rear else white,taper=.20)
            oval(lower,(0,0,-b*.48),(.103 if dog else .055,.094 if dog else .054,b*.67),white if dog else feet)
            if dog:
                oval(paw,(-.042,0,0),(.145,.116,.086),white)
                for i in range(3):oval(paw,(-.132,.062*(i-1),-.013),(.084,.053,.064),white)
            else:oval(paw,(-.042,0,0),(.114,.064,.043),feet)
def lengths(dog,rear):
    return ((.423,.439) if rear else (.427,.449)) if dog else (.214,.193)
def solve(code,start,end,dog,rear):
    # Analytic two-link IK: keep the supporting foot fixed, bend fore/hind knees oppositely.
    a,b=lengths(dog,rear);x,y,z=start;dx,_,dz=v(end)-v(start)
    d=max(1e-5,math.hypot(dx,dz));t=atan2(-dx,-dz)+(1 if rear else -1)*acos(max(-1,min(1,(a*a+d*d-b*b)/(2*d*a))))
    joint=(x-a*sin(t),y,z-a*cos(t))
    pose('rameno'+code,start,(0,t,0))
    pose('holen'+code,joint,(0,atan2(joint[0]-end[0],joint[2]-end[2]),0),(1,1,(v(joint)-v(end)).length/b))
    pose('tlapka'+code,end)
def smooth(t):return t*t*(3-2*t)
def animate(dog,action,u):
    s=sin(tau*u);q=cos(tau*u);walking=action=='krok'
    sit=1 if dog and action=='pokoj' else 1-smooth(u) if dog and action=='vstan' else 0
    turn=smooth(u) if action=='obrat' else 0
    sniff=(.5-.5*q) if action=='cuch' else 0
    idle=action=='pokoj'
    wag=s if walking else sin(2*tau*u) if idle else 0
    bob=(.029 if dog else .022)*sin(2*tau*u) if walking else .013*s if idle else 0
    theta=(.06 if dog else .02)*(1-2*turn)+pi*turn
    pose('smer',rot=(0,0,theta))
    if dog:
        hip=.94-.57*sit+bob;front=.94+.012*sit+bob-.130*sniff
        pose('trup',(-.015-.105*sit,0,(hip+front)*.50),rot=(0,.7*sit-.126*sniff,0),size=(1-.105*sit,1,1))
        pose('boky',(.456-.20*sit,0,hip));pose('krk',(-.58+.123*sit-.098*sniff,0,front+.23+.076*sit-.21*sniff),rot=(0,-.415+.28*sit-.903*sniff,0))
        head=(-.74+.232*sit-.201*sniff,0,front+.424+.177*sit-.69*sniff)
        yaw=.31+.65*sit+(.23*s if idle else 0)+.18*sniff*s
        pose('chvost',(.694-.214*sit,0,hip-.124-.030*sit),rot=(0,.08+.016*sit-(.11+.10*wag)*(1-sit),.74*wag*(1-.64*sit)+.78*sit))
    else:
        hip=.497+bob;front=.478+bob-.083*sniff
        pose('trup',(0,0,hip));pose('boky',(.349,0,hip-.012))
        head=(-.498,0,front+.161-.163*sniff+(.046*s if idle else 0))
        yaw=.184+(.225+.19*s if idle else .05*s)
        pose('chvost',(.710,0,hip-.119))
    pose('hlava',head,(.166*s if idle else .033*wag,.025-.81*sniff+.106*sit+.025*wag,yaw))
    for side,f in zip('LP',(-1,1)):
        pose('ucho'+side,(.082,f*.322,.08) if dog else (.111,f*.193,.285),(.10*f,.136*wag-.129*sniff,-.086*f))
        blink=.13 if idle and .43<u<.57 else 1
        pose('oko'+side,(-.366,f*.228,.087) if dog else (-.265,f*.211,.068),size=(1,1,blink))
        for rear in [False,True]:
            code=('zadna' if rear else 'predna')+side
            ph=(u+(.5 if f>0 else 0)+(.25 if rear and dog else .5 if rear else 0))%1
            stride=.94 if dog else .603
            x=(.45-.20*sit if rear else -.455) if dog else (.362 if rear else -.323)
            z=(hip if rear else front)-(.068 if dog and rear else 0 if dog else .129)
            y=f*((.201 if rear else .177+.061*sit) if dog else .212)
            dx=lift=0
            if walking or action=='obrat':
                t=ph*2
                dx=(.25-ph if t<=1 else .5*smooth(t-1)-.25)*stride
                lift=0 if t<=1 else sin(pi*(t-1))*(.154 if dog else .082)
                if action=='obrat':dx*=.46*sin(pi*u);lift*=sin(pi*u)
            px=x+dx+.044*f*sit-(.21 if rear else .06)*sit
            solve(code,(x,y,z),(px,y,(.084 if dog else .044)+lift),dog,rear)
def build(dog):
    global frame
    kind='psik' if dog else 'skrecok'
    w,h,scale,base=(240,184,3.98,151) if dog else (144,112,2.38,91)
    begin(kind,w,h,scale,base);face(dog);body(dog)
    clips={};frame=1
    for name,count in [('pokoj',16),('vstan',7 if dog else 0),('krok',16),('cuch',12),('obrat',11)]:
        if not count:continue
        sc.timeline_markers.new(name,frame=frame);clips[name]=[frame-1,count]
        for j in range(count):
            animate(dog,name,j/(count if name in ['pokoj','krok','cuch'] else count-1));frame+=1
    sc.frame_start=1;sc.frame_end=frame-1;sc.frame_set(1)
    sc['atlas']=json.dumps(dict(cells=clips,w=w,h=h,base=base,stride=round(w/scale*(.94 if dog else .603),4)))
    sc.render.filepath=str(out/kind/'')
    return sc
scenes=[build(True),build(False)]
bpy.context.window.scene=scenes[0]
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Zvieratka_pilot.blend'),compress=True)
for scene in scenes:
    print('Blender',bpy.app.version_string,scene.name,scene['atlas'],str(out),flush=True)
    (out/scene.name).mkdir(exist_ok=True)
    (out/(scene.name+'.json')).write_text(scene['atlas'])
    if args.build:continue
    bpy.context.window.scene=scene
    if args.sample:
        for i in [1,26 if scene.name=='psik' else 19,43 if scene.name=='psik' else 38,scene.frame_end-5]:
            scene.frame_set(i);scene.render.filepath=str(out/scene.name/('%04d.png'%i))
            bpy.ops.render.render(write_still=True)
    else:
        scene.render.filepath=str(out/scene.name)+'/'
        bpy.ops.render.render(animation=True)
