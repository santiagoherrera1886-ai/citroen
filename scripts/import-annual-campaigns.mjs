import fs from 'node:fs';
import assert from 'node:assert/strict';
import {aggregateCampaignRows,validateCampaignData,CAMPAIGN_SOURCE} from '../lib/campaign-data.mjs';

const input=process.argv[2];
if(!input)throw Error('Pass the JSON values read from DATA CITROEN AÑO.');
const [headers,...rows]=JSON.parse(fs.readFileSync(input,'utf8'));
const snapshot=aggregateCampaignRows(headers,rows);
// Keep previously verified images by exact account/campaign/ad-set/ad identity.
// The audit below concerns refreshed metrics and names, not refreshed media URLs.
const previous=[JSON.parse(fs.readFileSync('data/meta_2026_detail.json','utf8'))];
const supplemental=JSON.parse(fs.readFileSync('data/noviembre_2026_ejecutado.json','utf8'));
if(supplemental.snapshot?.detail)previous.push(supplemental.snapshot.detail);
const d=snapshot.detail.dictionaries,fields=['accounts','campaigns','adsets','ads'];
const identities=new Set(snapshot.detail.creatives.map(r=>JSON.stringify([r[4],r[1],r[2],r[3]])));
const media=new Map(snapshot.detail.creative_media.map(r=>[JSON.stringify(r.slice(0,4)),r]));
for(const old of previous)for(const row of old.creative_media||[]){
 const mapped=fields.map((key,i)=>d[key].indexOf(old.dictionaries[key][row[i]]));
 const key=JSON.stringify(mapped);
 if(identities.has(key)&&!media.has(key))media.set(key,[...mapped,...row.slice(4)]);
}
snapshot.detail.creative_media=[...media.values()];
const checked=validateCampaignData(snapshot),extractedAt=new Date().toISOString();
const sourceTotals=Array(7).fill(0),metricColumns=[7,8,17,10,11,16,12];
for(const row of rows)metricColumns.forEach((col,i)=>sourceTotals[i]+=Number(row[col])||0);
assert.deepEqual(checked.daily.totals,sourceTotals);
assert.equal(checked.daily.rows_source,rows.length);
const monthTotals={};
const novemberLocations={};
for(const row of checked.detail.daily_campaigns){
 const month=d.dates[row[0]].slice(0,7),total=monthTotals[month]??=Array(7).fill(0);
 row.slice(5).forEach((n,i)=>total[i]+=n);
 if(month==='2026-11'){
  const location=d.territories[row[4]],sum=novemberLocations[location]??=Array(7).fill(0);
  row.slice(5).forEach((n,i)=>sum[i]+=n);
 }
}
for(const part of ['daily','detail']){
 Object.assign(checked[part],{extracted_at:extractedAt,source_range:`A1:R${rows.length+1}`,latest_day_partial:true});
 fs.writeFileSync(`data/meta_2026_${part}.json`,JSON.stringify(checked[part]));
}
const archive={schema:'citroen-meta-campaign-day/2026-v1',classification_version:checked.daily.classification_version,source:checked.daily.source,sheet_gid:CAMPAIGN_SOURCE.sheetId,extracted_at:extractedAt,date_min:checked.daily.date_min,date_max:checked.daily.date_max,rows_source:rows.length,dictionaries:d,totals:sourceTotals,daily:checked.detail.daily_campaigns};
fs.writeFileSync('data/meta_campaign_daily_2026.json',JSON.stringify(archive));
const audit={source:CAMPAIGN_SOURCE,classificationVersion:checked.daily.classification_version,extractedAt,dateMin:checked.daily.date_min,dateMax:checked.daily.date_max,rows:rows.length,totals:sourceTotals,monthTotals,classification:'Modelo del nombre de campaña. Grupos comerciales según tabla entregada el 30/11/2026. Solo los conjuntos CONCESIONARIO_CALLE13/26/72 o AIR_Calle_13/26/72, con modelo coincidente y campaña de vitrinas Bogotá, desglosan sedes. No se infieren ciudades de otros conjuntos o anuncios. Posventa y pruebas permanecen separadas de vehículos.',media:'URLs previamente verificadas conservadas por identidad exacta.'};
audit.novemberLocations=novemberLocations;
audit.locationReference='data/commercial-location-reference.json';
fs.writeFileSync('data/annual-source-audit.json',JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify({rows:rows.length,dateMax:audit.dateMax,totals:sourceTotals,november:monthTotals['2026-11'],sizeBytes:JSON.stringify(checked).length}));
