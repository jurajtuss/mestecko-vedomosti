"""Blender background authoring tool for the town map. Coordinates in local illustration units."""
import bpy, math, sys, os, json, argparse, base64, re, bmesh, numpy as np
from pathlib import Path
from math import sin,cos,pi,sqrt,radians as rad,atan2
from mathutils import Vector as V, Matrix as M,Quaternion
p=argparse.ArgumentParser()
p.add_argument('--root',type=Path,required=True)
p.add_argument('--out',type=Path,required=True)
p.add_argument('--frames',default='1,13,25,33,40,52,66,79,141')
p.add_argument('--save',action='store_true');p.add_argument('--seed',type=int,default=173)
p.add_argument('--samples',type=int,default=16)
p.add_argument('--layer',choices=['ochre','lagoon','moon','cap','glasses','visor'],default='ochre')
p.add_argument('--version',required=True,help="Current stable Blender, checked before production")
arg=p.parse_args(sys.argv[sys.argv.index('--')+1:])
assert bpy.app.version_cycle=='release' and tuple(map(int,arg.version.split('.')))==bpy.app.version[:] and bpy.app.version[:]>=(5,3,1),bpy.app.version
suit=arg.layer in ('moon','visor')
overlay=arg.layer in ('cap','glasses','visor')
teal=arg.layer=='lagoon'
out=arg.out.resolve();out.mkdir(exist_ok=True,parents=True)
atlas=arg.root.resolve()/'assets/ozdoby.webp.js'
assert atlas.exists()
(out/'source.webp').write_bytes(base64.b64decode(re.search('base64,([^"]+)',atlas.read_text())[1]))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.name='Námestie • prieskumník'
sc.render.engine='CYCLES';sc.cycles.samples=arg.samples;sc.cycles.seed=arg.seed;sc.cycles.use_denoising=False
sc.cycles.max_bounces=1;sc.cycles.use_adaptive_sampling=False
sc.render.film_transparent=True; sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA'
sc.render.resolution_percentage=100;sc.render.resolution_x=160;sc.render.resolution_y=208
sc.render.fps=32;sc.view_settings.view_transform='Standard';sc.render.use_persistent_data=True
sc.render.image_settings.compression=20
scene=sc
X=lambda a:M.Rotation(a,4,'X')
Y=lambda a:M.Rotation(a,4,'Y')
Z=lambda a:M.Rotation(a,4,'Z')
T=lambda v:M.Translation(V(v))
I=M.Identity(4)
cam=bpy.data.objects.new('Mapa • ortografická',bpy.data.cameras.new('Mapa'))
sc.collection.objects.link(cam);sc.camera=cam;cam.data.type='ORTHO';# The pavement is an ellipse on the map. Project the walking plane by its
# measured 25:59 ratio, keeping vertical character scale and the same foot origin.
tilt=math.atan(25/59)
sc.render.pixel_aspect_x=1/cos(tilt);sc.render.pixel_aspect_y=1
cam.data.ortho_scale=312*cos(tilt)
cam.rotation_euler=(pi/2-tilt,0,0);cam.location=(0,-600*cos(tilt),118+600*sin(tilt));cam.data.clip_end=1600
world=sc.world=bpy.data.worlds.new("Teplá obloha");world.color=(.32,.33,.36)
print('EXPORT',bpy.app.version_string,sc.name,arg.seed,cam.data.ortho_scale,sc.render.resolution_x,sc.render.resolution_y,str(out),flush=True)
def sun(vec,power,tint):
 d=bpy.data.lights.new('Denné svetlo','SUN');d.energy=power;d.angle=rad(8);d.color=tint
 o=bpy.data.objects.new(d.name,d);sc.collection.objects.link(o);o.rotation_euler=V(vec).to_track_quat('Z','Y').to_euler()
sun((-.54,-.74,1),2.6,(1,.91,.77));sun((.65,.6,.7),2.4,(1,.89,.69))
tex=bpy.data.images.load(str(out/'source.webp'));tex.pack()
src=np.array(tex.pixels[:],dtype='f').reshape(1024,1024,4)[::-1][773:1019,80:175]
mats={}
def material(h):
 if overlay:
  if h.startswith('+'): h=h[1:]
  else:
   if 'matte' not in mats:
    m=bpy.data.materials.new('matte');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
    nt.links.new(nt.nodes.new('ShaderNodeHoldout').outputs[0],nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    mats['matte']=m
   return mats['matte']
 if h in mats:return mats[h]
 mat=bpy.data.materials.new('Ilustrácia' if h=='face' else h);mats[h]=mat
 mat.use_nodes=True;nt=mat.node_tree;nt.nodes.clear();n=nt.nodes.new;link=nt.links.new
 if h=='face':
  inp=n('ShaderNodeTexImage');inp.image=tex;inp.interpolation='Linear';c=inp.outputs[0]
 else:
  rgb=[int(h[i:i+2],16)/255 for i in [0,2,4]]
  rgb=tuple(((a+.055)/1.055)**2.4 for a in rgb)+(1,)
  mat.diffuse_color=rgb;inp=n('ShaderNodeRGB');inp.outputs[0].default_value=rgb;c=inp.outputs[0]
 diff=n('ShaderNodeBsdfDiffuse');link(c,diff.inputs[0]);em=n('ShaderNodeEmission');link(c,em.inputs[0])
 mix=n('ShaderNodeMixShader');mix.inputs[0].default_value=.84 if h=='face' else .27;link(diff.outputs[0],mix.inputs[1]);link(em.outputs[0],mix.inputs[2])
 link(mix.outputs[0],n('ShaderNodeOutputMaterial').inputs[0])
 return mat
boneDefs={};chunks={};obb={}
def bone(k,start,end,parent=None):
 boneDefs[k]=(V(start),V(end),parent)
bone('Pelvis',(0,0,98),(0,0,111));bone('Spine',(0,0,111),(0,0,147),'Pelvis')
bone('Chest',(0,0,147),(0,0,172),'Spine');bone('Neck',(0,0,172),(0,0,183),'Chest');bone('Head',(0,0,183),(0,0,230),'Neck')
bone('Compass',(0,-17,166),(0,-21,139),'Chest');bone('Binoculars',(0,-17,158),(0,-24,112),'Chest')
for side in [-1,1]:
 s=str(side)
 bone('Thigh'+s,(15*side,0,98),(15*side,0,57),'Pelvis');bone('Shin'+s,(15*side,0,57),(15*side,0,16),'Thigh'+s)
 bone('Foot'+s,(15*side,0,16),(15*side,-20,4),'Shin'+s)
 bone('Upper'+s,(29*side,0,160),(29*side,0,124),'Chest')
 bone('Fore'+s,(29*side,0,124),(29*side,0,94),'Upper'+s)
 bone('Hand'+s,(29*side,0,94),(29*side,0,76),'Fore'+s)
def geo(k,h,verts,faces,uv=None,weights=None):
 vv,ff,uvs,mm,ww=chunks.setdefault(k,([],[],[],[],[]));b=len(vv)
 vv.extend(verts);ff.extend([tuple(q+b for q in face) for face in faces])
 uvs.extend(uv or [(0,0)]*len(verts));mm.extend([h]*len(faces))
 ww.extend(weights or [{k:1.} for v in verts])
def grid(k,h,rings,uv=None,body=None):
 n=len(rings[0]);v=sum(rings,[]);f=[]
 for j in range(len(rings)-1):
  for i in range(n):
   a=j*n+i;b=j*n+(i+1)%n;f.append((a,b,b+n,a+n))
 f.extend([tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))])
 geo(k,h,v,f,uv,[body(p) for p in v] if body else None)
def loft(k,h,rows,n=24,xf=I,body=None):
 rings=[]
 for z,x,y,rx,ry,*extra in rows:
  exp=extra[0] if extra else 1
  def curve(a):return math.copysign(abs(a)**exp,a)
  rings.append([tuple(xf@V((x+rx*curve(cos(2*pi*i/n)),y+ry*curve(sin(2*pi*i/n)),z))) for i in range(n)])
 grid(k,h,rings,body=body)
def egg(k,h,pos,d,rot=I,n=18,l=10):
 x,y,z=d;loft(k,h,[(z*sin(a),0,0,x*cos(a),y*cos(a)) for a in np.linspace(-1.51,1.51,l)],n,T(pos)@rot)
def rod(k,h,a,b,r,r2=None,n=12):
 v=V(b)-V(a);m=T(a)@v.to_track_quat('Z','Y').to_matrix().to_4x4()
 if r2 is None:r2=r
 loft(k,h,[(0,0,0,r,r),(v.length,0,0,r2,r2)],n,m)
def line(k,h,points,r,n=10):
 for a,b in zip(points,points[1:]):rod(k,h,a,b,r,n=n)
 for v in points[1:-1]:egg(k,h,v,(r,r,r),n=n,l=6)
def smooth(p):
 a=max(0,min(1,p));return a*a*(3-2*a)
def weights(a,b,t):
 t=smooth(t);return {a:1-t,b:t}
def trunk(p):
 z=p[2]
 return weights('Pelvis','Spine',(z-105)/18) if z<135 else weights('Spine','Chest',(z-136)/20)
# A closed sculpted head with texture coordinates from the game's original painting.
def head():
 rings=[];uv=[];n=112
 for row in range(65,0,-1):
  ids=np.nonzero(src[row,:,3]>.61)[0];l,r=ids.min()+.9,ids.max()-.9
  mid=.5*(l+r);rx=(r-l)*.5
  forface=[]
  for j in range(n):
   a=2*pi*j/n;front=cos(a);u=sin(a);x=mid-47.5+rx*u;z=246-row*1.045
   ry=32.8*max(.015,1-((row-32)/35.7)**2)**.56
   if row>=50:ry*=1-.15*smooth((row-50)/16)
   y=2-ry*front
   if front>0:
    y-=3.9*math.exp(-((x-1)/5.7)**2-((row-49)/4)**2)
    y-=2.2*math.exp(-((row-22)/8)**2)
    y-=.9*(sin(x*.35+row*.16)+cos(row*.42))*smooth((33-row)/10)
   if front<0:y-=2.4*front
   if row>56 and abs(x)>13:x*=.94
   forface.append((x,y,z))
   tu=mid+.5+rx*math.copysign(abs(u)**1.055,u)
   if front<0:tu=l+1.5 if u<0 else r-1.5
   tv=row+.5
   if front<0:
    tv=13+min(row,56)*.22+1.7*sin(a*7+row*.16)
    tu=47+u*26
   uv.append(((80+tu)/1024,1-(773+tv)/1024))
  rings.append(forface)
 grid('Head','face',rings,uv)
head()
skin='F3AA6B';skin2='D88146';shirt='419FAB' if teal else 'E79928';edge='73441F';pants='63432E';shade='412B22';gold='DAA454';green='646729'
loft('Neck','D48145',[(159,0,0,13,11),(168,0,0,10,10),(181,0,1,9,10),(192,0,1,12,10)])
# Shirt folds, neck edging and backpack.
loft('Spine',shirt,[(106,0,0,25,17),(108,0,0,27,18),(112,-.5,0,26,17.4),(114,0,0,26.7,17.5),(119,.5,0,24.5,16),(134,0,0,24,16),(147,0,0,26,17.6),(157,0,0,29,17),(164,0,0,28,15),(169,0,0,22,12),(173,0,0,11,10)],36,body=trunk)
loft('Chest','1B6170' if teal else 'AF631E',[(168,0,0,15,12),(170,0,0,14.2,12.4),(173,0,0,12,10.4)])
loft('Chest','84CFD0' if teal else 'F6BD58',[(170,0,0,14.5,12.6),(172,0,0,14.1,12),(173,0,0,12.2,10.9)])
loft('Spine','257082' if teal else 'CA771B',[(106,0,0,25,17.2),(108,0,0,27.5,18.3),(109,0,0,27,18)],body=trunk)
loft('Chest','565A2B',[(110,0,19,15,6,.6),(114,0,21,21,10,.6),(155,0,22,21,10,.55),(164,0,20,19,8,.7),(167,0,19,13,5)])
loft('Chest','858038',[(135,0,22,21.5,11,.6),(153,0,22,21.7,11,.65),(162,0,20,19,9,.7),(166,0,19,15,7)])
for s in [-1,1]:
 pts=[(s*19,12,114),(s*23,-6,121),(s*20,-13,148),(s*18,-12,163),(s*17,-7,171),(s*17,2,172),(s*18,16,165),(s*18,23,150)]
 line('Chest',green,pts,3.8)
 line('Chest','999243',[(x,y-3.4,z) for x,y,z in pts[1:5]],.65)
 rod('Chest','353920',(s*16,-16,151),(s*24,-16,151),1.9)
 rod('Chest','BBA354',(s*16,-17,152),(s*24,-17,152),.85)
 line('Chest','473423',[(s*12,-6,173),(s*12,-14,163),(s*8,-18,151),(s*1,-19,141)],1.28)
 # A sewn strap follows the upper body at its top and the binoculars at its end.
 loft('Chest','654222',[(122,s*11,-23,.85,1),(129,s*15,-21,.96,1),(145,s*19,-15,.91,.9),(158,s*17,-14,.95,.9),(171,s*14,-8,.95,.9)],12,body=lambda p:weights('Binoculars','Chest',(p[2]-128)/30))
# enamel compass and binoculars, each on a separate constraint bone
for y,r,c in [(-19.5,8.6,'6B411D'),(-21,7.8,'D7AC58'),(-22.2,6.1,'DFE4CB')]:
 rod('Compass',c,(0,y+1,138),(0,y-1,138),r,n=32)
rod('Compass','31434A',(-2,-23.5,134),(1.6,-23.5,142),1.15,.2)
egg('Compass','844D27',(0,-23.6,138),(1.3,1,1.3))
for s in [-1,1]:
 for z0,z1,r,r2,c in [(100,104,6.2,6,'302625'),(103,117,6,5,'47403A'),(115,119,5.4,5.4,'241F1E'),(118,123,4.2,4.2,'352D29'),(119,120,4.3,4.3,'A27843')]:
  rod('Binoculars',c,(s*8,-23,z0+7),(s*8,-23,z1+7),r,r2,n=18)
 rod('Binoculars','8F8273',(s*8-2,-28.2,113),(s*8-2,-27.8,122),.65)
rod('Binoculars','302827',(-7,-23,120),(7,-23,120),3)
loft('Pelvis',pants,[(83,0,0,11,11),(87,0,0,22,14),(95,0,0,27,16),(105,0,0,26,16),(111,0,0,24,15)])
# Limbs and boots. Feet have flat heel and toe contact edges at y=10 and -25.
for side in [-1,1]:
 s=str(side);x=side*15;th='Thigh'+s;shin='Shin'+s;foot='Foot'+s
 def thighweight(p):return weights(th,'Pelvis',(p[2]-89)/21)
 loft(th,pants,[(60,x,0,14,14.6),(66,x,0,15.1,15),(81,x,0,14,14.6),(94,x,0,13.4,15),(101,x,0,12,13),(107,x,0,10,10)],body=thighweight)
 loft(th,'785439',[(58,x,0,14,14.5),(59,x,0,15.5,15.6),(65,x,0,15.6,15.7),(66,x,0,15,15.2)])
 loft(th,shade,[(57.9,x,0,14.5,14.8),(59.5,x,0,15.6,15.8)])
 line(th,'916944',[(x+side*14.7,-1,65),(x+side*14,-1,84),(x+side*13.4,-1,94)],.63)
 egg(th,'573927',(x+side*14,0,78),(3.1,9.3,11))
 egg(th,'795439',(x+side*16,-.6,84),(2,9.6,4))
 egg(th,'D9AA62',(x+side*18,-.6,83),(.6,1.25,1.25))
 def legweight(p):return weights(shin,th,(p[2]-51)/12)
 loft(shin,skin,[(26,x,0,7.1,7.0),(35,x,.5,8,7.5),(43,x,.7,8.8,8.6),(50,x,0,8.7,8.5),(56,x,-.6,8.8,9.6),(60,x,0,9.1,9.2),(72,x,0,11,10)],body=legweight)
 loft(shin,'F5D79C',[(15,x,0,8,8),(28,x,0,8.8,8.6),(35,x,0,8.6,8.4),(37,x,0,9.5,9.2),(40,x,0,9,9)])
 loft(shin,'D5A76C',[(34,x,0,8.9,8.8),(35.5,x,0,9.2,9)])
 loft(shin,'FFE9BF',[(36,x,0,9.35,9.4),(38,x,0,9.8,9.7),(40,x,0,9.1,9.2)])
 for z0,z1,c,r in [(0,3.5,'41291D',11),(3.5,5,'80522A',11.3),(5,6.4,'5D381B',11)]:
  loft(foot,c,[(z0,x,-7.5,r,17.5,.74),(z1,x,-7.5,r+.1,17.50,.70)],32)
 loft(foot,'985621',[(5,x,-7.5,10.9,17.3,.57),(9,x,-7.3,11.3,17.3,.61),(12,x,-7,11,16.9,.65),(14.6,x,-5.7,10.6,15.4,.74),(17,x,-3,10.4,12.7),(22,x,0,10.2,10.4),(27,x,0,10.6,10.2),(30,x,0,9.1,9)])
 loft(foot,'613619',[(23.4,x,0,10.5,10.7),(25,x,0,11,10.9),(29,x,0,11,10.8),(30.4,x,0,9.4,10)])
 egg(foot,'AE692A',(x,-15.7,10.5),(11,9.3,5.6))
 for i in range(3):
  z=17+i*3.35;y=-16+i*2.35
  line(foot,'EDC072',[(x-5,y+2,z+.8),(x,y-.35,z),(x+5,y+2,z+.8)],.83)
  for q in (-1,1):egg(foot,'6C4124',(x+5*q,y+2,z+.8),(1.18,.88,1.22))
 for u in (-1,1):
  line(foot,'BD8342',[(x+u*10.8,1,7),(x+u*10.4,-3,13),(x+u*9.3,-4.8,19),(x+u*8.6,-5,24)],.48)
  for yy in (-16,-10,-4,2):
   egg(foot,'30221D',(x+u*(9.9 if yy==-16 else 10.7),yy,1.9),(1.05,1.4,1.22))
 # Sleeves, anatomically connected elbow, little wristwatch and sculpted hands.
 x=side*29;up='Upper'+s;fore='Fore'+s;hand='Hand'+s
 def armweight(p):return weights(fore,up,(p[2]-117)/14)
 loft(up,shirt,[(133,x,0,9.3,10.1),(138,x,0,10,11.2),(157,x,0,10.7,11),(163,x*.98,0,9.3,9.5),(168,x*.93,0,6.4,7),(169.7,x*.9,0,2.4,3.2)])
 loft(up,'215459' if teal else '827124',[(131,x,0,10,10.8),(135.5,x,0,10.8,11.6)])
 loft(up,'87D5CB' if teal else 'F6B03F',[(135,x,0,10.9,11.7),(136.9,x,0,10.7,11.5)])
 loft(fore,skin,[(89,x,0,4.6,5),(95,x,0,5.1,5.5),(111,x,.2,7.05,7.15),(119,x,.3,7.6,7.6),(125,x,0,7.4,7.4),(134,x,0,7.75,7.8),(146,x,0,8.3,8.3)],body=armweight)
 if side==1:
  rod(fore,'422D21',(x,0,94),(x,0,100),6.5)
  egg(fore,'986D33',(x+4,-3.3,97),(3.9,4,4.6))
  egg(fore,'E9D3A3',(x+5,-5.6,97),(3,2,3))
 egg(hand,skin,(x,0,88),(6.1,7.5,8.5))
 for i in range(4):
  yy=-4.5+3.1*i
  rod(hand,skin,(x,yy,85),(x-side*1.1,yy-1,76+abs(i-1)*1.3),2.08,1.51)
  egg(hand,skin,(x-side*1.1,yy-1,76+abs(i-1)*1.3),(1.5,1.55,1.7))
 rod(hand,skin,(x-side*1,-4,90),(x-side*3.8,-8,83),3.1,2.05)
 egg(hand,skin,(x-side*3.8,-8,83),(2.1,2.2,2.35))
# The same rig, ankle path and shoulder attachments drive each outfit.
if not suit:
 loft('Chest','767036',[(117,0,29,13,4,.5),(120,0,30,15,4,.5),(135,0,30,15,4,.5),(137,0,29,12,4,.5)])
 for side in (-1,1):
  x=side*12
  line('Chest','633F28',[(x,30,157),(x,33,144),(x,35,135),(x,35,125)],1.8)
  rod('Chest','DAAC56',(x-2.6,35,137),(x+2.6,35,137),1.2)
 egg('Chest','CE9D4A',(0,33,148),(4.5,1.3,4.5))
else:
 # Replace the outer surface instead of hiding the painted explorer inside a spacesuit.
 ivory='FBE9C7';linen='DFCAA8';seal='504F49';red='AF4532';blue='467582'
 keep={'Head','Hand-1','Hand1','Foot-1','Foot1'}
 chunks={k:v for k,v in chunks.items() if k in keep}
 for k,(vs,fs,uv,cols,ws) in chunks.items():
  if k.startswith('Foot'):
   for i,col in enumerate(cols):
    cols[i]={'985621':ivory,'613619':seal,'AE692A':'F0DDBB','EDC072':linen,'80522A':linen,'5D381B':seal,'BD8342':'C2A885'}.get(col,col)
  if k.startswith('Hand'):
   cols[:]=[ivory]*len(cols)
   vs[:]=[(x*1.02,(y+.5)*1.18,z) for x,y,z in vs]
  if k=='Head':
   vs[:]=[(x*.81,y*.86-4,212+(z-212)*.88) for x,y,z in vs]
 # Helmet with a recessed, open visor, padded rim and earpieces.
 def bezel(rx,rz,y,r,col):
  line('Head',col,[(rx*cos(j*pi/24),y,211+rz*sin(j*pi/24)) for j in range(49)],r,8)
 loft('Head',ivory,[(173,0,3,14,12),(180,0,6,29,25),(194,0,7,40,32),(210,0,7,43,35),(222,0,6,42,35),(236,0,5,36,32),(246,0,5,25,23),(252,0,5,12,12),(253,0,5,4,4)],42)
 # Cut away the front of the shell for the painted face.
 vs=chunks['Head'][0]
 for i in range(len(vs)-42*8,len(vs)):
  x,y,z=vs[i];vs[i]=(x,max(-.2,y),z)
 egg('Head','383637',(0,-3,211),(38,12,34),n=32,l=18)
 bezel(38,33,-11,5.1,'C8B692')
 bezel(36,31,-16,3.8,seal)
 bezel(39.2,34.4,-12,2.4,ivory)
 bezel(35,30,-19,1.3,'EBD3AA')
 for side in (-1,1):
  x=side*40
  for k,r,col in [(0,13,linen),(3,10,seal),(4,7,ivory)]:
   rod('Head',col,(x+side*k,1,210),(x+side*(k+3),1,210),r,n=20)
  rod('Head',red,(x+side*7,1,210),(x+side*7.7,1,210),3.7)
 loft('Neck',linen,[(163,0,0,20,16),(176,0,0,23,19),(183,0,0,19,17)])
 loft('Spine',ivory,[(97,0,0,25,18),(112,0,0,29,20),(125,0,0,26,17),(143,0,0,28,21),(159,0,0,31,20),(168,0,0,25,17),(174,0,0,20,14)],32,body=trunk)
 loft('Chest',seal,[(166,0,0,24,17),(170,0,0,26,19),(174,0,0,23,18)])
 loft('Chest',ivory,[(169,0,0,26,20),(172,0,0,27,21),(175,0,0,23,19)])
 loft('Chest',linen,[(116,0,22,22,12,.44),(120,0,23,25,13,.4),(158,0,23,25,13,.4),(164,0,22,21,11,.5)])
 loft('Chest',ivory,[(124,0,34,17,5,.3),(128,0,34,20,5,.3),(157,0,34,20,5,.3),(159,0,34,16,5,.3)])
 for z in (131,135,139):rod('Chest',seal,(-10,39,z),(10,39,z),1)
 rod('Chest',red,(-17,39,150),(17,39,150),2.3)
 loft('Chest','A18E70',[(126,0,-18,18,6,.35),(152,0,-18,18,6,.35)])
 loft('Chest',ivory,[(128,0,-21,16,5,.33),(150,0,-21,16,5,.33)])
 for x,z,r,col in [(-7,140,6,seal),(-7,140,4,blue),(7,143,3.4,seal),(7,135,2.2,red)]:
  rod('Chest',col,(x,-26,z),(x,-27.5-(col==blue),z),r)
 loft('Pelvis',linen,[(84,0,0,13,12),(91,0,0,26,17),(109,0,0,28,19),(114,0,0,25,18)])
 loft('Pelvis',seal,[(103,0,0,28.5,20),(112,0,0,29,20)])
 for side in (-1,1):
  s=str(side);x=side*15;th='Thigh'+s;shin='Shin'+s;up='Upper'+s;fore='Fore'+s
  line('Chest',blue,[(side*20,13,156),(side*20,-8,161),(side*20,-15,144),(side*21,-12,128),(side*24,-8,116)],3.3)
  loft(th,ivory,[(52,x,0,11.8,13),(59,x,0,13.8,14),(65,x,0,12.7,13.9),(72,x,0,13,14),(86,x,0,14.4,15),(96,x,0,14,16),(105,x,0,10,11)],body=lambda p:weights(th,'Pelvis',(p[2]-89)/21))
  loft(th,red,[(63,x,0,13.7,14.6),(69,x,0,13.8,14.5)])
  if side==-1:
   loft(th,linen,[(67,x,-13,7,3,.4),(85,x,-13,7,3,.4)])
   loft(th,ivory,[(79,x,-14,7.2,3,.4),(85,x,-14,7.2,3,.4)])
  loft(shin,ivory,[(18,x,0,9,10),(28,x,0,10,11),(36,x,0,11,11),(42,x,.4,12,13),(46,x,.5,11,11),(50,x,0,12,13),(57,x,0,11,12),(67,x,0,11,11)],body=lambda p:weights(shin,th,(p[2]-51)/12))
  loft(shin,seal,[(27,x,0,11,11.5),(32,x,0,11.7,12)])
  x=side*29
  loft(up,ivory,[(121,x,0,10.5,11),(128,x,0,11,12),(141,x,0,12,13),(152,x,0,13,13),(160,x,0,12,12),(166,x*.94,0,10,10),(169,x*.9,0,4,5)])
  loft(up,red,[(128,x,0,11.7,12.5),(134,x,0,12.3,13)])
  egg(up,blue,(x+side*9,-6,148),(4.5,7.5,7.6))
  loft(fore,ivory,[(87,x,0,7.2,8),(94,x,0,8.5,9),(103,x,0,10,10),(115,x,.4,10,11),(122,x,0,10.4,11.3),(131,x,0,9,10),(136,x,0,9,9)],body=lambda p:weights(fore,up,(p[2]-117)/14))
  loft(fore,seal,[(94,x,0,9.3,9.7),(99,x,0,10,10)])
if arg.layer=='cap':
 loft('Head','+235578',[(225,0,0,40,35),(231,0,0,42,37),(241,0,1,38,33),(248,0,1,31,27),(254,0,1,20,18),(257,0,1,7,7)],36)
 egg('Head','+D3A459',(0,0,257),(4,4,2.4))
 loft('Head','+28718B',[(225,0,0,40.5,35.9),(229,0,0,42.7,37.1)])
 egg('Head','+2C829A',(0,-32,225),(35,21,2.8),X(rad(5)),n=32)
 for x in (-1,1):
  line('Head','+3D89A1',[(0,1,257),(x*14,-19,251),(x*19,-24,243),(x*21,-31,230)],.85)
 egg('Head','+FFDE91',(0,-35,238),(6,2.2,6))
if arg.layer in ('glasses','visor'):
 for side in (-1,1):
  x=side*(8.7 if suit else 10.3);z=203 if suit else 202
  y=-30 if suit else -32
  egg('Head','+523A2C',(x,y,z),(9.7 if suit else 11,2.6,8.4),Z(side*.25))
  egg('Head','+263E49',(x,y-1.6,z),(8.2 if suit else 9.5,2.4,7.2),Z(side*.25))
  rod('Head','+91B8B8',(x-3,y-3.8,z+1),(x+.7,y-4,z+4.4),.84)
  line('Head','+463832',[(x+side*7,y+1,z+2),(side*23,-21,z+2),(side*(27 if suit else 31),-5,z+2)],1.26)
 rod('Head','+513929',(-4,-31 if suit else -34,204),(4,-31 if suit else -34,204),1.25)

rig=bpy.data.objects.new('Prieskumník • kostra',bpy.data.armatures.new('Prieskumník'))
sc.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);rig.show_in_front=True;rig.data.display_type='STICK'
bpy.ops.object.mode_set(mode='EDIT')
for k,(a,b,par) in boneDefs.items():
 bo=rig.data.edit_bones.new(k);bo.head=a;bo.tail=b
 if par:bo.parent=rig.data.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
meshReport={}
for k,(vs,fs,uv,cols,ws) in chunks.items():
 me=bpy.data.meshes.new(k);me.from_pydata(vs,[],fs);me.update()
 ob=bpy.data.objects.new(k,me);sc.collection.objects.link(ob);ob.parent=rig;obb[k]=ob
 pal=list(dict.fromkeys(cols))
 for c in pal:me.materials.append(material(c))
 if k=='Head':layer=me.uv_layers.new()
 for face,c in zip(me.polygons,cols):
  face.material_index=pal.index(c);face.use_smooth=len(face.vertices)==4
  if k=='Head':
   for l in face.loop_indices:layer.data[l].uv=uv[me.loops[l].vertex_index]
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bad=[e for e in bm.edges if not e.is_manifold];zero=sum(f.calc_area()<1.e-7 for f in bm.faces)
 meshReport[k]=[len(vs),len(fs),len(bad),zero]
 assert not bad and not zero,(k,meshReport[k])
 bm.to_mesh(me);bm.free();me.update()
 groups={}
 for i,w in enumerate(ws):
  assert abs(sum(w.values())-1)<1e-6
  for key,val in w.items():
   if key not in groups:groups[key]=ob.vertex_groups.new(name=key)
   if val>0:groups[key].add([i],val,'REPLACE')
 ob.modifiers.new('Anatomická kostra','ARMATURE').object=rig
print('GEO',meshReport,flush=True)
rest={k:b.matrix_local.copy() for k,b in rig.data.bones.items()}
stride=45.60/3*95/(8.2*(.68+494.76*.00065))
def herm(a,b,va,vb,t):
 return a+(b-a)*t*t*(3-2*t)+t*(1-t)*((1-t)*va-t*vb)
def ankle(t):
 # Foot origin relative to body. The contacting point is fixed in world coordinates.
 a=rad(-14)*(1-smooth(t/.10))+rad(35)*smooth((t-.415)/.185)
 if t<=.6:
  h=-10 if t<.1 else 25
  x=(.25-t)*stride+h*(1-cos(a))+16*sin(a)
  z=h*sin(a)+16*cos(a)
  return x,z,a
 # Free swing, C1-continuous in position and angle at each boundary.
 x0,z0,a0=ankle(.6);x1,z1,a1=ankle(0)
 pts=[(.60,x0,z0,a0,-stride,0,0),(.68,-43.5,35,rad(37),145,12,-2.8),(.81,1.8,24,rad(5),425,-74,-3.3),(.95,x1+2.9,z1+2,rad(-14),34,-59,-.3),(1,x1,z1,a1,-stride,0,0)]
 for q,r in zip(pts,pts[1:]):
  if t<=r[0]:
   d=r[0]-q[0]
   return tuple(herm(q[j],r[j],q[j+3]*d,r[j+3]*d,(t-q[0])/d) for j in (1,2,3))
def xform(k,pos,rot):return T(pos)@rot@T(-boneDefs[k][0])
def pivot(k,rot):return xform(k,boneDefs[k][0],rot)
def linkbone(k,a,b):
 init=boneDefs[k][1]-boneDefs[k][0];v=b-a
 return xform(k,a,init.rotation_difference(v).to_matrix().to_4x4())
def project(v):
 p=view@v
 return [p.x,p.z+p.y*25/59]
def ik(k,hip,ank,front):
 diff=ank-hip;length=diff.length;axis=diff.normalized();normal=(front-axis*axis.dot(front)).normalized()
 elbow=(hip+ank)/2+normal*sqrt(max(.08,41**2-(length/2)**2))
 return elbow,length
# Thirty-two samples per gait with no repeated end frame. Each of the
# eight stop phases leads into the same stationary stance for that bearing.
frames=[]
for bearing in range(9):
 for j in range(32):frames.append(('walk',j,32,bearing,0))
 for q in range(8):
  for j in range(1,6):frames.append(('plant',j,7,bearing,q))
 frames.append(('stand',0,1,bearing,0))
for j in range(36):frames.append(('wave',j,36,0,0))
# Quarter-sector samples for the loaded leg. Turning in place uses the original
# nine key directions, so those clips are never downloaded four times.
for finer in range(1,32):
 if finer%4:
  for j in range(32):frames.append(('walk',j,32,finer/4,0))
sc.frame_start=1;sc.frame_end=len(frames)
meta=[];previous={};spring=[0.,0.]
def springstep(acc):
 # Damped short pendulum in radians at a fixed 60 Hz. Bake after a periodic warmup.
 q,v=spring;v+=(acc-182*q-11*v)/60;q+=v/60;spring[:]=q,v;return q
def force(t):return 13*sin(4*pi*t+.5)+5*cos(2*pi*t)
for i in range(-600,0):springstep(force(.25+i/60))
pendulum=[]
for i in range(60):pendulum.append(springstep(force(.25+i/60)))
for frame,(clip,j,n,bearing,phase) in enumerate(frames,1):
 if j==0 or (clip=='plant' and j==1 and phase==0):
  sc.timeline_markers.new(clip+str(bearing),frame=frame)
 angle=rad(bearing*22.5)
 view=Z(angle-pi/2)
 u=j/max(1,n-1)
 w=1 if clip=='walk' else 1-smooth(u) if clip=='plant' else 0
 t=(.25+(j/n if clip=='walk' else phase/8))%1
 A=2*pi*t;c=cos(A);b=sin(A);walk=clip=='walk'
 greet=smooth(u/.26)*(1-smooth((u-.74)/.26)) if clip=='wave' else 0
 wag=sin(2*pi*2.15*(u-.26)/.48)*smooth((u-.22)/.10)*(1-smooth((u-.68)/.11)) if clip=='wave' else 0
 # Lift the foot during a planted turn. No sliding pivot in the static pose.
 yaw=rad(90+10*c*w)
 pos=V((0,(-2.2*b)*w,97.65-1.6*w-6.2*w*(.5+.5*cos(2*A-.10))))
 P={};rots=Z(yaw)@X(rad(1.6*b*w))
 feet={}
 for side in (-1,1):
  ph=(t+(.5 if side>0 else 0))%1;xx,zz,pitch=ankle(ph)
  start=V((0,side*16,16));end=V((xx,side*13.8,zz))
  fw=w
  if clip=='plant':
   # First set down the free shoe, then bring the planted shoe alongside it.
   planted=.05<=ph<.55
   fw=1-smooth((u-.48)/.52 if planted else u/.48)
  goal=start.lerp(end,fw)
  goal.z+=8*sin(pi*fw)
  pitch*=fw
  goal.z=max(goal.z,16*cos(pitch)+max(-10*sin(pitch),25*sin(pitch)))
  feet[side]=ph,goal,fw,pitch
  socket=rots.to_3x3()@(boneDefs['Thigh'+str(side)][0]-boneDefs['Pelvis'][0])
  to=goal-pos-socket
  pos.z=min(pos.z,goal.z-socket.z+sqrt(max(0,81.89**2-to.x**2-to.y**2)))
 P['Pelvis']=xform('Pelvis',pos,rots)
 torsoYaw=rad(90-7*c*w)-rad(20)*sin(angle)**2*w
 twist=Z(torsoYaw)@Y(rad(-1.6*b*w-3*greet))@X(rad(3*w))
 P['Spine']=xform('Spine',P['Pelvis']@boneDefs['Spine'][0],twist)
 P['Chest']=xform('Chest',P['Spine']@boneDefs['Chest'][0],twist)
 P['Neck']=xform('Neck',P['Chest']@boneDefs['Neck'][0],Z(.5*(pi/2+torsoYaw)))
 P['Head']=xform('Head',P['Neck']@boneDefs['Head'][0],Z(rad(90+1.6*c*w)-rad(43)*sin(angle)**2*w)@Y(rad(-4*greet+1*b*w))@X(rad(-20+4*w+1.7*w*sin(A*2-.5)+2*greet*wag)))
 pend=pendulum[round(((t-.25)%1)*60)%60]
 P['Binoculars']=P['Chest']@pivot('Binoculars',X(-.064-(pend+.14)*w)@Y(w*.038*sin(A-.42)))
 P['Compass']=P['Chest']@pivot('Compass',Y(w*.04*sin(A-.2)))
 data={'bearing':bearing,'phase':phase,'frame':frame,'clip':clip,'i':j,'t':t,'pose':[]}
 for side in (-1,1):
  s=str(side);f='Foot'+s;th='Thigh'+s;sh='Shin'+s;up='Upper'+s;fo='Fore'+s;ha='Hand'+s
  ph,goal,fw,pitch=feet[side]
  hip=P['Pelvis']@boneDefs[th][0]
  front=Z(rad(90)+(1-w)*side*rad(8))@V((0,-1,0))
  knee,length=ik(th,hip,goal,front)
  assert length<82,(frame,th,length)
  orient=Z(rad(90)+(1-w)*side*rad(9))
  for k,o,e in [(th,hip,knee),(sh,knee,goal)]:
   rot=V((0,0,-1)).rotation_difference((e-o).normalized()).to_matrix().to_4x4()@orient
   P[k]=xform(k,o,rot)
  P[f]=xform(f,goal,Z(rad(90)+(1-fw)*side*rad(9))@X(pitch))
  data['pose'].append({'side':side,'phase':ph,'hip':project(hip),'knee':project(knee),'ankle':project(goal),'reach':length,'heel':project(P[f]@V((15*side,10,0))),'toe':project(P[f]@V((15*side,-25,0)))})
  # Counter-rotation and shoulder sweep, one-handed greeting bends at the elbow.
  delta=cos(ph*2*pi-.10)
  armAngle=rad(22*delta+6)*w
  # Keep the thumb clear of the cargo pocket through the entire arm sweep.
  restAngle=10 if suit else 14.5
  # The broader glove needs a little space while the thigh passes the hand.
  if suit and walk and side==1 and 0<j<6:
   restAngle+=3.8*sin(pi*j/6)**2
  swing=Z(torsoYaw)@Y(rad(-side*(restAngle-4*w)))@X(armAngle)
  elbow=rad(-5-w*(14-6*delta))
  shoulder=P['Chest']@boneDefs[up][0]
  if side==1 and greet>0:
   swing=Z(torsoYaw)@Y(rad(-restAngle-(68-restAngle)*greet))@X(rad(14*greet))
  P[up]=xform(up,shoulder,swing)
  rot=swing@X(elbow)
  if side==1 and greet>0:rot=Z(torsoYaw)@Y(rad(-restAngle-(168-restAngle+20*wag)*greet))@X(rad(-5+20*greet))@Z(rad(-57*greet))
  P[fo]=xform(fo,P[up]@boneDefs[fo][0],rot)
  P[ha]=xform(ha,P[fo]@boneDefs[ha][0],rot@X(rad(10*wag*greet if side==1 else 0))@Z(rad(-32*side*(1-w)*(1-greet))))
 for k in P:P[k]=view@P[k]
 for k,(_,_,par) in boneDefs.items():
  local=rest[k].inverted()@(P[par].inverted() if par else I)@P[k]@rest[k]
  pb=rig.pose.bones[k];q=local.to_quaternion()
  if k in previous and q.dot(previous[k])<0:q.negate()
  previous[k]=q;pb.rotation_mode='QUATERNION';pb.rotation_quaternion=q;pb.location=local.translation
  for prop in ['location','rotation_quaternion']:pb.keyframe_insert(data_path=prop,frame=frame,group=k)
 meta.append(data)
(out/'rig.json').write_text(json.dumps({'version':bpy.app.version_string,'stride':stride,'mesh':meshReport,'frames':meta,'seed':arg.seed},indent=1))
sc.frame_set(1);sc.render.filepath='//frames/';sc.render.use_file_extension=True
if arg.save:
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(out/'Prieskumnik.blend'),compress=True)
for f in (range(1,len(frames)+1) if arg.frames=='all' else [int(a) for a in arg.frames.split(',') if a]):
 sc.frame_set(f);sc.render.filepath=str(out/('%03d.png'%f));bpy.ops.render.render(write_still=True)
print('COMPLETE',len(frames),flush=True)
