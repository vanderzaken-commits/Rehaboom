/* Derived comparisons only: never diagnose or prescribe from a difference. */
window.PracticeModel=(()=>{
 function paired(measurements){
  const groups=new Map();
  for(const m of measurements){if(!['Links','Rechts'].includes(m.side))continue;const k=JSON.stringify([m.type,m.label,m.date]);if(!groups.has(k))groups.set(k,{type:m.type,label:m.label,date:m.date});groups.get(k)[m.side]=m.value;}
  return [...groups.values()].filter(x=>x.Links!==undefined&&x.Rechts!==undefined).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12).map(x=>({...x,difference:Number((x.Rechts-x.Links).toFixed(2))}));
 }
 function trend(measurements){const a=[...measurements].sort((a,b)=>a.date.localeCompare(b.date));if(!a.length)return null;const first=a[0],last=a.at(-1),target=[...a].reverse().find(m=>m.target)?.target;return {first,last,change:Number((last.value-first.value).toFixed(2)),target};}
 function matchingExercises(name,exercises,muscles){const k=key(name)||name;return exercises.filter(e=>muscles(e).some(m=>m.k===k||m.n===name||(typeof FAMILY!=='undefined'&&FAMILY[k]===m.k)||(typeof groupOf==='function'&&groupOf(m.n)&&GROUPX[groupOf(m.n)]?.includes(k))));}
 const validResponse=r=>r&&typeof r.clientId==='string'&&r.clientId.length<=80&&typeof r.sessionId==='string'&&r.sessionId.length<=80&&CareModel.validDate(r.date)&&['during','nextDay'].every(k=>r[k]===null||(typeof r[k]==='number'&&Number.isFinite(r[k])&&r[k]>=0&&r[k]<=10))&&typeof r.note==='string'&&r.note.length<=1000&&typeof r.adjustment==='string'&&r.adjustment.length<=1000&&(r.task===undefined||(typeof r.task==='string'&&r.task.length<=300))&&(r.result===undefined||(typeof r.result==='string'&&r.result.length<=200&&(!r.result.trim()||r.task?.trim())))&&typeof r.confirmed==='boolean'&&(!r.confirmed||r.adjustment.trim().length>0);
 return {paired,trend,matchingExercises,validResponse};
})();
