// CC BY-SA 4.0 · Standalone Z-Anatomy viewer. See README in scripts/atlas.
(()=>{
 const dialog=document.createElement('dialog');
 dialog.setAttribute('aria-label','Anatomische detailatlas');
 dialog.style.cssText='padding:0;border:none;border-radius:16px;width:min(680px,96vw);max-height:94dvh;color:#14212b;background:white';
 document.body.append(dialog);
 const host=document.createElement('div');dialog.append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
 *{box-sizing:border-box}main,header{font:15px/1.45 system-ui;padding:12px}
 header{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;top:0;background:#14212b;color:white;z-index:1}
 button,select{min-height:44px;background:white;color:#144650;border:1px solid #97ada9;border-radius:10px;font:inherit;padding:5px 10px;cursor:pointer;max-width:100%}
 canvas{display:block;width:min(100%,48vh);aspect-ratio:1;margin:auto;touch-action:pan-y;cursor:grab}
 .stage{background:radial-gradient(white,#e1ebe8);border-radius:14px}
 .line{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:9px 0}
 .line button{flex:1}label{display:flex;align-items:center;gap:6px;min-height:42px}
 input[type=range]{width:100%;min-width:40px;height:40px;accent-color:#176866}
 select{width:100%}p{margin:8px 0}small{display:block;color:#43595f;margin-top:8px}
 a{color:#145c70}strong{font-size:16px}[hidden]{display:none}
 </style>
 <header><strong id="title"></strong><button id="close">Sluiten</button></header>
 <main>
 <div id="status" role="status">Model laden…</div>
 <div id="controls" hidden>
 <div class="stage"><canvas width="540" height="540" aria-label="Draaibaar anatomisch model"></canvas></div>
 <p id="picked" aria-live="polite"></p>
 <div class="line"><button id="front">Voor</button><button id="side">Zij</button><button id="back">Achter</button><button id="reset">Herstel</button></div>
 <label style="display:block">Structuur<select id="part"></select></label>
 <div class="line"><select id="layer" aria-label="Anatomische laag"><option value="all">Spier en aanhechtingen</option><option value="sites">Alleen aanhechtingsvlakken</option><option value="tendon">Alleen peesdelen</option></select>
 <label><input id="bones" type="checkbox" checked>Botten tonen</label></div>
 <label>Draaien<input id="yaw" type="range" min="-180" max="180"></label>
 <label>Kantelen<input id="pitch" type="range" min="-85" max="85"></label>
 <label>Zoom<input id="zoom" type="range" step="0.05" min="0.6" max="3" value="1"></label>
 <p id="legend"></p>
 <small><span id="sideNote"></span> Sleep horizontaal om te draaien. Tik op een zichtbaar oppervlak voor de bronnaam. Kies een structuur uit de lijst om deze vrij te leggen.</small>
 <small id="limits"></small></div>
 <small id="bodyparts">BodyParts3D · The Database Center for Life Science. Projectie uit vereenvoudigd bronmodel · <a href="https://creativecommons.org/licenses/by-sa/2.1/jp/" target="_blank" rel="noopener">CC BY-SA 2.1 JP</a></small>
 <small id="zcredit">Bronnen · <a href="https://github.com/Z-Anatomy/Models-of-human-anatomy/tree/4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97" target="_blank" rel="noopener">Z-Anatomy</a> (G. Kervyn), BodyParts3D (DBCLS). Selectie, projecties en viewer onder <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</small>
 </main>`;
 const el=id=>root.getElementById(id),canvas=root.querySelector('canvas');
 const loaders=new Map();
 let view,atlas,frame,drag,queued,startAngle;
 const nl={
 'Anterior cruciate ligament.r':'Voorste kruisband','Posterior cruciate ligament.r':'Achterste kruisband',
 'Medial meniscus.r':'Mediale meniscus','Lateral meniscus.r':'Laterale meniscus',
 'Fibular collateral ligament.r':'Buitenste knieband','Superficial part of tibial collateral ligament.r':'Binnenste knieband · oppervlakkig',
 'Deep part of tibial collateral ligament.r':'Binnenste knieband · diep','Transverse ligament of knee.r':'Dwarse knieband',
 'Calcaneal tendon.r':'Achillespees','Long plantar ligament.r':'Lange voetzoolband','Inguinal ligament.r':'Liesband',
 'Glenoid labrum.r':'Labrum glenoidale','Acetabular labrum.r':'Labrum acetabulare',
 'Annular ligament of radius.r':'Ringband van de radius','Nuchal ligament':'Nekband',
 'Anterior longitudinal ligament':'Voorste lengteband','Posterior longitudinal ligament':'Achterste lengteband',
 'Superior glenohumeral ligament.r':'Bovenste glenohumerale band','Middle glenohumeral ligament.r':'Middelste glenohumerale band','Inferior glenohumeral ligament.r':'Onderste glenohumerale band'
 };
 const label=id=>nl[id]||id.replace(/\.[oe]?\d*r$/,'');
 function description(m){
  if(!['o','e'].includes(m.type))return kind[m.type]+' · '+label(m.id);
  // Source suffixes do not encode anatomical origin consistently.
  const reverse=/trapezius|pectoralis minor|serratus anterior|scalenus|longus capitis|rectus abdominis/i.test(m.id);
  const uncertain=/abdominal oblique|sternocostal head|longissimus/i.test(m.id);
  const role=uncertain?'Aanhechtingsregio':(m.type==='o')!==reverse?'Origo':'Insertie';
  return role+' · '+label(m.id);
 }
 const kind={b:'Bot',m:'Spier',o:'Aanhechtingsregio',e:'Aanhechtingsregio',t:'Pees',j:'Gewrichtsstructuur'};
 function redraw(){
  queued=0;
  if(!view||!dialog.open)return;
  const layer=el('layer').value;
  const focus=el('part').value;
  frame=atlas.draw(view,540,540,{yaw:+el('yaw').value,pitch:+el('pitch').value,zoom:+el('zoom').value,layer,focus,bones:el('bones').checked});
  canvas.getContext('2d').putImageData(new ImageData(frame.pixels,540,540),0,0);
  const marker=frame.list.findIndex(m=>m.type!=='b')+1;
  el('picked').textContent=frame.hits.some(i=>i>=marker)?(focus?el('part').selectedOptions[0].textContent:''):'Deze structuur ligt uit zicht. Draai het model, zoom uit of zet de botten uit.';
 }
 function schedule(){if(!queued)queued=requestAnimationFrame(redraw)}
 function reset(){
  el('part').value='';el('layer').value='all';el('bones').checked=true;
  el('yaw').value=startAngle;el('pitch').value=0;el('zoom').value=1;schedule();
 }
 el('reset').onclick=reset;
 el('close').onclick=()=>dialog.close();
 for(const [id,angle] of [['front',0],['side',90],['back',180]])el(id).onclick=()=>{el('yaw').value=angle;el('pitch').value=0;schedule()};
 root.addEventListener('input',e=>{
  if(e.target===el('part')){
   el('layer').value='all';
   el('bones').checked=!el('part').value;
   el('zoom').value=1;el('pitch').value=0;
   el('yaw').value=el('part').value?bestYaw(view,el('part').value):startAngle;
  }
  if(e.target===el('layer')){el('part').value='';el('bones').checked=e.target.value==='all'}
  schedule();
 });
 canvas.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:+el('yaw').value};
  canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  const dx=e.clientX-drag.x;
  if(Math.abs(dx)>7)drag.moved=true;
  if(drag.moved){el('yaw').value=((drag.a+dx*.7+900)%360)-180;schedule()}
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null};
 canvas.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return;
  const tap=!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8;
  drag=null;if(!tap||!frame)return;
  const b=canvas.getBoundingClientRect();
  const x=Math.floor((e.clientX-b.left)*540/b.width),y=Math.floor((e.clientY-b.top)*540/b.height);
  const m=frame.list[frame.hits[y*540+x]-1];
  el('picked').textContent=m?description(m):'Tik op het model of kies uit de lijst.';
 };
 dialog.onclose=()=>{drag=frame=view=null};
 window.openSourceAtlas=async(key,title,yaw,source="atlas")=>{
  el('title').textContent=key==='M. Longissimus Lumborum'?'M. longissimus thoracis · totaalbeeld':title;startAngle=yaw;
  el('sideNote').textContent=key==='Mm. Rotatores Thoracales'?'Beide zijden in atlasstand.':'Rechterzijde in atlasstand.';
  el('bodyparts').hidden=source!=='spine';el('zcredit').hidden=source==='spine';
  el('controls').hidden=true;el('status').textContent='Detailatlas laden…';
  dialog.dataset.key=key;dialog.showModal();dialog.scrollTop=0;
  try{
   if(!loaders.has(source))loaders.set(source,fetch('anatomy/atlas/'+source+'.json?v=516').then(r=>{if(!r.ok)throw Error();return r.json()}).then(createAtlas));
   const loaded=await loaders.get(source);
   if(!dialog.open||dialog.dataset.key!==key)return;
   atlas=loaded;
   view=atlas.scene(key);
   const sites=view.selected.some(m=>['e','o'].includes(m.type));
   const tendon=view.selected.some(m=>m.tendon.length||m.type==='t');
   el('layer').hidden=view.joint;
   el('layer').options[1].disabled=!sites;el('layer').options[2].disabled=!tendon;
   el('legend').textContent=view.joint?'Blauw · gewrichtsstructuren. Rood · geïsoleerde structuur.':'Rood · spier.'+(sites?' Groen · aanhechtingsregio.':'')+(tendon?' Geel · peesdeel.':'');
   el('limits').textContent=view.joint?'Kies een structuur om overlappende banden of kapseldelen te verbergen.':'De atlas toont alleen beschikbare deelvlakken. Raadpleeg de spierkaart voor de volledige origo en insertie. '+(!sites?'Geen afzonderlijk aanhechtingsvlak in deze bron. ':'')+(!tendon?'Geen afzonderlijk peesdeel in deze bron.':'');
   el('part').replaceChildren(new Option('Alle onderdelen',''));
   const counts=new Map();
   for(const m of view.selected){
    const text=view.joint?label(m.id):description(m),count=(counts.get(text)||0)+1;
    counts.set(text,count);
    el('part').add(new Option(text+(count>1?' · '+count:''),m.id));
   }
   el('status').textContent='';el('controls').hidden=false;
   reset();
  }catch{loaders.delete(source);if(dialog.dataset.key!==key)return;el('status').textContent='Laden mislukt. Sluit dit venster en probeer opnieuw met verbinding.'}
 };
})();
