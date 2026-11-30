/* 2026 charts use the same filtered, reconciled rows as the summary KPIs. */
(function(){
'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n).toLocaleString('es-CO',{maximumFractionDigits:0});
const money=n=>n==null?'—':'$ '+num(n),pct=n=>n.toLocaleString('es-CO',{maximumFractionDigits:n>0&&n<.1?3:1})+' %';
const compact=n=>Math.abs(n)>=1e6?(n/1e6).toLocaleString('es-CO',{maximumFractionDigits:1})+' M':Math.abs(n)>=1000?(n/1000).toLocaleString('es-CO',{maximumFractionDigits:1})+' mil':num(n);
const modelColors={'AIRCROSS MAX':'#0b2944','C3 MAX':'#78bad8','Basalt':'#e96478','Aircross':'#398497','C3':'#b1cadb','BERLINGO':'#9a6c82'};
const modelColor=name=>modelColors[name]||'#b8c0c7';
const isVehicle=name=>Object.hasOwn(modelColors,name);
const empty='<div class="c3-analytics-empty">Sin datos para esta selección.</div>';
let current=[],coverage={},shareMetric='leads';
function groups(rows,field){
 const map=new Map();
 for(const r of rows){const name=r[field]||'Sin clasificar',g=map.get(name)||{name,spend:0,leads:0};g.spend+=r.v[0]||0;g.leads+=(r.v[1]||0)+(r.v[2]||0);map.set(name,g);}
 return [...map.values()].map(r=>({...r,cpl:r.leads?r.spend/r.leads:null,efficiency:r.spend?r.leads/r.spend*1e6:null}));
}
function mount(){
 if($('c3ReferenceCharts'))return;
 const anchor=document.querySelector('.c3-performance-table');if(!anchor)return;
 const section=document.createElement('section');section.id='c3ReferenceCharts';section.className='c3-advanced-analytics c3-reference-charts';
 section.innerHTML=`<div class="c3-analytics-header"><div><span class="c3-analytics-eyebrow">ANÁLISIS / INVERSIÓN Y EFICIENCIA</span><h2>De la inversión al resultado.</h2><p>Evolución, participación y eficiencia del portafolio · conectadas a tus filtros.</p></div><span class="c3-coverage-tag" id="c3ReferenceCoverage"></span></div>
 <div class="c3-analytics-grid">
  <article class="c3-analytics-card c3-analytics-wide"><div class="c3-analytics-title"><div><span>05 / EVOLUCIÓN</span><h3>Inversión vs. leads</h3></div><div class="c3-analytics-legend"><b class="c3-legend-leads"></b>Inversión COP <b class="c3-legend-cpl"></b>Leads</div></div><div id="c3SpendLeadsChart" class="c3-analytics-svg-wrap"></div><p class="c3-analytics-foot">Escalas independientes. Al seleccionar un mes se muestra la evolución diaria hasta el último registro disponible.</p></article>
  <article class="c3-analytics-card"><div class="c3-analytics-title"><div><span>06 / PARTICIPACIÓN</span><h3>Participación del portafolio</h3></div><select id="c3ShareMetric" aria-label="Métrica de participación"><option value="leads">Leads</option><option value="spend">Inversión</option></select></div><div id="c3ModelShare" class="c3-share-layout"></div></article>
  <article class="c3-analytics-card"><div class="c3-analytics-title"><div><span>07 / DISTRIBUCIÓN</span><h3>Inversión por modelo y actividad</h3></div></div><div id="c3ModelInvestment" class="c3-measured-bars"></div></article>
  <article class="c3-analytics-card"><div class="c3-analytics-title"><div><span>08 / PRODUCTIVIDAD</span><h3>Leads por cada $1 millón</h3></div></div><div id="c3LeadsPerMillion" class="c3-measured-bars"></div><p class="c3-analytics-foot">Portafolio de vehículos · eventos de lead ÷ inversión × $1.000.000. Posventa y pruebas se detallan en inversión.</p></article>
  <article class="c3-analytics-card"><div class="c3-analytics-title"><div><span>09 / COSTO RELATIVO</span><h3>Desviación frente al CPL del portafolio</h3></div></div><div id="c3CplDeviation"></div><p class="c3-analytics-foot">Negativo = menor costo por evento. Referencia ponderada de los vehículos seleccionados; posventa y pruebas se detallan en inversión.</p></article>
  <article class="c3-analytics-card c3-analytics-wide"><div class="c3-analytics-title"><div><span>10 / EFICIENCIA EN EL TIEMPO</span><h3>CPL por modelo y mes</h3></div><span class="c3-heatmap-key">Menor CPL <i></i> Mayor CPL</span></div><div id="c3ModelCplMatrix" class="c3-matrix-scroll" tabindex="0" role="region" aria-label="CPL por modelo y mes"></div><p class="c3-analytics-foot">CPL calculado con la suma de inversión y leads de cada celda. «—» significa que no hay datos o no hay leads; nunca un costo de cero.</p></article>
 </div>`;
 anchor.before(section);
 $('c3ShareMetric').onchange=e=>{shareMetric=e.target.value;render(current,coverage);};
}
function trend(rows){
 const daily=new Set(rows.map(r=>r.month)).size===1,data=groups(rows,daily?'date':'month').sort((a,b)=>a.name.localeCompare(b.name));
 if(!data.length){$('c3SpendLeadsChart').innerHTML=empty;return;}
 const W=1080,H=325,L=75,R=80,T=34,B=52,base=H-B,ph=base-T,cw=(W-L-R)/data.length;
 const sm=Math.max(1,...data.map(r=>r.spend)),lm=Math.max(1,...data.map(r=>r.leads));
 let content=[0,.25,.5,.75,1].map(f=>`<line x1="${L}" y1="${base-ph*f}" x2="${W-R}" y2="${base-ph*f}" stroke="#e5edf2"/><text x="${L-12}" y="${base-ph*f+4}" text-anchor="end">${compact(sm*f)}</text><text x="${W-R+12}" y="${base-ph*f+4}" class="c3-axis-red">${compact(lm*f)}</text>`).join('');
 const points=[];
 data.forEach((r,i)=>{
  const x=L+cw*(i+.5),h=ph*r.spend/sm,y=base-ph*r.leads/lm,bw=Math.min(42,cw*.54);
  const label=daily?r.name.slice(8):new Intl.DateTimeFormat('es-CO',{month:'short',timeZone:'UTC'}).format(new Date(r.name+'-01T00:00:00Z'));
  const title=esc(`${r.name} · Inversión ${money(r.spend)} · ${num(r.leads)} leads`);
  content+=`<rect x="${x-bw/2}" y="${base-h}" width="${bw}" height="${h}" rx="4" fill="#78bad8"><title>${title}</title></rect>`;
  if(data.length<=16||i%2===0||i===data.length-1)content+=`<text x="${x}" y="${base+27}" text-anchor="middle">${esc(label)}</text>`;
  points.push({x,y,title});
 });
 if(points.length>1)content+=`<polyline points="${points.map(p=>p.x+','+p.y).join(' ')}" stroke="#e96478" stroke-width="3" fill="none" stroke-linejoin="round"/>`;
 content+=points.map(p=>`<circle cx="${p.x}" cy="${p.y}" r="4" fill="#e96478" stroke="white" stroke-width="2"><title>${p.title}</title></circle>`).join('');
 $('c3SpendLeadsChart').innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Inversión y leads por ${daily?'día':'mes'}"><text x="${L}" y="16">INVERSIÓN · COP</text><text x="${W-R}" y="16" text-anchor="end" class="c3-axis-red">LEADS</text>${content}</svg>`;
}
function bars(id,models,key,format){
 const data=models.filter(r=>r[key]!=null).sort((a,b)=>b[key]-a[key]);
 const max=Math.max(1,...data.map(r=>r[key]));
 $(id).innerHTML=data.length?data.map((r,i)=>`<div class="c3-measured-row" data-model="${esc(r.name)}"><div><strong>${esc(r.name)}</strong><b>${format(r[key])}</b></div><div class="c3-measured-track"><i style="width:${100*r[key]/max}%;background:${modelColor(r.name)}"></i></div></div>`).join(''):empty;
}
function share(models){
 const total=models.reduce((s,r)=>s+r[shareMetric],0);if(!total){$('c3ModelShare').innerHTML=empty;return;}
 const data=models.filter(r=>r[shareMetric]>0).sort((a,b)=>b[shareMetric]-a[shareMetric]);let offset=0;
 const rings=data.map((r,i)=>{const portion=100*r[shareMetric]/total,arc=`<circle cx="100" cy="100" r="74" fill="none" stroke="${modelColor(r.name)}" stroke-width="26" pathLength="100" stroke-dasharray="${portion} ${100-portion}" stroke-dashoffset="${-offset}" transform="rotate(-90 100 100)"><title>${esc(r.name)}: ${pct(portion)}</title></circle>`;offset+=portion;return arc;}).join('');
 $('c3ModelShare').innerHTML=`<svg viewBox="0 0 200 200" role="img" aria-label="Participación de ${shareMetric==='leads'?'leads':'inversión'} por modelo">${rings}<text x="100" y="96" text-anchor="middle" class="c3-donut-number">${compact(total)}</text><text x="100" y="116" text-anchor="middle">${shareMetric==='leads'?'LEADS':'COP'}</text></svg><div class="c3-share-legend">${data.map((r,i)=>`<div><i style="background:${modelColor(r.name)}"></i><span>${esc(r.name)}<small>${shareMetric==='leads'?num(r.leads)+' leads':money(r.spend)}</small></span><b>${pct(100*r[shareMetric]/total)}</b></div>`).join('')}</div>`;
}
function deviation(models){
 const spend=models.reduce((s,r)=>s+r.spend,0),leads=models.reduce((s,r)=>s+r.leads,0),average=leads?spend/leads:null;
 if(!average){$('c3CplDeviation').innerHTML=empty;return;}
 const data=models.filter(r=>r.cpl!=null).map(r=>({...r,delta:(r.cpl/average-1)*100})).sort((a,b)=>a.delta-b.delta),max=Math.max(1,...data.map(r=>Math.abs(r.delta)));
 $('c3CplDeviation').innerHTML=`<div class="c3-reference-average">CPL del portafolio <b>${money(average)}</b></div>`+data.map(r=>`<div class="c3-deviation-row"><strong>${esc(r.name)}</strong><span class="c3-deviation-track"><i style="left:${r.delta<0?50-Math.abs(r.delta)/max*48:50}%;width:${Math.abs(r.delta)/max*48}%;background:${r.delta<=0?'#398497':'#e96478'}"></i></span><b>${r.delta>0?'+':''}${pct(r.delta)}</b></div>`).join('');
}
function matrix(rows){
 const months=[...new Set(rows.map(r=>r.month))].sort(),models=[...new Set(rows.map(r=>r.model))].sort(),cells=new Map();
 for(const row of rows){const k=row.model+'|'+row.month,g=cells.get(k)||{spend:0,leads:0};g.spend+=row.v[0]||0;g.leads+=(row.v[1]||0)+(row.v[2]||0);cells.set(k,g);}
 const cpls=[...cells.values()].filter(r=>r.leads>0).map(r=>r.spend/r.leads),min=Math.min(...cpls),max=Math.max(...cpls);
 $('c3ModelCplMatrix').innerHTML=!rows.length?empty:`<table><thead><tr><th scope="col">Modelo</th>${months.map(m=>`<th scope="col">${new Intl.DateTimeFormat('es-CO',{month:'short',timeZone:'UTC'}).format(new Date(m+'-01T00:00:00Z'))}</th>`).join('')}</tr></thead><tbody>${models.map(model=>`<tr><th scope="row">${esc(model)}</th>${months.map(m=>{const c=cells.get(model+'|'+m),v=c?.leads?c.spend/c.leads:null,f=v==null?0:(v-min)/(max-min||1);return `<td style="background:${v==null?'#f6f8fa':`rgba(${f<.5?'120,186,216':'233,100,120'},${.09+Math.abs(f-.5)*.24})`}" title="${v==null?'Sin CPL calculable':esc(m+' · '+money(c.spend)+' / '+num(c.leads)+' leads')}">${money(v)}</td>`;}).join('')}</tr>`).join('')}</tbody></table>`;
}
function render(rows,context={}){
 current=rows;coverage=context;mount();if(!$('c3ReferenceCharts'))return;
 const models=groups(rows,'model'),vehicles=models.filter(r=>isVehicle(r.name));trend(rows);share(models);bars('c3ModelInvestment',models,'spend',money);bars('c3LeadsPerMillion',vehicles,'efficiency',n=>num(n)+' leads');deviation(vehicles);matrix(rows.filter(r=>isVehicle(r.model)));
 const months=[...new Set(rows.map(r=>r.month))].sort();
 $('c3ReferenceCoverage').textContent=(months.length===1?new Intl.DateTimeFormat('es-CO',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(months[0]+'-01T00:00:00Z')):months.length+' meses seleccionados')+' · Corte '+(context.dateMax||'—');
}
window.CITROEN_PERFORMANCE_CHARTS={render,groups};
})();
