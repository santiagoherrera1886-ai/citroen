/* Account identity and brand permissions are checked by the server. */
(()=>{'use strict';
const $=id=>document.getElementById(id);let user=null,editing=null,opening=false;
const canEdit=()=>!!user&&!user.mustChange&&['owner','editor'].includes(user.role);
const isOwner=()=>!!user&&!user.mustChange&&user.role==='owner';
function status(id,text,bad=false){const el=$(id);if(el){el.textContent=text;el.classList.toggle('error',bad);}}
function open(id){$(id).hidden=false;$(id).querySelector('input,button')?.focus();}
function close(id){$(id).hidden=true;}
function publicState(){
 $('citroenMasterOpen').hidden=!isOwner();$('studioEdit').hidden=!canEdit();$('citroenSidebarLogin').hidden=true;
 $('citroenAuthLogout').hidden=!user;$('citroenMasterIdentity').textContent=user?.username||user?.email||'';
 $('hubUserLabel').textContent=user?(user.username||user.email):'';
 document.querySelectorAll('.inchcape-switcher').forEach(el=>el.hidden=!!user&&user.role!=='owner'&&user.brands?.length===1);
 document.dispatchEvent(new Event('citroen:auth-changed'));
}
async function request(url,method='GET',body){
 const r=await fetch(url,{method,headers:method==='POST'?{'Content-Type':'application/json'}:{},credentials:'same-origin',cache:'no-store',...(body?{body:JSON.stringify(body)}:{})});
 let d;try{d=await r.json();}catch{throw Error('El servidor no respondió. Intenta de nuevo.');}
 if(!r.ok)throw Error(d.error||'No se pudo completar la operación.');return d;
}
async function refresh(){const d=await request('/api/auth');user=d.authenticated?d.user:null;publicState();return user;}
function showLogin(){ $('citroenAuthLoginPane').hidden=false;$('citroenAuthChangePane').hidden=true;open('citroenAuthModal'); }
function showChange(){ $('citroenAuthLoginPane').hidden=true;$('citroenAuthChangePane').hidden=false;open('citroenAuthModal'); }
function unlock(){if(!canEdit())return false;window.CITROEN_STUDIO_UNLOCK?.();close('citroenAuthModal');return true;}
async function requestEdit(){
 if(opening)return false;opening=true;
 try{await refresh();if(user?.mustChange){showChange();return false;}if(user)return unlock();showLogin();return false;}
 catch(e){status('citroenAuthStatus',e.message,true);return false;}finally{opening=false;}
}
async function login(e){e.preventDefault();const f=e.currentTarget,v=new FormData(f);try{const d=await request('/api/auth','POST',{action:'login',email:v.get('email'),password:v.get('password')});f.reset();user=d.user;publicState();if(user.mustChange)showChange();else unlock();}catch(e){status('citroenAuthStatus',e.message,true);}}
async function logout(){
 try{await request('/api/auth','POST',{action:'logout'});user=null;publicState();window.CITROEN_STUDIO_LOCK?.();location.replace('/login.html');}
 catch(e){status('citroenMasterStatus',e.message,true);alert('No se pudo cerrar la sesión. Intenta nuevamente.');}
}
function resetEditor(){editing=null;const f=$('citroenNewEditorForm');f.reset();f.elements.email.readOnly=false;f.elements.password.required=true;$('userPasswordGroup').hidden=false;$('userFormTitle').textContent='Crear usuario';$('userSubmit').textContent='Crear usuario';$('userCancel').hidden=true;syncRole();}
function syncRole(){const owner=$('citroenNewEditorForm').elements.role.value==='owner';$('userBrands').disabled=owner;}
function editUser(u){
 editing=u.email;const f=$('citroenNewEditorForm');f.elements.email.value=u.username||u.email;f.elements.email.readOnly=true;f.elements.role.value=u.role;f.elements.password.required=false;$('userPasswordGroup').hidden=true;
 f.querySelectorAll('[name=brands]').forEach(el=>el.checked=u.brands?.includes(el.value));$('userFormTitle').textContent='Editar permisos';$('userSubmit').textContent='Guardar permisos';$('userCancel').hidden=false;syncRole();f.scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
function row(u){
 const card=document.createElement('div');card.className='citroen-user-row';
 const who=document.createElement('div'),name=document.createElement('strong'),details=document.createElement('small');
 name.textContent=u.username||u.email;details.textContent=({owner:'Administrador',editor:'Editor',viewer:'Lectura'}[u.role]||u.role)+' · '+(u.role==='owner'?'Todas las marcas':(u.brands||[]).map(b=>b==='citroen'?'Citroën':'Suzuki').join(', '))+' · '+(u.active?'Activo':'Inactivo');who.append(name,details);card.append(who);
 const actions=document.createElement('div');actions.className='citroen-user-actions';
 for(const [action,label] of [['update','Permisos'],['reset-password','Cambiar clave'],[u.active?'disable':'enable',u.active?'Desactivar':'Activar']]){
  if(u.email===user?.email&&action==='disable')continue;
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.onclick=async()=>{
   if(action==='update'){editUser(u);return;}
   const password=action==='reset-password'?prompt('Nueva contraseña para '+(u.username||u.email)+' (4 a 128 caracteres):'):undefined;
   if(action==='reset-password'&&password===null)return;
   if(action==='disable'&&!confirm('¿Desactivar el acceso de '+(u.username||u.email)+'?'))return;
   button.disabled=true;try{await request('/api/users','POST',{action,email:u.email,password});status('citroenMasterStatus','Acceso actualizado.');await renderUsers();}catch(e){status('citroenMasterStatus',e.message,true);}finally{button.disabled=false;}
  };actions.append(button);
 }
 card.append(actions);return card;
}
async function renderUsers(){const d=await request('/api/users');$('citroenMasterUsers').replaceChildren(...d.users.map(row));}
async function showMaster(){try{await refresh();if(!isOwner())return;resetEditor();status('citroenMasterStatus','');open('citroenMasterModal');await renderUsers();}catch(e){status('citroenMasterStatus',e.message,true);}}
async function saveUser(e){
 e.preventDefault();const f=e.currentTarget,v=new FormData(f),button=$('userSubmit');button.disabled=true;status('citroenMasterStatus','Guardando usuario…');
 try{await request('/api/users','POST',{action:editing?'update':'create',email:editing||v.get('email'),username:v.get('email'),password:v.get('password'),role:v.get('role'),brands:v.getAll('brands')});resetEditor();status('citroenMasterStatus','Usuario guardado.');await renderUsers();}
 catch(e){status('citroenMasterStatus',e.message,true);}finally{button.disabled=false;}
}
async function check(){try{await refresh();if(!user){window.CITROEN_STUDIO_LOCK?.();location.replace('/login.html?expired=1');}}catch{window.CITROEN_STUDIO_LOCK?.();location.replace('/login.html?expired=1');}}
function wire(){
 $('citroenLoginForm').onsubmit=login;$('citroenSidebarLogin').onclick=requestEdit;
 $('citroenAuthClose').onclick=()=>close('citroenAuthModal');$('citroenMasterClose').onclick=()=>close('citroenMasterModal');$('citroenMasterOpen').onclick=showMaster;
 $('citroenAuthLogout').onclick=logout;$('citroenMasterLogout').onclick=logout;$('citroenNewEditorForm').onsubmit=saveUser;$('userCancel').onclick=resetEditor;$('citroenNewEditorForm').elements.role.onchange=syncRole;
 $('citroenGeneratePassword').onclick=()=>{const a=new Uint8Array(16);crypto.getRandomValues(a);$('citroenNewEditorForm').elements.password.value=Array.from(a,n=>'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'[n%55]).join('');};
 $('citroenChangeForm').onsubmit=async e=>{e.preventDefault();const v=new FormData(e.currentTarget);try{const d=await request('/api/auth','POST',{action:'change-password',currentPassword:v.get('currentPassword'),newPassword:v.get('newPassword')});user=d.user;publicState();e.currentTarget.reset();unlock();}catch(e){status('citroenAuthStatus',e.message,true);}};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){close('citroenAuthModal');close('citroenMasterModal');}});
 check().then(()=>{if(location.hash==='#usuarios'&&isOwner())showMaster();});setInterval(check,90000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
}
window.CITROEN_ACCESS={identity:()=>user?.username||user?.email||null,requestEdit,canEdit,isOwner,logout,showMaster};
document.addEventListener('DOMContentLoaded',wire);
})();
