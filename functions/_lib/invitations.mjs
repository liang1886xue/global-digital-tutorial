import {accountVault} from './account-vault.mjs';
import {readPublicEmail} from './public-apple-display.mjs';

const reject=()=>{throw Object.assign(Error('授权无效、已过期或账号已更新。'),{status:403})};
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,'0')).join('');
const lookup=async code=>{
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));
 return 'invite:v1:'+Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
};
const regions=['us','hk','jp','tw','kr'];
async function eligible(env,c,id,region){
 const {record:r}=await accountVault(env,c,'accounts-reveal',{id});
 if((r.region||'us')!==region||r.status!=='active')reject();
 if(r.shared!==true&&!(r.shared===undefined&&region==='us'&&r.email===await readPublicEmail(env.CMS_ACCOUNT_VAULT)))reject();
 return r;
}
// Only called from the authenticated admin route.
export async function manageInvites(env,c,input){
 const {id,region,count,minutes,action}=input;
 if(!regions.includes(region)||typeof id!=='string'||!id)reject();
 const kv=env.CMS_ACCOUNT_VAULT;
 const versionKey='invite-version:'+id;
 if(action==='switch'){
  if(typeof input.enabled!=='boolean')reject();
  await eligible(env,c,id,region);
  await kv.put(versionKey,(input.enabled?'on:':'off:')+random());
  return {enabled:input.enabled};
 }
 if(action==='revoke'){
  if(!/^[a-f0-9-]{36}$/.test(id))reject();
  if(!(await kv.get(versionKey))?.startsWith('off:'))await kv.put(versionKey,random());
  return {revoked:true};
 }
 if(action!=='issue'||input.confirm!==true||!Number.isInteger(count)||count<1||count>20||![10,30,60].includes(minutes))reject();
 const record=await eligible(env,c,id,region);
 const version=await kv.get(versionKey);
 if(version?.startsWith('off:'))reject();
 const expires=Date.now()+minutes*60000;
 const data=JSON.stringify({id,region,updatedAt:record.updatedAt,expires,version});
 const codes=await Promise.all(Array.from({length:count},async()=>{
  const code=random();
  await kv.put(await lookup(code),data,{expirationTtl:minutes*60});
  return code;
 }));
 return {codes,expires};
}
export async function redeem(env,c,input){
 try{
  const {code,region,action}=input;
  if(!regions.includes(region)||typeof code!=='string'||!/^[0-9a-f]{48}$/.test(code)||!['check','view'].includes(action))reject();
  const kv=env.CMS_ACCOUNT_VAULT;
  const g=JSON.parse(await kv.get(await lookup(code)));
  if(!g||g.version?.startsWith("off:")||g.region!==region||!(g.expires>Date.now())||g.version!==await kv.get('invite-version:'+g.id))reject();
  const r=await eligible(env,c,g.id,region);
  if(r.updatedAt!==g.updatedAt||g.expires<=Date.now())reject();
  return {email:r.email,expires:g.expires,remaining:g.expires-Date.now(),...(action==='view'?{password:r.password}:{})};
 }catch{reject()}
}
