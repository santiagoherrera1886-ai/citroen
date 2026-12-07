/* Authenticated service bridge: Suzuki shares identities, never password hashes. */
import {randomUUID,timingSafeEqual} from 'node:crypto';
import {ready,json,error,emailOf,validLogin,validPassword,hashPassword,matches,usersRead,usersWrite,findAccount,publicUser,canAccessBrand} from '../lib/editor-auth.mjs';
import {listUsers,manageUser} from '../lib/user-management.mjs';
import {consumeLoginAttempt} from '../lib/login-limits.mjs';
import {isCampaignWriteConflict} from '../lib/campaign-store.mjs';
function authorized(req){
 const a=process.env.INCHCAPE_AUTH_BRIDGE_SECRET,b=req.headers['x-inchcape-service-key'];
 return typeof a==='string'&&a.length>=40&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
}
function actorFor(db,body){
 const email=emailOf(body.actorEmail),u=validLogin(email)?findAccount(db,email):null;
 return u&&u.active&&u.revision===body.actorRevision&&canAccessBrand(u,'suzuki')?u:null;
}
const shared=u=>({...publicUser(u),revision:u.revision});
export default async function handler(req,res){
 try{
  if(req.method!=='POST')return error(res,405,'Método no permitido.');
  if(!ready())return error(res,503,'Servicio de identidad no disponible.');
  if(!authorized(req))return error(res,403,'Solicitud de servicio no autorizada.');
  if(!String(req.headers['content-type']||'').includes('application/json'))return error(res,415,'Formato no admitido.');
  const body=req.body||{},action=String(body.action||'');
  const db=await usersRead({forWrite:['change-password','manage-user','logout'].includes(action)});
  if(action==='login'){
   const email=emailOf(body.username||body.email);
   if(!validLogin(email)||typeof body.password!=='string'||body.password.length>256)return error(res,400,'Datos de acceso no válidos.');
   const ip=String(req.headers['x-inchcape-user-ip']||'').replace(/[^0-9a-fA-F.:]/g,'').slice(0,100);
   if(!await consumeLoginAttempt({headers:{'x-vercel-forwarded-for':ip||'bridge'}},email))return error(res,429,'Demasiados intentos. Intenta en 15 minutos.');
   const u=findAccount(db,email);
   if(!u||!u.active||!matches(body.password,u.hash))return error(res,401,'Usuario o contraseña incorrectos.');
   if(!canAccessBrand(u,'suzuki'))return error(res,403,'Tu usuario no tiene acceso a Suzuki.');
   return json(res,200,{ok:true,user:shared(u)});
  }
  const actor=actorFor(db,body);
  if(!actor)return error(res,401,'Sesión vencida o cuenta sin acceso a Suzuki.');
  if(action==='logout'){db.users[actor.email]={...actor,revision:randomUUID()};await usersWrite(db);return json(res,200,{ok:true});}
  if(action==='validate')return json(res,200,{ok:true,user:shared(actor)});
  if(action==='change-password'){
   if(!validPassword(body.newPassword))return error(res,400,'La clave debe tener entre 4 y 128 caracteres.');
   if(!matches(body.currentPassword,actor.hash))return error(res,401,'La contraseña actual no coincide.');
   if(matches(body.newPassword,actor.hash))return error(res,400,'La contraseña nueva debe ser diferente.');
   const record={...actor,hash:hashPassword(body.newPassword),mustChange:false,revision:randomUUID()};
   db.users[actor.email]=record;await usersWrite(db);
   return json(res,200,{ok:true,user:shared(record)});
  }
  if(actor.role!=='owner'||actor.mustChange)return error(res,403,'Se requiere una cuenta administradora.');
  if(action==='users')return json(res,200,{ok:true,users:listUsers(db)});
  if(action==='manage-user'){
   const user=manageUser(db,actor,{...body,action:body.change,brands:body.brands||['suzuki'],role:body.role||(body.change==='create'?'editor':undefined)});
   await usersWrite(db);return json(res,body.change==='create'?201:200,{ok:true,user});
  }
  return error(res,400,'Acción no reconocida.');
 }catch(e){
  if(isCampaignWriteConflict(e))return error(res,409,'Los usuarios cambiaron. Actualiza e intenta nuevamente.');
  return error(res,e.status||503,e.status?e.message:'No fue posible comprobar el acceso.');
 }
}
