/* One shared, atomic campaign snapshot for Summary, Meta, and Studio. */
(function(){
'use strict';
let cached=null,pending=null,state={connected:false},timer=null;
const changed=()=>document.dispatchEvent(new CustomEvent('citroen:campaign-status',{detail:{...state}}));
async function api(action){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 try{const r=await fetch('/api/campaign-sync?action='+action,{cache:'no-store',signal:controller.signal});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'Sincronización no disponible.');return d;}finally{clearTimeout(timeout);}
}

let reviewed=false;
async function annualSnapshot(){
 const docs=await Promise.all(['daily','detail'].map(async part=>{
  const response=await fetch('./data/meta_2026_'+part+'.json?v=20261130-location4',{cache:'no-store'});
  if(!response.ok)throw Error('No se pudo cargar el corte anual verificado.');
  return response.json();
 }));
 return {daily:docs[0],detail:docs[1]};
}
async function selectSnapshot(remote){
 const compatible=remote?.daily?.classification_version==='commercial-location/v4'&&remote?.detail?.classification_version==='commercial-location/v4'&&Array.isArray(remote?.detail?.daily_campaigns);
 let saved;
 try{saved=await annualSnapshot();}catch(error){if(compatible){reviewed=false;return remote;}throw error;}
 const reconciled=!saved.daily.reconciliation_version||(remote?.daily?.reconciliation_version===saved.daily.reconciliation_version&&remote?.detail?.reconciliation_version===saved.detail.reconciliation_version);
 const newer=compatible&&reconciled&&(remote.daily.date_max>saved.daily.date_max||(remote.daily.date_max===saved.daily.date_max&&Date.parse(state.syncedAt)>Date.parse(saved.daily.extracted_at)));
 reviewed=!newer;
 return newer?remote:saved;
}
function applySnapshotStatus(){
 if(cached)state={...state,rows:cached.daily.rows_source,dateMax:cached.daily.date_max,reviewedSnapshot:reviewed,reviewedAt:cached.daily.extracted_at||null,classificationVersion:cached.daily.classification_version};
}

async function load(force=false){
 if(pending)return pending;if(cached&&!force)return cached;
 pending=(async()=>{
  try{
   const result=await api('data');
   if(result.connected&&(!result.daily||!result.detail))throw Error('Respuesta incompleta.');
   state={...result,checkedAt:new Date().toISOString()};
   if(result.connected){cached=await selectSnapshot({daily:result.daily,detail:result.detail});applySnapshotStatus();changed();return cached;}
  }catch(e){state={...state,error:'No se pudo consultar la sincronización.',stale:!!cached};if(cached){changed();return cached;}}
  cached=await selectSnapshot(null);applySnapshotStatus();changed();return cached;
 })();
 try{return await pending;}finally{pending=null;}
}
async function refresh(){
 try{
  const next=await api('status');
  if(next.connected&&next.revision!==state.revision){
   await load(true);
   if(state.revision===next.revision&&!state.error)document.dispatchEvent(new CustomEvent('citroen:campaign-data',{detail:cached}));
  }else{state={...next,checkedAt:new Date().toISOString()};applySnapshotStatus();changed();}
 }catch{state={...state,error:'Sin respuesta del servidor; se conservan los datos cargados.'};changed();}
 return {...state};
}
function badge(){
 let el=document.getElementById('campaignFeedStatus');const context=document.getElementById('c3Context');if(!context)return;
 if(!el){el=document.createElement('p');el.id='campaignFeedStatus';el.className='campaign-feed-status';el.setAttribute('role','status');context.after(el);}
 if(context.nextElementSibling!==el)context.after(el);
 const when=state.syncedAt?new Date(state.syncedAt).toLocaleString('es-CO',{timeZone:'America/Bogota'}):'';
 const cutoff=cached?.daily.date_max||state.dateMax||'—';
 el.textContent='DataCitroen + Seguimiento 2.0 · Noviembre conciliado al '+cutoff+' · Histórico: DATA CITROEN AÑO.';
 el.title=(state.reviewedSnapshot?'Corte revisado: '+new Date(state.reviewedAt).toLocaleDateString('es-CO',{timeZone:'America/Bogota'}):'Sincronizado: '+when)+(state.connected&&state.stale?' · Sincronización automática sin actualización reciente.':'')+(state.error?' '+state.error:'');
 let note=document.getElementById('campaignSyncNote');if(!note){note=document.createElement('small');note.id='campaignSyncNote';el.after(note);}
 note.textContent=state.connected&&state.stale?'Última actualización manual verificada; la conexión automática está pendiente de actualizar.':state.error||'';
 note.hidden=!note.textContent;
}
document.addEventListener('citroen:campaign-status',badge);
document.addEventListener('citroen:summary-rendered',badge);
document.addEventListener('citroen:studio-layout',badge);
document.addEventListener('DOMContentLoaded',()=>{badge();timer=setInterval(()=>{if(!document.hidden)void refresh();},60000);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
window.addEventListener('pagehide',()=>clearInterval(timer));
window.CITROEN_CAMPAIGN_FEED={load,refresh,status:()=>({...state})};
})();
