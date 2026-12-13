"""Measure posed foot bones in both Blender cameras, in atlas pixels.
blender -b /tmp/dielna/Zvieratka_doma.blend --python-exit-code 1 -P tools/zvieratka/kontakty.py -- /tmp/dielna
node tests/zvieratka-krok.cjs /tmp/dielna
"""
import bpy
import json
import sys
from pathlib import Path
from bpy_extras.object_utils import world_to_camera_view

for scene in bpy.data.scenes:
    if scene.name not in ("psik", "skrecok", "macka"):
        continue
    bpy.context.window.scene = scene
    rig = scene.objects['Kostra · ' + scene.name]
    art = json.loads(scene['atlas'])
    cells = []
    for frame in range(1, scene.frame_end + 1):
        scene.frame_set(frame)
        graph = bpy.context.evaluated_depsgraph_get()
        puppet = rig.evaluated_get(graph)
        camera = scene.camera.evaluated_get(graph)
        paws = {}
        for name in ('prednaL', 'prednaP', 'zadnaL', 'zadnaP'):
            point = puppet.matrix_world @ puppet.pose.bones['tlapka' + name].head
            pos = world_to_camera_view(scene, camera, point)
            paws[name] = [pos.x * art['w'], (1 - pos.y) * art['h'], point.z]
        cells.append(paws)
    out = Path(sys.argv[-1]) / (scene.name + '-labky.json')
    out.write_text(json.dumps(dict(art=art, cells=cells)))
    print(scene.name, len(cells), cells[art['cells']['krok'][0]]['prednaL'])
