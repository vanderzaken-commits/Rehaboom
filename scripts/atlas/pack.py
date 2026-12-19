"""CC BY-SA 4.0. Rebuild from the extracted Z-Anatomy mesh directory."""
import re,json,base64,numpy as np
from pathlib import Path
src=Path('/tmp/meshes')
names={p.stem for p in src.glob('*.npz')}
out=Path('anatomy/atlas')
def short(n):return re.sub(r'( muscle)?\.[oe]?\d*r$','',n.lower())
keys=list(json.JSONDecoder().raw_decode(Path('index.html').read_text().split('const DETAILS=')[1])[0])
models={}
def add(n,kind):
 if n not in names:print('absent',n);return
 if n not in models:
  data=np.load(src/(n+'.npz'))
  p=np.rint(data['p'][:,[0,2,1]]*[10000,10000,-10000])
  assert abs(p).max()<32768 and len(p)<65536
  def b(a):return base64.b64encode(a.tobytes()).decode()
  t=data['t']; w=data['w'] if kind=='m' else np.zeros(len(t),bool)
  models[n]=[kind,b(p.astype('<i2')),b(t[~w].astype('<u2')),b(t[w].astype('<u2'))]
 return n
alias={0:'clavicular part of deltoid|acromial part of deltoid|scapular spinal part of deltoid|deltoid',1:'clavicular head of pectoralis major|sternocostal head of pectoralis major|pectoralis major',9:'ascending part of trapezius|descending part of trapezius|transverse part of trapezius',14:'short head of biceps brachii|long head of biceps brachii|biceps brachii',17:'long head of triceps brachii|medial head of triceps brachii|lateral head of triceps brachii|triceps brachii',20:'superficial head of pronator teres|deep head of pronator teres|pronator teres',23:'ulnar head of flexor carpi ulnaris|humeral head of flexor carpi ulnaris|flexor carpi ulnaris',28:'ulnar head of extensor carpi ulnaris|humeral head of extensor carpi ulnaris|extensor carpi ulnaris',32:'sternocleidomastoid',33:'scalenus anterior|scalenus medius|scalenus posterior',37:'splenius capitis|splenius colli',43:'external abdominal oblique',44:'internal abdominal oblique',53:'multifidus thoracis|multifidus lumborum|multifidus colli',54:'internal intercostal muscles|external intercostal muscles|innermost intercostal muscles',63:'long head of biceps femoris|short head of biceps femoris|biceps femoris',74:'obturator internus|obturator externus|inferior gemellus|superior gemellus|quadratus femoris|piriformis',78:'medial head of gastrocnemius|lateral head of gastrocnemius|triceps surae',79:'soleus|triceps surae',91:'rhomboid major',92:'rhomboid minor',96:'radial head of flexor digitorum superficialis|humero-ulnar head of flexor digitorum superficialis|flexor digitorum superficialis'}
groups={11:[91,92],25:[96,97],27:[26,98],47:[48,49,51,52],56:[55,99],62:[63,64,65],66:[67,68,69,70,71],76:[93,94,95],80:[78,79],85:[83,84]}
cards={}
for i,k in enumerate(keys):
 if i in groups:continue
 a=alias.get(i,re.sub(r'^mm?\. ','',k.lower()).replace('peroneus','fibularis')).split('|')
 if i in (57,93,94,95):a.append('quadriceps femoris')
 if i in (55,99):a.append('iliopsoas')
 parts=[]
 for n in sorted(names):
  if short(n) not in a:continue
  kind=re.search(r'\.([oe]?)\d*r$',n)
  if not kind or n=='Sternocostal head of pectoralis major muscle.er':continue
  # Exclude contralateral attachment objects even if source name ends in r.
  if kind[1] and np.load(src/(n+'.npz'))['p'][:,0].mean()>.006:continue
  parts.append(add(n,kind[1] or 'm'))
 if i in (78,79,89):parts.append(add('Tendon of extensor digitorum longus.r' if i==89 else 'Calcaneal tendon.r','t'))
 if any(models[n][0]=='m' for n in parts):cards[k]=parts
 else:print('no independent muscle',i,k)
for i,g in groups.items():cards[keys[i]]=list(dict.fromkeys(n for j in g for n in cards.get(keys[j],[])))
for i,part in enumerate(['clavicularis','acromialis','spinalis']):
 cards['M. Deltoideus (pars '+part+')']=[n for n in cards[keys[0]] if short(n) in [alias[0].split('|')[i],'deltoid']]
regions={
'sg':'Acromioclavicular ligament|Conoid ligament|Trapezoid ligament|Costoclavicular ligament|Anterior sternoclavicular ligament|Posterior sternoclavicular ligament|Interclavicular ligament',
'sh':'Glenoid labrum|Coracohumeral ligament|Coraco-acromial ligament|Superior glenohumeral ligament|Middle glenohumeral ligament|Inferior glenohumeral ligament|Transverse humeral ligament',
'el':'Annular ligament of radius|Ulnar collateral ligament|Radial collateral ligament|Quadrate ligament',
'wr':'Scapholunate interosseous ligament|Radial collateral ligament of wrist joint|Ulnar collateral ligament of wrist joint|Palmar radio-ulnar ligament|Dorsal radio-ulnar ligament|Dorsal radiocarpal ligament|Flexor retinaculum of wrist|Extensor retinaculum of wrist|Common flexor tendon sheath|Tendon sheath of extensors carpi radialis',
'hp':'Acetabular labrum|Ligament of head of femur|Transverse acetabular ligament|Ischiofemoral ligament|Pubofemoral ligament|Transverse part of iliofemoral ligament|Descending part of iliofemoral ligament|Inguinal ligament',
'kn':'Anterior cruciate ligament|Posterior cruciate ligament|Lateral meniscus|Medial meniscus|Fibular collateral ligament|Superficial part of tibial collateral ligament|Deep part of tibial collateral ligament|Transverse ligament of knee|Oblique popliteal ligament|Arcuate popliteal ligament|Medial patellar retinaculum|Lateral patellar retinaculum',
'an':'Calcaneal tendon|Anterior talofibular ligament|Posterior talofibular ligament|Calcaneofibular ligament|Anterior tibiofibular ligament|Posterior tibiofibular ligament|Tibionavicular ligament|Tibiocalcaneal ligament|Posterior tibiotalar ligament|Long plantar ligament|Plantar calcaneonavicular ligament',
'nk':'Nuchal ligament|Intervertebral disc C5-C6|Intervertebral disc C6-C7',
'tr':'Anterior longitudinal ligament|Posterior longitudinal ligament|Ligamenta flava|Interspinous ligaments|Supraspinous ligament|Intervertebral disc L4-L5|Intervertebral disc L5-S1'}
for k,li in regions.items():
 regions[k]=[add(x if x in names else x+'.r','j') for x in li.split('|')]
 regions[k]=list(filter(bool,regions[k]))
for n in sorted(names):
 if re.match(r'^(Hip bone|Sacrum|Occipital bone|Atlas \(C1\)|Axis \(C2\)|Vertebra [CTL]\d+|Manubrium of sternum|Body of sternum|Xiphoid process|Clavicle|Humerus|Scapula|Radius|Ulna|Patella|Femur|Fibula|Tibia|Talus|Calcaneus|[A-Za-z]+ rib|.*(?:metacarpal|metatarsal|cuneiform) bone|(?:Trapezium|Trapezoid|Triquetrum|Pisiform|Hamate|Scaphoid|Lunate|Capitate|Navicular|Cuboid) bone|.*phalanx of .*finger of (hand|foot))(\.r)?$',n):add(n,'b')
print(len(cards),len(models),sum(bool(m[3]) for m in models.values()))
(out/'atlas.json').write_text(json.dumps(dict(license='CC BY-SA 4.0 · Z-Anatomy 4a317a3',cards=cards,regions=regions,models=models),separators=(',',':')))
