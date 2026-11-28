import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
function setup(){const dom=new JSDOM('',{runScripts:'outside-only'}),context=dom.getInternalVMContext();for(const file of ['anatomy/motion-three.js','motion-skinning.js'])vm.runInContext(readFileSync(file,'utf8'),context);return {dom,T:dom.window.THREE,skin:dom.window.rbMotionSkinning};}
test('every muscle has normalized, same-side weights limited to its anatomical rig region',()=>{
 const {dom,skin}=setup();try{
 const data=JSON.parse(readFileSync('anatomy/motion-anatomy.json','utf8')),original=data.joints;
 const fixed=skin.constrain(data);assert.ok(fixed.correctedVertices>1000);assert.equal(data.joints,original);
 for(const m of data.meshes.filter(m=>m.kind==='muscle')){
  const allowed=new Set(skin.allowedBones(m,data.bones));
  for(let i=m.first;i<m.first+m.count;i++){
   assert.equal(fixed.weights.slice(i*4,i*4+4).reduce((a,b)=>a+b,0),255,m.id);
   for(let k=0;k<4;k++)if(fixed.weights[i*4+k])assert.ok(allowed.has(fixed.joints[i*4+k]),m.id+' unrelated bone');
  }
 }
 }finally{dom.window.close()}
});
test('axial and hip muscles cannot be dragged by an arm or wrist',()=>{
 const {dom,skin}=setup();try{const data=JSON.parse(readFileSync('anatomy/motion-anatomy.json','utf8'));
 for(const m of data.meshes.filter(m=>m.kind==='muscle'&&/Abdominis|Gluteus|Vastus|Iliacus/.test(m.key)))for(const i of skin.allowedBones(m,data.bones))assert.ok(!/arm|wrist|radius|clavicle|shoulder/.test(data.bones[i][0]),m.key);
 }finally{dom.window.close()}
});
function fixture(T,matrices,weights){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([1,0,0]),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array([1,0,0]),3));g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array([0,1,0,0]),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(weights),4,true));
 return {g,body:{skeleton:{bones:[{},{}],boneMatrices:Float32Array.from(matrices.flatMap(m=>m.elements)),update(){}}}};
}
test('dual-quaternion blending preserves radius where opposing twists collapse linear blending',()=>{
 const {dom,T,skin}=setup();try{
 const {g,body}=fixture(T,[new T.Matrix4().makeRotationZ(Math.PI/2),new T.Matrix4().makeRotationZ(-Math.PI/2)],[128,127,0,0]);
 skin.create(T,body,g).update();const p=g.attributes.position.array;
 assert.ok(Math.abs(Math.hypot(...p)-1)<1e-6);assert.ok(p.every(Number.isFinite));
 }finally{dom.window.close()}
});
test('rigid transforms remain exact and repeated frames do not accumulate deformation',()=>{
 const {dom,T,skin}=setup();try{
 const m=new T.Matrix4().makeRotationZ(Math.PI/2);m.setPosition(2,3,4);
 const {g,body}=fixture(T,[m,new T.Matrix4()],[255,0,0,0]);const deformer=skin.create(T,body,g);
 deformer.update();const first=Array.from(g.attributes.position.array);for(let k=0;k<3;k++)assert.ok(Math.abs(first[k]-[2,4,4][k])<1e-6);
 deformer.update();assert.deepEqual(Array.from(g.attributes.position.array),first);
 assert.ok(Math.abs(Math.hypot(...g.attributes.normal.array)-1)<1e-6);
 }finally{dom.window.close()}
});
