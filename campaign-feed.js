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

/* Manual fallback: Meta Ads export Citroen (1).xlsx, Raw Data Report.
   Monthly ad-set aggregates, 01–14 Dec 2026. No daily or ad-level values inferred.
   Existing reconciled Jan–Nov snapshots and creative media stay intact. */
const manualCutoff='2026-12-14',manualMonth='2026-12',manualStart='2026-12-01';
const manualFull="C3MAX_PAIS|3242252|56|711|181871|7047|7231|110254\nC3_PAIS|830970|38|413|88744|1566|3397|47088\nAIRCROSSMAX_PAIS|5215256|81|1133|279377|8585|8949|154171\nBASALT_PAIS|2501189|49|500|215935|2655|4675|123476\nAIRCROSS_PAIS|1304517|17|236|82567|2060|2416|56108\nBERLINGO_PAIS|2068205|26|441|139569|3801|4123|70912\nC3_BOGOTA|373123|115|0|41449|804|1605|24387\nC3MAX_BOGOTA|1222057|86|1|36393|1416|1767|18498\nBASALT_BOGOTA|838772|143|0|40939|1815|2407|18408\nAIRCROSSMAX_BOGOTA|1910884|171|0|80475|2288|3065|41422\nAIRCROSS_BOGOTA|547490|41|0|29490|658|959|16017\nBASALT_MEDELLIN|716745|192|0|32155|1774|2295|12670\nC3MAX_MEDELLIN|958637|99|0|43043|938|1404|23690\nAIRCROSSMAX_MEDELLIN|1462545|143|0|48958|1674|2210|30722\nAIRCROSS_MEDELLIN|468660|39|1|23445|650|905|12462\nC3_MEDELLIN|391740|120|0|50332|946|1982|27541\nBASALT_CALI|793701|173|0|43573|1821|2468|19137\nC3MAX_CALI|899572|85|2|40262|1021|1591|20247\nC3_CALI|754041|241|1|86292|1636|3426|47053\nAIRCROSSMAX_CALI|1285704|111|1|55294|1807|2348|26854\nAIRCROSS_CALI|503103|49|1|19886|1105|1358|8816\nC3MAX_CONCESIONARIO_BOGOTA|1555232|18|265|82845|2364|2674|48328\nC3_CONCESIONARIO_BOGOTA|391075|13|168|36857|644|1482|24240\nAIRCROSSMAX_CONCESIONARIO_BOGOTA|2483684|56|540|121745|4452|4487|77473\nBASALT_CONCESIONARIO_BOGOTA|1190792|24|251|116490|1333|2360|70218\nAIRCROSS_CONCESIONARIO_BOGOTA|623418|8|100|39262|951|1139|29273";
const manualResidual="0|2026|c3-max|always-on|c3-colombia|whatsapp|aws_lklint_conv_col_c3_nov|0|5\n0|2026|aircross-max|seasonal-campaign|colombia_wsp|metaads|COLOMBIA_AIRCROSSMAX_NOV_26_WSP|0|4\n0|2026|aircross-max|always-on|aircross-colombia|whatsapp|aws_lklint_conv_col_aircrossmax_nov_26|0|1\n0|2025|aircross-max|seasonal-campaign|aircross-cali|metaads|lklint_conv_cal_aircrossmax_nov_26|1|0\n0|2026|c3-cc21|always-on|c3-colombia|whatsapp|aws_lklint_conv_col_c3_nov_26|0|1\n0|2026|c3-max|always-on|c3-autoeuropa|whatsapp|autoeuropa_bogota_nov2026|0|2\n0|2025|basalt-cc22|always-on|basalt-colombia|whatsapp|lklint_conv_col_basalt_nov_26|1|0\n0|2026|aircross-max|always-on|air-autoeuropa|whatsapp|autoeuropa_bogota_nov_26|1|0\n0|2026|aircross-max|always-on|air-dgandino|whatsapp|dgandino_manizales_nov_26|0|1\n0|2025|aircross-max|always-on|aircross-bogota-vitrinas|whatsapp|CONCESIONARIO_CALLE13_AIRCROSSMAX_NOV_26|0|1\n0|2025|aircross-max|always-on|aircross-bogota-vitrinas|whatsapp|CONCESIONARIO_CALLE72_AIRCROSSMAX_NOV_26|0|1\n0|2025|aircross-max|always-on|aircross-bogota-vitrinas|whatsapp|CONCESIONARIO_CALLE26_AIRCROSSMAX_NOV_26|0|1\n1|2026|c3-aircross-cc24|seasonal-campaign|colombia_wsp|whatsapp|colombia_air_nov_26|0|1\n2|2025|c3-aircross-cc24|always-on|air-colombia|whatsapp|aws_lklint_conv_col_air_nov_26|0|2";
function manualRows(){
 const accounts=['ALTERNA_CITROEN_COLOMBIA','CONCESIONARIOS AIRCROSS','Citroen'];
 const models={C3:'C3',C3MAX:'C3 MAX',AIRCROSS:'Aircross',AIRCROSSMAX:'AIRCROSS MAX',BASALT:'Basalt',BERLINGO:'BERLINGO'};
 const regions={"PAIS":["pais","Todo el país"],"BOGOTA":["bogota","Cundinamarca · Bogotá"],"MEDELLIN":["medellin","Antioquia · Medellín–Pereira–Manizales"],"CALI":["cali","Valle del Cauca · Cali–Palmira"],"CONCESIONARIO_BOGOTA":["concesionarios","Bogotá concesionarios"]};
 const rows=manualFull.split('\n').map(line=>{
  const [adset,...metrics]=line.split('|');const [key,...parts]=adset.split('_');const [segment,territory]=regions[parts.join('_')];
  return {account:accounts[0],campaign:'2026_colombia_citroen_full-range_always-on_'+segment+'_on_conversion_paid-social_paidsocial-prosp_metaads_social-multi-format_cpl_es',adset,model:models[key],territory,metrics:metrics.map(Number)};
 });
 for(const line of manualResidual.split('\n')){
  const [account,year,product,type,segment,channel,adset,forms,messages]=line.split('|');
  const campaign=year+'_colombia_citroen_'+product+'_'+type+'_'+segment+'_on_conversion_paid-social_paidsocial-prosp_'+channel+'_lead-ads_cpl_es';
  const {model}=window.CITROEN_CAMPAIGN_NAMING.campaignDimensions(campaign,adset);const territory='Atribución de campañas anteriores';
  rows.push({account:accounts[Number(account)],campaign,adset,model,territory,metrics:[0,Number(forms),Number(messages),0,0,0,0]});
 }
 return rows;
}
function applyManualDecember(saved){
 if(saved.daily.date_max>=manualCutoff)return saved;
 const rows=manualRows(),expected=[34533364,2197,4785,2057248,55811,72723,1159465];
 const sum=(a,offset)=>a.reduce((s,r)=>s.map((v,i)=>v+r[offset+i]),Array(7).fill(0));
 if(rows.length!==40||sum(rows.map(r=>r.metrics),0).some((v,i)=>v!==expected[i]))throw Error('Corte mensual manual no concilia con Excel.');
 const {daily,detail}=saved,d=detail.dictionaries,dd=daily.dictionaries;
 // The two existing dictionaries use identical ordering; never remap old entries silently.
 for(const k of Object.keys(d))if(JSON.stringify(d[k])!==JSON.stringify(dd[k]))throw Error('Diccionarios de histórico no coinciden.');
 const id=(k,v)=>{let i=d[k].indexOf(v);if(i<0){i=d[k].length;d[k].push(v);}return i;};
 const prevDaily=detail.daily_campaigns.filter(r=>d.dates[r[0]].slice(0,7)===manualMonth);
 const oldDec=sum(prevDaily,5);
 const add=(map,keys,v)=>{const key=JSON.stringify(keys);if(!map.has(key))map.set(key,[...keys,...Array(7).fill(0)]);const row=map.get(key);v.forEach((n,i)=>row[keys.length+i]+=n);};
 const dailyMap=new Map(),campaignMap=new Map(),dayCampaignMap=new Map(),creativeMap=new Map();
 const date=id('dates',manualCutoff),month=id('months',manualMonth),ad=id('ads','Sin desglose por anuncio · Excel mensual');
 for(const r of rows){
  const a=id('accounts',r.account),c=id('campaigns',r.campaign),m=id('models',r.model),t=id('territories',r.territory),s=id('adsets',r.adset);
  add(dailyMap,[date,m,t,a],r.metrics);add(campaignMap,[month,c,a,m,t],r.metrics);
  add(dayCampaignMap,[date,c,a,m,t],r.metrics);add(creativeMap,[month,c,s,ad,a,m,t],r.metrics);
 }
 daily.daily=daily.daily.filter(r=>dd.dates[r[0]].slice(0,7)!==manualMonth).concat([...dailyMap.values()]);
 detail.daily_campaigns=detail.daily_campaigns.filter(r=>d.dates[r[0]].slice(0,7)!==manualMonth).concat([...dayCampaignMap.values()]);
 detail.campaigns=detail.campaigns.filter(r=>d.months[r[0]]!==manualMonth).concat([...campaignMap.values()]);
 detail.creatives=detail.creatives.filter(r=>d.months[r[0]]!==manualMonth).concat([...creativeMap.values()]);
 const totals=sum(detail.daily_campaigns,5);
 for(const [a,o] of [[daily.daily,4],[detail.campaigns,5],[detail.creatives,7]])if(sum(a,o).some((v,i)=>Math.abs(v-totals[i])>.01))throw Error('Corte manual: vistas no concilian.');
 daily.dictionaries=d;
 for(const doc of [daily,detail]){
  doc.totals=totals;doc.date_max=manualCutoff;doc.source='DATA CITROEN AÑO · histórico conciliado + Meta Ads Excel mensual (01–14 dic 2026)';
  doc.source_range='Histórico diario enero–noviembre conservado; diciembre sustituido íntegramente por 40 filas mensuales de Citroen (1).xlsx.';
  doc.extracted_at='2026-12-14T12:55:00-05:00';doc.latest_day_partial=true;
  doc.monthly_period={month:manualMonth,start:manualStart,end:manualCutoff,rows:rows.length,totals:expected,previous_daily_totals:oldDec};
  // rows_source is the count of represented groups, not a pretend number of raw daily rows.
  doc.rows_source=detail.daily_campaigns.length;doc.source_count_kind='represented_campaign_period_groups';
 }
 return saved;
}

async function annualSnapshot(){
 const docs=await Promise.all(['daily','detail'].map(async part=>{
  const response=await fetch('./data/meta_2026_'+part+'.json?v=20261203-data1',{cache:'no-store'});
  if(!response.ok)throw Error('No se pudo cargar el corte anual verificado.');
  return response.json();
 }));
 return applyManualDecember({daily:docs[0],detail:docs[1]});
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
 el.textContent='DATA CITROEN AÑO · Ejecución registrada hasta '+cutoff+' · Noviembre conciliado con Seguimiento 2.0.'+(cached?.daily.monthly_period?' Diciembre: acumulado 1–14 dic, sin desglose diario ni por anuncio.':'');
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
