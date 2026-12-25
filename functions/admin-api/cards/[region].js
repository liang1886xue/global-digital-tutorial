import {onRequest as admin} from '../[route].js';

const names={us:'美国',hk:'香港',tw:'台湾',jp:'日本',kr:'韩国'};
const origin='https://misheng88.cn';
function reply(data,status=200){
 return Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'}});
}
function field(x,n){return typeof x==='string'&&x.trim().length>0&&x.length<=n}
export async function onRequest({params,request,env}){
 const {region}=params,url=new URL(request.url);
 if(url.origin!==origin||!Object.hasOwn(names,region))return reply({error:'分类不存在。'},404);
 if(!['GET','POST'].includes(request.method))return reply({error:'不支持此请求。'},405);
 const writing=request.method==='POST';
 if(writing){
  if(request.headers.get('Origin')!==origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'请求来源或格式错误。'},403);
  const session=await admin({env,params:{route:'session'},request:new Request(origin+'/admin-api/session',{headers:{cookie:request.headers.get('cookie')||''}})});
  if(!session.ok||(await session.json()).authenticated!==true)return reply({error:'请重新登录。'},401);
 }
 // Dedicated public-content keys, never enumerate other application records.
 const kv=env.CMS_ACCOUNT_VAULT,key='tutorial-notes:v1:'+region;
 try{
  const saved=await kv.get(key);
  const current=saved===null?{revision:'demo',items:[{id:'demo',title:names[region]+'区教程阅读提示',status:'示例',text:'请先确认设备的系统版本和商店地区，再按教程中的步骤操作。点击文章截图可放大查看。'}]}:JSON.parse(saved);
  if(!writing)return reply(current);
  if(Number(request.headers.get('content-length'))>32000)return reply({error:'内容过长。'},413);
  let body;
  try{body=await request.json()}catch{return reply({error:'格式错误。'},400)}
  if(!body||!['create','update','delete'].includes(body.action))return reply({error:'操作无效。'},400);
  if(body.revision!==current.revision)return reply({error:'内容有变动，请刷新列表后重试。'},409);
  const items=current.items.slice(),idx=items.findIndex(r=>r.id===body.id);
  if(body.action!=='create'&&idx<0)return reply({error:'未找到此条目。'},404);
  if(body.action==='delete')items.splice(idx,1);
  else{
   if(!field(body.title,100)||!field(body.status,16)||!field(body.text,4000))return reply({error:'请检查标题、标签和公开正文。'},400);
   const entry={id:body.action==='create'?crypto.randomUUID():items[idx].id,title:body.title.trim(),status:body.status.trim(),text:body.text.trim()};
   if(body.action==='create')items.unshift(entry);else items[idx]=entry;
  }
  const next={revision:crypto.randomUUID(),items};
  await kv.put(key,JSON.stringify(next));
  return reply(next);
 }catch{return reply({error:'暂时无法读写，请稍后重试。'},503)}
}
