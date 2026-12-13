"""Pack Blender renders. python atlas.py --frames <folder> --target <repo>/assets"""
from PIL import Image,ImageChops
from pathlib import Path
import math,json,hashlib,base64,argparse,io
a=argparse.ArgumentParser()
a.add_argument('--frames',type=Path,required=True);a.add_argument('--target',type=Path,required=True)
args=a.parse_args();d=args.frames;meta=json.loads((d/'rig.json').read_text())
assert len(meta['frames'])==361
w,h,cols=224,288,14
def pack(key,frames):
 sheet=Image.new("RGBA",(w*cols,h*math.ceil(len(frames)/cols)))
 edges=[]
 for i,frame in enumerate(frames):
  im=Image.open(d/('%03d.png'%frame['frame'])).convert('RGBA')
  assert im.size==(w,h)
  x,y,X,Y=im.getbbox();edges.append(min(x,y,w-X,h-Y));assert min(edges)>2,(i,im.getbbox())
  sheet.paste(im,((i%cols)*w,(i//cols)*h))
 buf=io.BytesIO();sheet.save(buf,'WEBP',method=4,quality=94,exact=True)
 data=buf.getvalue();dec=Image.open(io.BytesIO(data)).convert('RGBA')
 assert ImageChops.difference(sheet.getchannel('A'),dec.getchannel('A')).getbbox() is None
 print(key,sheet.size,len(data),'SHA256',hashlib.sha256(data).hexdigest(),'alpha ok. Margin',min(edges),flush=True)
 (args.target/(key+'.webp.js')).write_text('window.MestoOstrov.atlasData("'+key+'","data:image/webp;base64,'+base64.b64encode(data).decode()+'");\n')
pack('pilot-postavicka',meta['frames'][:181])
pack('pilot-obrat',meta['frames'][181:])
