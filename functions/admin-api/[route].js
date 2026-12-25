import {manageInvites,redeem} from '../_lib/invitations.mjs';
import {CMS as C} from '../_lib/cms.mjs';
import {accountVault} from '../_lib/account-vault.mjs';
const REPO='https://api.github.com/repos/liang1886xue/global-digital-tutorial';
const ORIGIN='https://misheng88.cn';
const ENCODER=new TextEncoder();
const COOKIE='__Host-misheng_admin';
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async s=>hex(await crypto.subtle.digest('SHA-256',ENCODER.encode(s)));
const equal=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
function response(data,status=200,cookie){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow',...(cookie?{'Set-Cookie':cookie}:{})}})}
function failure(message,status=400){const e=new Error(message);e.status=status;throw e}
function config(env){try{const c=JSON.parse(env.CMS_AUTH||'');if(!c.username||!(/^[a-f0-9]{32}$/.test(c.salt))||!(/^[a-f0-9]{64}$/.test(c.hash))||!(/^[a-f0-9]{64}$/.test(c.sessionKey)))throw Error();return c}catch{return null}}
async function sign(message,key){const k=await crypto.subtle.importKey('raw',ENCODER.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,ENCODER.encode(message)))}
const cookies=value=>COOKIE+'='+value+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(value?14400:0);
async function logged(request,c){const value=(request.headers.get('Cookie')||'').split(/;\s*/).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);if(!value)return false;const [expiry,nonce,signature,...extra]=value.split('.');if(extra.length||!/^\d{10,13}$/.test(expiry||'')||!/^\w{32}$/.test(nonce||'')||!/^\w{64}$/.test(signature||'')||Number(expiry)<=Date.now()||Number(expiry)>Date.now()+14400000)return false;return equal(signature,await sign(expiry+'.'+nonce,c.sessionKey))}
async function github(env,path,method='GET',body){
 const token=typeof env.CMS_GITHUB_TOKEN==='string'?env.CMS_GITHUB_TOKEN.trim():'';
 if(!token)failure('发布密钥尚未配置，请站长配置后重试。',503);
 if(!/^(github_pat_|ghp_)[A-Za-z0-9_]+$/.test(token))failure('GitHub 发布令牌格式不正确，请确认 Cloudflare 密钥只包含完整令牌。',503);
 let r;
 try{
  r=await fetch(REPO+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'Misheng-CMS',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,redirect:'manual'});
 }catch{failure('服务器无法连接 GitHub API（网络请求失败）。',502)}
 if(!r.ok){const e=new Error('GitHub 请求失败（'+r.status+'）；检查令牌权限或并发修改。');e.status=r.status===404?404:502;throw e}
 try{return await r.json()}catch{failure('GitHub 响应不是有效 JSON。',502)}
}
async function read(env,path,ref='main'){
 const x=await github(env,'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+encodeURIComponent(ref));
 if(x.encoding!=='base64'||typeof x.content!=='string')failure('不能读取仓库文件。',502);
 try{return new TextDecoder().decode(Uint8Array.from(atob(x.content.replace(/\s/g,'')),s=>s.charCodeAt(0)))}catch{failure('GitHub 文件解码失败。',502)}
}
async function json(request,max){const len=Number(request.headers.get('Content-Length')||0);if(len>max)failure('请求数据过大。',413);if(!request.headers.get('Content-Type')?.startsWith('application/json'))failure('请求类型错误。',415);const raw=await request.text();if(raw.length>max)failure('请求数据过大。',413);try{return JSON.parse(raw)}catch{failure('请求格式错误。')}}
function imagesIn(body){return [...body.matchAll(/^!\[([^\]\n]+)\]\(([^)]+)\)\s*$/gm)].map(x=>x[2])}
function checkImage(path,data,slug){if(!C.validImage(path)||!path.startsWith('/assets/images/cms/'+slug+'/')||typeof data!=='string'||data.length>4*1024*1024||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))failure('图片格式或路径不正确。');let head;try{head=atob(data.slice(0,32))}catch{failure('图片编码不正确。')}if(path.endsWith('.webp')&&!(head.startsWith('RIFF')&&head.slice(8,12)==='WEBP')||path.endsWith('.jpg')&&!(head.charCodeAt(0)===255&&head.charCodeAt(1)===216&&head.charCodeAt(2)===255)||path.endsWith('.png')&&head.slice(1,4)!=='PNG')failure('图片内容与文件格式不一致。')}
async function publish(env,input){
 if(!input||typeof input!=='object'||!input.draft||!Array.isArray(input.images)||input.images.length>10)failure('发布参数错误。');
 for(const k of ['title','slug','category','body','description','keywords'])if(typeof input.draft[k]!=='string')failure('编辑字段不正确。');
 if(input.draft.body.length>150000||input.draft.keywords.length>240)failure('文章内容过长。');
 const ref=await github(env,'/git/ref/heads/main'),parent=ref.object.sha,commit=await github(env,'/git/commits/'+parent);
 const [cat,home,center,xml]=await Promise.all(['assets/tutorials.js','index.html','articles/index.html','sitemap.xml'].map(p=>read(env,p,parent)));
 const editing=!!input.editing,slug=input.draft.slug;
 if(!C.validSlug(slug))failure('网址短名无效。');
 let prior=null;
 if(editing){prior=JSON.parse(await read(env,'articles/'+slug+'/source.json',parent));if(JSON.stringify(prior)!==input.original)failure('文章已被修改，请重新打开。',409)}
 else {try{await read(env,'articles/'+slug+'/index.html',parent);failure('此网址已存在，不能覆盖。',409)}catch(e){if(e.status!==404)throw e}}
 const d=C.normalize({...input.draft,datePublished:prior?.datePublished});
 const previous=new Set(imagesIn(prior?.body||'')),used=new Set(imagesIn(d.body)),uploaded=new Map();
 for(const im of input.images){if(!im||typeof im.path!=='string'||!used.has(im.path)||uploaded.has(im.path))failure('存在未使用或重复图片。');checkImage(im.path,im.data,slug);uploaded.set(im.path,im.data)}
 for(const p of used){if(!C.validImage(p)||!uploaded.has(p)&&!previous.has(p))failure('正文有未上传图片。')}
 const pages=C.renderCatalog(cat,home,center,d,editing);
 const files={['articles/'+slug+'/index.html']:C.page(d),['articles/'+slug+'/source.json']:JSON.stringify(d,null,2)+'\n','assets/tutorials.js':pages.catalog,'index.html':pages.home,'articles/index.html':pages.center,'sitemap.xml':C.sitemap(xml,d)};
 const tree=Object.entries(files).map(([path,content])=>({path,content,mode:'100644',type:'blob'}));
 for(const [path,content] of uploaded){const b=await github(env,'/git/blobs','POST',{content,encoding:'base64'});tree.push({path:path.slice(1),mode:'100644',type:'blob',sha:b.sha})}
 const t=await github(env,'/git/trees','POST',{base_tree:commit.tree.sha,tree});
 const newCommit=await github(env,'/git/commits','POST',{message:'CMS: '+(editing?'更新 ':'发布 ')+d.title,tree:t.sha,parents:[parent]});
 if((await github(env,'/git/ref/heads/main')).object.sha!==parent)failure('仓库刚被更新，请重试。',409);
 await github(env,'/git/refs/heads/main','PATCH',{sha:newCommit.sha,force:false});
 return {article:d,url:ORIGIN+C.urlFor(slug),commit:newCommit.sha};
}
export async function onRequest({request,env,params}){
 try{
 const url=new URL(request.url);if(url.origin!==ORIGIN)return response({error:'仅在正式教程域名使用后台。'},404);
 const c=config(env);if(!c)return response({error:'后台登录尚未配置。'},503);
 const route=params.route,method=request.method;
 if(method!=='GET'&&method!=='POST')return response({error:'不支持该请求。'},405);
 if(method==='POST'&&request.headers.get('Origin')!==ORIGIN)return response({error:'请求来源不正确。'},403);
 if(route==='login'&&method==='POST'){
 const input=await json(request,4096);
 const p=typeof input?.password==='string'&&input.password.length<=256?input.password:'';
 const h=await hash(c.salt+':'+p);
 if(!equal(input?.username,c.username)||!equal(h,c.hash))return response({error:'账号或密码错误。'},401);
 const expiry=Date.now()+14400000,nonce=crypto.randomUUID().replace(/-/g,''),v=expiry+'.'+nonce;
 return response({authenticated:true,configured:!!env.CMS_GITHUB_TOKEN},200,cookies(v+'.'+await sign(v,c.sessionKey)));
 }
 if(route==='session'&&method==='GET')return response({authenticated:await logged(request,c),configured:!!env.CMS_GITHUB_TOKEN});
 if(route==='invite-use'&&method==='POST')return response(await redeem(env,c,await json(request,512)));
 if(!await logged(request,c))return response({error:'请重新登录。'},401);


 if(route==='invite-manage'&&method==='POST')return response(await manageInvites(env,c,await json(request,1024)));
 if(route==='accounts-list'&&method==='GET'){
  const data=await accountVault(env,c,route);
  await Promise.all(data.records.map(async r=>{
   r.invitesEnabled=!(await env.CMS_ACCOUNT_VAULT.get('invite-version:'+r.id))?.startsWith('off:');
  }));
  return response(data);
 }
 if(['accounts-save','accounts-reveal'].includes(route)&&method==='POST')return response(await accountVault(env,c,route,await json(request,8192)));
 if(route==='logout'&&method==='POST')return response({ok:true},200,cookies(''));
 if(route==='list'&&method==='GET')return response({records:C.parseCatalog(await read(env,'assets/tutorials.js'))});
 if(route==='article'&&method==='GET'){const slug=url.searchParams.get('slug');if(!C.validSlug(slug||''))failure('网址短名无效。');return response({article:JSON.parse(await read(env,'articles/'+slug+'/source.json'))})}
 if(route==='publish'&&method==='POST')return response(await publish(env,await json(request,45*1024*1024)));
 return response({error:'接口不存在。'},404);
 }catch(e){if(String(params.route).startsWith('accounts-')&&!e.status)return response({error:'私有存储请求失败，请稍后重试。'},503);return response({error:e.status?e.message:(e.message&&e.message.length<180&&!/fetch|token|bearer/i.test(e.message)?e.message:'后台请求失败，请稍后重试。')},e.status||400)}
}
