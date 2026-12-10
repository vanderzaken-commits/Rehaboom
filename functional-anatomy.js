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

  const phaseIndex = {lift: 0, hold: 1, lower: 2};
  let ready = false;
  let frame = 0;
  let previousTime;
  const selectedLesson = () => lessons[exercise.selectedIndex];

  function paint() {
    const lesson = selectedLesson();
    const [label, movement, muscle, note] = lesson.views[view.selectedIndex];
    const held = phase.value === 'hold';
    const position = Number(progress.value) / 100;
    const rotate = movement === 'e-sup';
    progress.disabled = !ready || (held && !rotate);
    play.disabled = progress.disabled;
    get('note').textContent = note + ' ' + lesson.phases[phaseIndex[phase.value]];
    model.setAttribute('aria-label', lesson.title + ' · ' + label);
    if (!ready || !model.getClientRects().length) return;
    settings.selected = muscle;
    const pose = rotate ? position : held ? 1 : phase.value === 'lower' ? 1 - position : position;
    const drawn = motion.draw(model, movement, pose, true, true);
    status.textContent = drawn ? '' : 'Het 3D-model kan niet worden weergegeven.';
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
    play.textContent = 'Afspelen';
    play.setAttribute('aria-pressed', 'false');
  }

  function tick(now) {
    if (document.hidden || !model.getClientRects().length) return stop();
    progress.value = Math.min(100, Number(progress.value) + Math.min(100, now - (previousTime ?? now)) * settings.speed / 18);
    previousTime = now;
    paint();
    if (Number(progress.value) >= 100) return stop();
    frame = requestAnimationFrame(tick);
  }

  function reset() {
    stop();
    progress.value = 0;
    paint();
  }

  function selectExercise() {
    const lesson = selectedLesson();
    view.replaceChildren(...lesson.views.map(([label], index) => new Option(label, index)));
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
  get('controls').querySelector('[data-rb-view="repeat"]').closest('label').remove();
  controls.mount(get('controls'), model, paint);
  exercise.addEventListener('change', selectExercise);
  view.addEventListener('change', reset);
  phase.addEventListener('change', reset);
  progress.addEventListener('input', () => { stop(); paint(); });
  play.addEventListener('click', () => {
    if (frame) return stop();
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
  selectExercise();
  const observer = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    status.textContent = '3D-model laden…';
    ready = await motion.prepare();
    status.textContent = ready ? '' : 'Het 3D-model kon niet worden geladen. De uitleg en spierkaarten zijn beschikbaar.';
    paint();
  });
  observer.observe(model);
})();
