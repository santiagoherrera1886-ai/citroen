import {consumeLoginAttempt} from '../lib/login-limits.mjs';
import {randomUUID} from 'node:crypto';
import {signBrandTicket} from '../lib/brand-ticket.mjs';
import {ready,json,error,sameOrigin,emailOf,validLogin,validPassword,canAccessBrand,hashPassword,matches,usersRead,usersWrite,findAccount,cookieHeader,clearCookie,currentUser,publicUser,newRecord,recordFailure,isRateLimited,resetFailures,ownerEmail,verifyActivation} from '../lib/editor-auth.mjs';

export default async function handler(req,res){
 try{
  if(!ready())return error(res,503,'El acceso privado está pendiente de configuración en Vercel.');
  if(req.method==='GET'){
   const u=await currentUser(req);
   if(req.query?.action==='brand-login'){
    const state=String(req.query.state||'');
    if(!/^[a-f0-9]{64}$/.test(state))return error(res,400,'Solicitud de acceso inválida.');
    res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');
    if(!u){res.setHeader('Location','/login.html?next='+encodeURIComponent('/api/auth?action=brand-login&state='+state));return res.status(302).end();}
    if(!canAccessBrand(u,'suzuki')||u.mustChange){res.setHeader('Location','/inicio.html?denied=suzuki');return res.status(302).end();}
    const ticket=signBrandTicket(u,state);
    res.setHeader('Location','https://dash-suzuki.vercel.app/api/hub-auth?action=callback&ticket='+encodeURIComponent(ticket));return res.status(302).end();
   }
   return json(res,200,{ok:true,authenticated:!!u,user:publicUser(u)});
  }
  if(req.method!=='POST')return error(res,405,'Método no permitido.');
  if(!sameOrigin(req)||!String(req.headers['content-type']||'').includes('application/json'))return error(res,403,'Solicitud no autorizada.');
  const body=req.body||{},action=String(body.action||'');
  if(action==='logout'){
   const actor=await currentUser(req);
   if(actor){const db=await usersRead({forWrite:true});if(db.users[actor.email]){db.users[actor.email].revision=randomUUID();await usersWrite(db);}}
   res.setHeader('Set-Cookie',clearCookie());
   return json(res,200,{ok:true});
  }
  if(action==='activate'){
   if(isRateLimited(req))return error(res,429,'Demasiados intentos.');
   const email=emailOf(body.username||body.email);
   if(email!==ownerEmail)return error(res,403,'Ese correo no corresponde al propietario.');
   if(!verifyActivation(body.activationCode)){recordFailure(req);return error(res,403,'Código de activación incorrecto.');}
   if(typeof body.password!=='string'||body.password.length<4||body.password.length>128)return error(res,400,'Introduce tu contraseña inicial de acceso.');
   const db=await usersRead({forWrite:true});
   if(db.users[ownerEmail])return error(res,409,'Esta cuenta ya fue activada.');
   const u={...newRecord(ownerEmail,'owner',hashPassword(body.password)),mustChange:true};
   db.users[ownerEmail]=u;
   await usersWrite(db);
   resetFailures(req);
   const session={email:ownerEmail,role:'owner',revision:u.revision,mustChange:true};
   res.setHeader('Set-Cookie',cookieHeader(session));
   return json(res,201,{ok:true,authenticated:true,user:publicUser(session)});
  }
  if(action==='login'){
   if(isRateLimited(req))return error(res,429,'Demasiados intentos. Intenta de nuevo más tarde.');
   const email=emailOf(body.username||body.email);
   if(!validLogin(email)||typeof body.password!=='string'||body.password.length>256)return error(res,400,'Datos de acceso no válidos.');
   if(!await consumeLoginAttempt(req,email)){res.setHeader('Retry-After','900');return error(res,429,'Demasiados intentos. Intenta en 15 minutos.');}
   const db=await usersRead(),account=findAccount(db,email);
   if(!account||!account.active||!matches(body.password,account.hash)){
    recordFailure(req);return error(res,401,'Usuario o contraseña incorrectos.');
   }
   resetFailures(req);
   const u={...publicUser(account),revision:account.revision};
   res.setHeader('Set-Cookie',cookieHeader(u));
   return json(res,200,{ok:true,authenticated:true,user:publicUser(u)});
  }
  if(action==='change-password'){
   const current=await currentUser(req);
   if(!current)return error(res,401,'Inicia sesión.');
   const old=body.currentPassword,newPass=body.newPassword;
   if(!validPassword(newPass))return error(res,400,'Usa una clave nueva de 4 a 128 caracteres.');
   const db=await usersRead({forWrite:true}),account=findAccount(db,current.email);
   if(!account||!matches(old,account.hash))return error(res,401,'La contraseña actual no coincide.');
   if(matches(newPass,account.hash))return error(res,400,'La nueva contraseña debe ser diferente.');
   db.users[current.email]={...account,hash:hashPassword(newPass),mustChange:false,revision:randomUUID()};
   await usersWrite(db);
   const u={...publicUser(db.users[current.email]),revision:db.users[current.email].revision};
   res.setHeader('Set-Cookie',cookieHeader(u));
   return json(res,200,{ok:true,authenticated:true,user:publicUser(u)});
  }
  return error(res,400,'Acción no reconocida.');
 }catch(e){
  console.error('Citroen auth error',e?.message||'error');
  return error(res,503,'No se pudo validar el acceso privado. Intenta de nuevo.');
 }
}
