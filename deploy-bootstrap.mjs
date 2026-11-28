// Reconstructed 4.21 packaging helper. NOT the original 4.20 bootstrap.
// Complete archives already contain every asset. Minimal Vercel API uploads may
// hydrate missing, unchanged assets from the immutable GitHub 4.19 commit.
// Existing source or asset files are never rewritten.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname} from 'node:path';
const manifest=JSON.parse(await readFile('docs/source-assets-sha1.json','utf8'));
const base='https://raw.githubusercontent.com/vanderzaken-commits/Rehaboom/'+manifest.commit+'/';
function matches(bytes,path,sha1){
 if(createHash('sha1').update(bytes).digest('hex')===sha1)return true;
 // Git stores LF while an existing Windows checkout may contain CRLF. Only
 // these known UTF-8 asset types permit line-ending normalization for checking.
 return /\.(js|json)$/.test(path)&&createHash('sha1').update(bytes.toString('utf8').replace(/\r\n/g,'\n')).digest('hex')===sha1;
}
let cursor=0,downloaded=0;
async function worker(){
 while(cursor<manifest.files.length){
  const {path,sha1}=manifest.files[cursor++];
  if(path.startsWith('/')||path.split('/').includes('..'))throw Error('Invalid asset path');
  let bytes;
  try{bytes=await readFile(path);}catch(error){
   if(error.code!=='ENOENT')throw error;
   if(!process.env.VERCEL)throw Error('Missing asset in complete source tree: '+path);
   const response=await fetch(base+path);if(!response.ok)throw Error('Asset download '+response.status+': '+path);
   bytes=Buffer.from(await response.arrayBuffer());
   if(!matches(bytes,path,sha1))throw Error('Downloaded asset hash mismatch: '+path);
   await mkdir(dirname(path),{recursive:true});await writeFile(path,bytes);downloaded++;
  }
  if(!matches(bytes,path,sha1))throw Error('Asset hash mismatch: '+path);
 }
}
await Promise.all([worker(),worker(),worker(),worker()]);
console.log('Verified '+manifest.files.length+' immutable assets; downloaded '+downloaded+' missing assets.');
