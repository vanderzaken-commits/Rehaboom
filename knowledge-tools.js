/* Connected anatomy, education and synchronized comparison; uses existing source data. */
(()=>{
 'use strict';
 const btn=(s,a)=>`<button type="button" class="care-btn" ${a}>${s}</button>`;
 const dialog=document.createElement('dialog');dialog.className='care-dialog knowledge-dialog';dialog.setAttribute('aria-labelledby','knowledge-title');document.body.append(dialog);
 let frame=0,running=false,lastTick=0,progress=0,direction=1,kind='',quiz=null;
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 function stop(){cancelAnimationFrame(frame);frame=0;running=false;lastTick=0;dialog.querySelector('[data-knowledge-play]')?.setAttribute('aria-pressed','false');const b=dialog.querySelector('[data-knowledge-play]');if(b)b.textContent='Afspelen';}
 function close(){stop();dialog.close();dialog.replaceChildren();kind='';}
 function show(title,body){stop();dialog.innerHTML=`<div class="panel-heading"><h2 id="knowledge-title">${title}</h2>${btn('Sluiten','data-knowledge-close')}</div>${body}`;if(!dialog.open)dialog.showModal();}
 function movements(){return [...MF_MOVES.values()];}
 function options(list,chosen){return list.map(x=>`<option value="${x.move.id}"${x.move.id===chosen?' selected':''}>${esc(x.joint.short+' · '+x.move.t)}</option>`).join('');}
 function viewer(id){return `<div class="motion-diagram"><svg id="${id}" data-rb-snapshot="true" viewBox="0 0 420 350" role="img" aria-label="Anatomische bewegingsdemonstratie"></svg></div>`;}
 function openCompare(single=false){
  const chosen=movements().filter(x=>x.joint.id===J[ji].id),first=$('motion-move')?.value||chosen[0].move.id;
  kind=single?'present':'compare';progress=0;
  show(single?'Beweging uitleggen':'Bewegingen vergelijken',`<p>${single?'Grote demonstratie voor uitleg aan een cliënt.':'Beide modellen volgen dezelfde afspeelfase, snelheid en camerabediening. Een gelijke afspeelfase is geen gelijke gewrichtshoek.'}</p><div class="compare-grid${single?' single':''}"><section><label>${single?'Beweging':'Model A'}<select data-compare-move="a">${options(chosen,first)}</select></label>${viewer('compare-a')}<p data-compare-info="a"></p>${btn('Spierrollen','data-compare-roles="a"')}</section>${single?'':`<section><label>Model B<select data-compare-move="b">${options(chosen,chosen.find(x=>x.move.id!==first)?.move.id||first)}</select></label>${viewer('compare-b')}<p data-compare-info="b"></p>${btn('Spierrollen','data-compare-roles="b"')}</section>`}</div><div class="care-actions">${btn('Afspelen','data-knowledge-play aria-pressed="false"')}${btn('Beginpositie','data-knowledge-reset')}${single?btn('Schermvullend','data-knowledge-fullscreen'):''}</div><label>Bewegingsfase <output id="compare-output">0%</output><input id="compare-position" type="range" min="0" max="100" value="0"></label><div id="compare-controls">${window.rbMotionControls.layerMarkup()}${window.rbMotionControls.markup()}</div><p class="care-muted small">Vereenvoudigd onderwijsmodel met BodyParts3D-bronvormen (© DBCLS, CC BY-SA 2.1 JP). Geen individuele meting of diagnose. Elke beweging gebruikt de eigen basisoriëntatie; de camerabediening past dezelfde rotatie toe op beide modellen.</p>`);
  const svg=$('compare-a');window.rbMotionControls.mount($('compare-controls'),svg,paintCompare);
  paintCompare();window.rbMotion3d.prepare().then(()=>{if(dialog.open&&['compare','present'].includes(kind))paintCompare();});
 }
 function paintCompare(){
  if(!dialog.open||!['compare','present'].includes(kind))return;
  const settings=window.rbMotionControls.state($('compare-a'));
  for(const side of ['a','b']){
   const select=dialog.querySelector(`[data-compare-move="${side}"]`),svg=$('compare-'+side);if(!select||!svg)continue;
   const entry=MF_MOVES.get(select.value),state=window.rbMotionControls.state(svg);if(side==='b')Object.assign(state,settings);
   state.selected=entry.move.ag[0]?.[0]||'';
   const ready=window.rbMotion3d.draw(svg,entry.move.id,progress,true,true,paintCompare);
   const info=dialog.querySelector(`[data-compare-info="${side}"]`);info.textContent=ready?`${entry.move.d} ${entry.plane.plane} · ${MF_AXIS[entry.plane.axis]||entry.plane.axis}`:'3D-model laden… De bewegingsbeschrijving blijft beschikbaar: '+entry.move.d;
  }
  $('compare-position').value=Math.round(progress*100);$('compare-output').textContent=Math.round(progress*100)+'%';
 }
 function play(){if(running)return stop();if(progress>=1){progress=0;direction=1;}running=true;lastTick=0;const b=dialog.querySelector('[data-knowledge-play]');b.textContent='Pauzeren';b.setAttribute('aria-pressed','true');
  const tick=now=>{if(!running||!dialog.open||document.hidden)return stop();const settings=window.rbMotionControls.state($('compare-a'));const next=window.rbMotionControls.advance(progress,direction,lastTick?now-lastTick:0,settings);lastTick=now;progress=next.progress;direction=next.direction;paintCompare();if(next.done)return stop();frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);
 }
 function openQuiz(){kind='quiz';const names=Object.keys(DETAILS).filter(n=>DETAILS[n].origin&&DETAILS[n].insertion&&DETAILS[n].function);quiz={names,index:0,correct:0,answered:false,question:null};nextQuestion();}
 function nextQuestion(){
  const number=quiz.index,mode=number%4,entries=movements();let question,answer,choices;
  if(mode===3){const entry=entries[Math.floor(Math.random()*entries.length)];question=`In welk vlak staat ${entry.joint.short.toLowerCase()} · ${entry.move.t.toLowerCase()} in de bewegingskaart?`;answer=entry.plane.plane;choices=[...new Set(entries.map(x=>x.plane.plane))];}
  else{const name=quiz.names[Math.floor(Math.random()*quiz.names.length)],field=['origin','insertion','function'][mode],label=['oorsprong','aanhechting','functie'][mode];question=`Wat is de ${label} van ${name}?`;answer=DETAILS[name][field];const distractors=[...new Set(quiz.names.filter(n=>n!==name).map(n=>DETAILS[n][field]))].filter(s=>s!==answer).sort(()=>Math.random()-.5).slice(0,2);choices=[answer,...distractors];}
  choices=[...new Set(choices)].sort(()=>Math.random()-.5);quiz.question={question,answer,choices};quiz.answered=false;
  show('Anatomie oefenen',`<p>Vraag ${number+1} van 8 · ${quiz.correct} goed. De vragen gebruiken de huidige spier- en bewegingskaarten; hun inhoudelijke reviewstatus blijft van toepassing.</p><h3>${esc(question)}</h3><div class="quiz-answers">${choices.map((choice,i)=>btn(esc(choice),`data-quiz-answer="${i}"`)).join('')}</div><p id="quiz-feedback" role="status"></p><div id="quiz-next"></div>`);kind='quiz';
 }
 function answerQuiz(index){if(!quiz||quiz.answered)return;quiz.answered=true;const q=quiz.question,correct=q.choices[index]===q.answer;if(correct)quiz.correct++;dialog.querySelectorAll('[data-quiz-answer]').forEach(b=>{b.disabled=true;if(q.choices[Number(b.dataset.quizAnswer)]===q.answer)b.classList.add('quiz-correct');});$('quiz-feedback').textContent=(correct?'Goed. ':'Dit was niet het juiste antwoord. ')+'Volgens de kaart: '+q.answer;$('quiz-next').innerHTML=btn(quiz.index===7?'Resultaat bekijken':'Volgende vraag','data-quiz-next');}
 function quizNext(){quiz.index++;if(quiz.index<8)return nextQuestion();show('Je oefenresultaat',`<h3>${quiz.correct} van 8 goed</h3><p>Oefenresultaat voor deze sessie. Dit is geen certificering of beoordeling van klinische bekwaamheid.</p>${btn('Opnieuw oefenen','data-learn-open')}`);kind='quiz';}
 function openInventory(){kind='inventory';show('Beschikbare anatomische lagen','<p role="status">Bronmodellen laden…</p>');kind='inventory';window.rbMotion3d.prepare().then(ready=>{
  if(!dialog.open||kind!=='inventory')return;const inventory=window.rbMotion3d.inventory(),muscles=inventory.filter(x=>x.kind==='muscle'),connective=inventory.filter(x=>['tendon','ligament'].includes(x.kind));
  show('Beschikbare anatomische lagen',`<p>Dit overzicht is rechtstreeks uit de geladen bronmodellen opgebouwd. Links en rechts tellen als afzonderlijke structuren.</p>${ready?`<dl class="inventory-counts"><dt>Botstructuren</dt><dd>${inventory.filter(x=>x.kind==='bone').length}</dd><dt>Spierstructuren</dt><dd>${muscles.length}</dd><dt>Pezen en banden</dt><dd>${connective.length}</dd></dl><h3>Pezen en banden in het model</h3><ul>${connective.map(x=>`<li>${esc(x.label||x.name)}</li>`).join('')}</ul><details><summary>Spieren en afzonderlijke brononderdelen</summary><ul>${[...new Set(muscles.map(x=>x.key||x.name))].sort().map(n=>`<li>${esc(n)}</li>`).join('')}</ul></details>`:'<p>De bronmodellen konden niet worden geladen. Controleer je verbinding en probeer opnieuw.</p>'}<h3>Nog uit te breiden</h3><p>Zenuwen, overige pezen en banden, exacte aanhechtingsgrenzen en individuele spiervezelbanen zijn nog niet afzonderlijk gemodelleerd. “Botten en gekozen spier” maakt diepe spieren afzonderlijk zichtbaar; dit is geen volledige classificatie in oppervlakkige en diepe lagen.</p><p>Bron: <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html" target="_blank" rel="noopener noreferrer">BodyParts3D / DBCLS</a> · CC BY-SA 2.1 JP. De bewegingsvervorming is een onderwijsbenadering.</p>`);kind='inventory';
 });}
 function connectedExercises(name){const matches=PracticeModel.matchingExercises(name,EX,exMuscles);return `<section class="practice-connections"><h4>Van anatomie naar programma</h4><p class="care-muted small">Oefeningen uit de bestaande bewegingsanalyse, inclusief ondersteunende en stabiliserende rollen. Kies zelf passend doel en dosering.</p>${matches.length?matches.map(e=>`<div class="practice-ex-row"><b>${esc(e.n)}</b><div>${btn('Bekijk oefening',`data-connected-ex="${e.id}"`)}${!window.rbPractice.isPortal()?btn('In programma',`data-connected-add="${e.id}"`):''}</div></div>`).join(''):'<p>Er is nog geen oefening rechtstreeks aan deze spier gekoppeld.</p>'}</section>`;}
 const previousSheet=openSheet;openSheet=function(name){previousSheet(name);document.querySelector('.sheet')?.insertAdjacentHTML('beforeend',connectedExercises(name));};
 function movementReview(){const move=$('motion-move')?.value;if(!move)return;let panel=document.querySelector('.motion-panel .movement-review');if(!panel){panel=document.createElement('details');panel.className='movement-review quality-panel';document.querySelector('.motion-panel')?.append(panel);}const existing=read('rb-content-reviews',{})['movement:'+move];panel.innerHTML=`<summary>Controle van deze 3D-beweging · ${existing?'eigen review vastgelegd':'inhoudelijke review open'}</summary><p>Beoordeel de botstand, bewegingsrichting, vlak en as, gekoppelde spierdelen, oorsprong en insertie en eventuele vervorming. Controleer begin-, midden- en eindstand vanuit meerdere kijkhoeken.</p><p>Een technische rendertest is geen anatomische goedkeuring.</p>${existing?`<p>${esc(existing.name)} · ${esc(existing.date)}<br>${esc(existing.note||'')}</p>`:''}${btn('Review vastleggen',`data-review-topic="movement:${move}"`)}${btn('Bekijk beschikbare lagen','data-inventory-open')}`;}
 function addTools(){if(!document.querySelector('.motion-panel .practice-motion-tools'))document.querySelector('.motion-panel')?.insertAdjacentHTML('beforeend',`<div class="care-actions practice-motion-tools">${btn('Vergelijk bewegingen','data-compare-open')}${btn('Uitleg op groot scherm','data-present-open')}</div>`);movementReview();}
 function addMotionRoleLink(){
  const target=document.querySelector('.motion-panel .practice-motion-tools');
  if(target&&!target.querySelector('[data-motion-roles]'))target.insertAdjacentHTML('beforeend',btn('Spierrollen bij deze beweging','data-motion-roles'));
 }
 const previousG=renderG;renderG=function(){previousG();addTools();addMotionRoleLink();};
 document.addEventListener('change',e=>{if(e.target.matches('[data-compare-move]')){stop();progress=0;paintCompare();}if(e.target.id==='motion-move')movementReview();});
 dialog.addEventListener('input',e=>{if(e.target.id==='compare-position'){stop();progress=Number(e.target.value)/100;direction=1;paintCompare();}});
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-knowledge-close'))close();
  if(b.hasAttribute('data-compare-open'))openCompare();if(b.hasAttribute('data-present-open'))openCompare(true);
  if(b.hasAttribute('data-motion-roles')){
   const id=$('motion-move')?.value, entry=MF_MOVES.get(id);
   if(entry&&window.openJointRoleLab){document.querySelector('[data-motion-play][aria-pressed="true"]')?.click();window.openJointRoleLab(entry.joint.id,id);}
   return;
  }
  if(b.dataset.compareRoles){
   const id=dialog.querySelector('[data-compare-move="'+b.dataset.compareRoles+'"]')?.value;
   const entry=MF_MOVES.get(id);
   if(entry&&window.openJointRoleLab){close();window.openJointRoleLab(entry.joint.id,id);}
   return;
  }
  if(b.hasAttribute('data-knowledge-play'))play();if(b.hasAttribute('data-knowledge-reset')){stop();progress=0;direction=1;paintCompare();}
  if(b.hasAttribute('data-knowledge-fullscreen')){try{if(!document.fullscreenElement)await dialog.requestFullscreen();else await document.exitFullscreen();}catch{window.rbPractice.notify('Schermvullend wordt hier niet ondersteund. De grote uitlegweergave blijft beschikbaar.');}}
  if(b.hasAttribute('data-learn-open'))openQuiz();if(b.hasAttribute('data-inventory-open'))openInventory();
  if(b.dataset.quizAnswer!==undefined)answerQuiz(Number(b.dataset.quizAnswer));if(b.hasAttribute('data-quiz-next'))quizNext();
  if(b.dataset.connectedEx){const index=EX.findIndex(x=>x.id===b.dataset.connectedEx);if(index>=0){closeSheet();ei=index;$('ex-search').value='';savedExercisesOnly=false;window.rbResetExerciseFilters?.();switchTab(2);renderO();}}
  if(b.dataset.connectedAdd){closeSheet();window.rbPractice.addToProgram(b.dataset.connectedAdd);}
 });
 dialog.addEventListener('cancel',()=>stop());dialog.addEventListener('close',()=>{stop();kind='';dialog.replaceChildren();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 const tools=`<section class="practice-learning"><div><h3>Uitleg en leren</h3><p>Oefen anatomiekennis of bekijk welke structuren werkelijk in het 3D-model zitten.</p></div><div class="care-actions">${btn('Anatomie oefenen','data-learn-open')}${btn('Anatomische lagen','data-inventory-open')}</div></section>`;
 $('view-s').insertAdjacentHTML('afterbegin',tools);addTools();addMotionRoleLink();
})();
