(function(){
'use strict';
const C=window.CMS,$=id=>document.getElementById(id),repo='/repos/liang1886xue/global-digital-tutorial',api='https://api.github.com';
let token='',records=[],editing=null,images=new Map(),busy=false,uploading=false;
const fields=['title','slug','category','body','description','keywords'];
function status(message,error=false){$('status').hidden=false;$('status').textContent=message;$('status').classList.toggle('error',error)}
function setBusy(value){busy=value;for(const id of ['connect','publish','new','listBtn','disconnect','saveDraft','importDraft','files','insertImages'])$(id).disabled=value}
async function request(path,method='GET',data){
 if(!token)throw Error('请先连接 GitHub 发布权限。');
 const r=await fetch(api+path,{method,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28',...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined,cache:'no-store',redirect:'error'});
 if(!r.ok){const e=Error('GitHub 返回 '+r.status+'。'+(r.status===401?'令牌无效或已过期。':r.status===403?'检查仓库 Contents 写入权限或请求限额。':r.status===409||r.status===422?'仓库发生并发修改或写入受限，请刷新列表后重试。':''));e.code=r.status;throw e}
 return r.json()
}
function decode(b64){const binary=atob(b64.replace(/\s/g,''));return new TextDecoder().decode(Uint8Array.from(binary,c=>c.charCodeAt(0)))}
async function read(path,ref='main'){const r=await request(repo+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+encodeURIComponent(ref));if(r.encoding!=='base64')throw Error('无法读取 '+path);return decode(r.content)}
async function loadList(){records=C.parseCatalog(await read('assets/tutorials.js'));drawList()}
function drawList(){const q=$('search').value.toLowerCase();const container=$('results');container.replaceChildren();const matches=records.filter(x=>(x.title+' '+C.CATS[x.category]).toLowerCase().includes(q));for(const x of matches){const row=document.createElement('div');row.className='list-row';const text=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('small');title.textContent=x.title;meta.textContent=(C.CATS[x.category]||'教程')+' · '+x.date+(x.cms?' · 后台文章':'');text.append(title,meta);const action=document.createElement(x.cms?'button':'a');if(x.cms){action.textContent='编辑';action.type='button';action.addEventListener('click',()=>openEdit(x))}else{action.textContent='查看原文 ↗';action.href=C.BASE+x.url;action.target='_blank';action.rel='noopener noreferrer'}row.append(text,action);container.append(row)}if(!matches.length)container.textContent='没有匹配文章。'}
$('search').addEventListener('input',drawList);
$('connect').addEventListener('click',async()=>{if(busy)return;const value=$('token').value.trim();$('token').value='';if(!value.startsWith('github_pat_')){status('请使用 GitHub 细粒度令牌（github_pat_ 开头）。',true);return}token=value;setBusy(true);try{const r=await request(repo);if(r.full_name!=='liang1886xue/global-digital-tutorial')throw Error('仓库验证失败。');await loadList();$('connectionStatus').textContent='已连接 GitHub 仓库';$('disconnect').hidden=false;$('login').hidden=true;status('连接成功。发布时 GitHub 将再次校验写入权限。')}catch(e){token='';status(e.message,true)}finally{setBusy(false)}});
$('disconnect').addEventListener('click',()=>{token='';records=[];$('login').hidden=false;$('disconnect').hidden=true;$('connectionStatus').textContent='尚未连接 GitHub';$('listing').hidden=true;status('已退出连接；当前正文仍保留在页面中。')});
function draft(){return Object.fromEntries(fields.map(id=>[id,$(id).value]))}
function ensureSlug(){if(!$('slug').value.trim())$('slug').value='tutorial-'+C.today().replace(/-/g,'')+'-'+crypto.randomUUID().slice(0,8);if(!C.validSlug($('slug').value.trim()))throw Error('请填写有效的网址短名。');return $('slug').value.trim()}
function seo(){const d=draft();$('seoTitle').textContent=(d.title||'文章标题')+'｜米盛教程';$('seoUrl').textContent=C.BASE+'/articles/'+(d.slug||'…')+'/';$('seoDescription').textContent=d.description||C.summary(d.body)||'这里显示搜索摘要。'}
fields.forEach(id=>$(id).addEventListener('input',seo));
function clearEditor(){editing=null;for(const id of fields)$(id).value='';$('category').value='software';images.clear();$('slug').readOnly=false;$('editorTitle').textContent='新建文章';$('mode').textContent='草稿';$('publish').textContent='发布文章';$('listing').hidden=true;$('editor').hidden=false;$('previewPanel').hidden=true;$('imagePanel').hidden=true;$('images').replaceChildren();$('files').value='';seo()}
$('new').addEventListener('click',()=>{if(($('body').value||$('title').value)&&!confirm('新建会清空当前编辑内容，继续吗？'))return;clearEditor()});
$('listBtn').addEventListener('click',async()=>{if(!token){status('请先连接 GitHub。',true);return}if(busy)return;setBusy(true);try{await loadList();$('listing').hidden=false;$('listing').scrollIntoView({behavior:'smooth'})}catch(e){status(e.message,true)}finally{setBusy(false)}});
async function openEdit(x){if(busy)return;if(($('body').value||$('title').value)&&!confirm('打开其他文章会清空当前编辑内容，继续吗？'))return;setBusy(true);try{const slug=x.url.split('/')[2],source=JSON.parse(await read('articles/'+slug+'/source.json'));if(source.slug!==slug||typeof source.body!=='string')throw Error('文章源文件格式错误。');clearEditor();editing={slug,datePublished:source.datePublished,body:source.body,source:JSON.stringify(source)};for(const id of fields)$(id).value=id==='keywords'?(source.keywords||[]).join('，'):source[id]||'';$('slug').readOnly=true;$('mode').textContent='编辑已发布文章';$('editorTitle').textContent='编辑文章';$('publish').textContent='更新文章';seo();$('editor').scrollIntoView({behavior:'smooth'})}catch(e){status(e.message,true)}finally{setBusy(false)}}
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
$('files').addEventListener('change',async()=>{if(busy||uploading)return;uploading=true;$('publish').disabled=true;try{const slug=ensureSlug(),files=[...$('files').files];if(images.size+files.length>10)throw Error('每次最多添加 10 张图片。');for(const file of files)await processFile(file,slug);$('slug').readOnly=true;drawImages();seo();status('图片已压缩。填写说明后点击“插入已选图片”。')}catch(e){drawImages();status(e.message,true)}finally{uploading=false;$('publish').disabled=false;$('files').value=''}});
$('insertImages').addEventListener('click',()=>{const pending=[...images].filter(([,x])=>!x.inserted);if(pending.some(([,x])=>!x.alt.trim()||/[\[\]\n]/.test(x.alt))){status('每张图片都需要清晰说明，不能包含方括号。',true);return}for(const [path,im] of pending){insert('\n\n!['+im.alt.trim()+']('+path+')\n\n');im.inserted=true}drawImages();if(pending.length)status('已插入正文，发布时将一起上传图片。')});
function usedImages(body){return [...body.matchAll(/^!\[([^\]\n]+)\]\(([^)]+)\)\s*$/gm)].map(x=>x[2])}
$('previewBtn').addEventListener('click',()=>{const d=draft(),map=Object.fromEntries([...images].map(([p,i])=>[p,i.data]));$('preview').innerHTML='<h2>'+C.esc(d.title||'文章标题')+'</h2><p>'+C.esc(d.description||C.summary(d.body))+'</p><div class="ad-preview">米盛商城 | 海外App应用账号 · 广告</div>'+C.renderBody(d.body,map);$('previewPanel').hidden=false;$('previewPanel').scrollIntoView({behavior:'smooth'})});
$('closePreview').addEventListener('click',()=>{$('previewPanel').hidden=true});
$('saveDraft').addEventListener('click',()=>{if(images.size){status('草稿导出仅保存文字；请保留原始截图，导入时重新上传图片。')}const d=draft();d.body=d.body.replace(/^!\[[^\]\n]+\]\(\/assets\/images\/cms\/[^)]+\)\s*$/gm,(m)=>usedImages(m).some(p=>images.has(p))?'':m);const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='misheng-article-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$('importDraft').addEventListener('change',async()=>{const f=$('importDraft').files[0];if(!f)return;try{if(f.size>1024*1024)throw Error('草稿文件过大。');const d=JSON.parse(await f.text());if(!fields.every(id=>typeof d[id]==='string'))throw Error('草稿格式不正确。');if(($('body').value||$('title').value)&&!confirm('导入会替换当前草稿，继续吗？'))return;clearEditor();fields.forEach(id=>$(id).value=d[id]);seo();status('草稿已导入，请检查图片并重新上传未发布的截图。')}catch(e){status(e.message,true)}finally{$('importDraft').value=''}});
$('articleForm').addEventListener('submit',async ev=>{
 ev.preventDefault();if(busy||uploading)return;if(!token){status('请先连接 GitHub，内容不会丢失。',true);return}
 let d;
 try{ensureSlug();d=C.normalize({...draft(),datePublished:editing?.datePublished});if([...images.values()].some(x=>!x.inserted))throw Error('还有图片未插入正文，请插入后再发布。');const prior=new Set(usedImages(editing?.body||''));for(const p of usedImages(d.body)){if(!C.validImage(p)||(!images.has(p)&&!prior.has(p)))throw Error('有尚未上传的图片，请重新选择并插入。')}if(!confirm((editing?'更新':'正式发布')+'文章：'+d.title+'？\n文章和图片将公开，并自动部署到米盛教程。'))return}catch(e){status(e.message,true);return}
 setBusy(true);
 try{
 status('核对最新仓库和网址…');const ref=await request(repo+'/git/ref/heads/main'),parent=ref.object.sha,commit=await request(repo+'/git/commits/'+parent);
 const [catalog,home,center,sitemap]=await Promise.all(['assets/tutorials.js','index.html','articles/index.html','sitemap.xml'].map(p=>read(p,parent)));
 if(!editing){try{await read('articles/'+d.slug+'/index.html',parent);throw Error('此网址已有页面，不能覆盖。')}catch(e){if(e.code!==404)throw e}}else{const current=JSON.parse(await read('articles/'+d.slug+'/source.json',parent));if(JSON.stringify(current)!==editing.source)throw Error('文章已被其他人修改，请重新打开后编辑。')}
 const pages=C.renderCatalog(catalog,home,center,d,!!editing),tree=[];
 const path='articles/'+d.slug+'/';
 const changed={[path+'index.html']:C.page(d),[path+'source.json']:JSON.stringify(d,null,2)+'\n','assets/tutorials.js':pages.catalog,'index.html':pages.home,'articles/index.html':pages.center,'sitemap.xml':C.sitemap(sitemap,d)};
 for(const [p,content] of Object.entries(changed))tree.push({path:p,mode:'100644',type:'blob',content});
 const files=[...new Set(usedImages(d.body))].filter(p=>images.has(p));for(let i=0;i<files.length;i++){const p=files[i];status('上传图片 '+(i+1)+' / '+files.length+'…');const blob=await request(repo+'/git/blobs','POST',{content:images.get(p).data.split(',')[1],encoding:'base64'});tree.push({path:p.slice(1),mode:'100644',type:'blob',sha:blob.sha})}
 status('生成文章、SEO、目录和网站地图…');const t=await request(repo+'/git/trees','POST',{base_tree:commit.tree.sha,tree});const c=await request(repo+'/git/commits','POST',{message:'CMS: '+(editing?'更新 ':'发布 ')+d.title,tree:t.sha,parents:[parent]});
 const check=await request(repo+'/git/ref/heads/main');if(check.object.sha!==parent)throw Error('其他人刚更新仓库，未覆盖现有内容，请直接重试。');
 await request(repo+'/git/refs/heads/main','PATCH',{sha:c.sha,force:false});
 editing={slug:d.slug,datePublished:d.datePublished,body:d.body,source:JSON.stringify(d)};images.clear();drawImages();$('slug').readOnly=true;$('mode').textContent='已提交';$('editorTitle').textContent='编辑文章';$('publish').textContent='更新文章';
 status('发布提交成功！Cloudflare 正在部署，通常需要几分钟。\n'+C.BASE+C.urlFor(d.slug)+'\n网站地图已同步；现有 IndexNow 工作流会在校验部署后通知必应等搜索引擎。百度、Google 收录仍需跟进。');
 try{await loadList()}catch{}
 }catch(e){status('发布未确认成功：'+e.message+'\n正文和图片仍在当前页面，请检查仓库后重试。',true)}finally{setBusy(false)}
});
seo();
})();
