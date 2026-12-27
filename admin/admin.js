(function(){
'use strict';
const C=window.CMS,$=id=>document.getElementById(id),api='/admin-api/';
let logged=false,configured=false,records=[],editing=null,images=new Map(),busy=false,uploading=false,applePreviewGeneration=0,applePreviewMode="manager";
const fields=['title','slug','category','body','description','keywords'];
function status(message,error=false){$('status').hidden=false;$('status').textContent=message;$('status').classList.toggle('error',error)}
const protectedSlugs=new Set([]);
const protectionNote=document.createElement('p');
protectionNote.hidden=true;
protectionNote.setAttribute('role','status');
protectionNote.textContent='此网址已受保护，后台发布会覆盖定制内容。可继续编辑、预览和导出草稿。请通过仓库更新原文。';
$('articleForm').before(protectionNote);
function isProtected(){
  return protectedSlugs.has(editing?.slug)||protectedSlugs.has($('slug').value.trim());
}
function syncPublish(){
  const locked=isProtected();
  protectionNote.hidden=!locked;
  $('publish').disabled=busy||uploading||locked;
}
function setBusy(value){busy=value;for(const id of ['connect','new','listBtn','disconnect','saveDraft','importDraft','files','insertImages'])$(id).disabled=value;syncPublish()}
async function request(path,method='GET',data){
 const r=await fetch(api+path,{method,headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined,cache:'no-store',credentials:'same-origin',redirect:'error'});
 let result;try{result=await r.json()}catch{throw Error('后台接口尚未部署或不可用。')}
 if(!r.ok){const e=Error(result.error||'操作失败。');e.code=r.status;throw e}
 return result;
}
async function loadList(){records=(await request('list')).records;drawList()}
function updateSession(s){logged=s.authenticated;configured=s.configured;$('login').hidden=logged;$('disconnect').hidden=!logged;$('editor').hidden=!logged;$('connectionStatus').textContent=logged?'已登录管理后台':'尚未登录';$('new').disabled=!logged;$('listBtn').disabled=!logged;if(logged&&!configured)status('登录已启用，GitHub 发布密钥尚未配置。',true)}
async function restore(){try{updateSession(await request('session'));if(logged&&configured)await loadList()}catch(e){status(e.message,true)}}
function drawList(){const q=$('search').value.toLowerCase();const container=$('results');container.replaceChildren();const matches=records.filter(x=>(x.title+' '+C.CATS[x.category]).toLowerCase().includes(q));for(const x of matches){const row=document.createElement('div');row.className='list-row';const text=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('small');title.textContent=x.title;meta.textContent=(C.CATS[x.category]||'教程')+' · '+x.date+(x.cms?' · 后台文章':'');text.append(title,meta);const action=document.createElement(x.cms?'button':'a');if(x.cms){action.textContent='编辑';action.type='button';action.addEventListener('click',()=>openEdit(x))}else{action.textContent='查看原文 ↗';action.href=C.BASE+x.url;action.target='_blank';action.rel='noopener noreferrer'}row.append(text,action);container.append(row)}if(!matches.length)container.textContent='没有匹配文章。'}
$('search').addEventListener('input',drawList);
$('loginForm').addEventListener('submit',async ev=>{ev.preventDefault();if(busy)return;setBusy(true);try{const result=await request('login','POST',{username:$('username').value.trim(),password:$('password').value});$('password').value='';updateSession(result);if(configured){await loadList();status('登录成功，可以直接发布或编辑文章。')}}catch(e){$('password').value='';status(e.message,true)}finally{setBusy(false);$('new').disabled=!logged;$('listBtn').disabled=!logged}});
$('disconnect').addEventListener('click',async()=>{closePreview();try{await request('logout','POST');updateSession({authenticated:false,configured});clearDraftDownload();records=[];$('listing').hidden=true;closePreview();status('已退出登录。')}catch(e){status(e.message,true)}});
function draft(){return Object.fromEntries(fields.map(id=>[id,$(id).value]))}
function ensureSlug(){if(!$('slug').value.trim())$('slug').value='tutorial-'+C.today().replace(/-/g,'')+'-'+crypto.randomUUID().slice(0,8);if(!C.validSlug($('slug').value.trim()))throw Error('请填写有效的网址短名。');return $('slug').value.trim()}
function seo(){syncPublish();const d=draft();$('seoTitle').textContent=(d.title||'文章标题')+'｜米盛教程';$('seoUrl').textContent=C.BASE+'/articles/'+(d.slug||'…')+'/';$('seoDescription').textContent=d.description||C.summary(d.body)||'这里显示搜索摘要。'}
fields.forEach(id=>$(id).addEventListener('input',seo));
function clearEditor(){clearDraftDownload();editing=null;for(const id of fields)$(id).value='';$('category').value='software';images.clear();$('slug').readOnly=false;$('editorTitle').textContent='新建文章';$('mode').textContent='草稿';$('publish').textContent='发布文章';$('listing').hidden=true;$('editor').hidden=false;closePreview();$('imagePanel').hidden=true;$('images').replaceChildren();$('files').value='';seo()}
$('new').addEventListener('click',()=>{if(($('body').value||$('title').value)&&!confirm('新建会清空当前编辑内容，继续吗？'))return;clearEditor()});
$('listBtn').addEventListener('click',async()=>{if(!logged){status('请先登录。',true);return}if(busy)return;setBusy(true);try{await loadList();$('listing').hidden=false;$('listing').scrollIntoView({behavior:'smooth'})}catch(e){status(e.message,true)}finally{setBusy(false)}});
async function openEdit(x){if(busy)return;if(($('body').value||$('title').value)&&!confirm('打开其他文章会清空当前编辑内容，继续吗？'))return;setBusy(true);try{const slug=x.url.split('/')[2],source=(await request('article?slug='+encodeURIComponent(slug))).article;if(source.slug!==slug||typeof source.body!=='string')throw Error('文章源文件格式错误。');clearEditor();editing={slug,datePublished:source.datePublished,body:source.body,source:JSON.stringify(source)};for(const id of fields)$(id).value=id==='keywords'?(source.keywords||[]).join('，'):source[id]||'';$('slug').readOnly=true;$('mode').textContent='编辑已发布文章';$('editorTitle').textContent='编辑文章';$('publish').textContent='更新文章';seo();$('editor').scrollIntoView({behavior:'smooth'})}catch(e){status(e.message,true)}finally{setBusy(false)}}
function insert(s){const x=$('body'),a=x.selectionStart,b=x.selectionEnd;x.setRangeText(s,a,b,'end');x.focus();seo()}
document.querySelectorAll('[data-insert]').forEach(b=>b.addEventListener('click',()=>insert('\n'+b.dataset.insert)));
$('linkBtn').addEventListener('click',()=>{const label=prompt('链接文字');if(!label)return;const url=prompt('完整 HTTPS 官方链接');try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||/[\s)]/.test(url)||['misheng88.cn','www.misheng88.cn'].includes(u.hostname))throw Error();insert('['+label.replace(/[\[\]]/g,'')+']('+u.href+')')}catch{status('请填写外部有效 HTTPS 链接。',true)}});
$('imageBtn').addEventListener('click',()=>{$('imagePanel').hidden=!$('imagePanel').hidden});
async function processFile(file,slug){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('每张图片必须是 JPG、PNG 或 WebP，且不超过 20MB。');
 const bitmap=await createImageBitmap(file);let scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 let data=canvas.toDataURL('image/webp',.85);if(!data.startsWith('data:image/webp;'))data=canvas.toDataURL('image/jpeg',.85);
 if(data.length>4*1024*1024)throw Error('压缩后图片仍过大，请使用较小截图。');
 const ext=data.startsWith('data:image/webp;')?'webp':'jpg',path='/assets/images/cms/'+slug+'/'+crypto.randomUUID().replace(/-/g,'')+'.'+ext;
 images.set(path,{data,alt:'',inserted:false});
}
function drawImages(){const box=$('images');box.replaceChildren();for(const [path,im] of images){const row=document.createElement('div');row.className='image-row';const img=document.createElement('img');img.src=im.data;img.alt='待上传图片预览';const label=document.createElement('label');label.textContent=im.inserted?'已插入图片说明':'图片说明（必填）';const input=document.createElement('input');input.value=im.alt;input.placeholder='例如：设置页面中的 Apple 账户入口';input.disabled=im.inserted;input.addEventListener('input',()=>im.alt=input.value);label.append(input);row.append(img,label);box.append(row)}}
$('files').addEventListener('change',async()=>{if(busy||uploading)return;uploading=true;syncPublish();try{const slug=ensureSlug(),files=[...$('files').files];if(images.size+files.length>10)throw Error('每次最多添加 10 张图片。');for(const file of files)await processFile(file,slug);$('slug').readOnly=true;drawImages();seo();status('图片已压缩。填写说明后点击“插入已选图片”。')}catch(e){drawImages();status(e.message,true)}finally{uploading=false;syncPublish();$('files').value=''}});
$('insertImages').addEventListener('click',()=>{const pending=[...images].filter(([,x])=>!x.inserted);if(pending.some(([,x])=>!x.alt.trim()||/[\[\]\n]/.test(x.alt))){status('每张图片都需要清晰说明，不能包含方括号。',true);return}for(const [path,im] of pending){insert('\n\n!['+im.alt.trim()+']('+path+')\n\n');im.inserted=true}drawImages();if(pending.length)status('已插入正文，发布时将一起上传图片。')});
$('appleCardBtn').addEventListener('click',()=>{if($('body').value.split(/\r?\n/).some(C.isAppleCardLine)){status('正文已有 Apple ID 卡片。');return}insert('\n\n[apple-id-card]\n\n');status('已插入 Apple ID 卡片，点击预览检查。')});
$('copyAppleCard').addEventListener('click',async()=>{try{await navigator.clipboard.writeText('[apple-id-card]');status('已复制简码，请粘贴至正文独立一行。')}catch{status('请手动复制：[apple-id-card]')}});
function clearApplePrivatePreview(){
 applePreviewGeneration++;
 const preview=$('preview');
 for(const card of preview.querySelectorAll('[data-apple-id-card]')){const template=document.createElement('template');template.innerHTML=C.renderBody('[apple-id-card]');card.replaceWith(template.content.firstElementChild)}
 $('appleAdminSummary').textContent='';
}
let previewZoom=null;
function closeZoom(){previewZoom?.close()}
function enableZoom(){
 for(const img of $('preview').querySelectorAll('figure.tutorial-figure > img')){
  const button=document.createElement('button');
  button.type='button';
  button.className='preview-zoom';
  button.setAttribute('aria-label','放大查看：'+(img.alt||'教程配图'));
  img.replaceWith(button);
  button.append(img);
  button.addEventListener('click',()=>{
   if(previewZoom?.open)return;
   const box=document.createElement('dialog');
   box.className='preview-viewer';
   box.setAttribute('aria-label',button.getAttribute('aria-label'));
   const exit=document.createElement('button');
   exit.type='button';
   exit.textContent='关闭 ✕';
   exit.addEventListener('click',()=>box.close());
   const pane=document.createElement('div');
   const large=document.createElement('img');
   large.alt=img.alt;
   large.src=img.currentSrc||img.src;
   pane.append(large);
   box.append(exit,pane);
   box.addEventListener('click',e=>{if(e.target===box)box.close()});
   box.addEventListener('close',()=>{
    box.remove();
    if(previewZoom===box)previewZoom=null;
   },{once:true});
   document.body.append(box);
   previewZoom=box;
   box.showModal();
  });
 }
}
window.addEventListener('pagehide',closeZoom);
function closePreview(){closeZoom();clearApplePrivatePreview();$('previewPanel').hidden=true;$('preview').replaceChildren();$('appleAdminPanel').hidden=true}
async function refreshAppleAdmin(){
 clearApplePrivatePreview();
 const token=applePreviewGeneration,panel=$('appleAdminPanel'),summary=$('appleAdminSummary');
 const visible=logged&&!$('previewPanel').hidden&&!!$('preview').querySelector('[data-apple-id-card]')&&applePreviewMode==='manager'&&!document.hidden;
 panel.hidden=!visible;if(!visible){if(logged&&!$('previewPanel').hidden&&applePreviewMode==='visitor')window.MishengPublicStatus?.refresh();return;}
 summary.textContent='读取账号状态中…';
 const live=()=>token===applePreviewGeneration&&logged&&!$('previewPanel').hidden&&applePreviewMode==='manager'&&!document.hidden;
 try{
  const result=await request('accounts-list');if(!live())return;
  const list=Array.isArray(result.records)?result.records:[],active=list.filter(x=>x.status==='active').length;
  summary.textContent='已保存 '+list.length+' 个账号，其中 '+active+' 个正常、'+(list.length-active)+' 个暂停。';
  window.MishengPrivateCard.mount($('preview'),list,request,live);
 }catch(e){if(live())summary.textContent='无法读取账号状态，请检查后台登录状态。'}
}
$('refreshAppleAdmin').addEventListener('click',refreshAppleAdmin);
$('appleVisitorPreview').addEventListener('click',()=>{applePreviewMode='visitor';refreshAppleAdmin()});
$('appleManagerPreview').addEventListener('click',()=>{applePreviewMode='manager';refreshAppleAdmin()});
window.addEventListener('focus',()=>{if(logged&&!$('previewPanel').hidden&&applePreviewMode==='manager')refreshAppleAdmin()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearApplePrivatePreview();$('appleAdminPanel').hidden=true}else if(logged&&!$('previewPanel').hidden&&applePreviewMode==='manager')refreshAppleAdmin()});
window.addEventListener('pagehide',clearApplePrivatePreview);
if(typeof BroadcastChannel!=='undefined'){const ch=new BroadcastChannel('misheng-account-updated');ch.onmessage=()=>{if(logged&&!$('previewPanel').hidden&&applePreviewMode==='manager')refreshAppleAdmin()}}
function usedImages(body){return [...body.matchAll(/^!\[([^\]\n]+)\]\(([^)]+)\)\s*$/gm)].map(x=>x[2])}
$('previewBtn').addEventListener('click',()=>{closeZoom();const d=draft(),map=Object.fromEntries([...images].map(([p,i])=>[p,i.data]));$('preview').innerHTML='<h2>'+C.esc(d.title||'文章标题')+'</h2><p>'+C.esc(C.pageIntro(d)||C.summary(d.body))+'</p>'+C.renderPreviewBody(d,map);enableZoom();$('previewPanel').hidden=false;refreshAppleAdmin();$('previewPanel').scrollIntoView({behavior:'smooth'})});
$('closePreview').addEventListener('click',closePreview);
let draftDownload=null;
function clearDraftDownload(){
  if(!draftDownload)return;
  const {link,url,timer,message}=draftDownload;
  draftDownload=null;
  clearTimeout(timer);
  link.remove();
  URL.revokeObjectURL(url);
  if($('status').textContent===message)$('status').hidden=true;
}
$('saveDraft').addEventListener('click',()=>{
  clearDraftDownload();
  try{
    const d=draft();
    d.body=d.body.replace(/^!\[[^\]\n]+\]\(\/assets\/images\/cms\/[^)]+\)\s*$/gm,m=>usedImages(m).some(p=>images.has(p))?'':m);
    const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json;charset=utf-8'});
    const link=document.createElement('a');
    link.id='draftDownload';
    link.className='button';
    link.download='misheng-article-draft.json';
    link.textContent='手动下载草稿 JSON';
    const url=URL.createObjectURL(blob);
    draftDownload={link,url};
    link.href=url;
    $('saveDraft').after(link);
    draftDownload.timer=setTimeout(clearDraftDownload,60000);
  }catch(e){
    clearDraftDownload();
    status('草稿导出未完成，编辑内容仍保留。请尝试使用 Chrome 或 Safari 打开后台。',true);
    return;
  }
  let message='已发起草稿下载。请检查浏览器下载记录，若未下载，请在 60 秒内点击“手动下载草稿 JSON”。';
  let failed=false;
  try{draftDownload.link.click()}catch(e){
    failed=true;
    message='自动下载未能启动，请在 60 秒内点击“手动下载草稿 JSON”。';
  }
  if(images.size)message+=' 草稿仅保存文字，请保留原始截图。';
  draftDownload.message=message;
  status(message,failed);
});
$('importDraft').addEventListener('change',async()=>{const f=$('importDraft').files[0];if(!f)return;try{if(f.size>1024*1024)throw Error('草稿文件过大。');const d=JSON.parse(await f.text());if(!fields.every(id=>typeof d[id]==='string'))throw Error('草稿格式不正确。');if(($('body').value||$('title').value)&&!confirm('导入会替换当前草稿，继续吗？'))return;clearEditor();fields.forEach(id=>$(id).value=d[id]);seo();status('草稿已导入，请检查图片并重新上传未发布的截图。')}catch(e){status(e.message,true)}finally{$('importDraft').value=''}});
$('articleForm').addEventListener('submit',async ev=>{
 ev.preventDefault();if(busy||uploading)return;if(!logged||!configured){status('请先登录并确认发布密钥已配置，内容不会丢失。',true);return}
 if(isProtected()){syncPublish();status(protectionNote.textContent,true);return}
 let d;
 try{ensureSlug();d=C.normalize({...draft(),datePublished:editing?.datePublished});if([...images.values()].some(x=>!x.inserted))throw Error('还有图片未插入正文，请插入后再发布。');const prior=new Set(usedImages(editing?.body||''));for(const p of usedImages(d.body)){if(!C.validImage(p)||(!images.has(p)&&!prior.has(p)))throw Error('有尚未上传的图片，请重新选择并插入。')}if(!confirm((editing?'更新':'正式发布')+'文章：'+d.title+'？\n文章和图片将公开，并自动部署到米盛教程。'))return}catch(e){status(e.message,true);return}
 setBusy(true);
 try{
 status('正在上传图片、生成文章并提交部署，请稍候…');
 const files=[...new Set(usedImages(d.body))].filter(p=>images.has(p));
 const result=await request('publish','POST',{draft:draft(),editing:!!editing,original:editing?.source,images:files.map(p=>({path:p,data:images.get(p).data.split(',')[1]}))});
 d=result.article;
 editing={slug:d.slug,datePublished:d.datePublished,body:d.body,source:JSON.stringify(d)};images.clear();drawImages();$('slug').readOnly=true;$('mode').textContent='已提交';$('editorTitle').textContent='编辑文章';$('publish').textContent='更新文章';
 status('发布提交成功！Cloudflare 正在部署，通常需要几分钟。\n'+C.BASE+C.urlFor(d.slug)+'\n网站地图已同步；现有 IndexNow 工作流会在校验部署后通知必应等搜索引擎。百度、Google 收录仍需跟进。');
 try{await loadList()}catch{}
 }catch(e){status('发布未确认成功：'+e.message+'\n正文和图片仍在当前页面，请检查仓库后重试。',true)}finally{setBusy(false)}
});
seo();restore();
})();
