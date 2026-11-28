"""Append verified BodyParts3D connective surfaces to the existing model.

PYTHONPATH=<trimesh/numpy/fast_simplification> python scripts/connective-build.py <BodyParts3D checkout>
Uses the same source commit, coordinate transform and educational rig as v4.19.
Not run by the application build. Re-running replaces these six entries.
"""
import base64
import json
import subprocess
import sys
from pathlib import Path
import numpy as np
import trimesh

source = Path(sys.argv[1])
commit = subprocess.check_output(['git', '-C', str(source), 'rev-parse', 'HEAD'], text=True).strip()
path = Path('anatomy/motion-anatomy.json')
data = json.loads(path.read_text())
if commit != data['sourceCommit']:
    raise ValueError('Use the recorded BodyParts3D source commit')
specs = [
    ('FMA258847', 'tendon', 'R', 'Achillespees rechts', 'M. Triceps Surae'),
    ('FMA264844', 'tendon', 'L', 'Achillespees links', 'M. Triceps Surae'),
    ('FMA44249', 'ligament', 'R', 'Lange voetzoolband rechts', None),
    ('FMA44250', 'ligament', 'L', 'Lange voetzoolband links', None),
    ('FMA21964', 'ligament', 'R', 'Liesband rechts', None),
    ('FMA21965', 'ligament', 'L', 'Liesband links', None),
]
names = dict(line.split('\t', 1) for line in (source/'assets/BodyParts3D_data/parts_list_e.txt').read_text().splitlines() if '\t' in line)
types = {'positions':'<i2', 'triangles':'<u4', 'joints':'u1', 'weights':'u1', 'colors':'u1'}
arrays = {key:np.frombuffer(base64.b64decode(data[key]), dtype=dtype).tolist() for key,dtype in types.items()}
base_lengths = {key:len(values) for key,values in arrays.items()}
base_mesh_count = len(data['meshes'])
old = [m for m in data['meshes'] if m['id'] in {s[0] for s in specs}]
if old:
    first = min(m['first'] for m in old)
    triangle_first = min(m['triangleFirst'] for m in old)
    for key, size in [('positions',3),('colors',3),('joints',4),('weights',4)]:
        arrays[key] = arrays[key][:first*size]
    arrays['triangles'] = arrays['triangles'][:triangle_first]
    data['meshes'] = [m for m in data['meshes'] if m not in old]
bones = {b[0]:i for i,b in enumerate(data['bones'])}
for fid, kind, side, label, related in specs:
    mesh = trimesh.load_mesh(source/f'assets/BodyParts3D_data/stl/{fid}.stl', process=True)
    if len(mesh.faces) > 600:
        mesh = mesh.simplify_quadric_decimation(face_count=600)
    p = np.array(mesh.vertices)
    p = np.column_stack((p[:,0], p[:,2]-850, -p[:,1]-75))*.01
    first = len(arrays['positions'])//3
    ti = len(arrays['triangles'])
    ids = np.zeros((len(p),4), dtype=np.uint8)
    ws = np.zeros_like(ids)
    if kind == 'tendon':
        ids[:,0] = bones['lowerleg01.'+side]
        ids[:,1] = bones['foot.'+side]
        ws[:,1] = np.round(np.clip((-p[:,1]-7.0)/.78,0,1)*255).astype(np.uint8)
        ws[:,0] = 255-ws[:,1]
    else:
        ids[:,0] = bones['foot.'+side] if fid in ['FMA44249','FMA44250'] else bones['root']
        ws[:,0] = 255
    arrays['positions'].extend(np.round(p*1000).astype('<i2').ravel().tolist())
    arrays['triangles'].extend((mesh.faces+first).ravel().tolist())
    arrays['joints'].extend(ids.ravel().tolist())
    arrays['weights'].extend(ws.ravel().tolist())
    arrays['colors'].extend(([239,232,209] if kind=='tendon' else [77,155,155])*len(p))
    data['meshes'].append(dict(id=fid,name=names[fid],label=label,kind=kind,key=None,related=related,side=side,rig=None,first=first,count=len(p),triangleFirst=ti,triangleCount=len(mesh.faces)*3))
extra = {key:base64.b64encode(np.array(arrays[key][base_lengths[key]:],dtype=dtype).tobytes()).decode() for key,dtype in types.items()}
extra.update(version='4.20',license=data['license'],sourceCommit=data['sourceCommit'],baseVertexCount=base_lengths['positions']//3,meshes=data['meshes'][base_mesh_count:])
Path('anatomy/motion-connective.json').write_text(json.dumps(extra,separators=(',',':')))
manifest_path = Path('docs/anatomy-source-manifest.json')
manifest = json.loads(manifest_path.read_text())
manifest['meshes'] = data['meshes']
manifest['connectiveNote'] = 'Six source surfaces; educational skinning. No inferred ligament or tendon geometry, attachment boundaries or fibre directions.'
manifest_path.write_text(json.dumps(manifest,indent=2))
print('Added six verified connective surfaces; total:', len(data['meshes']))
