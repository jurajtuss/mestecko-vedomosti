"""Pack the six transparent layers for the existing Canvas. No online image service.
For each layer, run model.py in Blender with --root . --version X.Y.Z --layer NAME
--out /path/to/NAME --frames all, then python atlas.py --frames /path/to --target assets.
"""
import base64, hashlib, io, json, argparse, math
from pathlib import Path
from PIL import Image, ImageChops

LAYERS = ('ochre', 'lagoon', 'moon', 'cap', 'glasses', 'visor')

def pack(directory, target, key):
    report = json.loads((directory / 'rig.json').read_text())
    frames = report['frames']
    assert len(frames) == 9 * 73 + 36 + 24 * 32
    items, margins = [], []
    for i, frame in enumerate(frames):
        assert frame['frame'] == i + 1
        with Image.open(directory / f'{i+1:03}.png') as image:
            assert image.size == (160, 208)
            image = image.resize((120, 156), Image.Resampling.BICUBIC)
            box = image.getchannel('A').getbbox()
            if box is None:
                assert key in ('glasses', 'visor')
                continue
            x, y, X, Y = box
            edge = min(x,y,120-X,156-Y)
            assert edge > 1, (key,i,box)
            margins.append(edge)
            items.append((i,x,y,image.crop(box).convert('RGBA')))
    # Pack by height, with a transparent gutter. Store the location relative
    # to the same full frame for the shadow, accessory layers and hit testing.
    area = sum((im.width+4)*(im.height+4) for *_,im in items)
    width = math.ceil(math.sqrt(area)*1.10/64)*64
    cells, x, y, bottom = [None]*len(frames), 2, 2, 0
    items.sort(key=lambda t: -t[-1].height)
    for i,left,top,part in items:
        w,h = part.size
        if x+w+2 > width:
            x,y = 2,bottom+4
        cells[i] = [x,y,w,h,left,top]
        x += w+4
        bottom = max(bottom, y+h)
    sheet = Image.new("RGBA",(width,bottom+2))
    assert max(sheet.size) <= 4096, sheet.size
    for i,_,_,part in items:
        sheet.paste(part,tuple(cells[i][:2]))
    buf = io.BytesIO()
    sheet.save(buf,'WEBP',method=4,quality=87,exact=True)
    data = buf.getvalue()
    dec = Image.open(io.BytesIO(data)).convert('RGBA')
    assert ImageChops.difference(sheet.getchannel('A'),dec.getchannel('A')).getbbox() is None
    print(key,sheet.size,len(data),'SHA256',hashlib.sha256(data).hexdigest(),'alpha ok. Margin',min(margins),flush=True)
    name = 'chodec-'+key
    args = [name, 'data:image/webp;base64,'+base64.b64encode(data).decode('ascii'),cells]
    (target / (name+'.webp.js')).write_text('window.MestoOstrov.atlasData('+json.dumps(args,separators=(',',':'))[1:-1]+');\n')

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--frames',type=Path,required=True)
    parser.add_argument('--target',type=Path,required=True)
    parser.add_argument('--layer',choices=LAYERS)
    args = parser.parse_args()
    args.target.mkdir(parents=True,exist_ok=True)
    for name in [args.layer] if args.layer else LAYERS:
        pack(args.frames / name,args.target,name)
