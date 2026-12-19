// CC BY-SA 4.0 · Standalone renderer for the Z-Anatomy study plates.
function bestYaw(view,id){
 const m=view.selected.find(m=>m.id===id);
 // Thin sagittal ligaments disappear edge-on in front view.
 return m.high[0]-m.low[0]<m.high[2]-m.low[2]?90:0;
}
function createAtlas({models,cards,regions}){
 const all=Object.keys(models),cache=new Map();
 function decode(str,Type){
  const bytes=Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
  return new Type(bytes.buffer);
 }
 function mesh(id){
  if(cache.has(id))return cache.get(id);
  const [type,x,y,w]=models[id],p=decode(x,Int16Array);
  const low=[Infinity,Infinity,Infinity],high=low.map(v=>-v);
  for(let i=0;i<p.length;i++){
   const j=i%3;low[j]=Math.min(low[j],p[i]);high[j]=Math.max(high[j],p[i]);
  }
  const value={id,type,p,faces:decode(y,Uint16Array),tendon:decode(w,Uint16Array),low,high};
  cache.set(id,value);return value;
 }
 const bones=all.filter(n=>models[n][0]==='b').map(mesh);
 function scene(key){
  const joint=Object.hasOwn(regions,key);
  const selected=(joint?regions[key]:cards[key]).map(mesh);
  const min=[0,1,2].map(j=>Math.min(...selected.map(m=>m.low[j])));
  const max=min.map((_,j)=>Math.max(...selected.map(m=>m.high[j])));
  const center=min.map((x,j)=>(x+max[j])/2);
  const span=Math.max(500,...max.map((x,j)=>x-min[j]))*1.25;
  const ribs=/Intercostales|Serratus Anterior|Scaleni|Pectoralis Minor|Iliocostalis|Longissimus|Obliquus|Abdominis|Latissimus|Quadratus Lumborum/.test(key);
  const arm=/^(wr|el)$|Biceps Brachii|Triceps Brachii|Brachialis|Brachioradialis|Anconeus|Supinator|Pronator|Carpi|Palmaris|Pollicis|Digitorum(?! Longus)/.test(key);
  const leg=/^(kn|an|hp)$|Femoris|Quadriceps|Vastus|Psoas|Iliac|Iliopsoas|Gluteus|Fasciae|Hamstrings|Adductor|Gracilis|Pectineus|Sartorius|Piriformis|pelvitrochantaire|Popliteus|Gastrocnemius|Soleus|Surae|Tibialis|Peroneus|Hallucis|Digitorum Longus/.test(key);
  function relevant(n){
   const hand=/of hand|metacarpal|Trapezium|Trapezoid|Triquetrum|Pisiform|Hamate|Scaphoid|Lunate|Capitate|Radius|Ulna/.test(n);
   if(arm)return hand||/Humerus|Scapula|Clavicle/.test(n);
   if(hand)return false;
   if(leg)return !/Humerus|Scapula|Clavicle/.test(n);
   return !/Femur|Fibula|Tibia|Patella/.test(n);
  }
  const context=bones.filter(m=>relevant(m.id)&&(ribs||!m.id.endsWith(' rib.r'))&&center.every((x,j)=>m.low[j]<x+span*.54&&m.high[j]>x-span*.54));
  return {key,joint,center,span,selected,context};
 }
 const colors={b:[221,210,188],m:[192,70,44],o:[0,139,125],e:[0,139,125],t:[238,181,70],j:[40,119,164],focus:[197,67,35]};
 function draw(view,width,height,{yaw=0,pitch=0,zoom=1,layer='all',focus='',bones=true}={}){
  const depth=new Float32Array(width*height).fill(-Infinity);
  const pixels=new Uint8ClampedArray(width*height*4),hits=new Uint16Array(width*height);
  const list=[...(bones?view.context:[]),...view.selected];
  const radians=Math.PI/180,cy=Math.cos(yaw*radians),sy=Math.sin(yaw*radians),cp=Math.cos(pitch*radians),sp=Math.sin(pitch*radians);
  const target=focus?view.selected.find(m=>m.id===focus):null;
  const span=target?Math.max(70,...target.high.map((x,j)=>x-target.low[j]))*1.35:view.span;
  const scale=Math.min(width,height)*zoom/span;
  const [cx,cy0,cz]=target?target.high.map((x,j)=>(x+target.low[j])/2):view.center;
  for(let k=0;k<list.length;k++){
   const {id,type,p,faces,tendon}=list[k];
   if(focus&&id!==focus&&type!=='b')continue;
   if(layer==='sites'&&['m','t'].includes(type))continue;
   if(layer==='tendon'&&type!=='b'&&type!=='t'&&!tendon.length)continue;
   const points=new Float32Array(p.length);
   for(let i=0;i<p.length;i+=3){
    const x=p[i]-cx,y=p[i+1]-cy0,z=p[i+2]-cz,d=z*cy-x*sy;
    points[i]=width/2+(x*cy+z*sy)*scale;
    points[i+1]=height/2-(y*cp-d*sp)*scale;
    points[i+2]=(y*sp+d*cp)*scale;
   }
   function paint(indices,kind){
    const rgb=colors[focus===id&&view.joint?'focus':kind];
    for(let i=0;i<indices.length;i+=3){
     const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
     const ax=points[a],ay=points[a+1],az=points[a+2];
     const bx=points[b],by=points[b+1],bz=points[b+2],dx=points[c],dy=points[c+1],dz=points[c+2];
     const x1=bx-ax,y1=by-ay,z1=bz-az,x2=dx-ax,y2=dy-ay,z2=dz-az;
     const nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;
     if(Math.abs(nz)<.0001)continue;
     const left=Math.max(0,Math.ceil(Math.min(ax,bx,dx))),right=Math.min(width-1,Math.floor(Math.max(ax,bx,dx)));
     const top=Math.max(0,Math.ceil(Math.min(ay,by,dy))),bottom=Math.min(height-1,Math.floor(Math.max(ay,by,dy)));
     if(left>right||top>bottom)continue;
     const light=.56+.52*Math.abs((nz-.36*ny-.21*nx)/Math.sqrt(nx*nx+ny*ny+nz*nz));
     for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const u=((x-ax)*y2-(y-ay)*x2)/nz,v=((y-ay)*x1-(x-ax)*y1)/nz;
      if(u<0||v<0||u+v>1)continue;
      const j=y*width+x,z=az+u*z1+v*z2;
      if(z<=depth[j])continue;
      depth[j]=z;hits[j]=k+1;
      pixels[j*4]=rgb[0]*light;pixels[j*4+1]=rgb[1]*light;pixels[j*4+2]=rgb[2]*light;pixels[j*4+3]=255;
     }
    }
   }
   if(layer!=='tendon'||type!=='m')paint(faces,type);
   if(tendon.length)paint(tendon,'t');
  }
  return {pixels,hits,list};
 }
 return {scene,draw};
}
