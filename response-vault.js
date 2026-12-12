/* Health responses use a separate password-encrypted vault. No plaintext drafts. */
window.ResponseVault=(()=>{
 'use strict';
 const coachKey='rb-response-vault-v1';
 let storageKey=coachKey;
 let secret=null,records=[],envelope=null,context=null,busy=false,idle;
 const dialog=document.createElement('dialog');dialog.className='care-dialog response-vault';dialog.setAttribute('aria-labelledby','response-title');document.body.append(dialog);
 const button=(text,attr)=>`<button type="button" class="care-btn" ${attr}>${text}</button>`;
 const read=()=>{const raw=localStorage.getItem(storageKey);if(!raw)return null;const data=JSON.parse(raw);if(data.format!=='rehaboom-responses'||data.version!==1||!Array.isArray(data.salt)||data.salt.length!==16||!data.salt.every(n=>Number.isInteger(n)&&n>=0&&n<=255)||data.payload?.v!==1)throw Error('De klachtenkluis is beschadigd. Bewaar een kopie voordat je verdergaat.');return data;};
 async function derive(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new Uint8Array(salt),iterations:250000,hash:'SHA-256'},key,256);return [...new Uint8Array(bits)].map(n=>n.toString(16).padStart(2,'0')).join('');}
 function error(message){dialog.querySelector('[role=alert]').textContent=message;}
 function lock(){secret=null;records=[];envelope=null;clearTimeout(idle);if(dialog.open){dialog.close();dialog.replaceChildren();}}
 function touch(){clearTimeout(idle);idle=setTimeout(lock,10*60*1000);}
 function open(c){
  if(busy||!c?.clientId||!/^[\w-]{1,80}$/.test(c.clientId))return;
  const nextKey=c.clientView?coachKey+'-client-'+c.clientId:coachKey;
  if(nextKey!==storageKey){lock();storageKey=nextKey;}context=c;
  if(!crypto.subtle){window.rbPractice.notify('Versleutelde opslag is in deze browser niet beschikbaar.');return;}
  try{if(secret){render();touch();}else unlockScreen();if(!dialog.open)dialog.showModal();}catch(e){window.rbPractice.notify(e.message);}
 }
 function shell(title,body){dialog.innerHTML=`<button type="button" class="care-dialog-close" data-vault-close aria-label="Sluiten">×</button><h2 id="response-title">${title}</h2>${body}<p role="alert" class="form-error"></p>`;}
 function unlockScreen(){const exists=!!read();shell(exists?'Klachtenkluis ontgrendelen':'Klachtenkluis instellen',`<p>Klachten tijdens de training, de reactie de volgende dag en jouw bevestigde aanpassingen worden apart versleuteld bewaard op dit toestel. Deze kluis is lokaal: je cliënt of behandelaar ontvangt de registratie niet automatisch.</p><form id="response-unlock"><label>Wachtwoord<input name="password" type="password" autocomplete="${exists?'current-password':'new-password'}" minlength="12" required></label>${exists?'':`<label>Herhaal wachtwoord<input name="repeat" type="password" autocomplete="new-password" minlength="12" required></label><p>Bewaar dit wachtwoord zelf. Zonder het wachtwoord kan de inhoud niet worden hersteld.</p>`}<button class="care-btn primary" type="submit">${exists?'Ontgrendelen':'Kluis aanmaken'}</button></form><hr><label>Versleutelde klachtenkopie importeren<input data-vault-import type="file" accept=".json"></label><p class="care-muted small">Importeren vervangt de kluis op dit toestel na controle van het wachtwoord en jouw bevestiging. Bestaande cliëntprofielen en programma’s worden niet gewijzigd.</p>`);}
 function current(){return records.find(r=>r.clientId===context.clientId&&r.sessionId===context.sessionId);}
 function render(){
  const r=current()||{during:null,nextDay:null,note:'',adjustment:'',confirmed:false};
  const selected=records.filter(r=>r.clientId===context.clientId).sort((a,b)=>b.date.localeCompare(a.date)||(b.updatedAt||0)-(a.updatedAt||0));
  const recentTask=selected.find(x=>x.task?.trim())?.task||'';
  const dateIsToday=context.date>=CareModel.localDate();
  shell('Klachten en trainingsrespons',`<p>Training van ${esc(context.date)}. Klachten zijn iets anders dan inspanning (RPE). 0 = geen klachten; 10 = maximaal ervaren klachten. Laat een score leeg als je die niet hebt gemeten. Een score stelt geen diagnose en bepaalt niet of je veilig kunt doortrainen.</p>
  <form id="response-form">
   <div class="care-form-grid">
    <label>Klachten tijdens training (0–10)<input name="during" type="number" min="0" max="10" step="0.5" value="${r.during??''}"></label>
    <label>Klachten de volgende dag (0–10)<input name="nextDay" type="number" min="0" max="10" step="0.5" value="${r.nextDay??''}" ${dateIsToday?'disabled aria-describedby="response-tomorrow"':''}></label>
   </div>${dateIsToday?'<p class="care-muted small" id="response-tomorrow">Open deze training morgen opnieuw om in te vullen hoe het de volgende dag ging.</p>':''}
   <fieldset><legend>Afgesproken taak opnieuw meten (optioneel)</legend>
    <label>Taak en meetafspraak<input name="task" maxlength="300" value="${esc(r.task??recentTask)}" placeholder="Bijv. vijf keer opstaan uit dezelfde stoel"></label>
    <label>Uitkomst van vandaag<input name="result" maxlength="200" value="${esc(r.result||'')}" placeholder="Bijv. aantal, tijd of benodigde steun"></label>
    <p class="care-muted small">Gebruik bij de start- en vervolgmeting dezelfde taak en omstandigheden.</p>
   </fieldset>
   <label>Toelichting op de reactie<textarea name="note" maxlength="1000">${esc(r.note)}</textarea></label>
   ${context.clientView?'':`<label>Afgesproken aanpassing door de coach<textarea name="adjustment" maxlength="1000" placeholder="Bijv. afgesproken wijziging van gewicht, bereik, sets of oefening">${esc(r.adjustment)}</textarea></label><label class="vault-confirm"><input type="checkbox" name="confirmed"${r.confirmed?' checked':''}>Ik bevestig deze aanpassing als coach</label>`}
   <p class="care-muted small">Dit blijft in de versleutelde kluis op dit toestel, wordt niet automatisch gedeeld en verandert het programma niet.</p>
   <button class="care-btn primary" type="submit">Versleuteld opslaan</button>
  </form>
  <details><summary>Eerdere registraties${context.clientView?'':' van deze cliënt'}</summary>${selected.length?selected.map(r=>`<p><b>${esc(r.date)}</b> · tijdens ${r.during??'niet gemeten'} · volgende dag ${r.nextDay??'niet gemeten'}${r.confirmed?' · aanpassing bevestigd':''}${r.task?`<br>Taak: ${esc(r.task)}${r.result?' · Uitkomst: '+esc(r.result):''}`:''}</p>`).join(''):'<p>Nog geen registraties.</p>'}</details>
  <div class="care-actions">${button('Versleutelde klachtenkopie downloaden','data-vault-export')}${button('Kluis vergrendelen','data-vault-lock')}</div><p class="care-muted small">De gewone reservekopie bevat deze aparte kluis niet. Download ook een klachtenkopie om deze registraties te bewaren. De kluis vergrendelt na 10 minuten zonder activiteit.</p>`);
 }
 const belongsHere=r=>PracticeModel.validResponse(r)&&(!context?.clientView||r.clientId===context.clientId&&!r.confirmed&&!r.adjustment);
 async function save(next){
  // Refuse a stale overwrite from another tab, including first-time setup races.
  const actual=localStorage.getItem(storageKey);if(actual!==(envelope?JSON.stringify(envelope):null))throw Error('De kluis is in een ander venster gewijzigd. Vergrendel en open hem opnieuw.');
  const salt=envelope?.salt||[...crypto.getRandomValues(new Uint8Array(16))];
  const nextEnvelope={format:'rehaboom-responses',version:1,salt,payload:await CareCrypto.encrypt(next,secret)};
  if(localStorage.getItem(storageKey)!==actual)throw Error('De kluis is in een ander venster gewijzigd. Open hem opnieuw.');
  localStorage.setItem(storageKey,JSON.stringify(nextEnvelope));envelope=nextEnvelope;records=next;
 }
 dialog.addEventListener('submit',async e=>{
  e.preventDefault();if(e.target.id==='response-import')return;if(busy)return;busy=true;const form=e.target,submit=form.querySelector('[type=submit]');if(submit)submit.disabled=true;
  try{
   if(form.id==='response-unlock'){
    const password=form.elements.password.value,data=read();if(password.length<12||(!data&&password!==form.elements.repeat.value))throw Error('Gebruik tweemaal hetzelfde wachtwoord van minimaal 12 tekens.');
    const salt=data?.salt||[...crypto.getRandomValues(new Uint8Array(16))];const candidate=await derive(password,salt);let decoded=[];
    if(data){try{decoded=await CareCrypto.decrypt(data.payload,candidate);}catch{throw Error('Wachtwoord onjuist of klachtenkopie beschadigd.');}if(!Array.isArray(decoded)||decoded.length>10000||!decoded.every(belongsHere))throw Error('Ongeldige registraties.');}
    secret=candidate;envelope=data;records=decoded;
    if(!data){const created={format:'rehaboom-responses',version:1,salt,payload:await CareCrypto.encrypt([],secret)};if(localStorage.getItem(storageKey))throw Error('Er is inmiddels een kluis aangemaakt. Open deze opnieuw.');localStorage.setItem(storageKey,JSON.stringify(created));envelope=created;}
    render();touch();
   }else if(form.id==='response-form'){
    if(!secret)throw Error('De kluis is vergrendeld.');
    const f=form.elements;const r={clientId:context.clientId,sessionId:context.sessionId,date:context.date,during:f.during.value===''?null:Number(f.during.value),nextDay:f.nextDay.disabled||f.nextDay.value===''?null:Number(f.nextDay.value),task:f.task.value.trim(),result:f.result.value.trim(),note:f.note.value.trim(),adjustment:f.adjustment?.value.trim()||'',confirmed:!!f.confirmed?.checked,updatedAt:Date.now()};
    if(!belongsHere(r))throw Error('Controleer de scores. Vul bij een uitkomst ook de taak in; bevestig alleen een ingevulde aanpassing.');
    if(r.during===null&&r.nextDay===null&&!r.note&&!r.adjustment&&!r.task)throw Error('Vul minstens één score, taak of toelichting in.');
    const next=records.filter(x=>!(x.clientId===r.clientId&&x.sessionId===r.sessionId));next.push(r);await save(next);render();touch();window.rbPractice.notify('Trainingsrespons versleuteld opgeslagen.');
   }
  }catch(err){if(form.id==='response-unlock'){secret=null;records=[];envelope=null;}error(err.message);}finally{busy=false;if(submit?.isConnected)submit.disabled=false;}
 });
 let incoming=null;
 dialog.addEventListener('change',async e=>{
  if(!e.target.matches('[data-vault-import]'))return;const file=e.target.files[0];if(!file)return;
  try{if(file.size>8000000)throw Error('Kies een kopie van maximaal 8 MB.');const data=JSON.parse(await file.text());if(data.format!=='rehaboom-responses'||data.version!==1||data.salt?.length!==16||!data.salt.every(n=>Number.isInteger(n)&&n>=0&&n<=255)||data.payload?.v!==1)throw Error('Ongeldige klachtenkopie.');incoming=data;shell('Klachtenkopie importeren',`<p>Dit vervangt alle klachtenregistraties in de huidige kluis. Download eerst een kopie van de bestaande kluis als je die wilt bewaren.</p><form id="response-import"><label>Wachtwoord van de kopie<input name="password" type="password" minlength="12" required></label><label class="vault-confirm"><input name="confirm" type="checkbox" required>Ik wil de huidige klachtenkluis vervangen</label><button class="care-btn primary" type="submit">Controleren en vervangen</button></form>`);}catch(err){error(err.message);}
 });
 dialog.addEventListener('submit',async e=>{
  if(e.target.id!=='response-import')return;e.preventDefault();if(busy)return;busy=true;const f=e.target;const b=f.querySelector('button');b.disabled=true;
  try{const candidate=await derive(f.elements.password.value,incoming.salt);const decoded=await CareCrypto.decrypt(incoming.payload,candidate);if(!Array.isArray(decoded)||decoded.length>10000||!decoded.every(belongsHere)||!f.elements.confirm.checked)throw Error('Ongeldige kopie of vervanging niet bevestigd.');localStorage.setItem(storageKey,JSON.stringify(incoming));secret=candidate;records=decoded;envelope=incoming;incoming=null;render();touch();}catch{error('Import mislukt: controleer wachtwoord en klachtenkopie.');}finally{busy=false;b.disabled=false;}
 });
 dialog.addEventListener('click',e=>{
  if(busy)return;
  if(e.target.closest('[data-vault-close]')){dialog.close();dialog.replaceChildren();}
  if(e.target.closest('[data-vault-lock]'))lock();
  if(e.target.closest('[data-vault-export]')){const raw=localStorage.getItem(storageKey);if(!raw)return;const u=URL.createObjectURL(new Blob([raw],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='rehaboom-klachtenkopie-'+CareModel.localDate()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 });
 dialog.addEventListener('input',()=>{if(secret)touch();});
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 dialog.addEventListener('close',()=>{if(!busy)dialog.replaceChildren();});
 addEventListener('storage',e=>{if(e.key===storageKey)lock();});
 document.addEventListener('change',e=>{if(e.target.id==='care-client')lock();});
 document.addEventListener('click',e=>{if(e.target.closest('[data-care=leave-portal]'))lock();});
 return {open,lock,isBusy:()=>busy};
})();
