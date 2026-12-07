import {createHmac,createHash,randomBytes,randomUUID,scryptSync,timingSafeEqual} from 'node:crypto';
import {createCampaignStore} from './campaign-store.mjs';

const ADMIN_EMAIL=(process.env.CITROEN_ADMIN_EMAIL||'santiago.herrera@vml.com').trim().toLowerCase();
const ADMIN_HASH=process.env.CITROEN_ADMIN_PASSWORD_HASH||'';
const SESSION_SECRET=process.env.CITROEN_SESSION_SECRET||(process.env.BLOB_READ_WRITE_TOKEN?createHmac('sha256',process.env.BLOB_READ_WRITE_TOKEN).update('citroen.editor.session.v1').digest('hex'):'');
const USERS_PATH='private/citroen-editor-users-v1.json';
const COOKIE='citroen_editor_session';
const MAX_AGE=8*60*60;
const attempts=new Map();
const userStore=createCampaignStore();
export const BRANDS=[{id:'citroen',name:'Citroën'},{id:'suzuki',name:'Suzuki'}];
export function validLogin(s){return validEmail(s)||(typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._-]{2,63}$/.test(s));}
export function validPassword(s){return typeof s==='string'&&s.length>=4&&s.length<=128;}
export function brandsOf(u){return u?.role==='owner'?BRANDS.map(b=>b.id):Array.isArray(u?.brands)?u.brands.filter(b=>BRANDS.some(x=>x.id===b)):['citroen','suzuki'];}
export function canAccessBrand(u,brand){return !!u&&brandsOf(u).includes(brand);}
export function canEdit(u,brand='citroen'){return !!u&&!u.mustChange&&['owner','editor'].includes(u.role)&&canAccessBrand(u,brand);}

export function ready(){return Boolean(ADMIN_EMAIL&&SESSION_SECRET.length>=40&&process.env.BLOB_READ_WRITE_TOKEN);}
export const ownerEmail=ADMIN_EMAIL;
const ACTIVATION_HASH='18a62369cee3abd612606d938dbac12a584e528f4af81d47f6f728538dafb345';
export function verifyActivation(code){if(typeof code!=='string'||code.length>200)return false;const input=code.trim().replace(/[\s\u200b-\u200d\ufeff]/g,'');const canonical=input.startsWith('CITROEN-')?input:'CITROEN-'+input;const a=createHash('sha256').update(canonical).digest('hex');return timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(ACTIVATION_HASH,'hex'));}
export function json(res,status,data){res.setHeader('Cache-Control','no-store, max-age=0');res.setHeader('X-Content-Type-Options','nosniff');return res.status(status).json(data);}
export function error(res,status,message){return json(res,status,{ok:false,error:message});}
export function sameOrigin(req){
 const origin=req.headers.origin;
 if(!origin||!/^https?:\/\//.test(origin))return false;
 try{const host=req.headers['x-forwarded-host']||req.headers.host;return new URL(origin).host===host;}catch{return false;}
}
export function validEmail(s){return typeof s==='string'&&s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);}
export function emailOf(s){return String(s||'').trim().toLowerCase();}
export function validStrongPassword(s){return typeof s==='string'&&s.length>=12&&s.length<=128&&(/[A-Za-z]/.test(s)&&/\d/.test(s));}
export function hashPassword(password){
 const salt=randomBytes(16).toString('hex');
 return 'scrypt$16384$'+salt+'$'+scryptSync(password,Buffer.from(salt,'hex'),64,{N:16384,r:8,p:1}).toString('hex');
}
export function matches(password,record){
 try{
  if(typeof password!=='string'||password.length>256)return false;
  const [algorithm,n,salt,hex]=String(record||'').split('$');
  if(algorithm!=='scrypt'||n!=='16384'||!/^[a-f0-9]{32}$/.test(salt)||!/^[a-f0-9]{128}$/.test(hex))return false;
  const computed=scryptSync(password,Buffer.from(salt,'hex'),64,{N:16384,r:8,p:1});
  return timingSafeEqual(computed,Buffer.from(hex,'hex'));
 }catch{return false;}
}
export async function usersRead(options={}){
 const r=await userStore.read(USERS_PATH,options);
 if(!r)return {users:{}};
 const raw=r.value;
 if(!raw||typeof raw!=='object'||typeof raw.users!=='object'||Array.isArray(raw.users))throw Error('Datos de usuarios no válidos');
 return {users:raw.users,etag:r.etag};
}
export async function usersWrite(db){
 await userStore.write(USERS_PATH,{users:db.users},db.etag?{etag:db.etag}:null);
}
export function findAccount(db,email){
 const u=Object.hasOwn(db.users,email)?db.users[email]:null;
 if(u)return {...u,email};
 if(email===ADMIN_EMAIL&&ADMIN_HASH)return {email,role:'owner',active:true,hash:ADMIN_HASH,revision:'bootstrap',mustChange:true};
 return null;
}
const b64=s=>Buffer.from(s).toString('base64url');
function sign(payload){const raw=b64(JSON.stringify(payload));const sig=createHmac('sha256',SESSION_SECRET).update(raw).digest('base64url');return raw+'.'+sig;}
export function cookieHeader(payload){
 const value=sign({...payload,exp:Math.floor(Date.now()/1000)+MAX_AGE});
 return COOKIE+'='+value+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+MAX_AGE;
}
export function clearCookie(){return COOKIE+'=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0';}
function verifyCookie(cookie){
 try{
  const value=(cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  if(!value||value.length>5000)return null;
  const parts=value.split('.');
  if(parts.length!==2)return null;
  const expected=createHmac('sha256',SESSION_SECRET).update(parts[0]).digest('base64url');
  if(parts[1].length!==expected.length||!timingSafeEqual(Buffer.from(expected),Buffer.from(parts[1])))return null;
  const p=JSON.parse(Buffer.from(parts[0],'base64url').toString());
  if(!p||!Number.isInteger(p.exp)||p.exp<=Math.floor(Date.now()/1000)||p.exp>Math.floor(Date.now()/1000)+MAX_AGE+60)return null;
  if(!validLogin(p.email)||typeof p.revision!=='string')return null;
  return p;
 }catch{return null;}
}
export async function currentUser(req){
 const token=verifyCookie(req.headers.cookie);
 if(!token)return null;
 const db=await usersRead();
 const user=findAccount(db,token.email);
 if(!user||!user.active||user.revision!==token.revision)return null;
 return {...publicUser(user),revision:user.revision};
}
export function publicUser(user){return user?{email:user.email,username:user.username||user.email,role:user.role,brands:brandsOf(user),mustChange:!!user.mustChange}:null;}
export function newRecord(email,role,hash,brands=['citroen']){return {email,username:email,role,brands,hash,active:true,mustChange:false,createdAt:new Date().toISOString(),revision:randomUUID()};}
export function recordFailure(req){
 const ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'').split(',')[0].slice(0,100);
 const now=Date.now(),rec=attempts.get(ip)||{count:0,at:now};
 if(now-rec.at>15*60*1000){rec.count=0;rec.at=now;}
 rec.count++;attempts.set(ip,rec);
 if(attempts.size>10000)attempts.clear();
}
export function isRateLimited(req){
 const ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'').split(',')[0].slice(0,100);
 const rec=attempts.get(ip);
 return !!rec&&rec.count>=8&&(Date.now()-rec.at)<15*60*1000;
}
export function resetFailures(req){
 const ip=String(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'').split(',')[0].slice(0,100);
 attempts.delete(ip);
}
