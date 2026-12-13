"""Blender 4.3.2 • offline výroba. blender -b -t 6 -P tools/zvieratka/model.py -- --output /tmp/dielna
Scény majú vlastné kamery, kostry a svetlo. V súbore nie sú externé textúry."""
import bpy, math, sys, argparse, json, random
from math import sin,cos,pi,sqrt,acos,atan2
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
fur=mat('gaštanová','a85b25',1);honey=mat('svetlý prameň','d5853c',1);dark=mat('uši','854522',1)
white=mat('krémová srsť','ffedd3',1);beige=mat('teplý tieň','edd1a5',1);black=mat('oko','211417')
nose=mat('ňufák','311d1c');pink=mat('jazyk','ed8385');spark=mat('odlesk','ffffff')
gold=mat('medová srsť','e6a14e',1);apricot=mat('broskyňová','edac56',1);feet=mat('labky','f4b998')
rng=random.Random(28771)
cream=mat('smotanová','f9dcad',1);russet=mat('orech','9e5524',1)
iris=mat('dúhovka','603218');rose=mat('ružová','a85445')
palette={}
for pigment in [fur,honey,dark,white,beige,gold,apricot,cream]:
    palette[pigment]=[]
    for k in [.56,.72,.92,1.08,1.29]:
        shade=pigment.copy();shade.name=pigment.name+' '+str(k)
        col=[min(1,x*k) for x in pigment.diffuse_color[:3]]+[1]
        bs=shade.node_tree.nodes.get('Principled BSDF')
        shade.node_tree.links.remove(bs.inputs['Base Color'].links[0])
        bs.inputs['Base Color'].default_value=col
        bs.inputs['Emission Color'].default_value=col
        bs.inputs['Emission Strength'].default_value=.21
        palette[pigment].append(shade)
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
    sc.render.engine='CYCLES';sc.cycles.samples=44 if args.sample else 96;sc.render.filter_size=2.5;sc.cycles.use_denoising=False;sc.cycles.max_bounces=2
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
    for label,pos,size,power,col in [('okno',(-4,-4,6),4,423,(1,.89,.73)),('odrazené',(4,-4,3),5,135,(1,.93,.84)),('slnko',(2,3,4),3,335,(1,.80,.54))]:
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
        if kind=='psik':bone('pata'+side,'smer')
        for leg in ['predna','zadna']:
            for n in ('rameno','holen','tlapka'):bone(n+leg+side,'smer')
    bpy.ops.object.mode_set(mode='OBJECT')
def pose(b,xyz=(0,0,0),rot=(0,0,0),size=(1,1,1)):
    p=rig.pose.bones[b];p.rotation_mode='XYZ';p.location=xyz;p.rotation_euler=rot;p.scale=size
    for prop in ['location','rotation_euler','scale']:p.keyframe_insert(prop,frame=frame,group=b)
# Bundled, tapered brush strokes follow the local coat. All strands move with
# the corresponding limb. The material variants share the same warm palette.
def coat(bone,origin,radii,m,number,length,flow,rot=(0,0,0),curl=.15,taper=0):
    rotation=Euler(rot).to_matrix()
    verts=[];faces=[];indices=[]
    for i in range(number):
        h=rng.uniform(-1,1);a=rng.random()*tau;radius=sqrt(1-h*h)
        n=v((radius*cos(a),radius*sin(a),h))
        pos=v((n.x*radii[0]*(1+h*taper),n.y*radii[1]*(1+h*taper),h*radii[2]))
        normal=v([q/r for q,r in zip(n,radii)]).normalized()
        tangent=v(flow)
        tangent-=normal*tangent.dot(normal)
        if tangent.length<.05:continue
        tangent.normalize()
        cross=normal.cross(tangent)
        tangent=(tangent+rng.uniform(-.29,.29)*cross).normalized()
        stroke=length*rng.uniform(.66,1.34)
        width=min(.017,.13*stroke)*rng.uniform(.53,1.4)
        phase=rng.random()*tau;start=len(verts)
        pigment=rng.choices(range(5),weights=[1,3,7,5,2])[0]
        for j in range(6):
            t=j/5
            tuft=stroke*(t*tangent+(.12*sin(t*pi)+.14*t-.035)*normal+curl*.47*sin(t*7+phase)*cross)
            for k in (-1,1):
                local=pos+tuft+cross*width*k*(1-t*t*.98)
                verts.append(v(origin)+rotation@local)
            if j:
                p=start+2*j
                faces.append((p-2,p-1,p+1,p));indices.append(pigment)
    ob=mesh('srsť · '+bone,verts,faces,m,bone)
    for shade in palette[m]:ob.data.materials.append(shade)
    for p,k in zip(ob.data.polygons,indices):p.material_index=k+1
def face(dog):
    h='hlava'
    if dog:
        oval(h,(0,0,0),(.392,.366,.377),fur)
        coat(h,(0,0,0),(.392,.366,.377),fur,740,.050,(.73,0,-.8))
        oval(h,(-.17,0,.10),(.236,.103,.293),white,(0,.24,0),'lysinka',-.40)
        oval(h,(-.344,0,.024),(.071,.077,.171),white,(0,.18,0))
        oval(h,(-.344,0,-.189),(.216,.198,.094),beige)
        oval(h,(-.421,0,-.161),(.187,.183,.076),nose)
        oval(h,(-.533,0,-.200),(.131,.102,.049),pink,(0,-.44,0))
        oval(h,(-.558,0,-.194),(.103,.012,.014),rose,(0,-.44,0))
    else:
        oval(h,(0,0,0),(.382,.354,.354),gold)
        coat(h,(0,0,0),(.383,.354,.354),gold,760,.061,(1,0,-.48))
        oval(h,(-.115,0,-.114),(.312,.33,.23),cream)
        coat(h,(-.115,0,-.114),(.312,.33,.23),cream,370,.054,(.85,0,-.48))
    for side,f in zip(['L','P'],[-1,1]):
        if dog:
            oval(h,(-.350,f*.080,-.067),(.243,.147,.122),white)
            coat(h,(-.35,f*.08,-.067),(.243,.147,.122),white,145,.032,(.86,0,-.43))
            oval(h,(-.286,f*.201,.168),(.079,.070,.034),honey)
            oval(h,(-.316,f*.206,.072),(.071,.080,.073),dark)
            lock(h,[(-.407,f*.170,-.177),(-.323,f*.219,-.179),(-.206,f*.272,-.120),(-.176,f*.287,-.084)],[.034,.029,.016,.002],nose,'úsmev')
            for j in range(3):
                oval(h,(-.51+.03*j,f*(.177+.014*j),-.084+.023*(j%2)),(.011,.010,.008),beige)
        else:
            oval(h,(-.140,f*.225,-.084),(.197,.13,.173),apricot)
            for i in range(4):
                lock(h,[(-.337,f*.152,-.102),(-.39,f*.25,-.11+.024*i),(-.418,f*.433,-.11+.043*(i-1))],[.008,.005,.001],cream,'fúzik')
        eye='oko'+side
        oval(eye,(0,0,0),(.056,.067,.067) if dog else (.067,.073,.070),iris)
        oval(eye,(-.018,f*.012,0),(.044,.054,.056),black)
        oval(eye,(-.056,f*.024,.022),(.012,.011,.012) if dog else (.015,.012,.014),spark)
        ear='ucho'+side
        if dog:
            oval(ear,(.018,f*.036,-.207),(.238,.151,.391),dark,(0,-.105,0),taper=-.17)
            for j in range(31):
                a=(j-15)*.177;off=rng.random()*tau
                x=.227*sin(a);y=f*.148*cos(a);z=-.47-.108*cos(a)+.045*sin(4*j)
                ps=[];rs=[]
                for k in range(11):
                    t=k/10
                    ps.append((x*(.58+.51*sin(2.1*t))+.022*sin(10*t+off)+.035*t,
                               f*(.017+.045*t)+y*(.3+.74*sin(t*2.7))+.019*cos(11*t+off),.102+(z-.116)*t))
                    rs.append((.023+.026*sin(pi*t))*(1-.98*t**9))
                lock(ear,ps,rs,[fur,dark,fur,russet,dark,fur,honey][j%7])
            coat(ear,(.018,f*.036,-.202),(.253,.191,.396),fur,1180,.133,(.14,0,-1),(0,-.10,0),.52,-.17)
        else:
            oval(ear,(0,0,0),(.084,.116,.118),russet)
            oval(ear,(-.045,f*.023,0),(.059,.09,.092),feet)
            oval(ear,(-.062,f*.038,0),(.052,.073,.065),rose)
    oval(h,(-.568,0,-.006) if dog else (-.419,0,-.07),(.073,.092,.063) if dog else (.045,.062,.048),nose if dog else pink)
    if dog:
        for f in [-1,1]:oval(h,(-.635,f*.047,-.006),(.022,.026,.018),black)
def body(dog):
    def fluffy(b,org,size,color,count,L,flow=(.3,0,-1),rot=(0,0,0),taper=0):
        oval(b,org,size,color,rot,taper=taper)
        coat(b,org,size,color,count,L,flow,rot,.30,taper)
    if dog:
        fluffy('trup',(0,0,0),(.752,.319,.366),fur,2350,.096,(.98,0,-.44))
        fluffy('trup',(-.327,0,-.04),(.404,.33,.405),white,1300,.128)
        fluffy('trup',(-.048,0,-.201),(.513,.292,.191),white,865,.105)
        fluffy('boky',(0,0,0),(.366,.315,.347),fur,840,.102,(1,0,-.72))
        fluffy('krk',(0,0,0),(.332,.304,.504),white,1820,.141,(.033,0,-1),taper=-.08)
        lock('chvost',[(0,0,0),(.15,0,-.043),(.36,0,-.086),(.553,0,-.063)],[.074,.095,.093,.076],fur,'chvost')
        fluffy('chvost',(.27,0,-.076),(.247,.103,.110),fur,405,.108,(.8,0,-.55))
        fluffy('chvost',(.589,0,-.060),(.229,.120,.129),white,610,.131,(1,0,-.42),(0,-.12,0))
    else:
        fluffy('trup',(0,0,0),(.718,.412,.493),gold,2760,.097,(.87,0,-.65))
        fluffy('trup',(-.055,0,-.144),(.639,.408,.342),cream,1430,.085,(.66,0,-.7))
        fluffy('trup',(.20,0,.162),(.473,.301,.331),apricot,835,.074,(.9,0,-.5))
        fluffy('boky',(0,0,0),(.373,.377,.383),gold,755,.073,(.5,0,-1))
        oval('chvost',(0,0,0),(.077,.076,.070),cream)
    for s,f in zip('LP',(-1,1)):
        for rear in [False,True]:
            code=('zadna' if rear else 'predna')+s
            upper,lower,paw=[p+code for p in ('rameno','holen','tlapka')]
            a,b=lengths(dog,rear)
            if dog:
                if rear:
                    fluffy(upper,(0,0,-.139),(.237,.179,.335),white,620,.095,taper=.13)
                    fluffy(upper,(.038,f*.045,-.104),(.183,.157,.207),fur,435,.085,(.45,0,-1))
                    fluffy(lower,(0,0,-b*.48),(.114,.095,b*.69),white,315,.08,taper=.24)
                    fluffy('pata'+s,(0,0,-.11),(.088,.076,.173),white,225,.063)
                else:
                    fluffy(upper,(0,0,-a*.34),(.137,.125,a*.79),white,430,.076,taper=.21)
                    fluffy(lower,(0,0,-b*.46),(.093,.084,b*.68),white,365,.068,taper=.13)
                fluffy(paw,(-.041,0,0),(.145,.104,.081),white,160,.045,(-.54,0,-.4))
                for i in range(3):
                    oval(paw,(-.117,.057*(i-1),-.013),(.084,.049,.064),white)
                    oval(paw,(-.188,.057*(i-1),-.031),(.013,.014,.017),beige)
            else:
                thick=.136 if rear else .08
                fluffy(upper,(0,0,-a*.37),(thick*1.14,thick,a*.81),gold if rear else cream,152,.060)
                oval(lower,(0,0,-b*.48),(.055,.054,b*.67),feet)
                oval(paw,(-.042,0,0),(.114,.064,.043),feet)
def lengths(dog,rear):
    return ((.375,.362) if rear else (.435,.48)) if dog else (.214,.193)
def segment(b,origin,end,length):
    vec=v(end)-v(origin)
    pose(b,origin,v((0,0,-1)).rotation_difference(vec.normalized()).to_euler(),(1,1,vec.length/length))
def solve(code,start,end,dog,rear,roll=0):
    a,b=lengths(dog,rear);x,y,z=start
    pose('tlapka'+code,end,(0,roll,0))
    target=v(end)
    if dog and rear:
        # Metatarsus and hock articulate separately from the stifle.
        hock=target+v((.106+roll*.06,0,.203-.075*roll))
        segment('pata'+code[-1],hock,target,.226)
        target=hock
    axis=target-v(start);d=max(.001,axis.length);axis.normalize()
    pole=v((-1 if rear else 1,0,0));pole=(pole-axis*pole.dot(axis)).normalized()
    along=min(a,(a*a+d*d-b*b)/(2*d))
    joint=v(start)+axis*along+pole*sqrt(max(0,a*a-along*along))
    segment('rameno'+code,start,joint,a)
    segment('holen'+code,joint,target,b)
def smooth(t):return t*t*(3-2*t)
def clamp(t):return min(1,max(0,t))
def stride_units(dog):return 64*3.98/240 if dog else 36*2.38/144
def paw(dog,u,rear,far,action):
    # Local -X is forward. As the root travels left the support leg moves
    # right relative to the body. The toe stays at one world point until lift-off.
    stance=.625 if dog else .50
    phase=(u+stance/2+.5*far+(.25 if dog and rear else .5 if rear else 0))%1
    stride=stride_units(dog)
    if phase<=stance:
        return stride*(phase-stance/2),0,0
    swing=(phase-stance)/(1-stance)
    offset=phase-stance/2-smooth(swing)
    lift=.156 if dog else .082
    if action=='rozbeh':
        swing=clamp(u/(.1875 if dog else .25))
        offset=u-.5*smooth(swing);lift*=.73
    if action=='zastav':
        swing=clamp(1-(1-u)/(.1875 if dog else .25))
        offset=u-.5-.5*smooth(swing);lift*=.73
    return stride*offset,lift*sin(pi*swing)**1.55,(.38 if dog else .24)*sin(tau*swing)*sin(pi*swing)
def animate(dog,action,u):
    walking=action in ('krok','rozbeh','zastav')
    phase=u if walking else 0
    s=sin(tau*u);q=cos(tau*u);idle=action=='pokoj'
    sit=1 if dog and idle else 1-smooth(u) if dog and action=='vstan' else 0
    turn=smooth(u) if action=='obrat' else 0
    sniff=(.5-.5*q) if action=='cuch' else 0
    leap=sin(pi*u)**2 if action=='skok' else 0
    wag=s if walking else sin(2*tau*u) if idle else 0
    bob=(.021 if dog else .019)*sin(2*tau*phase) if walking else .012*s if idle else 0
    theta=pi*turn
    pose('smer',rot=(0,0,theta))
    if dog:
        hip=.936-.56*sit-bob+.043*leap;front=.952+.021*sit+bob-.110*sniff
        pose('trup',(-.015-.105*sit,0,(hip+front)*.50),rot=(0,.7*sit-.126*sniff+bob,0),size=(1-.043*sit,1,1))
        pose('boky',(.456-.214*sit,0,hip))
        pose('krk',(-.58+.133*sit-.11*sniff,0,front+.23+.068*sit-.215*sniff),rot=(0,-.415+.28*sit-.958*sniff,0))
        head=(-.74+.242*sit-.225*sniff,0,front+.439+.185*sit-.676*sniff-bob*.55)
        yaw=.31+.698*sit+(.20*s if idle else 0)+.16*sniff*s
        pose('chvost',(.694-.247*sit,0,hip-.124-.065*sit),rot=(0,.052-.07*wag+.014*sit,.70*wag*(1-.59*sit)+.88*sit))
    else:
        hip=.513+bob;front=.495+bob-.083*sniff
        pose('trup',(0,0,hip));pose('boky',(.349,0,hip-.012))
        head=(-.498,0,front+.176-.163*sniff+(.038*s if idle else 0))
        yaw=.21+(.095+.095*s if idle else .042*s)
        pose('chvost',(.69,0,hip-.119))
    pose('hlava',head,(.106*s if idle else .024*wag,.025-.81*sniff+.095*sit+.024*wag,yaw*(1-2*turn)))
    for side,f in zip('LP',(-1,1)):
        pose('ucho'+side,(.093,f*.317,.064) if dog else (.105,f*.193,.300),(.10*f,.103*wag-.173*sniff-.14*leap,-.086*f))
        blink=.13 if idle and .44<u<.55 else 1
        pose('oko'+side,(-.36,f*.221,.065) if dog else (-.292,f*.226,.078),size=(1,1,blink))
        for rear in [False,True]:
            code=('zadna' if rear else 'predna')+side
            x=(.449-.189*sit if rear else -.455) if dog else (.362 if rear else -.323)
            z=(hip if rear else front)-(.068 if dog and rear else 0 if dog else .129)
            y=f*((.207 if rear else .186+.06*sit) if dog else .218)
            lift=roll=0
            dx=-.25*f*stride_units(dog)*(1-sit) if dog and rear else 0
            py=y
            if walking:
                dx,lift,roll=paw(dog,u,rear,f>0,action)
            if action=='obrat':
                # Four short pivot steps. Move each foot only while it is raised.
                lag=0 if (rear==(f<0)) else .5
                t=3.5*u-lag;step=math.floor(t)
                def planted(i):
                    a=clamp((i+lag+.25)/3.5) if 0<i<3 else clamp(i/3)
                    da=pi*smooth(a)-theta
                    px=x+dx*(1-2*a)
                    return v((px*cos(da)-y*sin(da),px*sin(da)+y*cos(da)))
                p=clamp((t-step-.1)/.8)
                foot=planted(step).lerp(planted(step+1),smooth(p))
                dx=foot.x-x;py=foot.y
                lift=(.135 if dog else .067)*sin(pi*p) if 0<=step<3 else 0
            if leap:
                lift=leap*(.159 if rear else .125)
                dx+=leap*(.132 if rear else -.156)*cos(pi*u)
            px=x+dx+(-.125*f if not rear else .031*f)*sit-(.225 if rear else .177)*sit
            if dog and action=='vstan':
                # Stagger the feet as the hindquarters rise.
                t=clamp((u-(.12 if rear else 0)-(.37 if f>0 else 0))/.49)
                seated=.035+.031*f if rear else -.632-.125*f
                standing=.449-.25*f*stride_units(dog) if rear else -.455
                px=seated+(standing-seated)*smooth(t)
                if not rear:py=f*(.246-.06*smooth(t))
                lift=.081*sin(pi*t)
            solve(code,(x,y,z),(px,py,(.084 if dog else .044)+lift),dog,rear,roll)
def build(dog):
    global frame
    kind='psik' if dog else 'skrecok'
    w,h,scale,base=(240,184,3.98,151) if dog else (144,112,2.38,91)
    begin(kind,w,h,scale,base);face(dog);body(dog)
    clips={};frame=1
    for name,count in [('pokoj',20),('vstan',10 if dog else 0),('krok',32 if dog else 16),('rozbeh',6 if dog else 4),('zastav',6 if dog else 4),('skok',12),('cuch',16),('obrat',20)]:
        if not count:continue
        sc.timeline_markers.new(name,frame=frame);clips[name]=[frame-1,count]
        for j in range(count):
            u=j/(count if name in ['pokoj','krok','cuch'] else count-1)
            if name=='rozbeh':u=j/(32 if dog else 16)
            if name=='zastav':u=1-(count-j)/(32 if dog else 16)
            animate(dog,name,u);frame+=1
    sc.frame_start=1;sc.frame_end=frame-1;sc.frame_set(1)
    sc['atlas']=json.dumps(dict(cells=clips,w=w,h=h,base=base,stride=round(w/scale*stride_units(dog),4)))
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
        for i in [1,39 if scene.name=='psik' else 23,95 if scene.name=='psik' else 57,scene.frame_end-9]:
            scene.frame_set(i);scene.render.filepath=str(out/scene.name/('%04d.png'%i))
            bpy.ops.render.render(write_still=True)
    else:
        scene.render.filepath=str(out/scene.name)+'/'
        bpy.ops.render.render(animation=True)
