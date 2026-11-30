import fs from 'node:fs';
import assert from 'node:assert/strict';
import {aggregateCampaignRows,validateCampaignData,CAMPAIGN_SOURCE} from '../lib/campaign-data.mjs';

// Inputs are connector exports: annual rows, current-month raw rows and the
// corrected tracking range A10:AL167. Replace November; never append it twice.
const [annualPath,currentPath,trackingPath]=process.argv.slice(2);
if(!trackingPath)throw Error('Usage: node scripts/reconcile-tracking.mjs annual.json current.json tracking.json');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const [annualHeaders,...annual]=read(annualPath),[currentHeaders,...current]=read(currentPath),tracking=read(trackingPath);
const iso=d=>typeof d==='number'?new Date(Date.UTC(1899,11,30)+d*86400000).toISOString().slice(0,10):d;
const month='2026-11',source='Google Sheets · DATA CITROEN AÑO (ene–oct) + DataCitroen (noviembre)';
const isNovember=r=>iso(r[1]).startsWith(month);
assert.ok(current.length&&current.every(isNovember),'The current-month source must contain November only');
const identity=r=>JSON.stringify(r.slice(0,5));
assert.equal(new Set(current.map(identity)).size,current.length,'Duplicate raw ad/day identity');
const headers=annualHeaders.map((h,i)=>h||(i===5?'Promoted post thumbnail URL':i===6?'Promoted post image URL':h));
const sourceIndex=new Map(currentHeaders.map((h,i)=>[h,i]));
const replacement=current.map(r=>headers.map(h=>sourceIndex.has(h)?r[sourceIndex.get(h)]??'':''));
const merged=annual.filter(r=>!isNovember(r)).concat(replacement);
const snapshot=aggregateCampaignRows(headers,merged),previous=read('data/meta_2026_detail.json');
const d=snapshot.detail.dictionaries,fields=['accounts','campaigns','adsets','ads'];
const identities=new Set(snapshot.detail.creatives.map(r=>JSON.stringify([r[4],r[1],r[2],r[3]])));
const media=new Map(snapshot.detail.creative_media.map(r=>[JSON.stringify(r.slice(0,4)),r]));
for(const row of previous.creative_media||[]){const mapped=fields.map((key,i)=>d[key].indexOf(previous.dictionaries[key][row[i]])),key=JSON.stringify(mapped);if(identities.has(key)&&!media.has(key))media.set(key,[...mapped,...row.slice(4)]);}
snapshot.detail.creative_media=[...media.values()];
const checked=validateCampaignData(snapshot),extractedAt=new Date().toISOString();
const names=['C3','C3 MAX','Basalt','Aircross','AIRCROSS MAX','BERLINGO'];
const canonical=name=>names.find(n=>n.toUpperCase()===String(name).toUpperCase());
const naming=globalThis.CITROEN_CAMPAIGN_NAMING.campaignDimensions;
const groups=[];
let audience='';
for(let row=11;row<=151;row++){
 const r=tracking[row-10]||[];if(r[8])audience=r[8];
 const key=r[0],model=canonical(r[4]);if(!key||!model)continue;
 const isBranch=row>=102&&row<=116,matching=current.filter(x=>x[isBranch?4:2]===key&&x[1]>=r[1]&&x[1]<=r[2]);
 const sum=col=>matching.reduce((s,x)=>s+(Number(x[col])||0),0),spend=sum(5),forms=sum(6),messages=sum(15),leads=forms+messages;
 const budget=Number(r[11])||0,target=Number(r[32])||0;
 assert.equal(spend,Number(r[13])||0,'Spend disagrees with tracking row '+row);
 assert.equal(leads,Number(r[31])||0,'Leads disagree with tracking row '+row);
 if(!budget&&!target&&!spend&&!leads)continue;
 const territory=isBranch?naming(matching[0][2],key).territory:naming(key).territory;
 groups.push({model,territory,budget,target,spend,forms,messages,leads,trackingRow:row,matchField:isBranch?'adset':'campaign',key,source:`Citroen Seguimiento 2.0!A${row}:AL${row}`});
}
const commercial=current.filter(r=>names.includes(naming(r[2],r[4]).model));
for(const r of commercial){const matches=groups.filter(g=>r[g.matchField==='adset'?4:2]===g.key);assert.ok(matches.length===1||!r.slice(5).some(x=>Number(x)>0),'Unmatched or double-counted commercial record: '+identity(r));}
const sum=(rows,key)=>rows.reduce((s,r)=>s+(Number(r[key])||0),0);
const models=names.map(name=>{const rows=groups.filter(r=>r.model===name),budget=sum(rows,'budget'),leads=sum(rows,'target');return{name,budget,leads,cpl:budget/leads,source:'Citroen Seguimiento 2.0!L11:AG151'};});
const budget=sum(groups,'budget'),target=sum(groups,'target'),spend=sum(groups,'spend'),leads=sum(groups,'leads');
const bottom=tracking[167-10];
assert.deepEqual([budget,target,spend,leads],[bottom[1],bottom[3],bottom[7],bottom[4]]);
assert.equal(sum(commercial,5),spend);assert.equal(sum(commercial,6)+sum(commercial,15),leads);
const monthTotals={},novemberLocations={};
for(const row of checked.detail.daily_campaigns){const m=d.dates[row[0]].slice(0,7),tot=monthTotals[m]??=Array(7).fill(0);row.slice(5).forEach((v,i)=>tot[i]+=v);if(m===month){const t=novemberLocations[d.territories[row[4]]]??=Array(7).fill(0);row.slice(5).forEach((v,i)=>t[i]+=v);}}
const priorAudit=read('data/annual-source-audit.json');
for(const m of Object.keys(monthTotals).filter(m=>m!==month))assert.deepEqual(monthTotals[m],priorAudit.monthTotals[m],'Historical month changed: '+m);
const reconciliation={version:'tracking-reconciliation/v1',month,extractedAt,sourceUrl:CAMPAIGN_SOURCE.url,currentSheetId:305031002,trackingSheetId:16064543,currentRows:current.length,commercial:{budget,target,spend,leads,cpl:spend/leads,fulfillment:leads/target},excluded:{spend:sum(current,5)-spend,forms:sum(current,6)-sum(commercial,6),messages:sum(current,15)-sum(commercial,15)},models:names.map(model=>{const rs=groups.filter(r=>r.model===model);return{model,budget:sum(rs,'budget'),target:sum(rs,'target'),spend:sum(rs,'spend'),forms:sum(rs,'forms'),messages:sum(rs,'messages'),leads:sum(rs,'leads')};}),groups};
for(const part of ['daily','detail']){Object.assign(checked[part],{source,extracted_at:extractedAt,source_range:'DATA CITROEN AÑO (sin noviembre) + DataCitroen!A2:P'+(current.length+1),latest_day_partial:true,reconciliation_version:reconciliation.version});fs.writeFileSync(`data/meta_2026_${part}.json`,JSON.stringify(checked[part]));}
const archive={...checked.detail,schema:'citroen-meta-campaign-day/2026-v1',daily:checked.detail.daily_campaigns};delete archive.creatives;delete archive.campaigns;delete archive.creative_media;delete archive.daily_campaigns;
fs.writeFileSync('data/meta_campaign_daily_2026.json',JSON.stringify(archive));
const audit={...priorAudit,source:{...CAMPAIGN_SOURCE,sheetName:'DATA CITROEN AÑO + DataCitroen'},sources:[CAMPAIGN_SOURCE,{...CAMPAIGN_SOURCE,sheetId:305031002,sheetName:'DataCitroen',scope:month}],extractedAt,dateMin:checked.daily.date_min,dateMax:checked.daily.date_max,rows:merged.length,totals:checked.daily.totals,monthTotals,novemberLocations,reconciliation};
fs.writeFileSync('data/annual-source-audit.json',JSON.stringify(audit,null,2)+'\n');
fs.writeFileSync('data/november-reconciliation.json',JSON.stringify(reconciliation,null,2)+'\n');
const november={month,label:'Noviembre',budget,leads:target,cpl:budget/target,metaBudget:budget,takataBudget:2000000,linkedInBudget:2000000,totalEnvelope:budget+4000000,passengerBudget:budget-models.find(x=>x.name==='BERLINGO').budget,passengerLeads:target-models.find(x=>x.name==='BERLINGO').leads,berlingoBudget:models.find(x=>x.name==='BERLINGO').budget,berlingoLeads:models.find(x=>x.name==='BERLINGO').leads,models,groups,lines:groups.map(g=>({row:g.trackingRow,model:g.model.toUpperCase(),budget:g.budget,campaign:g.key,type:'LEADS',region:g.territory,scope:g.territory,source:g.source})),source:'Google Sheets · Citroen Seguimiento 2.0 · 30/11/2026',reconciliation};
const planCode=`/* November plan reconciled to Citroen Seguimiento 2.0; raw results use G + P. */\n(function(){'use strict';\nconst november=${JSON.stringify(november)};\nwindow.CITROEN_NOVEMBER_PLAN=november;\nconst prior=window.CITROEN_PATCH_PLAN;\nwindow.CITROEN_PATCH_PLAN=async function(plan){\n if(prior)await prior(plan);\n if(plan.months.some(m=>m[0]===november.month))return plan;\n if(plan.months.length!==10||plan.models.length!==60)throw Error('La base de planeación cambió.');\n const i=plan.months.length;\n plan.months.push([november.month,november.label,november.budget,null,november.passengerBudget,november.passengerLeads,november.berlingoBudget,november.berlingoLeads]);\n plan.models.push(...november.models.map(m=>[i,m.name.toUpperCase(),m.budget,m.leads]));\n plan.lines.push(...november.lines.map(r=>[i,'Citroen Seguimiento 2.0',r.row,r.campaign,r.type,r.region,r.scope,r.model,r.budget,'L'+r.row]));\n plan.quality=Array.isArray(plan.quality)?plan.quality:[];\n plan.quality.push(['INFO','NOVIEMBRE','Seguimiento conciliado','Meta vehículos: $86.000.000 y 12.370 eventos objetivo. Posventa y otros medios se presentan por separado.']);\n plan.novemberSource=november.source;return plan;\n};\n})();\n`;
fs.writeFileSync('data/noviembre_2026.js',planCode);
console.log(JSON.stringify({raw:monthTotals[month],commercial:reconciliation.commercial,excluded:reconciliation.excluded,rows:merged.length,groups:groups.length}));
