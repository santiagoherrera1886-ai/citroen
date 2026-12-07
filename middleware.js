import {next} from '@vercel/functions';
import {currentUser,canAccessBrand,canEdit} from './lib/editor-auth.mjs';
export const config={runtime:'nodejs',matcher:'/:path*'};
const headers={'Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Vercel-CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const reply=(status,message)=>Response.json({ok:false,error:message},{status,headers});
export function createAccessMiddleware(authenticate=currentUser){return async request=>{
 let path;const url=new URL(request.url);
 try{path=decodeURIComponent(url.pathname).replace(/\/+$/,'')||'/';}catch{return reply(400,'Ruta no válida.');}
 if(path.includes('\\')||path.split('/').some(part=>part==='..'||part==='.'))return reply(400,'Ruta no válida.');
 if(/^\/(?:lib|scripts|docs|node_modules|\.git|\.qa)(?:\/|$)/i.test(path)||/\.(?:mjs|cjs|map)$/.test(path)||['/middleware.js','/package.json','/package-lock.json','/vercel.json','/README.md'].includes(path))return reply(404,'No encontrado.');
 if(['/login','/login.html','/login.js','/login.css','/api/auth','/api/auth.js','/api/inchcape-identity','/api/inchcape-identity.js','/favicon.ico'].includes(path)||/^\/assets\/(?:portal|models)\//.test(path))return next({headers});
 // Scheduled imports retain bearer-token validation inside their route.
 if(/^\/api\/campaign-sync(?:\.js)?$/.test(path)&&request.method==='POST'&&request.headers.get('authorization')?.startsWith('Bearer '))return next({headers});
 try{
  const user=await authenticate({headers:Object.fromEntries(request.headers)});
  if(!user){
   if(path.startsWith('/api/')||path.startsWith('/data/')||/\.(?:js|json|csv|gz)$/.test(path))return reply(401,'Inicia sesión para consultar este contenido.');
   return new Response(null,{status:302,headers:{...headers,Location:'/login.html?next='+encodeURIComponent(url.pathname+url.search)}});
  }
  if(['/inicio','/inicio.html','/portal-journey.js','/hub-session.js'].includes(path)||path.endsWith('.css'))return next({headers});
  const brand=/^\/suzuki(?:\.html)?$/.test(path)?'suzuki':'citroen';
  if(!canAccessBrand(user,brand))return reply(403,'Tu usuario no tiene acceso a esta marca.');
  if(path.startsWith('/api/')&&!['GET','HEAD'].includes(request.method)&&!canEdit(user,brand))return reply(403,'Tu cuenta tiene acceso de lectura.');
  return next({headers});
 }catch{return reply(503,'No se pudo comprobar tu acceso. Intenta de nuevo.');}
};}
export default createAccessMiddleware();
