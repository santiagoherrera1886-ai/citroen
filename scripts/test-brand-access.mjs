import test from 'node:test';
import assert from 'node:assert/strict';
process.env.CITROEN_SESSION_SECRET='test-session-secret-'.repeat(4);
process.env.BLOB_READ_WRITE_TOKEN='test-only-no-network';
const auth=await import('../lib/editor-auth.mjs');
const {manageUser,listUsers}=await import('../lib/user-management.mjs');
const {createAccessMiddleware}=await import('../middleware.js');
const {signBrandTicket,verifyBrandTicket}=await import('../lib/brand-ticket.mjs');
const {consumeLoginAttempt}=await import('../lib/login-limits.mjs');
const owner={email:'admin-test',username:'ADMIN-TEST',role:'owner',active:true,revision:'r1'};
const viewer={email:'viewer-test',role:'viewer',active:true,brands:['citroen'],revision:'r2'};
const request=(path,options={})=>new Request('https://dashboard.example'+path,options);
test('usernames, password hashes and brand permissions',()=>{
 assert.ok(auth.validLogin('ADMINVML'));assert.ok(auth.validLogin('Jud'));assert.ok(!auth.validLogin('__proto__'));
 const hash=auth.hashPassword('fixture-password');assert.ok(auth.matches('fixture-password',hash));assert.ok(!auth.matches('bad',hash));
 assert.ok(auth.canAccessBrand(owner,'citroen'));assert.ok(auth.canAccessBrand(owner,'suzuki'));
 assert.ok(auth.canAccessBrand(viewer,'citroen'));assert.ok(!auth.canAccessBrand(viewer,'suzuki'));assert.ok(!auth.canEdit(viewer));
 assert.ok(auth.canEdit(owner));assert.equal(auth.publicUser({...viewer,hash}).hash,undefined);
});
test('create, unique names, scopes, updates, resets and suspend/enable preserve constraints',()=>{
 const db={users:{[owner.email]:{...owner}}};
 manageUser(db,owner,{action:'create',username:'Reader',password:'test-pass',role:'viewer',brands:['citroen']});
 assert.equal(db.users.reader.username,'Reader');assert.deepEqual(db.users.reader.brands,['citroen']);
 assert.throws(()=>manageUser(db,owner,{action:'create',username:'READER',password:'test-pass',brands:['citroen']}),e=>e.status===409);
 assert.throws(()=>manageUser(db,viewer,{action:'disable',email:'admin-test'}),e=>e.status===403);
 assert.throws(()=>manageUser(db,owner,{action:'disable',email:'admin-test'}),e=>e.status===403);
 const r=db.users.reader.revision;
 manageUser(db,owner,{action:'update',email:'reader',role:'editor',brands:['suzuki']});assert.notEqual(db.users.reader.revision,r);assert.deepEqual(db.users.reader.brands,['suzuki']);
 manageUser(db,owner,{action:'reset-password',email:'reader',password:'new-test-pass'});assert.ok(auth.matches('new-test-pass',db.users.reader.hash));
 manageUser(db,owner,{action:'disable',email:'reader'});assert.equal(db.users.reader.active,false);
 manageUser(db,owner,{action:'enable',email:'reader'});assert.equal(db.users.reader.active,true);
 assert.ok(listUsers(db).every(u=>!('hash' in u)));
});
test('no unauthenticated document, data, download or API bypass; server errors fail closed',async()=>{
 const gate=createAccessMiddleware(async()=>null);
 for(const path of ['/','/index.html','/index','/inicio.html','/suzuki.html','/downloads/CitroenSync.gs'])assert.equal((await gate(request(path))).status,302,path);
 for(const path of ['/api/dashboard','/api/campaign-sync?action=data','/api/users','/data/meta_2026_daily.json','/app.js'])assert.equal((await gate(request(path))).status,401,path);
 assert.equal((await gate(request('/login.html'))).headers.get('x-middleware-next'),'1');
 assert.equal((await gate(request('/lib/editor-auth.mjs'))).status,404);
 assert.equal((await createAccessMiddleware(async()=>{throw Error();})(request('/'))).status,503);
 assert.equal((await auth.currentUser({headers:{cookie:'citroen_editor_session=forged.bad'}})),null);
});
test('Citroën readers cannot open Suzuki or mutate; admins can access both',async()=>{
 const gate=createAccessMiddleware(async()=>viewer),admin=createAccessMiddleware(async()=>owner);
 assert.equal((await gate(request('/index.html'))).headers.get('x-middleware-next'),'1');
 for(const path of ['/suzuki','/suzuki.html','/suzuki.html/'])assert.equal((await gate(request(path))).status,403);
 for(const path of ['/api/users','/api/dashboard','/api/media','/api/data-connect'])assert.equal((await gate(request(path,{method:'POST'}))).status,403);
 assert.equal((await gate(request('/hub-session.js'))).headers.get('x-middleware-next'),'1');
 assert.equal((await admin(request('/suzuki.html'))).headers.get('x-middleware-next'),'1');
 assert.equal((await admin(request('/api/dashboard',{method:'POST'}))).headers.get('Cache-Control'),'private, no-store, max-age=0');
 // Authentication remains inside the sync route; middleware only passes through bearer requests.
 assert.equal((await gate(request('/api/campaign-sync',{method:'POST',headers:{authorization:'Bearer test'}}))).headers.get('x-middleware-next'),'1');
});
test('SSO tickets reject tampering, wrong state, wrong audience and expiry',()=>{
 const secret='bridge-test-secret'.repeat(4),state='a'.repeat(64),ticket=signBrandTicket(owner,state,secret);
 assert.equal(verifyBrandTicket(ticket,state,secret).email,owner.email);
 assert.equal(verifyBrandTicket(ticket,'b'.repeat(64),secret),null);
 assert.equal(verifyBrandTicket(ticket+'x',state,secret),null);
 assert.equal(verifyBrandTicket(ticket,state,'different-secret'.repeat(4)),null);
 const real=Date.now;Date.now=()=>real()+61000;try{assert.equal(verifyBrandTicket(ticket,state,secret),null);}finally{Date.now=real;}
});
test('login attempt limits persist across requests and expire after 15 minutes',async()=>{
 const map=new Map(),store={read:async k=>map.get(k),write:async(k,value)=>map.set(k,{value,etag:'test'})};
 const req={headers:{'x-vercel-forwarded-for':'192.0.2.1'}};
 for(let i=0;i<8;i++)assert.ok(await consumeLoginAttempt(req,'reader',store,1000));
 assert.equal(await consumeLoginAttempt(req,'reader',store,1000),false);
 assert.ok(await consumeLoginAttempt(req,'reader',store,1000+900001));
});
