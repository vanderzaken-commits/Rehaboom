import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {JSDOM} from 'jsdom';
function app(){
 const dom=new JSDOM(readFileSync('index.html','utf8'),{url:'https://rehaboom.test',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 Object.defineProperty(w,'crypto',{value:webcrypto});w.structuredClone=structuredClone;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
 w.matchMedia=()=>({matches:false,addEventListener(){}});w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'));};
 w.IntersectionObserver=class{observe(){} unobserve(){} disconnect(){}};w.ResizeObserver=class{observe(){} disconnect(){}};w.fetch=()=>Promise.reject(Error('offline test'));
 const ctx=dom.getInternalVMContext();for(const script of w.document.scripts){const src=script.getAttribute('src');vm.runInContext(src?readFileSync(src.split('?')[0].replace(/^\//,''),'utf8'):script.textContent,ctx);}
 w.dispatchEvent(new w.Event('load'));
 return {dom,w,read:s=>vm.runInContext(s,ctx)};
}

test('Academie zoekt op gewrichten en toont de directe ingang en het hoofdstuk',async()=>{
 const a=app();try{
  const {w}=a,host=[...w.document.querySelector('main').children].find(x=>x.shadowRoot?.querySelector('#academy-search')),root=host.shadowRoot;
  const get=id=>root.getElementById(id);
  get('book').click();
  assert.equal(get('search-status').hidden,true);
  assert.match(get('results').textContent,/App testen/);
  const search=(q,event='input')=>{get('search').value=q;get('search').dispatchEvent(new w.Event(event,{bubbles:true}));};
  const results=()=>[...get('results').querySelectorAll('button')];
  search('  GEWRICHTEN  ');
  assert.equal(results()[0].textContent,'Gewricht');
  assert.equal(results()[1].textContent,'4   Skelet en gewrichten');
  assert.equal(get('academy-intro').hidden,true);
  assert.equal(get('export').hidden,true);
  results()[1].click();
  assert.match(get('title').textContent,/Skelet en gewrichten/);
  get('home').click();
  results()[0].click();
  assert.equal(w.document.querySelector('[data-tab="0"]').getAttribute('aria-selected'),'true');
  get('book').click();
  search('knié');
  assert.equal(results()[0].textContent,'Knie');
  results()[0].click();
  assert.match(w.location.hash,/gewricht\/kn/);
  get('book').click();
  search('schouder','compositionend');
  assert.equal(results()[0].textContent,'Schouder');
  search('onvindbaarxyz');
  assert.match(get('search-status').textContent,/Geen resultaten/);
  assert.equal(results().length,0);
  get('search').value='gewrichten';
  const submitted=get('academy-search').dispatchEvent(new w.Event('submit',{cancelable:true}));
  assert.equal(submitted,false);
  assert.equal(results()[0].textContent,'Gewricht');
  search('','search');
  assert.equal(get('export').hidden,false);
  assert.equal(get('academy-intro').hidden,false);
 }finally{await new Promise(resolve=>setTimeout(resolve,30));a.dom.window.close();}
});

test('Academie opens the exact Specialisteneditie topic and honors requested levels',async()=>{
 const a=app();try{
  const {w}=a;
  const acad=[...w.document.querySelector('main').children].find(x=>x.shadowRoot?.querySelector('#academy-search')).shadowRoot;
  const specialist=w.document.querySelector('dialog[aria-label="Specialisteneditie"]');
  const spec=specialist.firstElementChild.shadowRoot;
  const search=(q)=>{
   acad.getElementById('book').click();
   const input=acad.getElementById('search');input.value=q;
   input.dispatchEvent(new w.Event('input',{bubbles:true}));
   return [...acad.getElementById('results').querySelectorAll('button')];
  };
  const show=(q,label,group,title)=>{
   const hits=search(q);
   assert.equal(hits[0].textContent,label);
   hits[0].click();
   assert.equal(acad.querySelector('dialog').open,false);
   assert.equal(specialist.open,true);
   assert.equal(spec.getElementById('group').value,group);
   assert.equal(spec.querySelector('#body h2').textContent,title);
   specialist.close();
  };
  show('  TESTUITVAL  ','Testuitval · Rekenen','Rekenen','Testuitval');
  show('rekenen testuitval','Testuitval · Rekenen','Rekenen','Testuitval');
  show('éjectiefractie','Ejectiefractie · Rekenen','Rekenen','Ejectiefractie');
  const course=search('anatomische taal').filter(b=>b.textContent.startsWith('Anatomische taal ·'));
  assert.deepEqual(course.map(b=>b.textContent),['Anatomische taal · Basis']);
  acad.querySelector('dialog').close();
  show('anatomische taal gevorderd','Anatomische taal · Gevorderd','Gevorderd','Anatomische taal');
  show('specialist anatomische taal','Anatomische taal · Specialist','Specialist','Anatomische taal');
 }finally{await new Promise(resolve=>setTimeout(resolve,30));a.dom.window.close();}
});

test('Common elbow and dictated Spierleer terms give a direct entry',async()=>{
 const a=app();try{
  const {w}=a,r=[...w.document.querySelector('main').children].find(x=>x.shadowRoot?.querySelector('#academy-search')).shadowRoot;
  const search=q=>{
   r.getElementById('book').click();const x=r.getElementById('search');x.value=q;x.dispatchEvent(new w.Event('input',{bubbles:true}));
   return r.getElementById('results').querySelector('button');
  };
  assert.equal(search('elleboog').textContent,'Ellenboog');
  r.getElementById('results').querySelector('button').click();
  assert.match(w.location.hash,/gewricht\/el\?onderdeel=anatomie/);
  await new Promise(resolve=>setTimeout(resolve,30));
  assert.equal(search('spier leer').textContent,'Spierleer');
  r.getElementById('results').querySelector('button').click();
  assert.match(w.location.hash,/gewricht\/el\?onderdeel=spierleer/);
 }finally{await new Promise(resolve=>setTimeout(resolve,30));a.dom.window.close();}
});
