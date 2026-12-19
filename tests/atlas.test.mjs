import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const dir='anatomy/atlas/';
const read=name=>JSON.parse(readFileSync(dir+name+'.json'));
const views={...read('views'),...read('spine-views')};
const [create,start]=vm.runInThisContext(readFileSync(dir+'render.js','utf8')+';[createAtlas,bestYaw]');
const html=readFileSync('index.html','utf8');
test('103 spierkaarten en negen gewrichten hebben een unieke lokale projectie',()=>{
 const keys=Object.keys(JSON.parse(html.match(/^const DETAILS=(.*);$/m)[1]));
 const index=JSON.parse(html.match(/^const ATLAS_VIEWS=(.*);$/m)[1]);
 assert.deepEqual(index,views);
 assert.equal(new Set(Object.values(views).map(([file])=>file)).size,112);
 for(const key of keys)assert.ok(views[key],key);
 for(const [file] of Object.values(views)){
  const bytes=readFileSync(dir+file);
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
 }
});
for(const name of ['atlas','spine']){
 const data=read(name),engine=create(data);
 test(name+' · geldige driehoeksindices en aanhechtingscentra aan de modelzijde',()=>{
  for(const [id,[kind,p,...sets]] of Object.entries(data.models)){
   const vertices=new Int16Array(Uint8Array.from(Buffer.from(p,'base64')).buffer);
   assert.equal(vertices.length%3,0);
   if(['o','e'].includes(kind))assert.ok(vertices.reduce((s,x,i)=>s+(i%3?0:x),0)/vertices.length*3<=60,id);
   for(const set of sets){
    const indices=new Uint16Array(Uint8Array.from(Buffer.from(set,'base64')).buffer);
    assert.equal(indices.length%3,0);
    assert.ok(indices.every(i=>i<vertices.length/3),id);
   }
  }
 });
 test(name+' · ieder startbeeld toont de selectie en iedere laag bevat geometrie',()=>{
  for(const key of [...Object.keys(data.cards),...Object.keys(data.regions)]){
   const view=engine.scene(key);
   const {hits,list}=engine.draw(view,128,128,{yaw:views[key][1]});
   assert.ok(hits.some(n=>n&&list[n-1].type!=='b'),key);
   for(const m of view.selected){
    const image=engine.draw(view,256,256,{focus:m.id,bones:false,yaw:start(view,m.id)});
    assert.ok(image.hits.some(Boolean),m.id);
   }
   for(const layer of ['sites','tendon']){
    if(!view.selected.some(m=>layer==='sites'?'oe'.includes(m.type):m.type==='t'||m.tendon.length))continue;
    assert.ok(engine.draw(view,192,192,{layer,bones:false,yaw:views[key][1]}).hits.some(Boolean),key+' '+layer);
   }
  }
 });
}
