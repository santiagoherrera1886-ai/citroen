import {createHmac,timingSafeEqual} from 'node:crypto';
export function signBrandTicket(user,state,secret=process.env.INCHCAPE_AUTH_BRIDGE_SECRET){
 if(!secret||secret.length<40)throw Error('Identidad compartida no configurada.');
 if(!/^[a-f0-9]{64}$/.test(state||''))throw Error('Estado de acceso inválido.');
 const raw=Buffer.from(JSON.stringify({email:user.email,revision:user.revision,state,aud:'suzuki',exp:Math.floor(Date.now()/1000)+60})).toString('base64url');
 return raw+'.'+createHmac('sha256',secret).update('brand-ticket:'+raw).digest('base64url');
}
export function verifyBrandTicket(ticket,state,secret=process.env.INCHCAPE_AUTH_BRIDGE_SECRET){
 try{
  if(!secret||secret.length<40||typeof ticket!=='string'||ticket.length>3000)return null;
  const [raw,sig,...extra]=ticket.split('.'),expected=createHmac('sha256',secret).update('brand-ticket:'+raw).digest('base64url');
  if(extra.length||!sig||sig.length!==expected.length||!timingSafeEqual(Buffer.from(sig),Buffer.from(expected)))return null;
  const p=JSON.parse(Buffer.from(raw,'base64url').toString()),now=Math.floor(Date.now()/1000);
  return p.aud==='suzuki'&&/^[a-f0-9]{64}$/.test(state||'')&&p.state===state&&Number.isInteger(p.exp)&&p.exp>now&&p.exp<=now+60&&typeof p.email==='string'&&typeof p.revision==='string'?p:null;
 }catch{return null;}
}
