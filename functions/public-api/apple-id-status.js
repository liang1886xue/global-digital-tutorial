// Public metadata and explicitly published email only; no private vault records.
import {readPublicEmail} from "../_lib/public-apple-display.mjs";
import {validPublicEmail} from "../_lib/public-apple-display.mjs";
const prod='https://misheng88.cn';
function response(data,status=200,cache='no-store'){return new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':cache,'x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow'}})}
export async function onRequest({request,env}){
 if(request.method!=='GET')return response({status:'unavailable',updatedAt:null},405);
 if(new URL(request.url).origin!==prod)return response({status:'preview',updatedAt:null});
 const region=new URL(request.url).searchParams.get('region')??'us';
 if(!['us','hk','jp','tw','kr'].includes(region))return response({status:'unavailable'},400);
 try{
  const kv=env.CMS_ACCOUNT_VAULT,prefix='public:cards:v2:'+region+':';
  const rows=[];let cursor;
  do{
   const page=await kv.list({prefix,limit:100,cursor});
   const records=await Promise.all(page.keys.filter(k=>k.name.startsWith(prefix)).map(async k=>k.metadata??JSON.parse(await kv.get(k.name))));
   rows.push(...records.filter(Boolean));
   if(page.list_complete)break;
   if(!page.cursor||page.cursor===cursor)throw Error();
   cursor=page.cursor;
  }while(true);
  rows.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  const emails=new Set(rows.filter(r=>r.status==='active'&&validPublicEmail(r.email)).map(r=>r.email));
  if(region==='us'){
   const legacy=await readPublicEmail(kv);
   if(legacy)emails.add(legacy);
  }
  const publicEmails=[...emails];
  return response({region,status:emails.size?'active':rows.some(r=>r.status==='paused')?'paused':'empty',updatedAt:rows[0]?.updatedAt||null,publicEmails,publicEmail:publicEmails[0]||null});
 }catch{return response({status:'unavailable',updatedAt:null},503)}
}
