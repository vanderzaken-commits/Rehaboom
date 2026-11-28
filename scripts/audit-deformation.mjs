import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
import assert from 'node:assert/strict';

const source=JSON.parse(readFileSync('anatomy/motion-anatomy.json','utf8'));
const extra=JSON.parse(readFileSync('anatomy/motion-connective.json','utf8'));
const rest=new Int16Array(Uint8Array.from(Buffer.from(source.positions,'base64')).buffer);
const indices=new Uint32Array(Uint8Array.from(Buffer.from(source.triangles,'base64')).buffer);
const edges=[];
for(const mesh of source.meshes.filter(m=>m.kind==='muscle')) {
 const seen=new Set();
 for(let t=mesh.triangleFirst;t<mesh.triangleFirst+mesh.triangleCount;t+=3)for(const [a,b] of [[indices[t],indices[t+1]],[indices[t+1],indices[t+2]],[indices[t+2],indices[t]]]){
  const key=Math.min(a,b)+':'+Math.max(a,b);if(seen.has(key))continue;seen.add(key);
  const length=Math.hypot(...[0,1,2].map(k=>(rest[a*3+k]-rest[b*3+k])/1000));
  if(length>.025)edges.push({a,b,length,mesh:mesh.id});
 }
}
function viewer(root){
 const dom=new JSDOM('<div></div>',{runScripts:'outside-only'}),w=dom.window;
 w.HTMLCanvasElement.prototype.getContext=kind=>kind==='2d'?{createImageData:(width,height)=>({data:new Uint8ClampedArray(width*height*4)}),putImageData(){}}:null;
 w.fetch=async url=>({ok:true,json:async()=>structuredClone(url.includes('connective')?extra:source)});
 const context=dom.getInternalVMContext();
 for(const file of ['anatomy/motion-three.js','motion-details.js','motion-controls.js',...(root==='.'?['motion-skinning.js']:[]),'motion-3d.js']){
  let code=readFileSync(root+'/'+file,'utf8');
  if(file==='motion-3d.js')code=code.replace('return {canvas,draw,drawLesson,pick,catalog:',`return {auditPose:(kind,angle)=>{pose(kind,angle);${root==='.'?'surfaceSkinning?.update();':''}body.skeleton.update();const points=new Float32Array(geom.attributes.position.array.length);for(let i=0;i<points.length/3;i++){const q=v().fromBufferAttribute(geom.attributes.position,i);body.applyBoneTransform(i,q);q.toArray(points,i*3);}return {points,wrist:position('wrist').toArray(),shoulder:position('upperarm01').toArray()};},canvas,draw,drawLesson,pick,catalog:`).replace('definitions,draw,prepare,drawLesson,pick:', 'definitions,draw,prepare,drawLesson,auditPose:(...args)=>engine.auditPose(...args),pick:');
  vm.runInContext(code,context,{filename:file});
 }
 return {dom,w};
}
const output={method:'Edge length ratios are rendering diagnostics, not physiological strain or clinical thresholds.',edges:edges.length,versions:{}};
const previous=existsSync('docs/v4.21-deformation-audit.json')?JSON.parse(readFileSync('docs/v4.21-deformation-audit.json','utf8')):null;
for(const [label,root] of [['4.20','../baseline-4.20-full'],['4.21','.']]){
 if(label==='4.20'&&!process.env.AUDIT_MOVES&&previous?.versions?.['4.20']?.length===62&&previous.versions['4.20'][0].samples.length===3){output.versions[label]=previous.versions[label];continue;}
 const {dom,w}=viewer(root);await w.rbMotion3d.prepare();
 const results=[];
 for(const [id,[,kind,start,end]] of Object.entries(w.rbMotion3d.definitions).filter(([id])=>!process.env.AUDIT_MOVES||process.env.AUDIT_MOVES.split(',').includes(id))){
  const samples=[];
  for(const progress of [0,.5,1]){
   const {points,wrist,shoulder}=w.rbMotion3d.auditPose(kind,start+(end-start)*progress);
   let over2=0,collapsed=0,max=0,min=Infinity,finite=true;
   for(const p of points)if(!Number.isFinite(p)){finite=false;break;}
   for(const {a,b,length} of edges){const ratio=Math.hypot(points[a*3]-points[b*3],points[a*3+1]-points[b*3+1],points[a*3+2]-points[b*3+2])/length;if(ratio>2)over2++;if(ratio<.5)collapsed++;max=Math.max(max,ratio);min=Math.min(min,ratio);}
   samples.push({progress,finite,edgesOver2:over2,edgesUnderHalf:collapsed,maxRatio:max,minRatio:min,wrist:Array.from(wrist),shoulder:Array.from(shoulder)});
  }
  results.push({id,samples});
  if(results.length%10===0)console.log(label+': audited '+results.length+' movements');
 }
 output.versions[label]=results;dom.window.close();
}
writeFileSync('docs/v4.21-deformation-audit.json',JSON.stringify(output,null,2));
if(!process.env.AUDIT_MOVES){
 const before=output.versions['4.20'],after=output.versions['4.21'];
 assert.equal(after.length,62);assert.ok(after.every(m=>m.samples.every(s=>s.finite)));
 const sum=(items,key)=>items.flatMap(m=>m.samples).reduce((s,m)=>s+m[key],0);
 assert.ok(sum(after,'edgesOver2')<sum(before,'edgesOver2')*.25,'rendering outliers reduced by at least 75%');
 assert.ok(sum(after,'edgesUnderHalf')<sum(before,'edgesUnderHalf')*.5,'collapsed surface edges reduced by at least 50%');
 for(const id of ['s-ante','s-retro']){
  const samples=after.find(m=>m.id===id).samples;
  const mid=samples.find(s=>s.progress===.5);assert.ok((mid.wrist[2]-mid.shoulder[2])*(id==='s-ante'?1:-1)>0,'sagittal direction '+id);
  const lengths=samples.map(s=>Math.hypot(...s.wrist.map((v,k)=>v-s.shoulder[k])));
  assert.ok(Math.max(...lengths)-Math.min(...lengths)<1e-5,'arm segment length preserved '+id);
 }
}
for(const [version,results] of Object.entries(output.versions))console.log(version,JSON.stringify({movements:results.length,samples:results.length*3,finite:results.every(m=>m.samples.every(s=>s.finite)),over2:results.flatMap(m=>m.samples).reduce((s,m)=>s+m.edgesOver2,0),underHalf:results.flatMap(m=>m.samples).reduce((s,m)=>s+m.edgesUnderHalf,0),shoulder:results.filter(m=>['s-ante','s-retro'].includes(m.id))}));
