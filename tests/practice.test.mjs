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
const click=(a,selector)=>{const el=a.w.document.querySelector(selector);assert.ok(el,selector);el.click();};
const tick=()=>new Promise(resolve=>setTimeout(resolve,20));
async function until(check){for(let i=0;i<100;i++){if(check())return;await tick();}assert.fail('expected async UI state');}
test('measurement comparison pairs only the exact method, date and type; zero is valid',async()=>{
 const a=app();try{const p=a.w.PracticeModel;const pairs=p.paired([{type:'rom',label:'actief',date:'2026-11-30',side:'Links',value:0},{type:'rom',label:'actief',date:'2026-11-30',side:'Rechts',value:20},{type:'rom',label:'passief',date:'2026-11-30',side:'Links',value:30},{type:'rom',label:'actief',date:'2026-11-29',side:'Links',value:10}]);assert.equal(pairs.length,1);assert.equal(pairs[0].difference,20);assert.equal(pairs[0].Links,0);}finally{await tick();a.dom.window.close();}
});
test('measurement targets survive state validation and reject invalid target ranges/dates',async()=>{
 const a=app();try{const C=a.w.CareModel,m={id:'m',clientId:'c',date:'2026-11-30',type:'rom',value:30,label:'actief',side:'Links',target:{value:50,date:'2026-12-20'}};assert.ok(C.validateState({...C.empty(),measurements:[m]},new Set()));m.target.value=361;assert.equal(C.validateState({...C.empty(),measurements:[m]},new Set()),false);m.target.value=40;m.target.date='2026-02-30';assert.equal(C.validateState({...C.empty(),measurements:[m]},new Set()),false);}finally{await tick();a.dom.window.close();}
});
test('muscle-to-program links resolve actual supporting exercises; quiz completes once per answer',async()=>{
 const a=app();try{a.read("openSheet('M. Deltoideus (pars clavicularis)')");assert.ok(a.w.document.querySelectorAll('[data-connected-add]').length>0);a.read('closeSheet()');click(a,'[data-learn-open]');for(let i=0;i<8;i++){const answer=a.w.document.querySelector('[data-quiz-answer]');answer.click();assert.ok([...a.w.document.querySelectorAll('[data-quiz-answer]')].every(b=>b.disabled));click(a,'[data-quiz-next]');}assert.match(a.w.document.querySelector('.knowledge-dialog').textContent,/van 8 goed/);}finally{await tick();a.dom.window.close();}
});
test('compare panel mounts two independent snapshot viewers with shared playback controls',async()=>{
 const a=app();try{click(a,'[data-compare-open]');const d=a.w.document.querySelector('.knowledge-dialog');assert.equal(d.querySelectorAll('svg[data-rb-snapshot]').length,2);const range=d.querySelector('#compare-position');range.value='60';range.dispatchEvent(new a.w.Event('input',{bubbles:true}));assert.equal(d.querySelector('#compare-output').textContent,'60%');click(a,'[data-knowledge-reset]');assert.equal(range.value,'0');click(a,'[data-knowledge-close]');await tick();}finally{await tick();a.dom.window.close();}
});
test('health response vault encrypts at rest, rejects wrong passwords and preserves zero scores',async()=>{
 const a=app();try{
 a.w.ResponseVault.open({clientId:'test-client',sessionId:'test-session',date:'2026-11-29'});
 let f=a.w.document.querySelector('#response-unlock');f.elements.password.value='qa-only-test-password';f.elements.repeat.value='qa-only-test-password';f.dispatchEvent(new a.w.Event('submit',{bubbles:true,cancelable:true}));
 await until(()=>a.w.document.querySelector('#response-form'));
 f=a.w.document.querySelector('#response-form');f.elements.during.value='0';f.elements.nextDay.value='3';f.elements.note.value='CONFIDENTIAL_TEST_MARKER';f.dispatchEvent(new a.w.Event('submit',{bubbles:true,cancelable:true}));await until(()=>a.w.document.querySelector('.care-toast').textContent.includes('versleuteld opgeslagen'));
 const saved=a.w.localStorage.getItem('rb-response-vault-v1');assert.ok(saved);assert.ok(!saved.includes('CONFIDENTIAL_TEST_MARKER'));assert.ok(!saved.includes('test-client'));assert.ok(!saved.includes('qa-only-test-password'));
 click(a,'[data-vault-lock]');a.w.ResponseVault.open({clientId:'test-client',sessionId:'test-session',date:'2026-11-29'});
 f=a.w.document.querySelector('#response-unlock');f.elements.password.value='incorrect-password';f.dispatchEvent(new a.w.Event('submit',{bubbles:true,cancelable:true}));await until(()=>a.w.document.querySelector('.response-vault [role=alert]').textContent.includes('onjuist'));assert.equal(a.w.localStorage.getItem('rb-response-vault-v1'),saved);
 f.elements.password.value='qa-only-test-password';f.dispatchEvent(new a.w.Event('submit',{bubbles:true,cancelable:true}));await until(()=>a.w.document.querySelector('#response-form'));assert.equal(a.w.document.querySelector('#response-form').elements.during.value,'0');assert.equal(a.w.document.querySelector('#response-form').elements.note.value,'CONFIDENTIAL_TEST_MARKER');
 }finally{a.w.ResponseVault.lock();a.dom.window.close();}
});
