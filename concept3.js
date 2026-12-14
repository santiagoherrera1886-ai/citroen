(function concept3(){
'use strict';
const $=id=>document.getElementById(id);
const int=new Intl.NumberFormat('es-CO',{maximumFractionDigits:0});
const cop=new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0});
const num=x=>x==null?'—':int.format(x),money=x=>x==null?'—':cop.format(x);
const short=x=>x==null?'—':Math.abs(x)>=1e6?(x/1e6).toLocaleString('es-CO',{maximumFractionDigits:1})+' M':Math.abs(x)>=1e3?(x/1e3).toLocaleString('es-CO',{maximumFractionDigits:1})+' mil':num(x);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const months=['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06','2026-07','2026-08','2026-09','2026-10','2026-11','2026-12'],labels=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const cars=[
 {model:'C3',name:'CITROËN C3',brandDescriptor:'Nuevo',brandCallout:'CITROËN C3',desc:'Urbano, ágil, icónico.',url:'https://www.citroen.com.co/modelos/nueva-c3.html',src:'./assets/models/c3.webp',backup:'https://http2.mlstatic.com/D_Q_NP_2X_886228-MCO106912865482_022026-P.webp'},
 {model:'C3 MAX',name:'CITROËN C3 HÍBRIDO MAX',brandDescriptor:'Nuevo Citroën',brandCallout:'C3 HÍBRIDO MAX',desc:'Versión híbrida MAX · resultados independientes.',src:'./assets/models/c3.webp',familyPhoto:true},
 {model:'Basalt',name:'CITROËN BASALT',brandDescriptor:'Nuevo',brandCallout:'CITROËN BASALT',desc:'Diseño que destaca.',url:'https://www.citroen.com.co/modelos/basalt.html',src:'./assets/models/basalt.webp',backup:'https://citroenderco.vteximg.com.br/arquivos/ids/157771/live-pack-gris-grafito-main.jpg?v=638845873268330000'},
 {model:'Aircross',name:'CITROËN AIRCROSS',brandDescriptor:'Citroën',brandCallout:'AIRCROSS',desc:'Versatilidad en familia.',url:'https://www.citroen.com.co/modelos/nueva-aircross-suv.html',src:'./assets/models/aircross.webp',backup:'https://citroenderco.vteximg.com.br/arquivos/ids/157467-1000-500/Shine-Rojo-ruby-main.jpg?v=638635747121730000'},
 {model:'AIRCROSS MAX',name:'CITROËN C3 AIRCROSS HÍBRIDO MAX',brandDescriptor:'Nuevo Citroën',brandCallout:'C3 AIRCROSS HÍBRIDO MAX',desc:'Versión híbrida MAX · resultados independientes.',src:'./assets/models/aircross.webp',familyPhoto:true},
 {model:'BERLINGO',name:'CITROËN BERLINGO VAN',brandDescriptor:'Citroën',brandCallout:'BERLINGO VAN',desc:'Espacio para tu negocio.',url:'https://www.citroen.com.co/modelos/nueva-berlingo-van.html',src:'./assets/models/berlingo.webp',backup:'https://citroenalcala.com/wp-content/uploads/2025/12/berlingo-van.png'}
];
const state={plan:null,rows:[],campaigns:[],campaignDays:[],campaignArchive:null,performanceLimit:25,month:'',model:'',territory:'',dateStart:'',dateEnd:'',dateMin:'2026-01-01',dateMax:'',metric:'investment',ready:false};
const add=(rows,i)=>rows.reduce((a,r)=>a+(r.v[i]||0),0);
const norm=s=>String(s||'').trim().toUpperCase();
const isVehicle=r=>cars.some(m=>norm(m.model)===norm(r.model));
const filter=(rows,card='',commercialOnly=true)=>{
 const basic=rows.filter(r=>(!state.monthlyPeriod||r.month!==state.monthlyPeriod.month||((!state.dateStart||state.dateStart<=state.monthlyPeriod.start)&&(!state.dateEnd||state.dateEnd>=state.monthlyPeriod.end)))&&(!commercialOnly||isVehicle(r))&&(!state.month||r.month===state.month)&&(!state.model||norm(r.model)===norm(state.model))&&(!state.territory||r.territory===state.territory)&&(!state.dateStart||(r.date?r.date>=state.dateStart:r.month+'-31'>=state.dateStart))&&(!state.dateEnd||(r.date?r.date<=state.dateEnd:r.month+'-01'<=state.dateEnd)));
 return window.CITROEN_FILTER_ENGINE?.filter(basic,'resumen',card)||basic;
};
const opt=(value,label)=>`<option value="${esc(value)}">${esc(label)}</option>`;
const configured=(kind,slot,fallback)=>{const prefs=window.CITROEN_METRIC_OVERRIDES||{};return kind==='slot'?(prefs.slots&&prefs.slots[slot])||fallback:(prefs.native&&prefs.native[kind])||fallback;};
const metricNames={planned:'Inversión planeada',spend:'Inversión Meta',leads_total:'Leads',cpl_general:'CPL general',forms:'Formularios',messages:'Click to WhatsApp (conversaciones)',impressions:'Impresiones',reach:'Alcance estimado*',clicks:'Clics en enlace',all_clicks:'Clics totales',ctr:'CTR de enlace',cpm:'CPM calculado',cpl:'Costo / formulario*',cost_message:'Costo / conversación*'};
const metricNotes={planned:'Presupuesto proyectado · plan multicanal',spend:'Gasto Meta Ads · COP supuesto',leads_total:'Formularios + conversaciones de Click to WhatsApp · eventos no únicos',cpl_general:'Gasto Meta / total de eventos · no únicos',forms:'Leads de formulario · sin conversaciones',messages:'Conversaciones atribuidas a Click to WhatsApp · no clics ni leads únicos',impressions:'Impresiones entregadas · Meta Ads',reach:'Estimación Sainsbury · no alcance único observado',clicks:'Clics en enlace · Meta Ads',all_clicks:'Clics totales de Meta Ads',ctr:'Clics de enlace / impresiones',cpm:'Gasto Meta por 1.000 impresiones',cpl:'Gasto Meta / formularios; incluye otros objetivos',cost_message:'Gasto Meta / conversaciones; incluye otros objetivos'};
const metricMoney=new Set(['planned','spend','cpm','cpl','cpl_general','cost_message']);
function metricTotal(rows,key,plan){
 if(key==='planned')return plan;
 if(!rows.length)return null; // Un mes sin exportación Meta no equivale a ejecución cero.
 const v=i=>add(rows,i),spend=v(0),forms=v(1),messages=v(2),impressions=v(3),clicks=v(4);
 if(key==='spend')return spend;
 if(key==='forms')return forms;
 if(key==='messages')return messages;
 if(key==='leads_total')return forms+messages;
 if(key==='cpl_general')return spend>0&&forms+messages>0?spend/(forms+messages):null;
 if(key==='impressions')return impressions;
 if(key==='reach')return window.CITROEN_REACH_MATH?.estimate(rows.map(r=>r.v[6]||0),window.CITROEN_REACH_MATH.currentUniverse())??null;
 if(key==='clicks')return clicks;
 if(key==='all_clicks')return v(5);
 if(key==='ctr')return impressions>0?100*clicks/impressions:null;
 if(key==='cpm')return impressions>0?1000*spend/impressions:null;
 if(key==='cpl')return spend>0&&forms>0?spend/forms:null;
 if(key==='cost_message')return spend>0&&messages>0?spend/messages:null;
 return null;
}
function fmtMetric(v,key){return v==null?'—':metricMoney.has(key)?money(v):key==='ctr'?v.toLocaleString('es-CO',{maximumFractionDigits:2})+' %':num(v);}
function hasCommercialFilter(fields=['territory','account']){
 if(fields.includes('territory')&&state.territory)return true;
 const engine=window.CITROEN_FILTER_ENGINE;if(!engine)return false;
 const settings=engine.getValues();
 return engine.getDefinitions().some(d=>d.enabled&&fields.includes(d.field)&&(d.scope==='report'||d.scope==='page'&&d.pageId==='resumen')&&((settings[d.id]?.value??d.value)||(settings[d.id]?.values??d.values)?.length));
}
function monthlyPlanGroups(month='2026-11'){
 if(hasCommercialFilter(['account']))return null;
 const rows=((month==='2026-12'?window.CITROEN_DECEMBER_PLAN:window.CITROEN_NOVEMBER_PLAN)?.groups||[]).filter(r=>(!state.model||norm(r.model)===norm(state.model))&&(!state.territory||r.territory===state.territory));
 const engine=window.CITROEN_FILTER_ENGINE;
 return engine?engine.apply(rows,engine.getDefinitions().filter(d=>['model','territory'].includes(d.field)),engine.getValues(),'resumen'):rows;
}
const planRows=(month,model,includeBerlingo=true)=>{
 const rows=state.plan.models.filter(r=>r[0]===months.indexOf(month)&&(!model||norm(r[1])===norm(model))&&(includeBerlingo||norm(r[1])!=='BERLINGO'));
 const engine=window.CITROEN_FILTER_ENGINE;if(!engine)return rows;
 const defs=engine.getDefinitions().filter(d=>d.field==='model');
 return engine.apply(rows.map(row=>({model:cars.find(m=>norm(m.model)===norm(row[1]))?.model||row[1],row})),defs,engine.getValues(),'resumen').map(r=>r.row);
};
const planValue=(month,mode)=>{
 if(['2026-11','2026-12'].includes(month)){
  const rows=monthlyPlanGroups(month);if(!rows?.length)return null;
  const budget=rows.reduce((s,r)=>s+r.budget,0),target=rows.reduce((s,r)=>s+r.target,0);
  return mode==='investment'?budget:mode==='leads'?target:target>0?budget/target:null;
 }
 if(hasCommercialFilter())return null;
 if(mode==='investment'){const r=planRows(month,state.model);return r.length?r.reduce((a,x)=>a+x[2],0):null;}
 const r=planRows(month,state.model,!!state.model||month==='2026-11');if(!r.length||r.some(x=>x[3]==null))return null;
 const target=r.reduce((a,x)=>a+(x[3]||0),0),budget=r.reduce((a,x)=>a+x[2],0);
 return mode==='leads'?target:target>0?budget/target:null;
};
async function loadPlan(){
 const b=String(window.CITROEN_PLAN_PACKED||'');
 if(!b)throw Error('No se encontraron proyecciones.');
 const bytes=Uint8Array.from(atob(b),x=>x.charCodeAt(0));
 const txt=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
 const p=JSON.parse(txt);
 if(p.schema!=='citroen-planning-2026/v1'||p.months.length!==10||p.models.length!==60)throw Error('Proyecciones incompletas.');
 if(window.CITROEN_PATCH_PLAN)await window.CITROEN_PATCH_PLAN(p);
 if(p.months.length!==12||p.models.length!==72)throw Error('La ampliación de diciembre no concilia.');
 return p;
}
function actualData(d,detail){
 if(d.schema!=='citroen-meta-actuals/2026-v1'||detail.schema!==d.schema||!d.rows_source||detail.rows_source!==d.rows_source)throw Error('Fuente Meta no válida.');
 const dd=d.dictionaries,dc=detail.dictionaries;
 const rows=d.daily.map(r=>({date:dd.dates[r[0]],month:dd.dates[r[0]].slice(0,7),model:dd.models[r[1]],territory:dd.territories[r[2]],account:dd.accounts[r[3]],platform:'Meta Ads',v:r.slice(4)}));
 const campaigns=detail.campaigns.map(r=>({month:dc.months[r[0]],campaign:dc.campaigns[r[1]],model:dc.models[r[3]],territory:dc.territories[r[4]],account:dc.accounts[r[2]],v:r.slice(5)}));
 if(!d.totals.every((v,i)=>Math.abs(add(rows,i)-v)<Math.max(.01,Math.abs(v)*1e-10)&&Math.abs(add(campaigns,i)-v)<Math.max(.01,Math.abs(v)*1e-10)))throw Error('Los totales de Meta no concilian.');
 return {rows,campaigns};
}

function planPeriods(cardId=''){
 const selected=months.filter(m=>(!state.month||state.month===m)&&(!state.dateStart||monthLastDay(m)>=state.dateStart)&&(!state.dateEnd||m+'-01'<=state.dateEnd));
 const engine=window.CITROEN_FILTER_ENGINE;
 if(!engine)return selected;
 const values=engine.getValues(),defs=engine.getDefinitions();
 const relevant=defs.filter(d=>d.enabled&&['date','relative'].includes(d.type)&&
  (d.scope==='report'||(d.scope==='page'&&d.pageId==='resumen')||
   (cardId&&d.scope==='chart'&&d.pageId==='resumen'&&d.cardId===cardId)));
 return relevant.reduce((available,d)=>{
  const chosen=values[d.id]||{};
  const period=d.type==='relative'
   ?engine.range(chosen.preset??d.preset)
   :{start:chosen.start??d.start,end:chosen.end??d.end};
  if(!period.start&&!period.end)return available;
  // El plan es mensual: la selección de días cubre el mes sin prorrateo.
  // Nunca requerir datos de Meta Ads para mostrar presupuesto futuro.
  return available.filter(m=>{
   const first=m+'-01';
   const last=new Date(Date.UTC(Number(m.slice(0,4)),Number(m.slice(5)),0)).toISOString().slice(0,10);
   return (!period.start||last>=period.start)&&(!period.end||first<=period.end);
  });
 },selected);
}


/* 2026 monthly planning is not a daily source. Partial custom ranges use calendar-day
   proration as an explicitly disclosed estimate. Do not infer geographic budgets. */
const monthLastDay=m=>new Date(Date.UTC(Number(m.slice(0,4)),Number(m.slice(5)),0)).toISOString().slice(0,10);
const dateDays=(a,b)=>(Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000+1;
function planFraction(m){
 const start=m+'-01',end=monthLastDay(m);
 const from=state.dateStart&&state.dateStart>start?state.dateStart:start;
 const to=state.dateEnd&&state.dateEnd<end?state.dateEnd:end;
 return from>to?0:dateDays(from,to)/dateDays(start,end);
}
const formatPercent=value=>value==null||!Number.isFinite(value)?'—':value.toLocaleString('es-CO',{maximumFractionDigits:1})+' %';
const safeRatio=(a,b)=>a==null||b==null||b<=0?null:a/b*100;

/* Daily Meta campaign export: source-level results, kept separate from the monthly plan.
   Campaign projections below are allocations for comparison, NOT submitted campaign budgets. */
function unpackCampaignDays(pack){
 if(!pack||pack.schema!=='citroen-meta-campaign-day/2026-v1'||!Array.isArray(pack.daily)||!pack.dictionaries)return null;
 const d=pack.dictionaries;
 const days=pack.daily.map(r=>({
  date:d.dates[r[0]],month:d.dates[r[0]].slice(0,7),campaign:d.campaigns[r[1]],
  account:d.accounts[r[2]],model:d.models[r[3]],territory:d.territories[r[4]],platform:'Meta Ads',v:r.slice(5),monthlyPeriod:pack.monthly_period?.month===d.dates[r[0]].slice(0,7)?pack.monthly_period:null
 }));
 if(!days.length||days.some(x=>!x.date||!x.campaign||x.v.length!==7))return null;
 const sums=Array(7).fill(0);
 for(const r of days)for(let j=0;j<7;j++)sums[j]+=(r.v[j]||0);
 if(!sums.every((v,j)=>Math.abs(v-pack.totals[j])<=Math.max(.01,Math.abs(v)*1e-9)))return null;
 function aggregate(keys){
  const map=new Map();
  for(const r of days){
   const id=JSON.stringify(keys.map(k=>r[k]));
   if(!map.has(id))map.set(id,{...Object.fromEntries(keys.map(k=>[k,r[k]])),platform:'Meta Ads',monthlyPeriod:r.monthlyPeriod||null,v:[0,0,0,0,0,0,0]});
   const group=map.get(id);for(let j=0;j<7;j++)group.v[j]+=(r.v[j]||0);
  }
  return [...map.values()];
 }
 return {campaignDays:days,rows:aggregate(['date','month','model','territory','account']),campaigns:aggregate(['month','campaign','model','territory','account']),dateMin:pack.date_min,dateMax:pack.date_max,source:pack.source,count:pack.rows_source};
}
function performanceTable(){
 const tbody=$('c3PerformanceRows'),tfoot=$('c3PerformanceTotal');
 if(!tbody||!tfoot||!state.plan)return;
 const daily=state.campaignDays&&state.campaignDays.length?filter(state.campaignDays):filter(state.campaigns);
 const periods=new Set(planPeriods());
 const items=daily.filter(r=>periods.has(r.month)&&r.v.some(v=>v!==0));
 const spendPerModel=new Map(), groups=new Map();
 const canonicalLocation=value=>/^DG\s*ANDIN[OA]$/i.test(String(value||'').trim())?'DG Andina':String(value||'Sin ubicación identificada').trim();
 const modelKey=r=>r.month+'|'+norm(r.model);
 const make=()=>({model:'',location:'',campaigns:new Set(),spend:0,leads:0,budget:0,target:0,budgetKnown:true,targetKnown:true});
 // November has submitted model/branch budgets, including groups without results.
 for(const month of ['2026-11','2026-12'])if(periods.has(month))for(const p of monthlyPlanGroups(month)||[]){
  const location=canonicalLocation(p.territory),key=norm(p.model)+'|'+norm(location),entry=groups.get(key)||make();
  entry.model=p.model;entry.location=location;(entry.officialMonths||=new Set()).add(month);
  entry.budget+=p.budget*planFraction(month);entry.target+=p.target*planFraction(month);groups.set(key,entry);
 }
 // Group recorded campaign events by car model and campaign-nomenclature territory.
 // Monthly model plans are allocated proportionally by Meta spend: reference, not geographic plan.
 for(const r of items)spendPerModel.set(modelKey(r),(spendPerModel.get(modelKey(r))||0)+(r.v[0]||0));
 for(const r of items){
  const model=String(r.model||'Sin modelo').trim(),location=canonicalLocation(r.territory);
  const key=norm(model)+'|'+norm(location),entry=groups.get(key)||make();
  entry.model=model;entry.location=location;entry.campaigns.add(r.campaign);entry.hasActual=true;
  entry.spend+=(r.v[0]||0);entry.leads+=(r.v[1]||0)+(r.v[2]||0);
  if(['2026-11','2026-12'].includes(r.month)){
   if(r.month==='2026-12'&&location==='Atribución de campañas anteriores'){entry.residual=true;}else if(!entry.officialMonths?.has(r.month)){entry.budgetKnown=false;entry.targetKnown=false;}
  }
  else if(hasCommercialFilter()){entry.budgetKnown=false;entry.targetKnown=false;}
  else{
   const denominator=spendPerModel.get(modelKey(r))||0;
   const modelPlan=planRows(r.month,r.model);
   const budget=modelPlan.length?modelPlan.reduce((s,x)=>s+(x[2]||0),0):null;
   const target=modelPlan.length&&!modelPlan.some(x=>x[3]==null)?modelPlan.reduce((s,x)=>s+x[3],0):null;
   if(!denominator||budget==null){entry.budgetKnown=false;entry.targetKnown=false;}
   else{
    const weight=(r.v[0]||0)/denominator*planFraction(r.month);
    entry.budget+=budget*weight;
    if(target==null)entry.targetKnown=false;else entry.target+=target*weight;
   }
  }
  groups.set(key,entry);
 }
 let rows=[...groups.values()].map(x=>{
  const budget=x.budgetKnown?x.budget:null,target=x.targetKnown?x.target:null;
  if(!x.hasActual){x.spend=null;x.leads=null;}
  const actualCpl=x.spend>0&&x.leads>0?x.spend/x.leads:null,projectedCpl=budget!=null&&target>0?budget/target:null;
  return {...x,budget,target,actualCpl,projectedCpl,pctSpend:safeRatio(x.spend,budget),pctLeads:safeRatio(x.leads,target),variance:projectedCpl>0&&actualCpl!=null?100*(actualCpl/projectedCpl-1):null};
 });
 const modelSelect=$('c3PerformanceModel'),locationSelect=$('c3PerformanceLocation'),sort=$('c3PerformanceSort');
 const syncOptions=(select,values,placeholder)=>{
  if(!select)return;
  const previous=select.value;
  select.innerHTML=opt('',placeholder)+values.sort((a,b)=>a.localeCompare(b,'es')).map(x=>opt(x,x)).join('');
  select.value=values.includes(previous)?previous:'';
 };
 syncOptions(modelSelect,[...new Set(rows.map(x=>x.model))],'Todos los modelos');
 if(modelSelect?.value)rows=rows.filter(x=>x.model===modelSelect.value);
 syncOptions(locationSelect,[...new Set(rows.map(x=>x.location))],'Todas las sedes / grupos');
 if(locationSelect?.value)rows=rows.filter(x=>x.location===locationSelect.value);
 const ordered=sort?.value||'location';
 // Commercial sequence from Seguimiento 2.0, column I. Unknown historical groups follow alphabetically.
 const locationOrder=["Todo el país","Cundinamarca · Bogotá","Antioquia · Medellín–Pereira–Manizales","Valle del Cauca · Cali–Palmira","Bogotá concesionarios","Atribución de campañas anteriores"].concat(['AON','País WSP','Cundinamarca','Antioquia','Valle del Cauca','Bogotá','Medellín','Cali','Bogotá WSP LKL','Bogotá WSP','Boyacá WSP','Villavicencio WSP','Córdoba WSP','Eje Cafetero','Paloquemao WSP','Bulevar WSP','Ayura WSP','Autozen WSP','Autamas WSP','Autopacífico WSP','Florida WSP','Calle 13 Bogotá','Calle 26 Bogotá','Calle 72 Bogotá','Centro Mayor','Autoeuropa','Paloquemao','Comagro 30','Fersautos','DG Andina']);
 const modelOrder=['BERLINGO','C3 MAX','AIRCROSS MAX','C3','Basalt','Aircross'];
 const rank=(list,value)=>{const i=list.findIndex(x=>norm(x)===norm(value));return i<0?list.length:i;};
 const byLocation=(a,b)=>rank(locationOrder,a)-rank(locationOrder,b)||a.localeCompare(b,'es');
 const byModel=(a,b)=>rank(modelOrder,a.model)-rank(modelOrder,b.model)||a.model.localeCompare(b.model,'es');
 const within=ordered==='name'?(a,b)=>a.model.localeCompare(b.model,'es'):ordered==='leads'?(a,b)=>b.leads-a.leads||byModel(a,b):ordered==='spend'?(a,b)=>b.spend-a.spend||byModel(a,b):byModel;
 const sections=new Map();
 for(const row of rows){if(!sections.has(row.location))sections.set(row.location,[]);sections.get(row.location).push(row);}
 const locations=[...sections.keys()].sort(byLocation);
 rows=locations.flatMap(location=>sections.get(location).sort(within));
 const badge=(v,mode)=>{
  if(v==null||!Number.isFinite(v))return '<span class="c3-ratio na">—</span>';
  const good=mode==='cpl'?v<=0:v>=100;
  return '<span class="c3-ratio '+(good?'good':'warn')+'">'+formatPercent(v)+'</span>';
 };
 const cells=x=>'<td>'+money(x.budget)+'</td><td>'+money(x.spend)+'</td><td>'+badge(x.pctSpend,'budget')+'</td><td>'+num(x.leads)+'</td><td>'+num(x.target)+'</td><td>'+badge(x.pctLeads,'leads')+'</td><td>'+money(x.actualCpl)+'</td><td>'+money(x.projectedCpl)+'</td><td>'+badge(x.variance,'cpl')+'</td>';
 const totalsFor=entries=>{
  const sum=k=>entries.some(x=>x[k]!=null)?entries.reduce((n,x)=>n+(x[k]||0),0):null;
  const t={spend:sum('spend'),leads:sum('leads'),budget:entries.every(x=>x.budget!=null)?sum('budget'):null,target:entries.every(x=>x.target!=null)?sum('target'):null};
  t.pctSpend=safeRatio(t.spend,t.budget);t.pctLeads=safeRatio(t.leads,t.target);
  t.actualCpl=t.spend>0&&t.leads>0?t.spend/t.leads:null;
  t.projectedCpl=t.budget!=null&&t.target>0?t.budget/t.target:null;
  t.variance=t.projectedCpl>0&&t.actualCpl!=null?100*(t.actualCpl/t.projectedCpl-1):null;
  return t;
 };
 const decemberLocations={"Todo el país":"WhatsApp · Always On · cobertura nacional","Cundinamarca · Bogotá":"Regiones · Formulario · Bogotá","Antioquia · Medellín–Pereira–Manizales":"Regiones · Formulario · Medellín, Pereira y Manizales","Valle del Cauca · Cali–Palmira":"Regiones · Formulario · Cali y Palmira","Bogotá concesionarios":"WhatsApp · Calle 13, Calle 26, Calle 72, San Autos y Paloquemao","Atribución de campañas anteriores":"Resultados sin inversión de diciembre · fuera de la estructura vigente"};
 const renderModel=x=>{
  const displayModel=x.model.replace(/\bCITROEN\b/ig,'Citroën');
  const modelLabel=cars.some(m=>norm(m.model)===norm(displayModel))?'Citroën '+displayModel:displayModel;
  return '<tr><th scope="row" class="c3-performance-campaign-cell c3-performance-model-cell"><strong>'+esc(modelLabel)+'</strong><span class="c3-table-month-note">'+x.campaigns.size+' campaña(s) Meta Ads</span></th><td class="c3-performance-location-cell"><span class="c3-location-pill">'+esc(x.location)+'</span></td>'+cells(x)+'</tr>';
 };
 // All matching branches remain visible; no spend-based truncation or split location blocks.
 tbody.innerHTML=rows.length?locations.map(location=>{
  const entries=sections.get(location);
  return '<tr class="c3-performance-location-total"><th scope="row" colspan="2"><strong>'+esc(location)+'</strong><span class="c3-table-month-note">'+(decemberLocations[location]?esc(decemberLocations[location])+' · ':'')+'Subtotal · '+entries.length+' modelo(s)</span></th>'+cells(totalsFor(entries))+'</tr>'+entries.map(renderModel).join('');
 }).join(''):'<tr><td colspan="11" class="c3-table-empty">No hay registros para estos filtros.</td></tr>';
 const t={
  spend:rows.some(x=>x.spend!=null)?rows.reduce((s,x)=>s+(x.spend||0),0):null,
  leads:rows.some(x=>x.leads!=null)?rows.reduce((s,x)=>s+(x.leads||0),0):null,
  budget:rows.length&&rows.every(x=>x.budget!=null)?rows.reduce((s,x)=>s+x.budget,0):null,
  target:rows.length&&rows.every(x=>x.target!=null)?rows.reduce((s,x)=>s+x.target,0):null
 };
 t.pctSpend=safeRatio(t.spend,t.budget);t.pctLeads=safeRatio(t.leads,t.target);
 t.actualCpl=t.spend>0&&t.leads>0?t.spend/t.leads:null;
 t.projectedCpl=t.budget!=null&&t.target>0?t.budget/t.target:null;
 t.variance=t.projectedCpl>0&&t.actualCpl!=null?100*(t.actualCpl/t.projectedCpl-1):null;
 tfoot.innerHTML=rows.length?'<tr><th scope="row" colspan="2">TOTAL MODELOS / SEDES</th>'+cells(t)+'</tr>':'';
 const pagination=$('c3PerformancePagination');
 if(pagination){
  pagination.hidden=!rows.length;
  const count=$('c3PerformanceCount'),more=$('c3PerformanceMore');
  if(count)count.textContent=locations.length+' sedes / grupos · '+rows.length+' combinaciones modelo–sede';
  if(more){more.hidden=true;more.onclick=null;}
 }
 const notes=$('c3PerformanceNotes');
 if(notes){
  notes.textContent='Leads = formularios + conversaciones (eventos, no personas únicas). Sedes según campaña + conjunto de concesionario para Calle 13, Calle 26 y Calle 72; no geolocalización de usuarios. '+
   (periods.has('2026-11')?'Noviembre: presupuesto y metas de Seguimiento 2.0. ':'')+(periods.has('2026-12')?'Diciembre: estructura oficial de cinco grupos comerciales; Bogotá formularios se distingue de Bogotá concesionarios WhatsApp. La atribución anterior sin inversión se conserva separada, sin presupuesto nuevo. No se reparte por vitrina individual. ':'')+
   ([...periods].some(m=>m<'2026-11')?'Enero–octubre: distribución referencial del plan por modelo según gasto Meta; sin metas territoriales aprobadas. ':'')+
   (!state.campaignDays?.length?' Fuente mensual: los rangos diarios parciales no pueden atribuirse con exactitud.':'')+
   (state.monthlyPeriod?' Diciembre: acumulado 1–14 dic, no hay desglose diario ni por anuncio. Rangos que no abarcan todo el corte excluyen diciembre.':state.campaignDays?.length?' Fuente diaria hasta '+state.dateMax+'.':'')+
   (rows.some(x=>x.target==null)?' Algunas metas se muestran como — por falta de referencia.':'');
 }
}
function syncDateControl(){
 const start=$('c3DateFrom'),end=$('c3DateTo'),label=$('c3DateLabel');if(!start||!end||!label)return;
 start.min=state.dateMin;end.min=state.dateMin;start.max='2026-12-31';end.max='2026-12-31';
 start.value=state.dateStart||state.dateMin||'2026-01-01';end.value=state.dateEnd||'2026-12-31';
 const fmt=s=>new Intl.DateTimeFormat('es-CO',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).format(new Date(s+'T00:00:00Z'));
 label.textContent=fmt(start.value)+' — '+fmt(end.value);
}
function applyDateRange(){
 const from=$('c3DateFrom'),to=$('c3DateTo'),preset=$('c3DatePreset'),drop=$('c3DateDropdown');
 if(!from||!to||!preset)return;
 const rawStart=from.value,rawEnd=to.value;
 if(!/^2026-\d{2}-\d{2}$/.test(rawStart)||!/^2026-\d{2}-\d{2}$/.test(rawEnd)||rawStart>rawEnd){
  const error=$('c3DateValidation');if(error)error.textContent='Selecciona un rango de fechas válido, con inicio anterior al fin.';
  return;
 }
 state.dateStart=preset.value==='all'?'':rawStart;
 state.dateEnd=preset.value==='all'?'':rawEnd;
 if(state.monthlyPeriod&&rawEnd>=state.monthlyPeriod.start&&rawStart<=state.monthlyPeriod.end&&(rawStart>state.monthlyPeriod.start||rawEnd<state.monthlyPeriod.end)&&preset.value!=='all'){const error=$('c3DateValidation');if(error)error.textContent='Diciembre solo tiene corte acumulado 1–14. Selecciona un rango que incluya todo ese período.';state.dateStart='';state.dateEnd='';return;}
 if(drop)drop.open=false;
 syncDateControl();render();
}
function wireDateFilter(){
 const preset=$('c3DatePreset'),from=$('c3DateFrom'),to=$('c3DateTo'),apply=$('c3DateApply');
 if(!preset||!from||!to||!apply)return;
 const lastDay=()=>state.dateMax||'2026-11-23';
 const previousDay=(s,n)=>new Date(Date.parse(s+'T00:00:00Z')-n*86400000).toISOString().slice(0,10);
 preset.onchange=()=>{
  const max=lastDay();
  const ranges={all:[state.dateMin,'2026-12-31'],december:['2026-12-01','2026-12-31'],november:['2026-11-01','2026-11-30'],october:['2026-10-01','2026-10-31'],last30:[previousDay(max,29),max],thismonth:[max.slice(0,7)+'-01',monthLastDay(max.slice(0,7))]};
  if(ranges[preset.value]){from.value=ranges[preset.value][0];to.value=ranges[preset.value][1];}
 };
 const custom=()=>{preset.value='custom';const error=$('c3DateValidation');if(error)error.textContent='';};
 from.onchange=custom;to.onchange=custom;
 apply.onclick=applyDateRange;
 syncDateControl();
}

function setKpis(rows){
 const visible=planPeriods();
 const plans=visible.map(m=>planValue(m,'investment'));
 const planned=!visible.length||plans.some(v=>v==null)?null:visible.reduce((a,m,i)=>a+plans[i]*planFraction(m),0);
 const defaults=['planned','spend','leads_total','cpl_general','impressions'];
 const icons=['▥','◫','♙','◎','▥'];
 $('c3Kpis').innerHTML=defaults.map((fallback,i)=>{
  const key=configured('slot',i,fallback),value=metricTotal(rows,key,planned);
  const title=key===fallback?(['Inversión planeada','Ejecutado · Meta','Leads','CPL general','Impresiones'][i]):metricNames[key]||metricNames[fallback];
  const note=key==='planned'&&planned==null?'Sin plan comparable para esta selección':key==='planned'&&visible.length===1&&visible[0]==='2026-11'?'Meta vehículos · Seguimiento 2.0':key==='planned'&&visible.length===1&&visible[0]==='2026-12'?'Meta vehículos · Estructura diciembre V1':metricNotes[key]||'Meta Ads';
  const number=fmtMetric(value,key),compact=$('c3Dashboard')?.classList.contains('studio-edit-on')&&['planned','spend'].includes(key)&&typeof value==='number'&&Math.abs(value)>=1000000?'$ '+short(value):number;
  return '<article class="c3-kpi" data-metric-slot="'+i+'" tabindex="0" title="'+esc(number)+' · En Diseño, selecciona y arrastra para mover"><div class="c3-kpi-ico">'+icons[i]+'</div><div><h4>'+esc(title)+'</h4><strong title="'+esc(number)+'">'+esc(compact)+'</strong><small class="muted">'+esc(note)+'</small></div></article>';
 }).join('');
 $('c3Context').textContent=(state.month?labels[months.indexOf(state.month)]+' 2026':visible.length===1&&visible[0]==='2026-11'?'Noviembre 2026 · conciliado con Seguimiento 2.0':'2026 · enero a diciembre')+' · '+(state.model||'Todos los modelos')+' · '+(state.territory||'Cobertura completa')+' · Meta real hasta '+(state.dateMax||'2026-10-20')+(visible.some(m=>planFraction(m)<1)?' · período parcial; metas prorrateadas.':'.');
}
const hasDailyRange=()=>{
 const f=window.CITROEN_FILTER_ENGINE;if(!f)return false;
 const vals=f.getValues();
 return f.getDefinitions().some(d=>d.enabled&&['date','relative'].includes(d.type)&&(d.scope==='report'||d.scope==='page'&&d.pageId==='resumen')&&
  (d.type==='date'?Boolean(vals[d.id]?.start??d.start)||Boolean(vals[d.id]?.end??d.end):(vals[d.id]?.preset??d.preset)!=='all'));
};
function comparison(rows){
 const selected=configured('compareMetric','metric',state.metric);state.metric=selected;
 const theme=window.CITROEN_STYLE_EDITOR?.get("n:c3ComparePanel")||{},chartMode=theme.chartType||"bar",showLabels=theme.showLabels===true;
  const periods=planPeriods('n:c3ComparePanel');
 const series=periods.map(m=>{const d=rows.filter(r=>r.month===m),k=state.metric,which=k==='investment'?'spend':k==='leads'?'leads_total':k==='cpl'?'cpl_general':k;return {month:m,label:labels[months.indexOf(m)],planned:['investment','leads','cpl'].includes(k)?(k==='cpl'?planValue(m,k):planValue(m,k)==null?null:planValue(m,k)*planFraction(m)):null,actual:metricTotal(d,which,null)};});
 if(!periods.length){$('c3CompareChart').innerHTML='<div class="c3-chart-empty">No hay meses del plan en el rango seleccionado. Ajusta las fechas.</div>';return;}
 if(series.length===1&&chartMode==='bar'){
  const s=series[0],ceiling=Math.max(1,s.planned||0,s.actual||0),currency=['investment','cpl','cpm','cost_message'].includes(state.metric),format=currency?money:num;
  $('c3CompareChart').innerHTML='<div class="c3-single-comparison"><div class="c3-single-period"><strong>'+esc(s.label)+' 2026</strong><span>Datos hasta '+esc(state.dateMax)+'</span></div>'+[['Planeado',s.planned,'#c6c3bf'],['Ejecutado · Meta',s.actual,'#F4022D']].map(([name,v,color])=>'<div class="c3-single-row"><div><span>'+name+'</span><b>'+format(v)+'</b></div><div class="c3-single-track"><i style="width:'+(v==null?0:100*v/ceiling)+'%;background:'+color+'"></i></div></div>').join('')+'</div>';
  $('c3CompareNote').textContent='Plan del período frente a ejecución Meta. Leads = formularios + conversaciones; el corte del día más reciente puede estar en curso.';
  return;
 }
 const max=Math.max(1,...series.flatMap(s=>[s.planned||0,s.actual||0]));
 const w=840,h=219,l=51,r=16,t=22,b=32,pw=w-l-r,ph=h-t-b,step=pw/series.length,bw=Math.min(20,step*.28);
 const y=v=>t+ph-(Math.max(0,v||0)/max)*ph;
 const ticks=[0,.25,.5,.75,1].map(z=>`<line x1="${l}" x2="${w-r}" y1="${t+ph*(1-z)}" y2="${t+ph*(1-z)}" stroke="#e8e5e1"/><text x="${l-7}" y="${t+ph*(1-z)+4}" text-anchor="end" font-size="10" fill="#676360">${short(max*z)}</text>`).join('');
 const bar=series.map((s,i)=>{
   const x=l+step*(i+.5);
   let ret='';
   if(s.planned!=null)ret+=`<rect x="${x-bw-3}" y="${y(s.planned)}" height="${Math.max(0,t+ph-y(s.planned))}" width="${bw}" rx="2" fill="#c6c3bf"><title>${s.label} planeado: ${state.metric==='leads'?num(s.planned):money(s.planned)}</title></rect>`;
   if(s.actual!=null)ret+=`<rect x="${x+3}" y="${y(s.actual)}" height="${Math.max(0,t+ph-y(s.actual))}" width="${bw}" rx="3" fill="#F4022D"><title>${s.label} Meta: ${['investment','cpl','cpm','cost_message'].includes(state.metric)?money(s.actual):state.metric==='ctr'?fmtMetric(s.actual,'ctr'):num(s.actual)}</title></rect>`;
   return ret+`<text x="${x}" y="${h-7}" text-anchor="middle" font-size="11" font-weight="700" fill="#676360">${s.label.toUpperCase()}${s.month==='2026-11'?'*':''}</text>`;
 }).join('');
 let visual=bar;
 if(chartMode==="line"||chartMode==="area"){
  const points=(key)=>series.map((a,i)=>a[key]==null?null:[l+step*(i+.5),y(a[key])]).filter(Boolean);
  visual=series.map((x,i)=>'<text x="'+(l+step*(i+.5))+'" y="'+(h-7)+'" text-anchor="middle" font-size="11" font-weight="700" fill="#676360">'+x.label.toUpperCase()+(x.month==='2026-11'?'*':'')+'</text>').join('');
  for(const [k,col] of [["planned","#c6c3bf"],["actual","#F4022D"]]){
   const pts=points(k);if(pts.length<2)continue;
   const coords=pts.map(p=>p.join(",")).join(" ");
   if(chartMode==="area")visual+='<polygon points="'+pts[0][0]+','+(t+ph)+' '+coords+' '+pts[pts.length-1][0]+','+(t+ph)+'" fill="'+col+'" opacity=".15"/>';
   visual+='<polyline points="'+coords+'" stroke="'+col+'" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>';
   visual+=pts.map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3.5" fill="'+col+'"/>').join('');
  }
 }
 if(showLabels){
  visual+=series.map((v,i)=>{
   const x=l+step*(i+.5),items=[];
   if(v.planned!=null)items.push('<text x="'+(x-(chartMode==="bar"?bw+3:0))+'" y="'+Math.max(12,y(v.planned)-8)+'" font-size="9" text-anchor="middle" fill="#c6c3bf">'+short(v.planned)+'</text>');
   if(v.actual!=null)items.push('<text x="'+(x+(chartMode==="bar"?bw+3:0))+'" y="'+Math.max(12,y(v.actual)-8)+'" font-size="9" text-anchor="middle" fill="#F4022D">'+short(v.actual)+'</text>');
   return items.join("");
  }).join("");
 }
 let path='';
 if(chartMode==="bar"&&state.metric==='investment'&&!state.territory){
   const pts=series.map((s,i)=>s.planned>0&&s.actual!=null?{x:l+step*(i+.5),coverage:s.actual/s.planned}:null).filter(Boolean);
   const topRatio=Math.max(1.1,...pts.map(p=>p.coverage));
   if(pts.length>1)path=`<polyline fill="none" stroke="#242424" stroke-width="2" points="${pts.map(p=>p.x+','+(t+ph*(1-p.coverage/topRatio))).join(' ')}"/>`+pts.map(p=>`<circle cx="${p.x}" cy="${t+ph*(1-p.coverage/topRatio)}" r="3.8" stroke="#fff" stroke-width="1" fill="#242424"><title>Meta/plan: ${(p.coverage*100).toFixed(1)}% del presupuesto, no cumplimiento total</title></circle>`).join('');
 }
 $('c3CompareChart').innerHTML=`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Planeado contra ejecutado, alcance de Meta Ads"><defs><pattern id="c3hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#fae0e3"/><rect width="3" height="7" fill="#ef7780"/></pattern></defs>${ticks}${visual}${path}</svg>`;
 const notes={
 impressions:'Meta Ads: impresiones reales por mes. No hay plan comparable de impresiones.',
 reach:'Alcance ESTIMADO con Sainsbury y universo configurado, no usuarios únicos medidos ni meta comparable.',
 clicks:'Meta Ads: clics en enlace, sin meta homologada.',
 all_clicks:'Meta Ads: clics totales, sin meta homologada.',
 forms:'Meta Ads: formularios, no necesariamente el mismo objetivo comercial del plan.',
 messages:'Meta Ads: conversaciones, distintas de formularios.',
 ctr:'CTR = clics enlace / impresiones; sin proyección equivalente.',
 cpm:'CPM = gasto Meta / impresiones × 1.000.',
 cost_message:'Gasto Meta / conversaciones; no representa CPL de negocio.',
 investment:state.territory?'El plan no se puede desagregar por esta sede o grupo comercial. Se muestra ejecución Meta únicamente.':'Barras azules: plan general. Rojas: Meta ejecutado. Línea: proporción Meta/plan, NO cumplimiento total. El último mes puede estar incompleto.',
 leads:'Azul: metas comerciales del plan si son completas. Rojo: formularios + conversaciones de Meta. Son eventos no desduplicados y no equivalen a cumplimiento comercial. El último mes puede estar incompleto.',
 cpl:'Azul: CPL planificado de cinco modelos hasta octubre; en noviembre incluye Berlingo (archivo recibido). Rojo: CPL general real = gasto Meta / (formularios + conversaciones). Los eventos no están desduplicados.'
 };
 $('c3CompareNote').textContent=state.metric==='reach'&&!window.CITROEN_REACH_MATH?.currentUniverse()
  ?'Sin universo de audiencia configurado: no se muestra estimación Sainsbury. Configúralo en Propiedades del gráfico.'
  :((notes[state.metric]||'Datos de Meta Ads, no ejecución global del plan.')+(hasDailyRange()?' ⚠️ Proyección mensual prorrateada linealmente a los días seleccionados (estimación, no plan diario oficial).':''));
}
function funnel(rows){
 if(!rows.length){
  $('c3Funnel').innerHTML='<div class="c3-chart-empty">Sin ejecución Meta registrada para este período. Las metas se muestran en Planeación.</div>';
  $('c3FunnelPanel').querySelector('.c3-funnel-foot').textContent='El período seleccionado puede tener presupuesto y resultados proyectados sin ejecución disponible.';
  return;
 }
 const first=configured('funnelMetric','metric','impressions'),isReach=first==='reach';
 const base=isReach?metricTotal(rows,'reach',null):add(rows,3),clicks=add(rows,4),forms=add(rows,1),messages=add(rows,2);
 const ratio=(a,b)=>b>0?(100*a/b).toLocaleString('es-CO',{maximumFractionDigits:2})+' %':'—';
 $('c3Funnel').innerHTML='<div class="c3-funnel-stages">'+[
  [short(base),isReach?'Alcance estimado*':'Impresiones',''],[num(clicks),'Clics enlace',''],[num(forms),'Formularios',''],[num(messages),'Click to WhatsApp','action']
 ].map(v=>'<div class="c3-funnel-step '+v[2]+'"><span><b>'+v[0]+'</b><small>'+v[1]+'</small></span></div>').join('')+'</div><div class="c3-funnel-rate">'+[
  [isReach?'Clics / alcance estimado*':'CTR de enlace',ratio(clicks,base)],['Formularios / clics*',ratio(forms,clicks)],['Conversaciones WhatsApp / clics*',ratio(messages,clicks)]
 ].map(v=>'<div><span>'+v[0]+'</span><b>'+v[1]+'</b></div>').join('')+'</div>';
 $('c3FunnelPanel').querySelector('.c3-funnel-foot').textContent=isReach?'*Sainsbury es estimación, no usuarios únicos observados. Requiere universo configurado. Clics/alcance estimado no es CTR.':'El KPI Leads suma formularios y conversaciones de Click to WhatsApp; son eventos, no personas únicas ni clics al enlace.';
}
function models(rows){
 const present=[...new Set(rows.map(r=>r.model))];
 const visible=cars.filter(m=>present.some(model=>norm(m.model)===norm(model)));
 visible.sort((a,b)=>cars.indexOf(a)-cars.indexOf(b));
 $('c3Models').innerHTML=visible.length?visible.map(m=>{
 const selected=rows.filter(r=>norm(r.model)===norm(m.model)),leadEvents=add(selected,1)+add(selected,2),spend=add(selected,0),modelMetric=configured('modelsMetric','metric','leads_total'),metricValue=metricTotal(selected,modelMetric,null);
 const photo=m.src?`<img loading="lazy" src="${esc(m.src)}" data-backup="${esc(m.backup||'')}" alt="${esc(m.familyPhoto?'Imagen de referencia de la familia '+m.model.replace(' MAX',''):m.name)}">`:'';
 return `<article class="c3-model-card" data-model-card="${esc(m.model)}"><div class="c3-model-top"><div><div class="c3-brand-callout"><span class="c3-brand-descriptor">${esc(m.brandDescriptor||'Citroën')}</span><h4>${esc(m.brandCallout||m.name)}</h4><i class="c3-french-stripe" aria-hidden="true"></i></div><p>${esc(m.desc)}</p></div><button class="c3-model-visit" type="button" data-model="${esc(m.model)}" aria-label="Filtrar ${esc(m.name)}">›</button></div><div class="c3-model-photo"><span>${esc(m.model)}</span>${photo}</div>${m.familyPhoto?'<small class="c3-brand-model-reference">Imagen de referencia de la familia</small>':''}${m.url?`<a class="c3-brand-model-link" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">Conoce el modelo ↗</a>`:''}<div class="c3-model-data"><div><b>${fmtMetric(metricValue,modelMetric)}</b><span>${esc(metricNames[modelMetric]||'Leads')}</span><small>${modelMetric==='reach'?'Sainsbury · estimado':'Meta 2026'}</small></div><div><b>${spend>0&&leadEvents>0?money(spend/leadEvents):'—'}</b><span>CPL general</span><small>Eventos no únicos*</small></div></div></article>`;
 }).join(''):'<div class="c3-chart-empty">No hay modelos con datos para estos filtros.</div>';
 for(const btn of $('c3Models').querySelectorAll('[data-model]'))btn.onclick=()=>{
  const engine=window.CITROEN_FILTER_ENGINE,definition=engine?.getDefinitions().find(d=>d.enabled&&d.field==='model'&&(d.scope==='report'||d.scope==='page'&&d.pageId==='resumen'));
  if(definition){state.model='';$('c3Model').value='';engine.setValue(definition.id,['multi','list'].includes(definition.type)?{values:[btn.dataset.model]}:{value:btn.dataset.model});}
  else{state.model=btn.dataset.model;$('c3Model').value=state.model;render();}
  $('c3ComparePanel').scrollIntoView({behavior:'smooth',block:'center'});
 };
 for(const img of $('c3Models').querySelectorAll('img'))img.onerror=()=>{if(img.dataset.backup){img.src=img.dataset.backup;img.dataset.backup='';}else img.style.display='none';};
 let note=$('c3NonModelNote');if(!note){note=document.createElement('p');note.id='c3NonModelNote';note.className='c3-chart-footnote';$('c3Kpis').after(note);}
 const other=filter(state.rows,'',false).filter(r=>!isVehicle(r));
 note.hidden=!other.length;note.textContent=other.length?'Resumen comercial de vehículos. Actividad adicional fuera de estos indicadores: '+[...new Set(other.map(r=>r.model))].join(' · ')+', '+money(add(other,0))+' y '+num(add(other,1)+add(other,2))+' eventos.':'';
}
function campaigns(){
 const key=configured('campaignsMetric','metric','spend');
 const sourceRows=state.campaignDays?.length?filter(state.campaignDays,'n:c3CampaignPanel'):filter(state.campaigns,'n:c3CampaignPanel');
 const bucket=new Map();
 for(const r of sourceRows){
  const id=JSON.stringify([r.campaign,r.model,r.territory,r.account]);
  if(!bucket.has(id))bucket.set(id,{month:r.month,campaign:r.campaign,model:r.model,territory:r.territory,account:r.account,v:[0,0,0,0,0,0,0]});
  const item=bucket.get(id);for(let j=0;j<7;j++)item.v[j]+=(r.v[j]||0);
 }
 const rows=[...bucket.values()].sort((a,b)=>(metricTotal([b],key,null)||0)-(metricTotal([a],key,null)||0)).slice(0,state.allCampaigns?undefined:4);
 const th=$('c3CampaignPanel').querySelector('.c3-campaign-table thead th:nth-child(3)');
 if(th)th.textContent=metricNames[key]||'Inversión';
 $('c3Campaigns').innerHTML=rows.length?rows.map(r=>{
  const name=r.model+' · '+r.territory;
  return '<tr><td title="'+esc(r.campaign)+'">'+esc(name)+'</td><td>'+esc(r.model)+'</td><td>'+fmtMetric(metricTotal([r],key,null),key)+'</td><td>'+num((r.v[1]||0)+(r.v[2]||0))+'</td><td>'+(r.v[0]>0&&(r.v[1]||0)+(r.v[2]||0)>0?money(r.v[0]/((r.v[1]||0)+(r.v[2]||0))):'—')+'</td></tr>';
 }).join(''):'<tr><td colspan="5">Sin campañas para esta selección.</td></tr>';
}
function insights(rows){
 if(!rows.length){$('c3Insights').innerHTML='<p>Sin información para los filtros seleccionados.</p>';return;}
 const bag=new Map();for(const r of rows){const x=bag.get(r.model)||0;bag.set(r.model,x+(r.v[1]||0)+(r.v[2]||0));}
 const lead=[...bag].sort((a,b)=>b[1]-a[1])[0];
 const periods=planPeriods(),novemberTarget=periods.length===1&&periods[0]==='2026-11'?planValue('2026-11','leads'):null;
 const sections=[
 ['Modelo con más leads consolidados',`${lead[0]} registra ${num(lead[1])} eventos entre formularios y conversaciones.`],
 ['Composición de leads',`${num(add(rows,1))} formularios + ${num(add(rows,2))} conversaciones = ${num(add(rows,1)+add(rows,2))} eventos. No son personas únicas.`],
 ['Análisis de cumplimiento',novemberTarget>0?formatPercent((add(rows,1)+add(rows,2))/novemberTarget*100)+' de la meta de '+num(novemberTarget)+' eventos de Seguimiento 2.0 para esta selección.':state.territory?'Sin meta regional homologada para el período; las sedes siguen el cruce de campaña y conjunto verificado.':'Meta Ads es parte del plan multicanal. La brecha no indica presupuesto pendiente.']
 ];
 $('c3Insights').innerHTML=sections.map((x,i)=>`<div class="c3-insight"><span class="n">${i+1}</span><div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div></div>`).join('');
}
function extraCharts(rows){
  const empty='<div class="c3-analytics-empty">No hay registros para los filtros seleccionados.</div>';
  const groups=(key)=>{
    const map=new Map();
    for(const row of rows){
      const label=String(row[key]||'Sin clasificar');
      if(!map.has(label))map.set(label,{name:label,spend:0,forms:0,messages:0});
      const item=map.get(label);
      item.spend+=Number(row.v[0])||0;
      item.forms+=Number(row.v[1])||0;
      item.messages+=Number(row.v[2])||0;
    }
    return [...map.values()].map(g=>({...g,leads:g.forms+g.messages,cpl:g.spend>0&&g.forms+g.messages>0?g.spend/(g.forms+g.messages):null}));
  };
  const monthsRows=groups('month').sort((a,b)=>a.name.localeCompare(b.name));
  const monthly=$('c3AnnualChart');
  if(monthly){
    if(!monthsRows.length)monthly.innerHTML=empty;
    else {
      const W=970,H=282,L=50,R=56,T=26,B=45,chartWidth=W-L-R,base=H-B,plotHeight=base-T;
      const leadsMax=Math.max(1,...monthsRows.map(r=>r.leads));
      const costs=monthsRows.filter(r=>r.cpl!==null).map(r=>r.cpl);
      const cplMax=Math.max(1,...costs);
      const colW=chartWidth/monthsRows.length,barWidth=Math.min(45,colW*.53);
      const yLeads=v=>base-(v/leadsMax)*plotHeight;
      const yCpl=v=>base-(v/cplMax)*plotHeight;
      const baseLines=[0,.25,.5,.75,1].map(frac=>{
        const yy=base-frac*plotHeight;
        return `<line x1="${L}" y1="${yy}" x2="${W-R}" y2="${yy}" stroke="#e8e5e1" stroke-width="1"/><text x="${L-10}" y="${yy+4}" text-anchor="end" fill="#676360" font-size="10">${num(Math.round(frac*leadsMax))}</text>`;
      }).join('');
      const bars=monthsRows.map((r,i)=>{
        const x=L+(i+.5)*colW,y=yLeads(r.leads),h=base-y;
        return `<g><rect x="${(x-barWidth/2).toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${Math.max(0,h).toFixed(1)}" rx="6" fill="#77736f" opacity=".91"><title>${esc(r.name)}: ${num(r.leads)} eventos de lead</title></rect><text x="${x.toFixed(1)}" y="${H-20}" font-size="11" text-anchor="middle" fill="#676360">${esc(labels[months.indexOf(r.name)]||r.name)}</text></g>`;
      }).join('');
      const points=monthsRows.map((r,i)=>r.cpl===null?null:{x:L+(i+.5)*colW,y:yCpl(r.cpl),v:r.cpl,name:r.name});
      let paths='';
      for(let j=0;j<points.length;){
        if(!points[j]){j++;continue;}
        let segment=[];
        while(j<points.length&&points[j])segment.push(points[j++]);
        if(segment.length>1)paths+=`<polyline points="${segment.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="none" stroke="#F4022D" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
      }
      const dots=points.filter(Boolean).map(p=>`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="#F4022D" stroke="#fff" stroke-width="2"><title>${esc(p.name)}: CPL general ${money(p.v)}</title></circle>`).join('');
      const right=[0,.5,1].map(frac=>`<text x="${W-R+10}" y="${base-frac*plotHeight+4}" fill="#b61920" font-size="9">${money(frac*cplMax)}</text>`).join('');
      monthly.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Comparativo mensual de eventos de lead y CPL general para ${monthsRows.length} meses"><text x="${L}" y="15" font-size="10" font-weight="700" fill="#676360">EVENTOS DE LEAD</text>${baseLines}${bars}${paths}${dots}${right}<line x1="${L}" y1="${base}" x2="${W-R}" y2="${base}" stroke="#dedad6"/></svg>`;
    }
  }
  const drawList=(id,data,byCpl)=>{
    const root=$(id);if(!root)return;
    const valid=data.filter(x=>x.leads>0);
    if(!valid.length){root.innerHTML=empty;return;}
    const chosen=byCpl?valid.sort((a,b)=>(a.cpl??Infinity)-(b.cpl??Infinity)):valid.sort((a,b)=>b.leads-a.leads).slice(0,7);
    const max=Math.max(1,...chosen.map(x=>x.leads));
    root.innerHTML=chosen.map(x=>`<div class="c3-analytics-line">
      <div class="c3-analytics-line-main"><strong title="${esc(x.name)}">${esc(x.name)}</strong><b>${num(x.leads)} eventos</b></div>
      <div class="c3-analytics-line-track"><span class="c3-analytics-line-fill" style="width:${Math.max(.5,100*x.leads/max).toFixed(1)}%"></span></div>
      <div class="c3-analytics-line-note"><span>CPL general: ${money(x.cpl)}</span><span>Inversión: ${money(x.spend)}</span></div>
    </div>`).join('');
  };
  drawList('c3CplByModel',groups('model').filter(r=>cars.some(m=>norm(m.model)===norm(r.name))),true);
  drawList('c3TerritoryChart',groups('territory'),false);
  const composition=$('c3LeadsComposition');
  if(composition){
    const forms=add(rows,1),messages=add(rows,2),total=forms+messages;
    if(!total)composition.innerHTML=empty;
    else {
      const portion=100*forms/total;
      composition.innerHTML=`<div class="c3-analytics-donut" role="img" aria-label="${portion.toFixed(1)} por ciento formularios y ${(100-portion).toFixed(1)} por ciento conversaciones de Click to WhatsApp" style="background:conic-gradient(#77736f 0 ${portion.toFixed(3)}%,#F4022D ${portion.toFixed(3)}% 100%)"><div class="c3-analytics-donut-inner"><strong>${num(total)}</strong><span>EVENTOS</span></div></div><div class="c3-analytics-breakdown">
        <div class="c3-analytics-breakdown-item"><i></i><span>Formularios<br><small>${portion.toLocaleString('es-CO',{maximumFractionDigits:1})}% del total</small></span><strong>${num(forms)}</strong></div>
        <div class="c3-analytics-breakdown-item"><i></i><span>Click to WhatsApp<br><small>${(100-portion).toLocaleString('es-CO',{maximumFractionDigits:1})}% del total</small></span><strong>${num(messages)}</strong></div>
      </div>`;
    }
  }
  const coverage=$('c3CoverageTag');
  if(coverage)coverage.textContent=state.dateMax?'Fuente Meta · datos hasta '+state.dateMax:'Sin fuente actual';
}

function decisionTables(rows){
 const anchor=document.querySelector('section.c3-performance-table');
 if(!anchor)return;
 let section=$('c3DecisionTables');
 if(!section){
  section=document.createElement('section');section.id='c3DecisionTables';section.className='c3-advanced-analytics';
  section.innerHTML='<div class="c3-analytics-header"><div><span class="c3-analytics-eyebrow">CONTROL / PLANEACIÓN Y OPTIMIZACIÓN</span><h2>Presupuesto, portafolio y concesionarios</h2><p>Indicadores del período seleccionado · Meta Ads y plan 2026.</p></div></div>'+
  '<div class="c3-analytics-grid"><article class="c3-analytics-card c3-analytics-wide"><div class="c3-analytics-title"><div><span>01 / PRESUPUESTO GENERAL</span><h3>Cumplimiento por modelo</h3></div></div><div id="c3ModelBudgetTable" class="c3-matrix-scroll" tabindex="0"></div><p class="c3-analytics-foot">Participación sobre los modelos seleccionados. Leads = formularios + conversaciones de Click to WhatsApp (eventos no únicos). Las metas no homologadas se muestran como —.</p></article>'+
  '<article class="c3-analytics-card c3-analytics-wide"><div class="c3-analytics-title"><div><span>02 / HISTÓRICO DE INVERSIÓN</span><h3>Inversión mensual · planeado vs. ejecutado</h3></div></div><div id="c3SpendHistory"></div><p class="c3-analytics-foot">Variación de consumo frente al mes anterior del calendario cuando ambos tienen datos. Los períodos parciales no son comparables con un mes completo. El plan anterior a noviembre puede incluir otros medios.</p></article>'+
  '<article class="c3-analytics-card c3-analytics-wide"><div class="c3-analytics-title"><div><span>03 / OPORTUNIDADES DE OPTIMIZACIÓN</span><h3>Performance de concesionarios</h3></div></div><div id="c3DealerOpportunities"></div><p class="c3-analytics-foot">Comparación ponderada entre vitrinas identificadas; excluye AON, País WSP y grupos geográficos generales. Las sugerencias son hipótesis de optimización: validar calidad, contactabilidad y citas con CRM antes de mover presupuesto.</p></article></div>';
  anchor.before(section);
 }
 const periods=planPeriods(), sum=(data,key)=>data.reduce((a,x)=>a+(x[key]||0),0);
 const planForModel=(m,model)=>{
  if(state.model&&model&&norm(model)!==norm(state.model))return {budget:null,target:null};
  model=model||state.model;
  if(['2026-11','2026-12'].includes(m)){
   const p=monthlyPlanGroups(m);if(!p)return {budget:null,target:null};
   const chosen=p.filter(x=>!model||norm(x.model)===norm(model));
   if(!chosen.length)return {budget:null,target:null};
   return {budget:sum(chosen,'budget')*planFraction(m),target:sum(chosen,'target')*planFraction(m)};
  }
  if(hasCommercialFilter())return {budget:null,target:null};
  const p=planRows(m,model,!!model||m==='2026-11');
  const budgets=planRows(m,model,true);
  return {budget:budgets.length?budgets.reduce((a,x)=>a+(x[2]||0),0)*planFraction(m):null,target:p.length&&!p.some(x=>x[3]==null)?p.reduce((a,x)=>a+x[3],0)*planFraction(m):null};
 };
 const totalPlan=entries=>({budget:entries.length&&entries.every(x=>x.budget!=null)?sum(entries,'budget'):null,target:entries.length&&entries.every(x=>x.target!=null)?sum(entries,'target'):null});
 const metrics=data=>({spend:data.length?add(data,0):null,forms:data.length?add(data,1):null,wsp:data.length?add(data,2):null,leads:data.length?add(data,1)+add(data,2):null});
 const ratio=(a,b)=>a!=null&&b>0?a/b*100:null;
 const cpl=x=>x.spend>0&&x.leads>0?x.spend/x.leads:null;
 const table=(heads,body,foot='')=>'<div class="c3-decision-scroll"><table class="c3-decision-table"><thead><tr>'+heads.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody>'+ (foot?'<tfoot>'+foot+'</tfoot>':'')+'</table></div>';
 const row=(name,values)=>'<tr><th scope="row">'+esc(name)+'</th>'+values.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>';
 const blank='<div class="c3-analytics-empty">Sin datos para los filtros seleccionados.</div>';
 const order=['C3 MAX','AIRCROSS MAX','C3','Basalt','Aircross','BERLINGO'];
 const records=order.map(model=>{
  const data=rows.filter(r=>norm(r.model)===norm(model)),p=totalPlan(periods.map(m=>planForModel(m,model)));
  return {model,...p,...metrics(data)};
 }).filter(x=>x.spend!=null||x.budget!=null);
 const total={...totalPlan(records),...metrics(rows)};
 const modelCells=x=>[money(x.budget),formatPercent(ratio(x.budget,total.budget)),num(x.target),num(x.forms),num(x.wsp),num(x.leads),formatPercent(ratio(x.leads,x.target)),formatPercent(ratio(x.leads,total.leads)),money(x.spend),money(cpl(x))];
 $('c3ModelBudgetTable').innerHTML=records.length?table(['Modelo','Presupuesto','% presupuesto','Leads proyectados','Formularios','Click to WhatsApp*','Leads totales','Cumplimiento','Participación leads','Consumo','CPL'],records.map(x=>row(x.model,modelCells(x))).join(''),row('TOTAL',modelCells(total))):blank;
 const monthly=periods.map(m=>({month:m,...planForModel(m,''),...metrics(rows.filter(x=>x.month===m))}));
 const max=Math.max(1,...monthly.flatMap(x=>[x.budget||0,x.spend||0]));
 const bars=monthly.map(x=>'<div class="c3-history-row"><strong>'+esc(labels[months.indexOf(x.month)]+' '+x.month.slice(0,4))+'</strong><div class="c3-history-tracks"><div><i style="width:'+100*(x.budget||0)/max+'%;background:#c6c3bf"></i></div><div><i style="width:'+100*(x.spend||0)/max+'%;background:#414141"></i></div></div><span>'+money(x.spend)+'</span></div>').join('');
 const historyRows=monthly.map((x,i)=>{
  const prev=monthly[i-1];const adjacent=prev&&Number(x.month.replace('-',''))-Number(prev.month.replace('-',''))===1;
  const fullMonth=m=>planFraction(m)===1&&m<=(state.dateMax||'').slice(0,7)&&monthLastDay(m)<=(state.dateMax||'')&& !hasDailyRange();
  const delta=adjacent&&fullMonth(x.month)&&fullMonth(prev.month)&&x.spend!=null&&prev.spend>0?100*(x.spend/prev.spend-1):null;
  return row(labels[months.indexOf(x.month)]+' '+x.month.slice(0,4),[money(x.budget),money(x.spend),formatPercent(ratio(x.spend,x.budget)),formatPercent(delta),num(x.leads),money(cpl(x))]);
 }).join('');
 $('c3SpendHistory').innerHTML=monthly.length?'<div class="c3-analytics-legend"><b style="background:#c6c3bf"></b> Planeado <b style="background:#414141"></b> Ejecutado Meta</div><div class="c3-history-bars">'+bars+'</div>'+table(['Mes','Presupuesto','Consumo','% consumo','Variación mensual','Leads','CPL'],historyRows):blank;
 const dealerNames=new Set(['CALLE 13 BOGOTÁ','CALLE 26 BOGOTÁ','CALLE 72 BOGOTÁ','CENTRO MAYOR','CENTROMAYOR','AUTOEUROPA','PALOQUEMAO','PALOQUEMAO WSP','BULEVAR WSP','AYURA WSP','AUTOZEN WSP','AUTAMAS WSP','AUTOPACÍFICO WSP','COMAGRO 30','FERSAUTOS','DG ANDINA','DG ANDINO']);
 const byDealer=new Map();
 for(const r of rows){let name=String(r.territory||'').trim();if(!dealerNames.has(norm(name)))continue;if(/^DG\s*ANDIN[OA]$/i.test(name))name='DG Andina';if(norm(name)==='CENTROMAYOR')name='Centro Mayor';const key=norm(name);if(!byDealer.has(key))byDealer.set(key,{name,rows:[]});byDealer.get(key).rows.push(r);}
 const dealers=[...byDealer.values()].map(d=>({...d,...metrics(d.rows)})).filter(d=>d.spend>0);
 const bench=sum(dealers,'leads')>0?sum(dealers,'spend')/sum(dealers,'leads'):null;
 const dealerRows=dealers.map(d=>{const cost=cpl(d),delta=bench>0&&cost!=null?100*(cost/bench-1):null;return {...d,cost,delta};}).sort((a,b)=>(b.delta??Infinity)-(a.delta??Infinity));
 const advice=d=>d.leads===0?'Revisar medición, entrega y destino WhatsApp':d.leads<30?'Validar volumen antes de tomar decisiones':d.delta>15?'Priorizar test creativo, público y contacto del lead':d.delta< -15?'Evaluar escalamiento gradual con validación CRM':'Mantener y probar mejoras de conversión';
 $('c3DealerOpportunities').innerHTML=dealers.length?'<div class="c3-reference-average">CPL ponderado de concesionarios <b>'+money(bench)+'</b></div>'+table(['Concesionario','Consumo','Leads','Click to WhatsApp*','CPL','Desviación vs. sedes','Acción sugerida'],dealerRows.map(d=>row(d.name,[money(d.spend),num(d.leads),num(d.wsp),money(d.cost),formatPercent(d.delta),advice(d)])).join('')):blank;
}

function syncTerritories(){
 const select=$('c3Territory');if(!select||!state.plan)return;
 const periods=planPeriods();
 const values=new Set(state.rows.filter(r=>isVehicle(r)&&periods.includes(r.month)&&(!state.model||norm(r.model)===norm(state.model))).map(r=>r.territory));
 for(const m of periods.filter(m=>m==='2026-11'||m==='2026-12'))for(const g of ((m==='2026-12'?window.CITROEN_DECEMBER_PLAN:window.CITROEN_NOVEMBER_PLAN)?.groups||[]))if(!state.model||norm(g.model)===norm(state.model))values.add(g.territory);
 const order=["Todo el país","Cundinamarca · Bogotá","Antioquia · Medellín–Pereira–Manizales","Valle del Cauca · Cali–Palmira","Bogotá concesionarios","Atribución de campañas anteriores"],rank=x=>order.includes(x)?order.indexOf(x):99;
 const opts=[...values].sort((a,b)=>rank(a)-rank(b)||a.localeCompare(b,'es'));
 if(state.territory&&!values.has(state.territory))state.territory='';
 select.innerHTML=opt('','Todas las ubicaciones / grupos')+opts.map(t=>opt(t,t)).join('');
 select.value=state.territory;
}
function render(){
 if(!state.ready)return;
 syncTerritories();
 const rows=filter(state.rows);
 setKpis(rows);
 const dec=rows.filter(r=>r.month==='2026-12');const decEvents=add(dec,1)+add(dec,2);let decNote=$('c3DecemberAttribution');if(!decNote){decNote=document.createElement('p');decNote.id='c3DecemberAttribution';decNote.className='c3-chart-footnote';$('c3Context')?.after(decNote);}decNote.hidden=!(decEvents>0&&add(dec,0)===0);decNote.textContent=decNote.hidden?'':'Diciembre · '+num(decEvents)+' eventos reportados sin consumo registrado; proceden de campañas anteriores en el corte al 03/12. CPL no interpretable hasta registrar inversión.';
 comparison(window.CITROEN_FILTER_ENGINE?.filter(rows,'resumen','n:c3ComparePanel')||rows);
 funnel(window.CITROEN_FILTER_ENGINE?.filter(rows,'resumen','n:c3FunnelPanel')||rows);
 models(window.CITROEN_FILTER_ENGINE?.filter(rows,'resumen','n:c3ModelsPanel')||rows);
 campaigns();insights(window.CITROEN_FILTER_ENGINE?.filter(rows,'resumen','n:c3InsightsPanel')||rows);extraCharts(rows);window.CITROEN_PERFORMANCE_CHARTS?.render(rows,{dateMax:state.dateMax});performanceTable(rows);decisionTables(rows);document.dispatchEvent(new Event('citroen:summary-rendered'));
}
function installActual(plan,daily,detail){
 const actual=actualData(daily,detail);
 const pack=detail.daily_campaigns?{...detail,schema:'citroen-meta-campaign-day/2026-v1',daily:detail.daily_campaigns}:state.campaignArchive;
 const current=pack?.classification_version==='commercial-location/v4'&&pack.date_max>=daily.date_max?unpackCampaignDays(pack):null;
 state.monthlyPeriod=daily.monthly_period||null;state.plan=plan;state.dateMin=current?.dateMin||daily.date_min;state.dateMax=current?.dateMax||daily.date_max;state.rows=current?.rows||actual.rows;state.campaigns=current?.campaigns||actual.campaigns;state.campaignDays=current?.campaignDays||[];
 const monthNames=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
 for(const m of [...new Set(state.rows.map(r=>r.month))].sort())if(!months.includes(m)){months.push(m);labels.push(monthNames[Number(m.slice(5))-1]);}
 $('c3Month').innerHTML=opt('','2026 · enero a diciembre')+months.map((m,i)=>opt(m,labels[i]+' 2026')).join('');
 const modelOptions=new Map(cars.map(m=>[norm(m.model),m.model]));
 $('c3Model').innerHTML=opt('','Todos los modelos')+[...modelOptions.values()].sort().map(m=>opt(m,m)).join('');
 syncTerritories();
 for(const [id,key] of [['c3Month','month'],['c3Model','model'],['c3Territory','territory']]){if([...$(id).options].some(o=>o.value===state[key]))$(id).value=state[key];else state[key]='';}
 const footnote=$('campaignSourceFootnote');if(footnote)footnote.textContent='FUENTES · '+(current?current.source:daily.source)+' · '+state.dateMin+' a '+state.dateMax+' · '+(current?current.count:daily.rows_source)+' grupos representados. Diciembre: metas de Estructura V1; noviembre: Seguimiento 2.0. Enero–octubre: plan 2026 y asignaciones referenciales por sede. Resumen de vehículos; posventa y pruebas por separado. Leads = formularios + conversaciones (eventos no únicos).';
 state.ready=true;syncDateControl();render();
}
function wire(){
 if(!$('c3Dashboard'))return;
 wireDateFilter();
 const hero=$('c3HeroCar');hero.onerror=()=>{hero.style.display='none';hero.parentElement.classList.add('no-photo');};
 $('c3Explore').onclick=()=>$('c3ComparePanel').scrollIntoView({behavior:'smooth',block:'center'});
 for(const btn of document.querySelectorAll('[data-c3-jump]'))btn.onclick=()=>{if(btn.dataset.c3Jump==='campanas'){state.allCampaigns=!state.allCampaigns;campaigns();btn.textContent=state.allCampaigns?'Ver principales ↑':'Ver todas →';btn.setAttribute('aria-expanded',String(state.allCampaigns));}};
 for(const [id,key] of [['c3Month','month'],['c3Model','model'],['c3Territory','territory']])$(id).onchange=e=>{state[key]=e.target.value;if(key==='month')state.territory='';render();};
  const reset=$('c3ResetFilters');if(reset)reset.onclick=()=>{state.month='';state.model='';state.territory='';state.dateStart='';state.dateEnd='';state.performanceLimit=25;for(const id of ['c3Month','c3Model','c3Territory'])$(id).value='';if($('c3DatePreset'))$('c3DatePreset').value='all';if($('c3DateDropdown'))$('c3DateDropdown').open=false;if(window.CITROEN_FILTER_ENGINE){window.CITROEN_FILTER_ENGINE.reset();window.CITROEN_FILTER_ENGINE.render('lkGlobalFilters','resumen');}syncDateControl();render();};
  const advanced=$('lkGlobalFilters'),advancedToggle=$('c3AdvancedToggle');
  if(advanced){
    // Los controles permanecen siempre disponibles: ninguna interacción los oculta.
    advanced.hidden=false;
    window.CITROEN_FILTER_ENGINE?.render('lkGlobalFilters','resumen');
  }
  if(advancedToggle){
    advancedToggle.hidden=true;
    advancedToggle.setAttribute('aria-expanded','true');
    advancedToggle.onclick=null;
  }
 const modelSelect=$('c3PerformanceModel'),locationSelect=$('c3PerformanceLocation'),campaignSort=$('c3PerformanceSort');for(const select of [modelSelect,locationSelect,campaignSort])if(select)select.onchange=()=>{state.performanceLimit=25;performanceTable();};
 for(const b of document.querySelectorAll('[data-c3-metric]'))b.onclick=()=>{state.metric=b.dataset.c3Metric;for(const el of document.querySelectorAll('[data-c3-metric]'))el.classList.toggle('active',el===b);render();};
 document.addEventListener('citroen:metric-settings',()=>{state.metric=configured('compareMetric','metric','investment');document.querySelectorAll('[data-c3-metric]').forEach(el=>el.classList.toggle('active',el.dataset.c3Metric===state.metric));render();});
 document.addEventListener('citroen:style-settings',()=>{if(state.ready)render();});
 document.addEventListener('citroen:studio-layout',()=>{if(state.ready)setKpis(filter(state.rows));});
 document.addEventListener('citroen:campaign-data',e=>{if(state.plan&&e.detail)installActual(state.plan,e.detail.daily,e.detail.detail);});
 document.addEventListener('citroen:advanced-filter-changed',()=>{if(state.ready)render();});
 document.addEventListener('citroen:reset-native-date',()=>{state.month='';state.dateStart='';state.dateEnd='';$('c3Month').value='';$('c3DatePreset').value='all';syncDateControl();if(state.ready)render();});
 Promise.all([
 loadPlan(),
 (window.CITROEN_CAMPAIGN_FEED?window.CITROEN_CAMPAIGN_FEED.load().then(d=>({ok:true,json:async()=>d.daily})):fetch('./data/meta_2026_daily.json',{cache:'no-store'})).then(r=>{if(!r.ok)throw Error('Reporte diario no disponible.');return r.json();}),
 (window.CITROEN_CAMPAIGN_FEED?window.CITROEN_CAMPAIGN_FEED.load().then(d=>({ok:true,json:async()=>d.detail})):fetch('./data/meta_2026_detail.json',{cache:'no-store'})).then(r=>{if(!r.ok)throw Error('Detalle de campañas no disponible.');return r.json();}),
 fetch('./data/meta_campaign_daily_2026.json?v=20261130-location4',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)
 ]).then(([plan,daily,detail,archive])=>{
 state.campaignArchive=archive;
 installActual(plan,daily,detail);
 }).catch(e=>{console.error('Concept 3:',e);$('c3Context').textContent='No se pudieron cargar las fuentes: '+e.message;});
}
document.addEventListener('DOMContentLoaded',wire);
})();
