"""Static map art regression. Run with python3 tests/orezy.py (Pillow)."""
import base64
import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
catalog = (ROOT / 'katalog.js').read_text(encoding='utf-8')
data = json.loads(catalog.split('window.MESTO_DATA = ', 1)[1].strip().rstrip(';'))
errors = []
checked = masks = lights = 0


def check(ok, reason):
    if not ok:
        errors.append(f'{key} {reason}')


for parcel in [*data['main'], *data['neighbor'], *data['parks']]:
    for level in range(1, 6):
        key = f'{parcel}/{level}/body'
        part = data['parts'][key]
        path = ROOT / 'assets2k' / part['file']
        with Image.open(path) as art:
            alpha = art.convert('RGBA').getchannel('A')
        w, h = alpha.size
        check((w, h) == (part['w'], part['h']), 'wrong size')
        check(alpha.getbbox() is not None, 'empty')
        checked += 1
        # These checks must fail on the damaged art even if its hit mask
        # matches the damage exactly. Coordinates are local to the parcel.
        if parcel == 'GAR':
            check(alpha.crop((120, h-95, 136, h-87)).getextrema()[0] >= 220, 'right bay')
        if parcel == '04':
            # Consecutive rows across the door must not lose a wedge.
            x = w // 2
            band = alpha.crop((0, h-78, x, h-52))
            left = [next((u for u in range(x) if band.getpixel((u, y)) >= 120), x)
                    for y in range(band.height)]
            check(max(left) < x, 'empty facade row')
            check(max(b-a for a, b in zip(left, left[1:])) < 12, 'broken left edge')
        if parcel in ('D13', 'D16') and level == 1:
            check(alpha.crop((10, h-32, w-10, h-24)).getextrema()[0] >= 160, 'half house')
        revision = data.get('parcelRevisions', {}).get(part['file'])
        if not revision:
            continue
        masks += 1
        check(revision == hashlib.sha256(path.read_bytes()).hexdigest()[:12], 'stale image URL')
        # Leave space for antialiasing on every side of a restored cutout.
        x0, y0, x1, y1 = alpha.point(lambda a: 255 if a >= 120 else 0).getbbox()
        check(x0 > 0 and y0 > 0 and x1 < w and y1 < h, 'cut at canvas boundary')
        raw = base64.b64decode(data['hits'][key], validate=True)
        check(len(raw) == (w*h+7)//8, 'mask length')
        check(all((a >= 120) == bool(raw[i//8] & (128 >> (i % 8)))
                  for i, a in enumerate(alpha.tobytes())), 'stale touch mask')
        for x, y, rw, rh in data['windows'].get(key, []):
            lights += 1
            check(alpha.crop((x, y, x+rw, y+rh)).getextrema()[0] >= 120, 'light outside wall')

assert checked == 285, checked
assert not errors, errors
assert masks == len(data['parcelRevisions']) and masks > 0
print(f'PASS {checked} map variants, {masks} outlines and masks, {lights} lights')
