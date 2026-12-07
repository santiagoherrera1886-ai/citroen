(()=>{'use strict';
const form=document.getElementById('hubLogin'),status=document.getElementById('loginStatus'),password=document.getElementById('password');
const params=new URLSearchParams(location.search);
function destination(user){
 const raw=params.get('next');let next='/inicio.html';
 try{if(raw){const u=new URL(raw,location.origin);if(u.origin===location.origin&&['/','/index.html','/inicio.html','/suzuki.html','/api/auth'].includes(u.pathname))next=u.pathname+u.search+(u.hash||location.hash||((u.pathname==='/'||u.pathname==='/index.html')?'#resumen':''));}}catch{}
 if(!raw&&user.role!=='owner'&&user.brands?.length===1)return user.brands[0]==='citroen'?'/index.html#resumen':'/suzuki.html';
 return next;
}
document.getElementById('showPassword').onclick=e=>{const show=password.type==='password';password.type=show?'text':'password';e.currentTarget.textContent=show?'Ocultar':'Ver';e.currentTarget.setAttribute('aria-pressed',String(show));e.currentTarget.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña');};
form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;status.textContent='Validando acceso…';try{const r=await fetch('/api/auth',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',username:form.username.value.trim(),password:password.value})});const data=await r.json();if(!r.ok)throw Error(data.error||'No fue posible ingresar.');password.value='';location.replace(destination(data.user));}catch(err){status.textContent=err.message;button.disabled=false;}};
if(params.has('expired'))status.textContent='Tu sesión terminó. Ingresa nuevamente.';
})();
