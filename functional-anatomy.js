/* Exercise lessons built on the existing anatomy viewer and muscle cards. */
(() => {
  const panel = document.getElementById('functional-anatomy');
  const get = name => panel.querySelector('#functional-' + name);
  const exercise = get('exercise');
  const view = get('view');
  const phase = get('phase');
  const progress = get('progress');
  const play = get('play');
  const model = get('model');
  const status = get('status');
  const motion = window.rbMotion3d;
  const controls = window.rbMotionControls;
  const settings = controls.state(model);
  const lessons = [
    {
      title: 'Zijwaarts armheffen',
      muscles: ['M. Deltoideus (pars acromialis)', 'M. Supraspinatus', 'M. Serratus Anterior', 'M. Trapezius', 'M. Rhomboideus Major', 'M. Rhomboideus Minor'],
      phases: ['De schouderabductoren heffen de arm tegen de zwaartekracht.', 'De schouderabductoren houden de arm stil.', 'De schouderabductoren remmen het laten zakken.'],
      views: [
        ['Bovenarm · abductie', 'lesson-raise', 'M. Deltoideus (pars acromialis)', 'Frontaal vlak · sagittale as. Volg de bovenarm ten opzichte van het schouderblad.'],
        ['Schouderblad · opwaartse rotatie', 'g-urot', 'M. Serratus Anterior', 'Overwegend frontaal · ongeveer rond een sagittale as. Volg de onderste punt van het schouderblad, die naar buiten draait tijdens het heffen. Dit is een afzonderlijke demonstratie van de schoudergordel.'],
      ],
    },
    {
      title: 'Bicepscurl',
      muscles: ['M. Biceps Brachii', 'M. Brachialis', 'M. Brachioradialis', 'M. Supinator'],
      phases: ['De elleboogbuigers verkorten tijdens het heffen.', 'De elleboogbuigers houden de ellebooghoek gelijk.', 'De elleboogbuigers verlengen onder spanning.'],
      views: [
        ['Elleboog · flexie', 'e-flex', 'M. Biceps Brachii', 'Sagittaal vlak · frontale as. De elleboog scharniert bij buigen en strekken.'],
        ['Onderarm · supinatie', 'e-sup', 'M. Supinator', 'Draai om de lengteas van de onderarm. De radius draait ten opzichte van de ulna bij een gelijkblijvende ellebooghoek. De contractiefasen beschrijven de curl tegen zwaartekracht. De belasting van de draaibeweging hangt af van waar de weerstand aangrijpt.'],
      ],
    },
    {
      title: 'Kuitheffing',
      muscles: ['M. Gastrocnemius', 'M. Soleus'],
      phases: ['De plantairflexoren verkorten tijdens het heffen van de hiel.', 'De plantairflexoren houden de verhoogde positie vast.', 'De plantairflexoren verlengen onder spanning tijdens het zakken.'],
      views: [
        ['Staand · gestrekte knie', 'lesson-calf-standing', 'M. Gastrocnemius', 'Sagittaal vlak · frontale as. De gastrocnemius overspant knie én enkel. De soleus overspant alleen de enkel.'],
        ['Zittend · gebogen knie', 'lesson-calf-seated', 'M. Soleus', 'Sagittaal vlak · frontale as. Kniebuiging verkort de gastrocnemius aan de kniezijde. De soleus blijft plantairflexie leveren. Het model toont de enkelbeweging vanuit beide kniehoudingen.'],
      ],
    },
  ];

  for(const [title,label,movement,name,note] of [["Voorwaarts armheffen", "Anteflexie", "lesson-front", "Deltoideus (pars clavicularis)", "Volg het voorste deel van de schouder bij het heffen tot schouderhoogte."], ["Arm naar achteren", "Retroflexie", "lesson-back", "Deltoideus (pars spinalis)", "Volg het achterste deel van de schouder. De romp blijft stil."], ["Schouder naar buiten draaien", "Exorotatie", "s-exo", "Infraspinatus", "Let op de rotatie van de bovenarm bij een geheven arm."], ["Elleboog strekken", "Extensie", "e-ext", "Triceps Brachii", "Volg de onderarm terwijl de elleboog strekt."], ["Heup zijwaarts heffen", "Abductie", "h-abd", "Gluteus Medius", "Let op de beweging van het bovenbeen ten opzichte van het bekken."], ["Heup naar achteren", "Extensie", "h-ext", "Gluteus Maximus", "Volg de heupstrekking ten opzichte van de romp."], ["Knie strekken vanuit zit", "Knie-extensie", "lesson-quad", "Vastus Lateralis", "Volg het onderbeen. De buitenste kop van de quadriceps is geselecteerd."], ["Knie buigen", "Knieflexie", "k-flex", "Biceps Femoris", "Volg de hiel bij het buigen van de knie."], ["Voorvoet heffen", "Dorsaalflexie", "a-df", "Tibialis Anterior", "Volg de voorvoet richting het scheenbeen."], ["Pols strekken", "Dorsaalflexie", "w-df", "Extensor Carpi Radialis Longus", "Volg de handrug richting de achterzijde van de onderarm."], ["Nek buigen", "Nekflexie", "n-flex", "Sternocleidomastoideus", "Volg hoe de kin richting de borst beweegt."], ["Romp buigen", "Rompflexie", "t-flex", "Rectus Abdominis", "Volg hoe de borstkas naar het bekken beweegt."]]){
    const muscle='M. '+name;
    lessons.push({title,muscles:[muscle],views:[[label,movement,muscle,note]],
      phases:['De gemarkeerde spier verkort tegen een veronderstelde weerstand.','De spier houdt de positie vast tegen die weerstand.','De spier remt de terugweg onder spanning.']});
  }
  const modelMovement={
    'lesson-raise':['sh','s-abd'], 'lesson-front':['sh','s-ante'], 'lesson-back':['sh','s-retro'],
    'lesson-quad':['kn','k-ext'], 'lesson-calf-standing':['an','a-pf'], 'lesson-calf-seated':['an','a-pf'],
  };
  const jointForMovement={g:'sg',s:'sh',e:'el',w:'wr',h:'hp',k:'kn',a:'an',n:'nk',t:'tr'};
  const phaseIndex = {lift: 0, hold: 1, lower: 2};
  let ready = false;
  let loadFailed = false;
  let loadPromise;
  let lastJoint;
  let playbackRequest = 0;
  let frame = 0;
  let previousTime;
  const selectedLesson = () => lessons[exercise.selectedIndex];

  function paint() {
    const lesson = selectedLesson();
    const [label, movement, muscle, note] = lesson.views[view.selectedIndex];
    const t=Number(progress.value)/100;
    const cycle=phase.value==='cycle';
    const segment=cycle?(t<.42?0:t<.58?1:2):phaseIndex[phase.value];
    const held=segment===1;
    const u=cycle?(held?1:segment===0?t/.42:(1-t)/.42):held?1:segment===0?t:1-t;
    const pose=cycle?(1-Math.cos(Math.PI*u))/2:u;
    progress.disabled=!ready||(!cycle&&held);
    play.disabled=loadFailed||(!cycle&&held);
    const stage=['Heen','Vasthouden','Terug'][segment];
    const description=movement==='e-sup'?['Supinatie','Positie behouden','Terug naar pronatie'][segment]:lesson.phases[segment];
    if(get('stage').textContent!==stage)get('stage').textContent=stage;
    if(get('note').textContent!==note+' '+description)get('note').textContent=note+' '+description;
    model.setAttribute('aria-label',lesson.title+' · '+label);
    if(!ready||!model.getClientRects().length)return;
    settings.selected=muscle;
    const drawn=motion.draw(model,movement,pose,true,segment===0);
    status.textContent = drawn ? '' : 'Het 3D-model kan niet worden weergegeven. De uitleg en spierkaarten blijven beschikbaar.';
    if(!drawn){stop();play.disabled=true;}
  }

  function stop() {
    playbackRequest++;
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
    play.textContent = 'Afspelen';
    play.setAttribute('aria-pressed', 'false');
  }

  function tick(now) {
    if (document.hidden || !model.getClientRects().length) return stop();
    progress.value = Math.min(100, Number(progress.value) + Math.min(100, now - (previousTime ?? now)) * settings.speed / (phase.value==="cycle"?48:18));
    previousTime = now;
    paint();
    if (!frame) return;
    if (Number(progress.value) >= 100) {
      if(!settings.repeat||phase.value!=='cycle')return stop();
      progress.value=0;
    }
    frame = requestAnimationFrame(tick);
  }

  function reset() {
    stop();
    get('controls').querySelector('[data-rb-view="repeat"]').disabled=phase.value!=='cycle';
    progress.value = 0;
    paint();
  }

  function selectExercise(viewIndex=0) {
    const lesson = selectedLesson();
    view.replaceChildren(...lesson.views.map(([label], index) => new Option(label, index)));
    view.selectedIndex = Number.isInteger(viewIndex) ? viewIndex : 0;
    get('muscles').replaceChildren(...lesson.muscles.map(name => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip';
      button.dataset.m = name;
      button.textContent = name;
      return button;
    }));
    reset();
  }

  exercise.replaceChildren(...lessons.map(({title}, index) => new Option(title, index)));
  get('controls').innerHTML = controls.markup();
  const repeat=get('controls').querySelector('[data-rb-view="repeat"]');
  repeat.nextSibling.textContent=' Volledige cyclus herhalen';
  for(const [i,label] of ['Heen','Vasthouden','Terug'].entries())phase.options[i+1].textContent=label;
  progress.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();stop();progress.value=Number(progress.value)+(e.key==='ArrowRight'?1:-1);paint();
  });
  controls.mount(get('controls'), model, paint);
  get('roles')?.addEventListener('click',()=>{
    const movement=selectedLesson()?.views[view.selectedIndex]?.[1];
    if(!movement||!window.openJointRoleLab)return;
    const variant=modelMovement[movement];
    const [joint,id]=variant||[jointForMovement[movement.split('-')[0]],movement];
    if(!joint)return;
    stop();
    window.openJointRoleLab(joint,id,Boolean(variant));
  });
  exercise.addEventListener('change', selectExercise);
  view.addEventListener('change', reset);
  phase.addEventListener('change', reset);
  progress.addEventListener('input', () => { stop(); paint(); });
  play.addEventListener('click', async () => {
    if (frame) return stop();
    const request=++playbackRequest;
    if (!ready && !(await loadModel())) return;
    if(request!==playbackRequest||panel.closest('[hidden]')||play.disabled)return;
    if (Number(progress.value) >= 100) progress.value = 0;
    play.textContent = 'Pauzeren';
    play.setAttribute('aria-pressed', 'true');
    frame = requestAnimationFrame(tick);
  });
  panel.addEventListener('rb-anatomy-select', event => {
    if (event.detail.key) {
      stop();
      openAnatomySelection(event.detail);
    }
  });
  function loadModel(){
    if(!loadPromise){
      status.textContent='3D-model laden…';
      loadPromise=Promise.resolve().then(()=>motion.prepare()).catch(()=>false).then(ok=>{
        ready=!!ok;loadFailed=!ready;
        status.textContent=ready?'':'Het 3D-model kon niet worden geladen. De uitleg en spierkaarten blijven beschikbaar.';
        paint();return ready;
      });
    }
    return loadPromise;
  }

  selectExercise();
  const observer=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return;
    observer.disconnect();loadModel().then(paint);
  },{rootMargin:'160px'});
  observer.observe(panel);
  const section=panel.closest('#joint-muscle-lesson');
  const classification=document.getElementById('joint-classification');
  const defaultMove={sg:'g-urot',sh:'lesson-raise',el:'e-flex',wr:'w-df',hp:'h-abd',kn:'lesson-quad',an:'a-df',nk:'n-flex',tr:'t-flex'};
  function followJoint(){
    if(section.hidden){stop();return;}
    const joint=classification.dataset.joint;
    if(joint===lastJoint)return;
    lastJoint=joint;
    const i=Object.hasOwn(defaultMove,joint)?lessons.findIndex(lesson=>lesson.views.some(v=>v[1]===defaultMove[joint])):-1;
    if(i>=0){exercise.selectedIndex=i;selectExercise(lessons[i].views.findIndex(v=>v[1]===defaultMove[joint]));}
    loadModel().then(paint);
  }
  const contextObserver=new MutationObserver(followJoint);
  contextObserver.observe(section,{attributes:true,attributeFilter:['hidden']});
  contextObserver.observe(classification,{attributes:true,attributeFilter:['data-joint']});
  followJoint();
})();
