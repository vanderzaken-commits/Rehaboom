import bpy,re,numpy as np,os
with bpy.data.libraries.load('/tmp/z.blend') as (src,dst):
 dst.objects=[x for x in src.objects if x.endswith(".r") or re.search(r'\.[oe]\d*r$|^(Vertebra |Intervertebral disc |Axis \(|Atlas \(|Sacrum$|Occipital bone$|.*sternum$|Xiphoid process$|.*longitudinal ligament$|Supraspinous ligament$|Interspinous ligaments$|Nuchal ligament$|Ligamenta flava$)|^(.*ligament.*|.*meniscus|.*labrum|.*tendon.*|.*muscle|.*brachii|.*femoris|.*gastrocnemius|.*retinaculum|.* bone|.*phalanx.*|.* rib|Talus|Calcaneus|Patella|Ulna|Radius|Clavicle|Humerus|Scapula|Femur|Fibula|Tibia)\.r$',x)]
os.makedirs('/tmp/meshes',exist_ok=True)
with open('/tmp/exported','w') as f:
 for o in dst.objects:
  if not o or o.type!='MESH':continue
  m=o.data;m.calc_loop_triangles()
  pts=np.empty((len(m.vertices),3),dtype=np.float32);m.vertices.foreach_get('co',pts.ravel())
  faces=np.empty((len(m.loop_triangles),3),dtype=np.int32);m.loop_triangles.foreach_get('vertices',faces.ravel())
  if not len(faces):continue
  mat=o.matrix_basis.copy()
  cur=o
  while cur.parent:
   mat=cur.parent.matrix_basis@cur.matrix_parent_inverse@mat
   cur=cur.parent
  mat=np.array(mat)
  tendon=np.array([i for i,a in enumerate(m.materials) if a and 'Tendon' in a.name])
  idx=np.empty(len(faces),np.int32)
  m.loop_triangles.foreach_get('material_index',idx)
  pts=pts@mat[:3,:3].T+mat[:3,3]
  print(o.name,len(pts),np.round(pts.mean(0),3),[a.name for a in m.materials if a],sep='|',file=f)
  np.savez('/tmp/meshes/'+o.name,p=pts,t=faces,w=np.isin(idx,tendon))
