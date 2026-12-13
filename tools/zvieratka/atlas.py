"""Pack the RGBA render passes into fixed cells. Requires Pillow and NumPy."""
import json,sys,math
from pathlib import Path
import numpy as np
from PIL import Image,features
inp,dest=map(Path,sys.argv[1:]);dest.mkdir(exist_ok=True,parents=True)
for species in ['psik','skrecok','macka','papagaj','rybicky']:
    a=json.loads((inp/(species+'.json')).read_text());w=a['w'];h=a['h']
    count=sum(n for i,n in a['cells'].values())
    atlas=Image.new('RGBA',(8*w,math.ceil(count/8)*h))
    for i in range(count):
        img=Image.open(inp/species/('%04d.png'%(i+1)))
        assert img.mode=='RGBA' and img.size==(w,h)
        atlas.paste(img,((i%8)*w,(i//8)*h))
    target=dest/(species+'.webp')
    atlas.save(target,quality=91,method=6,alpha_quality=100)
    rgba=np.asarray(Image.open(target));a8=rgba[:,:,3]
    assert np.array_equal(a8,np.asarray(atlas)[:,:,3])
    cells=a8.reshape(-1,h,8,w).transpose(0,2,1,3).reshape(-1,h,w)[:count]
    assert not (cells[:,[0,-1],:].any() or cells[:,:,[0,-1]].any()),'clipping'
    assert cells.max(axis=(1,2)).min()==255
    # Detect pixels far from the silhouette while preserving thin whiskers.
    on=cells>24
    neighbors=sum(np.roll(on.astype(int),(y,x),(1,2)) for y in range(-2,3) for x in range(-2,3))
    assert not (on & (neighbors<=1)).any()
    print(species,count,'WebP',features.version('webp'),target.stat().st_size,
          'bytes, nonzero RGB (alpha 0)',np.count_nonzero(rgba[a8==0,:3]))
    # Small, build-only description for checking the complete silhouette in game coordinates.
    limits=[]
    for cell in cells:
        y,x=np.where(cell>=32)
        limits.append([int(x.min())-w/2,int(y.min())-a['base'],
                       int(x.max())+1-w/2,int(y.max())+1-a['base']])
    (inp/(species+'-okraje.json')).write_text(json.dumps(limits))
