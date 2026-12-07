import {createHash} from 'node:crypto';
import {createCampaignStore,isCampaignWriteConflict} from './campaign-store.mjs';
const store=createCampaignStore(),WINDOW=15*60*1000;
export async function consumeLoginAttempt(req,login,client=store,now=Date.now()){
 const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim().slice(0,100);
 // Durable counters are shared by all serverless instances. Fixed paths avoid unbounded growth per window.
 for(const [key,limit] of [[ip,40],[ip+':'+String(login).toLowerCase(),8]]){
  const path='private/auth-attempts/'+createHash('sha256').update(key).digest('hex')+'.json';
  for(let i=0;i<4;i++){
   const prior=await client.read(path,{forWrite:true}),old=prior?.value;
   const value=old&&now-old.at<WINDOW?old:{count:0,at:now};
   if(value.count>=limit)return false;
   try{await client.write(path,{count:value.count+1,at:value.at},prior);break;}
   catch(e){if(!isCampaignWriteConflict(e)||i===3)throw e;}
  }
 }
 return true;
}
