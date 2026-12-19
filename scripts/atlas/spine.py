"""Keep the four BodyParts3D views separate from the Z-Anatomy coordinate frame."""
import json,base64,numpy as np
from pathlib import Path
src=json.loads(Path('anatomy/motion-anatomy.json').read_text())
p=np.frombuffer(base64.b64decode(src['positions']),dtype='<i2').reshape(-1,3)
t=np.frombuffer(base64.b64decode(src['triangles']),dtype='<u4')
def encode(a):return base64.b64encode(a.tobytes()).decode()
keys={'M. Semispinalis Capitis':'M. Semispinalis Capitis','Mm. Rotatores Lumbales':'Mm. Rotatores Lumbales','Mm. Rotatores Thoracales':'Mm. Rotatores Thoracales','M. Longissimus Thoracis':'M. Longissimus Lumborum'}
models={}
cards={}
for m in src['meshes']:
 name=m['name']
 if m['side']=='L':continue
 if m['key'] in keys:
  cards[keys[m['key']]]=[name]
  kind='m'
 elif m['kind']=='bone' and (m['rig'].startswith(('neck','spine')) or name in ('occipital bone','atlas','axis','sacrum','right hip bone')) and 'rib' not in name:kind='b'
 else:continue
 a=m['first'];b=m['triangleFirst']
 faces=t[b:b+m['triangleCount']].astype(int)-a
 assert faces.min()>=0 and faces.max()<m['count']
 models[name]=[kind,encode(p[a:a+m['count']]),encode(faces.astype('<u2')),'']
Path('anatomy/atlas/spine.json').write_text(json.dumps(dict(cards=cards,regions={},models=models,license=src['license'],source=src['sourceCommit']),separators=(',',':')))
