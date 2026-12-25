'use strict';
const $=id=>document.getElementById(id);
const regions={us:'美区',hk:'香港',jp:'日本',tw:'台湾',kr:'韩国'};
let selectedRegion='us';
let currentId=null,records=[],isLogged=false,busy=false,generation=0;
const accountChannel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('misheng-account-updated'):null;
const notifyAccountChange=()=>accountChannel?.postMessage({updated:true});
const hide=(id,value=true)=>{$(id).hidden=value};
function message(text,error=false){$('feedback').textContent=text;$('feedback').dataset.error=String(error);hide('feedback',false)}
function clearEditor(){currentId=null;$('account-form').reset();hide('editor')}
function lock(){document.getElementById('invite-dialog')?.close();generation++;isLogged=false;records=[];$('records').replaceChildren();clearEditor();hide('manager');hide('login',false);hide('logout');$('new').disabled=true;$('refresh').disabled=true}
async function api(route,body){
 const r=await fetch('/admin-api/'+route,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 let data;try{data=await r.json()}catch{throw Error('服务器返回异常，请刷新重试。')}
 if(!r.ok){if(r.status===401)lock();throw Error(data.error||'请求失败。')}
 return data;
}
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);return b}
function node(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
async function copy(t){try{await navigator.clipboard.writeText(t);message('已复制。')}catch{message('复制失败，可手动选择复制。',true)}}
function render(){
 const filtered=records.filter(r=>(r.region||'us')===selectedRegion);
 $('region-title').textContent=regions[selectedRegion]+' Apple ID';
 $('new').textContent='＋ 添加'+regions[selectedRegion]+'账号';
 for(const b of $('regions').querySelectorAll('[data-region]'))b.setAttribute('aria-pressed',String(b.dataset.region===selectedRegion));
 $('count').textContent=filtered.length+' 个账号';const root=$('records');root.replaceChildren();
 if(!filtered.length){root.append(node('p','暂无账号，点击“添加账号”开始。','muted'));return}
 for(const r of filtered){
 const card=node('div','','account-row'),head=node('div','','account-head'),actions=node('div','','account-actions'),secret=node('div','••••••••','account-secret');
 head.append(node('strong',r.email),node('span',r.status==='active'?'正常':'暂停','pill'));
 let timer;
 const hideSecret=()=>{clearTimeout(timer);secret.textContent='••••••••';reveal.textContent='查看密码'};
 const reveal=button('查看密码',async()=>{if(reveal.textContent==='隐藏密码'){hideSecret();return}reveal.disabled=true;const g=generation;try{const x=await api('accounts-reveal',{id:r.id});if(!isLogged||g!==generation||!card.isConnected)return;secret.textContent=x.record.password;reveal.textContent='隐藏密码';timer=setTimeout(hideSecret,20000)}catch(e){message(e.message,true)}finally{reveal.disabled=false}});
 actions.append(button('复制邮箱',()=>copy(r.email)),reveal,button('复制密码',async()=>{const g=generation;try{const x=await api('accounts-reveal',{id:r.id});if(isLogged&&generation===g&&card.isConnected)await copy(x.record.password)}catch(e){message(e.message,true)}}),button('编辑',()=>edit(r)));
 head.append(node('span',r.shared&&r.status==='active'?'访客可见':'仅后台可见','pill'));
 if(r.shared&&r.status==='active'){
  const enabled=r.invitesEnabled!==false;
  const toggle=button('授权访客查看密码：'+(enabled?'已开启':'已关闭'),async()=>{
   if(busy||!isLogged)return;
   if(enabled&&!confirm('关闭后，此账号的所有旧授权链接将失效。已经复制的密码不受影响。确定关闭？'))return;
   const g=generation;
   busy=true;toggle.disabled=true;
   try{
    const result=await api('invite-manage',{action:'switch',region:r.region||'us',id:r.id,enabled:!enabled});
    if(g!==generation||!isLogged)return;
    r.invitesEnabled=result.enabled;render();
    message(result.enabled?'已开启。请生成新链接，只有持链接的访客能查看密码。':'已关闭并撤销旧链接。各地同步可能需要约一分钟。');
   }catch(e){message(e.message,true)}finally{busy=false;toggle.disabled=false}
  });
  toggle.setAttribute('role','switch');toggle.setAttribute('aria-checked',String(enabled));
  toggle.setAttribute('aria-label','授权访客查看密码');
  toggle.style.backgroundColor=enabled?'#e5f6eb':'#f0f3f7';
  toggle.style.color=enabled?'#13633a':'#39485b';
  actions.append(toggle);
  if(enabled)actions.append(button('生成授权链接',()=>inviteDialog(r)));
 }
 actions.append(button('撤销授权链接',async()=>{
  if(!confirm('撤销此账号所有临时链接？已复制的密码不会失效。'))return;
  try{await api('invite-manage',{action:'revoke',id:r.id,region:r.region||'us'});message('已提交撤销。各地同步可能需要约一分钟。')}catch(e){message(e.message,true)}
 }));
 card.append(head,secret,actions);if(r.notes)card.append(node('p',r.notes,'muted'));card.append(node('p','更新：'+new Date(r.updatedAt).toLocaleString('zh-CN'),'muted'));root.append(card);
 }
}
async function refresh(){const g=generation;const data=await api('accounts-list');if(!isLogged||g!==generation)return;records=data.records;render();if(data.publicStatusSynced===false)message('账号列表正常，公开状态同步失败，请稍后刷新。',true)}
async function unlock(){isLogged=true;hide('login');hide('manager',false);hide('logout',false);$('new').disabled=false;$('refresh').disabled=false;await refresh()}
function edit(r){if(!isLogged)return;currentId=r?.id||null;$('account-form').reset();$('edit-title').textContent=(r?'编辑':'添加')+regions[selectedRegion]+'账号';$('account-region').value=regions[selectedRegion];$('shared').value=!r||r.shared?'yes':'no';$('email').value=r?.email||'';$('notes').value=r?.notes||'';$('state').value=r?.status||'active';$('account-password').required=!r;$('account-password').placeholder=r?'留空保持原密码':'请输入密码';hide('editor',false);$('email').focus()}
$('login-form').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;try{const username=$('username').value,password=$('admin-password').value;$('admin-password').value='';await api('login',{username,password});await unlock();message('已登录。')}catch(e){message(e.message,true)}finally{busy=false}});
for(const b of $('regions').querySelectorAll('[data-region]'))b.onclick=()=>{if(busy)return;selectedRegion=b.dataset.region;clearEditor();render()};
$('new').onclick=()=>edit(null);$('cancel').onclick=clearEditor;$('refresh').onclick=()=>refresh().catch(e=>message(e.message,true));
$('logout').onclick=async()=>{try{await api('logout',{});lock();notifyAccountChange();message('已退出登录。')}catch(e){lock();message(e.message,true)}};
$('account-form').addEventListener('submit',async e=>{e.preventDefault();if(busy||!isLogged)return;busy=true;$('save').disabled=true;try{const data=await api('accounts-save',{id:currentId,shared:$('shared').value==='yes',region:selectedRegion,email:$('email').value,password:$('account-password').value,status:$('state').value,notes:$('notes').value});$('account-password').value='';if(!isLogged)return;data.record.invitesEnabled=records.find(r=>r.id===data.record.id)?.invitesEnabled??true;records=[data.record,...records.filter(r=>r.id!==data.record.id)];render();clearEditor();notifyAccountChange();message(data.publicStatusSynced===false?'账号已保存，但公开状态同步失败；请稍后刷新列表。':'已保存，公开状态将在缓存刷新后同步。',data.publicStatusSynced===false)}catch(e){message(e.message,true)}finally{busy=false;$('save').disabled=false}});
window.addEventListener('pagehide',lock);
(async()=>{try{if((await api('session')).authenticated)await unlock()}catch(e){message(e.message,true)}})();

function inviteDialog(r){
 const region=r.region||'us';
 const slug=region==='us'?'tutorial-20261224-49c0fe32':'apple-id-'+region+'-app-store-login';
 const dlg=node('dialog'),form=node('form'),out=node('textarea'),note=node('p','','muted');
 dlg.id='invite-dialog';
 dlg.style.cssText='width:min(92vw,510px);border:1px solid #d5dfef;border-radius:16px;padding:24px;color:#16243a';
 const count=node('input'),minutes=node('select');
 count.type='number';count.min='1';count.max='20';count.required=true;count.value='1';
 for(const m of [10,30,60])minutes.add(new Option(m+' 分钟',m));
 function field(title,control){const label=node('label',title);label.append(control);return label}
 const create=node('button','生成链接','primary'),close=button('关闭',()=>dlg.close()),copyAll=button('复制全部链接',()=>copy(out.value));
 out.readOnly=true;out.rows=5;out.hidden=copyAll.hidden=true;out.setAttribute('aria-label','临时链接，每行一条');
 form.append(field('数量（1–20）',count),field('从生成时开始计时',minutes),create);
 dlg.append(node('h2',regions[region]+' · 临时授权'),node('p',r.email),node('p','持有链接的人在有效期内可多次查看和复制该账号密码。仅私下交给获授权的人。链接过期不会更改 Apple 密码。'),form,note,out,copyAll,close);
 dlg.onclose=()=>{out.value='';dlg.remove()};
 form.onsubmit=async e=>{
  e.preventDefault();if(create.disabled)return;
  create.disabled=true;
  try{
   const data=await api('invite-manage',{action:'issue',confirm:true,region,id:r.id,count:Number(count.value),minutes:Number(minutes.value)});
   if(!dlg.open||!isLogged)return;
   form.hidden=true;
   out.value=data.codes.map(code=>location.origin+'/articles/'+slug+'/#invite='+code).join('\n');
   note.textContent='有效至 '+new Date(data.expires).toLocaleString('zh-CN')+'。每行一条，关闭后无法再次查看。';
   out.hidden=copyAll.hidden=false;
  }catch(err){note.textContent=err.message;create.disabled=false}
 };
 document.body.append(dlg);dlg.showModal();
}
