// CC BY-SA 4.0. Generate orthographic 2D views from the same data as the viewer.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
const dir='anatomy/atlas/',spine=process.argv.includes('--spine'),data=JSON.parse(readFileSync(dir+(spine?'spine':'atlas')+'.json'));
const atlas=vm.runInThisContext(readFileSync(dir+'render.js','utf8')+';createAtlas')(data);
const index={};
for(const [i,key] of [...Object.keys(data.cards),...Object.keys(data.regions)].entries()){
 const view=atlas.scene(key);
 const samples=[0,180,90,-90].map(yaw=>{
  const {hits,list}=atlas.draw(view,128,128,{yaw});
  const score=hits.reduce((s,j)=>s+Number(j>0&&list[j-1].type!=='b'),0);
  return {score,yaw};
 });
 const {score,yaw}=samples.sort((a,b)=>b.score-a.score)[0];
 if(!score)throw Error(key);
 const {pixels}=atlas.draw(view,512,512,{yaw});
 const file=(spine?'spine-':'view-')+i+'.webp';
 execFileSync('convert',['-size','512x512','-depth','8','rgba:-','-quality','90',dir+file],{input:pixels});
 index[key]=spine?[file,yaw,'spine']:[file,yaw];
}
writeFileSync(dir+(spine?'spine-views':'views')+'.json',JSON.stringify(index));
