const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {test}=require('node:test');
const saved={daily:JSON.parse(fs.readFileSync('data/meta_2026_daily.json')),detail:JSON.parse(fs.readFileSync('data/meta_2026_detail.json'))};
const code=fs.readFileSync('campaign-feed.js','utf8');
async function load(remote,assetFailure=false){
 const response={ok:true,connected:!!remote,syncedAt:new Date(Date.parse(saved.daily.extracted_at)+60000).toISOString(),...remote};
 const context={AbortController,setTimeout,clearTimeout,setInterval,clearInterval,CustomEvent:class{},document:{addEventListener(){},dispatchEvent(){}},addEventListener(){},fetch:async url=>{
  if(url.startsWith('/api/'))return{ok:true,json:async()=>response};
  if(assetFailure)return{ok:false};
  return{ok:true,json:async()=>structuredClone(url.includes('_daily.')?saved.daily:saved.detail)};
 }};
 context.window=context;vm.runInNewContext(code,context);
 return{snapshot:await context.CITROEN_CAMPAIGN_FEED.load(),state:context.CITROEN_CAMPAIGN_FEED.status()};
}
test('older sync cannot reintroduce ad-set geography or double count November',async()=>{
 const legacy=structuredClone(saved);delete legacy.daily.classification_version;delete legacy.detail.classification_version;delete legacy.detail.daily_campaigns;
 legacy.daily.date_max='2026-10-31';legacy.daily.dictionaries.territories=['Manizales'];
 const {snapshot,state}=await load(legacy);
 assert.deepEqual(snapshot.daily.totals,saved.daily.totals);
 assert.ok(!snapshot.daily.dictionaries.territories.includes('Manizales'));
 assert.equal(state.dateMax,'2026-11-30');assert.equal(state.reviewedSnapshot,true);
});
test('a compatible newer sync takes priority over the saved cutoff',async()=>{
 const remote=structuredClone(saved);remote.daily.date_max=remote.detail.date_max='2026-12-01';
 const {snapshot,state}=await load(remote);
 assert.equal(snapshot.daily.date_max,'2026-12-01');assert.equal(state.reviewedSnapshot,false);
});
test('same-day corrections with a newer sync timestamp are accepted',async()=>{
 const {state}=await load(structuredClone(saved));assert.equal(state.reviewedSnapshot,false);
});
test('saved data remains available without a connected sync',async()=>{
 const {snapshot,state}=await load(null);
 assert.deepEqual(snapshot.daily.totals,saved.daily.totals);assert.equal(state.reviewedSnapshot,true);
});
test('valid live data remains available when static files cannot load',async()=>{
 const {snapshot,state}=await load(structuredClone(saved),true);
 assert.deepEqual(snapshot.daily.totals,saved.daily.totals);assert.equal(state.reviewedSnapshot,false);
});

test('annual-only sync cannot replace the reconciled November source even if newer',async()=>{
 const remote=structuredClone(saved);delete remote.daily.reconciliation_version;delete remote.detail.reconciliation_version;
 remote.daily.date_max=remote.detail.date_max='2026-12-01';
 const {snapshot,state}=await load(remote);
 assert.equal(snapshot.daily.date_max,saved.daily.date_max);assert.equal(state.reviewedSnapshot,true);
});
