import {onRequest as admin} from '../[route].js';
const origin='https://misheng88.cn',encoder=new TextEncoder();
const names={us:'美区',hk:'香港',tw:'台湾',jp:'日本',kr:'韩国'};
const encode=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function reply(data,status=200){
 return Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}});
}
function field(x,n){return typeof x==='string'&&x.trim().length>0&&x.length<=n}
async function cardKey(env){
 const master=JSON.parse(env.CMS_AUTH).sessionKey;
 const material=await crypto.subtle.importKey('raw',encoder.encode(master),'HKDF',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:encoder.encode('misheng88.cn/card-privacy/v1'),info:encoder.encode('card-field-b')},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function seal(env,scope,value){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(scope)},await cardKey(env),encoder.encode(value));
 return {iv:encode(iv),ct:encode(bytes)};
}
async function readSecret(env,scope,item){
 if(!item.sealed)return item.text||'';
 const {iv,ct}=item.sealed;
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv),additionalData:encoder.encode(scope)},await cardKey(env),decode(ct)));
}
function projection(region,data){
 return {revision:data.revision,items:data.items.map(r=>({
  id:r.id,title:r.email?r.title:'共享'+names[region]+'Apple ID',email:r.email||r.title,
  guide:r.guide||'',warning:r.warning||''
 }))};
}
export async function onRequest({params,request,env}){
 const {region}=params,url=new URL(request.url);
 if(url.origin!==origin||!Object.hasOwn(names,region))return reply({error:'分类不存在。'},404);
 const writing=request.method==='POST';
 if(!writing&&request.method!=='GET')return reply({error:'不支持此请求。'},405);
  let body=null;
 if(writing){
  if(request.headers.get('Origin')!==origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'请求来源或格式错误。'},403);
  if(Number(request.headers.get('content-length'))>32000)return reply({error:'内容过长。'},413);
  try{body=await request.json()}catch{return reply({error:'格式错误。'},400)}
  if(body?.action!=='reveal'){
   const session=await admin({env,params:{route:'session'},request:new Request(origin+'/admin-api/session',{headers:{cookie:request.headers.get('cookie')||''}})});
   if(!session.ok||(await session.json()).authenticated!==true)return reply({error:'仅已登录的管理员可执行此操作。'},401);
  }
 } const kv=env.CMS_ACCOUNT_VAULT,key='tutorial-notes:v1:'+region;
 try{
  const saved=await kv.get(key);
  const current=saved===null?{revision:'empty',items:[]}:JSON.parse(saved);
  if(!writing)return reply(projection(region,current));
  if(!body||!['create','update','delete','reveal'].includes(body.action))return reply({error:'操作无效。'},400);
  if(body.revision!==current.revision)return reply({error:'内容有变动，请刷新列表后重试。'},409);
  const items=current.items.slice(),idx=items.findIndex(r=>r.id===body.id);
  if(body.action!=='create'&&idx<0)return reply({error:'未找到此条目。'},404);
  if(body.action==='reveal')return reply({value:await readSecret(env,key+':'+items[idx].id,items[idx])});
  if(body.action==='delete')items.splice(idx,1);
  else{
   if(!field(body.title,100)||!field(body.email,254)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(body.email)||!field(body.guide,1600)||!field(body.warning,800)||typeof body.secret!=='string'||body.secret.length>512)return reply({error:'请检查各字段或刷新后重试。'},400);
   const previous=body.action==='create'?null:items[idx];
   if(!body.secret&&(!previous||body.email!==(previous.email||previous.title)))return reply({error:'新增卡片或更换邮箱时请填写密码。'},400);
   const id=previous?.id||crypto.randomUUID();
   const entry={id,title:body.title.trim(),email:body.email,guide:body.guide.trim(),warning:body.warning.trim(),sealed:body.secret?await seal(env,key+':'+id,body.secret):previous.sealed||await seal(env,key+':'+id,previous.text)};
   if(previous)items[idx]=entry;else items.unshift(entry);
  }
  for(const r of items)if(!r.sealed&&typeof r.text==='string'){
   r.sealed=await seal(env,key+':'+r.id,r.text);delete r.text;
  }
  const next={revision:crypto.randomUUID(),items};
  await kv.put(key,JSON.stringify(next));
  return reply(projection(region,next));
 }catch{return reply({error:'暂时无法读写，请稍后重试。'},503)}
}
