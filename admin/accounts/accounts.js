'use strict';
const $=id=>document.getElementById(id);
const regions={us:'美区',hk:'香港',jp:'日本',tw:'台湾',kr:'韩国'};
let selectedRegion='us';
let currentId=null,records=[],isLogged=false,busy=false,generation=0,publicEmail=null;
const accountChannel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('misheng-account-updated'):null;
const notifyAccountChange=()=>accountChannel?.postMessage({updated:true});
const hide=(id,value=true)=>{$(id).hidden=value};
function message(text,error=false){$('feedback').textContent=text;$('feedback').dataset.error=String(error);hide('feedback',false)}
function clearEditor(){currentId=null;$('account-form').reset();hide('editor')}
function lock(){generation++;isLogged=false;records=[];publicEmail=null;$('records').replaceChildren();$('public-state').textContent='';clearEditor();hide('manager');hide('login',false);hide('logout');$('new').disabled=true;$('refresh').disabled=true}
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
 hide('public-section',selectedRegion!=='us');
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
 const publish=button(r.email===publicEmail?'访客已可见':'设为访客可见',()=>savePublic(r.email));publish.disabled=r.email===publicEmail;if(selectedRegion==='us')actions.append(publish);
 card.append(head,secret,actions);if(r.notes)card.append(node('p',r.notes,'muted'));card.append(node('p','更新：'+new Date(r.updatedAt).toLocaleString('zh-CN'),'muted'));root.append(card);
 }
}
async function refresh(){const g=generation;const [data,pub]=await Promise.all([api('accounts-list'),api('accounts-public')]);if(!isLogged||g!==generation)return;records=data.records;showPublic(pub.publicEmail);render();if(data.publicStatusSynced===false)message('账号列表正常，公开状态同步失败，请稍后刷新。',true)}
async function unlock(){isLogged=true;hide('login');hide('manager',false);hide('logout',false);$('new').disabled=false;$('refresh').disabled=false;await refresh()}
function edit(r){if(!isLogged)return;currentId=r?.id||null;$('account-form').reset();$('edit-title').textContent=(r?'编辑':'添加')+regions[selectedRegion]+'账号';$('account-region').value=regions[selectedRegion];$('email').value=r?.email||'';$('notes').value=r?.notes||'';$('state').value=r?.status||'active';$('account-password').required=!r;$('account-password').placeholder=r?'留空保持原密码':'请输入密码';hide('editor',false);$('email').focus()}
$('login-form').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;try{const username=$('username').value,password=$('admin-password').value;$('admin-password').value='';await api('login',{username,password});await unlock();message('已登录。')}catch(e){message(e.message,true)}finally{busy=false}});
function showPublic(email){publicEmail=email||null;$('public-state').textContent=email?'当前公开账号：'+email:'当前未公开账号。';$('public-clear').disabled=!email}
async function savePublic(email){
 if(!isLogged||busy||selectedRegion!=='us')return;
 if(email&&!window.confirm('确认将此账号邮箱向所有访客公开？密码不会公开。'))return;
 busy=true;$('public-clear').disabled=true;const g=generation;
 try{const data=await api('accounts-public',{email,confirmPublic:!!email});if(!isLogged||g!==generation)return;showPublic(data.publicEmail);render();notifyAccountChange();message(data.publicEmail?'该账号已设为访客可见。':'已取消公开展示。')}
 catch(e){message(e.message,true)}finally{busy=false;$('public-clear').disabled=!publicEmail}
}
$('public-clear').onclick=()=>savePublic('');
for(const b of $('regions').querySelectorAll('[data-region]'))b.onclick=()=>{if(busy)return;selectedRegion=b.dataset.region;clearEditor();render()};
$('new').onclick=()=>edit(null);$('cancel').onclick=clearEditor;$('refresh').onclick=()=>refresh().catch(e=>message(e.message,true));
$('logout').onclick=async()=>{try{await api('logout',{});lock();notifyAccountChange();message('已退出登录。')}catch(e){lock();message(e.message,true)}};
$('account-form').addEventListener('submit',async e=>{e.preventDefault();if(busy||!isLogged)return;busy=true;$('save').disabled=true;try{const data=await api('accounts-save',{id:currentId,region:selectedRegion,email:$('email').value,password:$('account-password').value,status:$('state').value,notes:$('notes').value});$('account-password').value='';if(!isLogged)return;records=[data.record,...records.filter(r=>r.id!==data.record.id)];render();clearEditor();notifyAccountChange();message(data.publicStatusSynced===false?'账号已保存，但公开状态同步失败；请稍后刷新列表。':'已保存，公开状态将在缓存刷新后同步。',data.publicStatusSynced===false)}catch(e){message(e.message,true)}finally{busy=false;$('save').disabled=false}});
window.addEventListener('pagehide',lock);
(async()=>{try{if((await api('session')).authenticated)await unlock()}catch(e){message(e.message,true)}})();
