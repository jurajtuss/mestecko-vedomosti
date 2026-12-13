"""Blender 4.3.2 • offline výroba. blender -b -t 6 -P tools/zvieratka/model.py -- --output /tmp/dielna
Scény majú vlastné kamery, kostry a svetlo. V súbore nie sú externé textúry."""
import bpy, math, sys, argparse, json, random
from math import sin,cos,pi,sqrt,acos,atan2
from mathutils import Vector, Euler
from pathlib import Path
cli=argparse.ArgumentParser()
cli.add_argument('--output',type=Path,required=True)
cli.add_argument('--only',nargs='+',help='Render selected scenes after building the full project')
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
    if kind=='macka':
        for i in range(10):bone('prstenec'+str(i),'smer')
    if kind in ('papagaj','rybicky'):
        for sign in 'LP':
            bone('kridlo'+sign,'smer')
        bone('vejar','chvost')
        if kind=='papagaj':
            for side in 'LP':bone('noha'+side,'smer')
    if kind in ('psik','skrecok','macka'):
        for side in ['L','P']:
            for name in ['ucho','oko']:bone(name+side,'hlava')
            if kind!='skrecok':bone('pata'+side,'smer')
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
def stride_units(dog):
    if sc.name=='macka':return 64*4.64/256
    return 64*3.98/240 if dog else 36*2.38/144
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
    groom=sin(pi*u)**2 if action=='cisti' else 0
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
        hip=.513+bob;front=.495+bob-.083*sniff+.115*groom
        pose('trup',(0,0,hip+.044*groom),rot=(0,.186*groom,0));pose('boky',(.349,0,hip-.012))
        head=(-.498+.058*groom,0,front+.176-.163*sniff+(.038*s if idle else 0))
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
            if groom and not rear:
                px-=groom*(.384+.038*f)
                py*=1-.54*groom
                lift=groom*(.485+.091*sin(3*tau*u+.65*f))
            solve(code,(x,y,z),(px,py,(.084 if dog else .044)+lift),dog,rear,roll)
def build(dog):
    global frame
    kind='psik' if dog else 'skrecok'
    w,h,scale,base=(240,184,3.98,151) if dog else (144,112,2.38,91)
    begin(kind,w,h,scale,base);face(dog);body(dog)
    clips={};frame=1
    for name,count in [('pokoj',20),('vstan',10 if dog else 0),('krok',32 if dog else 16),('rozbeh',6 if dog else 4),('zastav',6 if dog else 4),('skok',12),('cuch',16),('obrat',20),('cisti',0 if dog else 18)]:
        if not count:continue
        sc.timeline_markers.new(name,frame=frame);clips[name]=[frame-1,count]
        for j in range(count):
            u=j/(count if name in ['pokoj','krok','cuch'] else count-1)
            if name=='rozbeh':u=j/(32 if dog else 16)
            if name=='zastav':u=1-(count-j)/(32 if dog else 16)
            animate(dog,name,u);frame+=1
    sc.frame_start=1;sc.frame_end=frame-1;sc.frame_set(1)
    sc['atlas']=json.dumps(dict(cells=clips,w=w,h=h,base=base,stride=round(w/scale*stride_units(dog),4)))
    sc.render.filepath='//'+kind+'/'
    return sc
scenes=[build(True),build(False)]
# The tabby coat follows the individual joints. The tail has ten curved sections.
tab=mat('ryšavá','df903d',1);tiger=mat('kresba srsti','ad5321',1)
jade=mat('zelenožltá dúhovka','c5b357');peach=mat('ružový ňufák','c66e56')
def tuft(b,p,r,m,n,L,flow=(.78,0,-.7),rot=(0,0,0)):
    oval(b,p,r,m,rot)
    coat(b,p,r,m,n,L,flow,rot,.13)
def ring(b,x,rx,ry,rz,a,m):
    points=[];width=[]
    for i in range(17):
        t=(i/16-.5)*a
        points.append((x+.036*sin(t*3),ry*sin(t),rz*cos(t)))
        width.append(.008+rx*sin(pi*i/16)**.6)
    lock(b,points,width,m,'žíhanie')
def cat():
    begin('macka',256,160,4.64,132)
    sc.cycles.samples=36 if args.sample else 72
    for m in [tab,tiger]:
        palette[m]=[]
        for k in [.62,.81,.94,1.05,1.27]:
            q=m.copy();bs=q.node_tree.nodes.get('Principled BSDF')
            q.node_tree.links.remove(bs.inputs['Base Color'].links[0])
            color=[min(1,x*k) for x in m.diffuse_color[:3]]+[1]
            bs.inputs['Base Color'].default_value=color
            bs.inputs['Emission Color'].default_value=color;bs.inputs['Emission Strength'].default_value=.14
            palette[m].append(q)
    tuft('trup',(0,0,0),(.824,.308,.342),tab,2560,.081)
    tuft('boky',(0,0,0),(.392,.343,.383),tab,960,.073)
    tuft('krk',(0,0,0),(.305,.288,.390),tab,700,.063)
    tuft('krk',(-.155,0,-.102),(.172,.25,.314),cream,370,.05)
    for i in range(5):
        x=-.51+.213*i;r=sqrt(1-(x/.843)**2)
        ring('trup',x,.023,r*.303,r*.332,3.8 if i%2 else 4.7,tiger)
    for i in [-1,0,1]:
        ring('boky',i*.154,.026,.34*(1-.094*abs(i)),.385*(1-.094*abs(i)),4.36,tiger)
    h='hlava'
    tuft(h,(0,0,0),(.365,.376,.338),tab,1030,.045)
    for i in [-1,0,1]:
        lock(h,[(-.337,i*.092,.102),(-.272,i*.133,.21),(-.14,i*.146,.293),(.018,i*.16,.312)],
             [.006,.024,.027,.016],tiger,'čelo')
    for s,f in zip('LP',(-1,1)):
        ear='ucho'+s
        for inside in [False,True]:
            x=-.072 if inside else 0
            lock(ear,[(x,0,0),(x,.028*f,.094),(x+.018,.118*f,.23),(x+.035,.131*f,.268)],
                 [.097,.082,.026,.004] if inside else [.154,.115,.046,.006],peach if inside else tab,'uško')
        for k in range(2):
            lock(h,[(-.21,.308*f,-.045-.052*k),(-.088,.362*f,.016-.052*k),(.056,.364*f,.061-.052*k)],[.006,.021,.009],tiger,'líce')
        tuft(h,(-.295,.111*f,-.121),(.135,.157,.109),white,160,.032)
        for k in (-1,0,1):
            lock(h,[(-.369,f*.19,-.1),(-.358,f*.32,-.085+.035*k),(-.398,f*.537,-.125+.076*k)],[.006,.005,.001],cream,'fúzik')
        eye='oko'+s
        for x,r,col in [(0,(.046,.078,.073),tiger),(-.014,(.042,.069,.061),jade),(-.047,(.021,.029,.062),black)]:
            oval(eye,(x,0,0),r,col)
        oval(eye,(-.067,-.012,.03),(.011,.013,.012),spark)
        lock(h,[(-.347,f*.098,.029),(-.348,f*.169,.015),(-.299,f*.244,.046)],[.006,.014,.006],dark,'viečko')
        for rear in [False,True]:
            code=('zadna' if rear else 'predna')+s
            a,b=lengths(True,rear)
            up='rameno'+code;lo='holen'+code;foot='tlapka'+code
            r=.174 if rear else .106
            tuft(up,(0,0,-.36*a),(r*1.21,r,a*.76),tab,400,.065,(0,0,-1))
            tuft(lo,(0,0,-.48*b),(.084,.076,b*.62),tab,190,.049,(0,0,-1))
            for z in [.21,.47,.69]:
                oval(lo,(0,0,-b*z),(.087,.079,.023),tiger)
            if rear:tuft('pata'+s,(0,0,-.098),(.068,.063,.149),cream,120,.036)
            tuft(foot,(-.046,0,0),(.133,.091,.080),cream,130,.036)
            for k in (-1,0,1):oval(foot,(-.111,k*.041,-.021),(.067,.041,.056),white)
    oval(h,(-.424,0,-.076),(.037,.068,.035),peach,taper=.42)
    for i in range(10):
        b='prstenec'+str(i)
        r=.117-.0018*i
        tuft(b,(.073,0,0),(.137,r,r),cream if i==9 else tab,120,.043,(1,0,-.32))
        if i<9:oval(b,(.045,0,0),(.05,r+.004,r+.004),tiger)
    def animate_cat(key,u):
        idle=key=='pokoj';walk=key in ('krok','rozbeh','zastav')
        rest=1 if idle else 1-smooth(u) if key=='vstan' else 0
        stretch=sin(pi*u)**2 if key=='cuch' else 0
        turn=smooth(u) if key=='obrat' else 0
        theta=pi*turn;leap=sin(pi*u)**2 if key=='skok' else 0
        s=sin(tau*u);bob=.027*sin(2*tau*u) if walk else 0
        breath=.020*s if idle else 0
        hip=.879-.448*rest+.076*stretch-bob
        chest=.909-.48*rest-.481*stretch+bob+breath
        pose('smer',rot=(0,0,theta))
        pose('trup',(-.038,.22*rest,(chest+hip)/2+.044*rest),(.045*rest,(chest-hip)*.81,-.44*rest),size=(1-.125*rest,1+.11*rest,1+.30*rest))
        pose('boky',(.469+.058*rest,-.031*rest,hip+.055*rest),size=(1,1+.18*rest,1+.19*rest))
        pose('krk',(-.524,.022*rest,chest+.152-.105*rest),(0,-.441-.217*stretch,0))
        pose('hlava',(-.718+.145*rest-.19*stretch,-.38*rest,chest+.395-.392*rest-.159*stretch-.53*bob),
             (rest*.235,-.043-.225*rest-.29*stretch,(.45+.84*rest+.13*stretch)*(1-2*turn)))
        # Blend the curled and walking centre lines before placing each joint.
        pt=v((.725-.05*rest,-.035*rest,hip-.037-.129*rest))
        for i in range(10):
            t=i/9
            a=(-.20+.32*sin(tau*(u+t*.32))*(s*s if walk else 0))*(1-rest)+(-1.06-min(t*3,1)*1.99)*rest
            pitch=(-.84-.889*t+.12*sin(tau*t)+.145*s*(1-t) if walk else -.84-.889*t+.12*sin(tau*t))
            pitch=pitch*(1-rest)+rest*(.166 if i<3 else 0)
            step=v((cos(a)*cos(pitch),sin(a)*cos(pitch),-sin(pitch)))
            pose('prstenec'+str(i),pt,(0,pitch,a))
            pt+=step*(.136+.030*rest)
        for sgn,f in zip('LP',(-1,1)):
            pose('ucho'+sgn,(.013,.216*f,.212),(-.08*f-.265*f*rest*max(0,sin(2*tau*u))**8,.094*stretch,0))
            pose('oko'+sgn,(-.326,f*.182,.034),size=(1.05-.97*rest,1.10,1.13-1.08*rest))
            for rear in [False,True]:
                code=('zadna' if rear else 'predna')+sgn
                x=.469 if rear else -.462
                y=f*(.182 if rear else .154)
                z=hip-.044 if rear else chest
                dx=-.25*f*stride_units(True) if rear else 0
                lift=roll=0;py=y
                if walk:dx,lift,roll=paw(True,u,rear,f>0,key)
                if key=='obrat':
                    lag=0 if rear==(f<0) else .5
                    k=3.5*u-lag;j=math.floor(k)
                    def anchor(i):
                        q=clamp(i/3);t=pi*smooth(q)-theta
                        px=x+dx*(1-2*q)
                        return v((px*cos(t)-y*sin(t),px*sin(t)+y*cos(t)))
                    a=clamp((k-j-.1)/.8)
                    target=anchor(j).lerp(anchor(j+1),smooth(a))
                    dx,py=target.x-x,target.y
                    lift=.131*sin(pi*a) if 0<=j<3 else 0
                progress=1-rest
                if key=='vstan':
                    t=clamp((u-(.23 if rear else 0)-(.25 if f>0 else 0))/.49)
                    progress=smooth(t);lift=.079*sin(pi*t)
                px=(x+dx)*progress+(.355 if rear else -.697)*(1-progress)
                py=py*progress+(.13*f-(.12 if rear else .26))*(1-progress)
                if not rear:
                    a=clamp(min(u,1-u)/.26) if key=='cuch' else 0
                    px-=.531*smooth(a);lift+=.104*sin(a*pi)
                lift+=leap*(.143 if rear else .14)
                solve(code,(x,y,z),(px+leap*(.107 if rear else -.144)*cos(pi*u),py,.084+lift),True,rear,roll)
    return clips(256,160,132,64,animate_cat,[('pokoj',20),('vstan',16),('krok',32),('rozbeh',6),('zastav',6),('skok',12),('cuch',22),('obrat',20)])
def clips(w,h,base,stride,animate,rows):
    global frame
    frame=1;cells={}
    for key,count in rows:
        sc.timeline_markers.new(key,frame=frame);cells[key]=[frame-1,count]
        for j in range(count):
            u=j/(count if key in ['krok','pokoj','cuch'] or key.startswith('plav') else count-1)
            if key=='rozbeh':u=j/32
            if key=='zastav':u=1-(count-j)/32
            animate(key,u);frame+=1
    sc.frame_start=1;sc.frame_end=frame-1;sc.frame_set(1)
    sc['atlas']=json.dumps(dict(cells=cells,w=w,h=h,base=base,stride=stride))
    sc.render.filepath='//'+sc.name+'/'
    return sc
samples={'psik':[1,40],'skrecok':[1,23,101],'macka':[1,29,41,85,104,125]}
scenes.append(cat())

# A small yellow-faced parrot. Each foot wraps around the horizontal perch.
def parrot():
    begin('papagaj',144,144,2.88,106)
    sc.cycles.samples=28 if args.sample else 56
    green=mat('olivová','79903a',1);leaf=mat('krytky','57782b',1)
    lime=mat('lem pera','b1b94c',1);pine=mat('letky','355636',1)
    sun=mat('kanáriková','ffd247',1);amber=mat('čelo','fab628',1)
    claw=mat('prsty','986348');beak=mat('zobák','ea9847')
    oval('trup',(.015,0,.68),(.363,.347,.579),green,(0,-.52,0),taper=.17)
    oval('trup',(-.132,0,.687),(.294,.309,.471),sun,(0,-.48,0))
    oval('krk',(-.218,0,1.008),(.318,.319,.353),sun)
    h='hlava'
    oval(h,(0,0,0),(.366,.34,.36),green)
    oval(h,(-.127,0,.012),(.29,.335,.325),sun)
    oval(h,(-.308,0,.027),(.13,.229,.181),amber)
    lock(h,[(-.337,0,-.063),(-.431,0,-.078),(-.499,0,-.099),(-.54,0,-.177),(-.514,0,-.277)],
         [.107,.124,.091,.056,.009],beak,'horná čeľusť')
    oval(h,(-.425,0,-.19),(.089,.088,.063),dark)
    for sign,f in zip('LP',(-1,1)):
        oval(h,(-.239,.255*f,.041),(.093,.071,.093),honey)
        oval(h,(-.257,.268*f,.042),(.077,.071,.078),black)
        oval(h,(-.311,.313*f,.073),(.018,.014,.017),spark)
        for k in range(3):
            oval(h,(-.206+k*.053,.29*f,-.10-k*.031),(.016,.017,.031),amber,(0,-.47,0))
        wing='kridlo'+sign
        oval(wing,(.193,.032*f,-.224),(.262,.145,.49),leaf,(0,-.726,0),taper=.36)
        for j in range(6):
            oval(wing,(.305+j*.041,.091*f,-.445+j*.044),(.060,.044,.39-j*.013),[pine,leaf,green][j%3],(0,-.68-.041*j,0),taper=.57)
        for row in range(3):
            for j in range(5-row):
                x=.016+.09*j+.081*row;z=-.24+.063*j-.10*row
                y=.121+.056*sin((j+1)*pi/6)-row*.018
                oval(wing,(x,y*f,z),(.076,.030,.129),lime,(0,-.63,0),taper=.22)
                oval(wing,(x,(y+.011)*f,z+.028),(.072,.029,.109),green if (j+row)%2 else leaf,(0,-.63,0),taper=.3)
        foot='noha'+sign
        lock(foot,[(.043,0,.271),(0,0,.094),(-.02,0,.027)],[.051,.032,.039],claw,'behák')
        for side in (-1,1):
            for j in (-1,1):
                lock(foot,[(0,0,.043),(side*.071,.036*j,.012),(side*.093,.061*j,-.027),(side*.08,.079*j,-.079)],
                    [.025,.024,.016,.005],claw,'úchop')
    for j in range(-2,3):
        oval('chvost',(.345,.061*j,-.277),(.064,.061,.551-.071*abs(j)),[pine,green,leaf,green,pine][j+2],(0,-.856+.028*j,0),taper=.41)
    def animate_bird(key,u):
        bob=sin(tau*u)
        hop=sin(pi*u)**2 if key=='prelet' else 0
        flap=sin(pi*u)**2 if key=='kridla' else hop*.43
        tilt=sin(tau*u)*sin(pi*u) if key=='hlada' else 0
        angle=.062*bob if key=='pokoj' else .04*flap
        pose('smer')
        pose('trup',(0,0,0),(0,angle*.45,0))
        pose('krk',(0,0,0),(0,angle*.50,0))
        pose('hlava',(-.331+.022*bob,0,1.245+.023*bob),(.22*tilt,-.046-.27*tilt,.456+.87*tilt+.112*bob))
        pose('chvost',(.34,0,.331),(0,.074*bob+.16*hop,0))
        for sign,f in zip('LP',(-1,1)):
            pose('kridlo'+sign,(-.045,.244*f,.926),(.9*flap*f,.046*bob-.67*flap,.03*f))
            pose('noha'+sign,(.039+f*.102,.083*f,.015+hop*.089),(0,hop*f*.24,0))
    return clips(144,144,106,0,animate_bird,[('pokoj',18),('hlada',24),('kridla',16),('prelet',10)])
samples['papagaj']=[1,25,51,63]
scenes.append(parrot())

# Goldfish. Colour keys select three separate sets of poses in the shared atlas.
def goldfish():
    begin('rybicky',104,72,3.55,36)
    sc.cycles.samples=24 if args.sample else 50
    colors=[('ffa91e','ffd974','e08313','ffe4a3'),('ec6620','ffad34','c84a17','ffdc95'),('f4b530','ffec94','d78422','fff5cc')]
    pigments=[mat(n,c) for n,c in zip(['šupiny','odlesk vody','chrbát','závoj'],colors[0])]
    body,shine,back,silk=pigments
    for m in pigments:
        bs=m.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Roughness'].default_value=.5
    oval('trup',(-.181,0,0),(.775,.312,.381),body)
    oval('trup',(-.212,0,.178),(.657,.261,.211),back)
    oval('trup',(-.239,0,-.183),(.621,.266,.223),shine)
    oval('hlava',(-.627,0,.016),(.422,.337,.343),body)
    oval('hlava',(-.799,0,-.088),(.228,.251,.199),shine)
    oval('hlava',(-1.027,0,-.043),(.057,.118,.054),back)
    for sign,f in zip('LP',(-1,1)):
        oval('hlava',(-.787,.284*f,.064),(.116,.055,.114),shine)
        oval('hlava',(-.81,.307*f,.066),(.084,.049,.090),black)
        oval('hlava',(-.842,.350*f,.097),(.026,.017,.024),spark)
        lock('hlava',[(-.53,.252*f,.246),(-.431,.319*f,.087),(-.455,.324*f,-.089),(-.517,.255*f,-.217)],
             [.006,.018,.022,.005],back,'žiabre')
        for row in [-1,0,1]:
            for i in range(5):
                x=-.305+.143*i+.046*abs(row);z=.135*row
                y=.31*sqrt(max(.025,1-((x+.181)/.775)**2-(z/.38)**2))
                oval('trup',(x,y*f,z),(.078,.017,.067),shine if (i+row)%3 else body)
        wing='kridlo'+sign
        for j in range(5):
            oval(wing,(.125,.105*f,-.058-j*.034),(.188,.037,.057),silk if j%3==0 else shine,(0,.24+.116*j,.52*f))
    for j in range(8):
        oval('trup',(-.309+.08*j,0,.376),(.074,.042,.254-.015*j),shine if j%3 else body,(0,.66,0),taper=-.46)
    oval('chvost',(.224,0,0),(.342,.184,.198),body)
    for f in [-1,1]:
        for i in range(8):
            tilt=.18+.11*i
            oval('vejar',(.279,-.044*f,f*(.083+.032*i)),(.392-.006*i,.041,.070),
                 [shine,body,silk,shine][i%4],(0,-f*tilt,-.17*f))
    def move_fish(key,u):
        idx=int(key[-1])
        turn=key.startswith('obrat')
        if u==0:
            for m,hexcolor in zip(pigments,colors[idx]):
                socket=m.node_tree.nodes.get('Principled BSDF').inputs['Base Color']
                socket.default_value=linear(hexcolor)
                socket.keyframe_insert('default_value',frame=frame)
        if u==1 or (not turn and u==15/16):
            for m in pigments:
                m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].keyframe_insert('default_value',frame=frame)
        bend=sin(tau*u)
        yaw=smooth(u)*pi if turn else .068*bend
        pose('smer',rot=(0,.054*bend,yaw))
        pose('hlava',rot=(0,0,-.07*bend))
        pose('trup')
        pose('chvost',(.246,0,0),(0,.068*bend,.37*bend+.51*sin(pi*u) if turn else .366*bend))
        pose('vejar',(.432,0,0),(0,0,.411*sin(tau*u-.43)))
        for sign,f in zip('LP',(-1,1)):
            pose('kridlo'+sign,(-.387,.276*f,-.145),(.253*bend*f,.138*bend,.349*bend*f))
    return clips(104,72,36,0,move_fish,[(s+str(i),16) for i in range(3) for s in ('plav','obrat')])
samples['rybicky']=[1,6,24,33,65]
scenes.append(goldfish())

bpy.context.window.scene=scenes[0]
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Zvieratka_doma.blend'),compress=True)
for scene in scenes:
    print('Blender',bpy.app.version_string,scene.name,scene['atlas'],str(out),flush=True)
    (out/scene.name).mkdir(exist_ok=True)
    (out/(scene.name+'.json')).write_text(scene['atlas'])
    if args.build or (args.only and scene.name not in args.only):continue
    bpy.context.window.scene=scene
    if args.sample:
        for i in samples[scene.name]:
            scene.frame_set(i);scene.render.filepath=str(out/scene.name/('%04d.png'%i))
            bpy.ops.render.render(write_still=True)
    else:
        scene.render.filepath=str(out/scene.name)+'/'
        bpy.ops.render.render(animation=True)
