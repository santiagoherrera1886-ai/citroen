import {randomUUID} from 'node:crypto';
import {BRANDS,validLogin,emailOf,validPassword,hashPassword,newRecord,publicUser} from './editor-auth.mjs';
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
export function listUsers(db){return Object.values(db.users).map(u=>({...publicUser(u),active:!!u.active,createdAt:u.createdAt||''}));}
export function manageUser(db,actor,body){
 if(actor?.role!=='owner'||actor.mustChange)fail(403,'Se requiere una cuenta administradora.');
 const username=String(body.username||body.email||'').trim(),key=emailOf(username),action=body.action;
 if(!validLogin(key)||['__proto__','constructor','prototype'].includes(key))fail(400,'Usa un usuario de 3 a 64 caracteres o un correo válido.');
 const existing=Object.hasOwn(db.users,key)?db.users[key]:null;
 if(action==='create'||action==='update'){
  if(action==='create'&&existing)fail(409,'Ese usuario ya existe.');
  if(action==='update'&&!existing)fail(404,'Usuario no encontrado.');
  if(action==='create'&&Object.keys(db.users).length>=100)fail(400,'Límite de 100 usuarios.');
  const role=body.role||existing?.role||'viewer';
  if(!['owner','editor','viewer'].includes(role))fail(400,'Rol no válido.');
  const brands=role==='owner'?BRANDS.map(b=>b.id):body.brands;
  if(!Array.isArray(brands)||!brands.length||brands.some(b=>!BRANDS.some(x=>x.id===b)))fail(400,'Selecciona al menos una marca válida.');
  if(key===actor.email&&role!=='owner')fail(403,'Tu propia cuenta debe conservar el rol de administrador.');
  if(existing?.role==='owner'&&role!=='owner'&&Object.values(db.users).filter(u=>u.role==='owner'&&u.active).length<=1)fail(403,'Debe quedar un administrador activo.');
  if(action==='create'&&!validPassword(body.password))fail(400,'La contraseña debe tener entre 4 y 128 caracteres.');
  db.users[key]={...(existing||newRecord(key,role,hashPassword(body.password),brands)),username,role,brands:[...new Set(brands)],revision:randomUUID()};
 }else if(['disable','enable','reset-password'].includes(action)){
  if(!existing)fail(404,'Usuario no encontrado.');
  if(action==='disable'&&key===actor.email)fail(403,'No puedes desactivar tu propia cuenta.');
  if(action==='disable'&&existing.role==='owner'&&Object.values(db.users).filter(u=>u.role==='owner'&&u.active).length<=1)fail(403,'Debe quedar un administrador activo.');
  if(action==='reset-password'&&!validPassword(body.password))fail(400,'La contraseña debe tener entre 4 y 128 caracteres.');
  db.users[key]={...existing,revision:randomUUID(),...(action==='reset-password'?{hash:hashPassword(body.password),mustChange:false}:{active:action==='enable'})};
 }else fail(400,'Acción no reconocida.');
 return {...publicUser(db.users[key]),active:db.users[key].active};
}
