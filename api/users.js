import {ready,json,error,sameOrigin,usersRead,usersWrite,currentUser} from '../lib/editor-auth.mjs';
import {listUsers,manageUser} from '../lib/user-management.mjs';
import {isCampaignWriteConflict} from '../lib/campaign-store.mjs';
export default async function handler(req,res){
 try{
  if(!ready())return error(res,503,'El acceso privado no está disponible.');
  const actor=await currentUser(req);
  if(!actor)return error(res,401,'Inicia sesión.');
  if(actor.role!=='owner'||actor.mustChange)return error(res,403,'Se requiere una cuenta administradora.');
  if(req.method==='GET')return json(res,200,{ok:true,users:listUsers(await usersRead())});
  if(req.method!=='POST')return error(res,405,'Método no permitido.');
  if(!sameOrigin(req)||!String(req.headers['content-type']||'').includes('application/json'))return error(res,403,'Solicitud no autorizada.');
  const db=await usersRead({forWrite:true});
  const user=manageUser(db,actor,req.body||{});
  await usersWrite(db);
  return json(res,req.body.action==='create'?201:200,{ok:true,user,message:'Usuario actualizado.'});
 }catch(e){
  if(isCampaignWriteConflict(e))return error(res,409,'Otra persona modificó los usuarios. Actualiza la lista e intenta de nuevo.');
  return error(res,e.status||503,e.status?e.message:'No fue posible guardar los permisos. Intenta de nuevo.');
 }
}
