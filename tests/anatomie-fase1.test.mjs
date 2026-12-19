import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const modules=['functional-anatomy.js','motion-details.js','motion-controls.js','motion-3d.js','motion-skinning.js','shoulder-motion.js','anatomy/motion-three.js'];
for(const file of modules) test('Anatomie module syntax: '+file,()=>{assert.doesNotThrow(()=>new vm.Script(readFileSync(new URL('../'+file,import.meta.url),'utf8')));});
test('Functionele anatomie behoudt afzonderlijke schouderdelen',()=>{const source=readFileSync(new URL('../functional-anatomy.js',import.meta.url),'utf8');for(const part of ['pars clavicularis','pars acromialis','pars spinalis'])assert.ok(source.includes(part),part);});
