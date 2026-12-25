// Public metadata and explicitly published email only; no private vault records.
import {readPublicEmail} from "../_lib/public-apple-display.mjs";
const key='public:apple-id-status:v1';
const prod='https://misheng88.cn';
function response(data,status=200,cache='no-store'){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':cache,'x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow'}})}
export async function onRequest({request,env}){
 if(request.method!=='GET')return response({status:'unavailable',updatedAt:null},405);
 if(new URL(request.url).origin!==prod)return response({status:'preview',updatedAt:null});
 try{
  const publicEmail=await readPublicEmail(env.CMS_ACCOUNT_VAULT);
  const raw=await env.CMS_ACCOUNT_VAULT?.get(key);
  if(!raw)return response({status:'unavailable',updatedAt:null,publicEmail});
  const d=JSON.parse(raw);
  if(!['active','paused','empty'].includes(d.status))throw Error();
  const date=typeof d.updatedAt==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(d.updatedAt)&&Number.isFinite(Date.parse(d.updatedAt))?d.updatedAt:null;
  return response({status:d.status,updatedAt:date,publicEmail});
 }catch{return response({status:'unavailable',updatedAt:null},503)}
}
