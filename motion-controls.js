/* Shared, independent camera and playback settings for every movement viewer. */
(() => {
  const states=new WeakMap();
  const initial=()=>({yaw:0,pitch:0,zoom:1,axis:false,speed:1,repeat:false,layer:'muscles',connective:true,selected:'',part:null});
  function state(svg){if(!states.has(svg))states.set(svg,initial());return states.get(svg);}
  function markup(){return `<details class="rb-motion-tools"><summary>3D-beeld en afspelen</summary>
    <div class="rb-motion-grid">
      <label>Rond het model draaien<input data-rb-view="yaw" type="range" min="-180" max="180" step="5" value="0" aria-label="Rond het 3D-model draaien"></label>
      <label>Van boven of onder kijken<input data-rb-view="pitch" type="range" min="-40" max="40" step="5" value="0" aria-label="Kijkhoogte 3D-model"></label>
      <label>Zoomen<input data-rb-view="zoom" type="range" min="0.7" max="1.8" step="0.1" value="1" aria-label="Zoomen op 3D-model"></label>
      <label>Afspeelsnelheid<select data-rb-view="speed"><option value="0.25">0,25× · zeer langzaam</option><option value="0.5">0,5× · langzaam</option><option value="1" selected>1× · normaal</option><option value="1.5">1,5× · snel</option></select></label>
    </div><div class="rb-motion-toggles"><label><input type="checkbox" data-rb-view="repeat">Heen en terug herhalen</label>
      <label><input type="checkbox" data-rb-view="axis">Rotatie-as tonen</label>
      <button type="button" data-rb-view-reset>Herstel kijkhoek</button>
    </div><p class="rb-motion-hint">Sleep horizontaal over het model om te draaien. De schuifregelaars werken ook met het toetsenbord.</p></details>`;}
  function mount(scope,svg,redraw){
    if(!scope||scope.dataset.rbMounted)return state(svg);
    scope.dataset.rbMounted='true';
    const current=state(svg);
    const sync=()=>scope.querySelectorAll('[data-rb-view]').forEach(input=>{
      const value=current[input.dataset.rbView];
      if(input.type==='checkbox')input.checked=value;else input.value=String(value);
    });
    scope.addEventListener('input',event=>{
      const input=event.target.closest('[data-rb-view]');if(!input)return;
      current[input.dataset.rbView]=input.type==='checkbox'?input.checked:input.dataset.rbView==='layer'?input.value:Number(input.value);
      redraw();
    });
    scope.querySelector('[data-rb-view-reset]')?.addEventListener('click',()=>{
      Object.assign(current,{yaw:0,pitch:0,zoom:1});sync();redraw();
    });
    const stage=svg.parentElement;
    stage.addEventListener('rb-anatomy-select',event=>{
      const item=event.detail;
      const info=scope.querySelector('[data-rb-connective-info]');
      if(!info)return;
      info.hidden=!['bone','tendon','ligament'].includes(item.kind);
      if(info.hidden)return;
      info.replaceChildren();
      const name=document.createElement('strong');name.textContent=item.label||item.name;
      const note=document.createElement('p');note.textContent=item.kind==='bone'
        ? 'Bot · '+(item.id||'')+' · BodyParts3D. '+(item.name?.startsWith('right ')?'Rechts':item.name?.startsWith('left ')?'Links':'')+' (anatomische zijde). Aanhechtingsgrenzen zijn niet ingetekend.'
        :(item.kind==='tendon'?'Pees':'Gewrichtsband')+' · afzonderlijk anatomisch bronmodel (BodyParts3D). De vervorming tijdens bewegen is een onderwijsbenadering.';
      info.append(name,note);
      if(item.related){const button=document.createElement('button');button.type='button';button.dataset.m=item.related;button.textContent='Open bijbehorende spierkaart en aanhechtingen';info.append(button);}
    });
    let drag=null;
    stage.addEventListener('pointerdown',event=>{
      if(drag||event.button!==0||event.target.closest('button'))return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:current.yaw};
    });
    stage.addEventListener('pointermove',event=>{
      if(!drag||event.pointerId!==drag.id)return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(Math.abs(dx)<8||Math.abs(dy)>Math.abs(dx))return;
      drag.moved=true;
      stage.setPointerCapture?.(event.pointerId);
      current.yaw=((drag.yaw+dx*.55+540)%360)-180;sync();redraw();
    });
    stage.addEventListener('pointerup',event=>{
      if(!drag||drag.id!==event.pointerId)return;
      if(!drag.moved&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8){
        const box=svg.getBoundingClientRect();
        const picked=window.rbMotion3d?.pick(svg,(event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height);
        if(picked)stage.dispatchEvent(new CustomEvent('rb-anatomy-select',{bubbles:true,detail:picked}));
      }
      drag=null;
    });
    for(const name of ['pointercancel','lostpointercapture'])stage.addEventListener(name,event=>{if(event.pointerId===drag?.id)drag=null;});
    sync();return current;
  }
  // Time based playback: no jump when speed changes, and no large leap after backgrounding.
  function advance(progress,direction,elapsed,settings,circular=false){
    let next=progress+direction*Math.min(100,Math.max(0,elapsed))/1800*settings.speed;
    if(circular&&next>=1&&settings.repeat)return {progress:next%1,direction:1,done:false};
    if(next>=1)return settings.repeat?{progress:2-next,direction:-1,done:false}:{progress:1,direction:1,done:true};
    if(next<=0&&direction<0)return {progress:-next,direction:1,done:!settings.repeat};
    return {progress:next,direction,done:false};
  }
  const layerMarkup=()=>'<label class="rb-anatomy-layer">3D-weergave<select data-rb-view="layer"><option value="muscles">Spieren met botten</option><option value="active">Botten en gekozen spier</option><option value="connective">Botten, pezen en banden</option><option value="bones">Alleen botten</option></select></label><label class="rb-connective-toggle"><input type="checkbox" data-rb-view="connective" checked>Beschikbare 3D-pezen en banden tonen</label><p class="foot">Rood: gekozen spier · wit: pezen · blauwgroen: banden. Tik op een structuur voor uitleg. Afzonderlijke bronmodellen zijn beschikbaar voor achillespezen, lange voetzoolbanden en liesbanden; de overige pezen, banden en spiervezels zijn nog niet afzonderlijk gemodelleerd.</p><div data-rb-connective-info class="motion-anatomy-info" aria-live="polite" hidden></div>';
  window.rbMotionControls={state,markup,layerMarkup,mount,advance};
})();
  
