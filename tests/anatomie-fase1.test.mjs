import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const modules=['functional-anatomy.js','motion-details.js','motion-controls.js','motion-3d.js','motion-skinning.js','shoulder-motion.js','anatomy/motion-three.js'];
for(const file of modules) test('Anatomie module syntax: '+file,()=>{assert.doesNotThrow(()=>new vm.Script(readFileSync(new URL('../'+file,import.meta.url),'utf8')));});
test('Functionele anatomie behoudt afzonderlijke schouderdelen',()=>{const source=readFileSync(new URL('../functional-anatomy.js',import.meta.url),'utf8');for(const part of ['pars clavicularis','pars acromialis','pars spinalis'])assert.ok(source.includes(part),part);});

import {JSDOM} from 'jsdom';
test('Een sleepbeweging selecteert geen bot bij terugkeer naar de startpositie',()=>{
 const dom=new JSDOM('<section><div><svg></svg></div></section>',{runScripts:'outside-only'});
 try{
  const w=dom.window;
  w.eval(readFileSync('motion-controls.js','utf8'));
  const scope=w.document.querySelector('section'),svg=scope.querySelector('svg');
  scope.insertAdjacentHTML('beforeend',w.rbMotionControls.layerMarkup());
  svg.getBoundingClientRect=()=>({left:0,top:0,width:200,height:200});
  const state=w.rbMotionControls.mount(scope,svg,()=>{});
  const info=scope.querySelector('[data-rb-connective-info]');
  w.rbMotion3d={pick:()=>({kind:'bone',name:'right clavicle',id:'FMA13322'})};
  function point(type,x,id=1){
    const event=new w.MouseEvent(type,{bubbles:true,clientX:x,clientY:20});
    Object.defineProperty(event,'pointerId',{value:id});
    svg.dispatchEvent(event);
  }
  point('pointerdown',10);point('pointermove',30);point('pointerup',10);
  assert.notEqual(state.yaw,0);
  assert.ok(info.hidden);
  point('pointerdown',10);point('pointerup',10,2);
  assert.ok(info.hidden);
  point('pointerup',10);
  assert.match(info.textContent,/right clavicle.*FMA13322/);
  assert.equal(info.hidden,false);
 }finally{dom.window.close()}
});
