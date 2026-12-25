'use strict';
const $=id=>document.getElementById(id);
let currentId=null,records=[],isLogged=false,busy=false,generation=0;
const accountChannel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('misheng-account-updated'):null;
const notifyAccountChange=()=>accountChannel?.postMessage({updated:true});
const hide=(id,value=true)=>{$(id).hidden=value};
function message(text,error=false){$('feedback').textContent=text;$('feedback').dataset.error=String(error);hide('feedback',false)}
function clearEditor(){currentId=null;$('account-form').reset();hide('editor')}
function lock(){generation++;isLogged=false;records=[];$('records').replaceChildren();$('public-form').reset();$('public-state').textContent='';clearEditor();hide('manager');hide('login',false);hide('logout');$('new').disabled=true;$('refresh').disabled=true}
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
 $('count').textContent=records.length+' 个账号';const root=$('records');root.replaceChildren();
 if(!records.length){root.append(node('p','暂无账号，点击“添加账号”开始。','muted'));return}
 for(const r of records){
 const card=node('div','','account-row'),head=node('div','','account-head'),actions=node('div','','account-actions'),secret=node('div','••••••••','account-secret');
 head.append(node('strong',r.email),node('span',r.status==='active'?'正常':'暂停','pill'));
 let timer;
 const hideSecret=()=>{clearTimeout(timer);secret.textContent='••••••••';reveal.textContent='查看密码'};
 const reveal=button('查看密码',async()=>{if(reveal.textContent==='隐藏密码'){hideSecret();return}reveal.disabled=true;const g=generation;try{const x=await api('accounts-reveal',{id:r.id});if(!isLogged||g!==generation||!card.isConnected)return;secret.textContent=x.record.password;reveal.textContent='隐藏密码';timer=setTimeout(hideSecret,20000)}catch(e){message(e.message,true)}finally{reveal.disabled=false}});
 actions.append(button('复制邮箱',()=>copy(r.email)),reveal,button('复制密码',async()=>{const g=generation;try{const x=await api('accounts-reveal',{id:r.id});if(isLogged&&generation===g&&card.isConnected)await copy(x.record.password)}catch(e){message(e.message,true)}}),button('编辑',()=>edit(r)));
 card.append(head,secret,actions);if(r.notes)card.append(node('p',r.notes,'muted'));card.append(node('p','更新：'+new Date(r.updatedAt).toLocaleString('zh-CN'),'muted'));root.append(card);
 }
}
async function refresh(){const g=generation;const [data,pub]=await Promise.all([api('accounts-list'),api('accounts-public')]);if(!isLogged||g!==generation)return;records=data.records;render();showPublic(pub.publicEmail);if(data.publicStatusSynced===false)message('账号列表正常，公开状态同步失败，请稍后刷新。',true)}
async function unlock(){isLogged=true;hide('login');hide('manager',false);hide('logout',false);$('new').disabled=false;$('refresh').disabled=false;await refresh()}
function edit(r){if(!isLogged)return;currentId=r?.id||null;$('account-form').reset();$('edit-title').textContent=r?'编辑账号':'添加账号';$('email').value=r?.email||'';$('notes').value=r?.notes||'';$('state').value=r?.status||'active';$('account-password').required=!r;$('account-password').placeholder=r?'留空保持原密码':'请输入密码';hide('editor',false);$('email').focus()}
$('login-form').addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;try{const username=$('username').value,password=$('admin-password').value;$('admin-password').value='';await api('login',{username,password});await unlock();message('已登录。')}catch(e){message(e.message,true)}finally{busy=false}});
function showPublic(email){$('public-email').value=email||'';$('public-confirm').checked=false;$('public-state').textContent=email?'已公开展示此邮箱。':'当前未公开任何邮箱。'}
async function savePublic(clear=false){
 if(!isLogged||busy)return;
 const email=clear?'':$('public-email').value.trim();
 if(!clear&&(!email||!$('public-confirm').checked)){message('请输入公开邮箱并确认授权公开。',true);return}
 busy=true;$('public-save').disabled=true;$('public-clear').disabled=true;const g=generation;
 try{const data=await api('accounts-public',{email,confirmPublic:!clear&&$('public-confirm').checked});if(!isLogged||g!==generation)return;showPublic(data.publicEmail);notifyAccountChange();message(data.publicEmail?'公开邮箱已保存。':'已取消公开展示。')}
 catch(e){message(e.message,true)}finally{busy=false;$('public-save').disabled=false;$('public-clear').disabled=false}
}
$('public-form').addEventListener('submit',e=>{e.preventDefault();savePublic()});
$('public-clear').onclick=()=>savePublic(true);
$('new').onclick=()=>edit(null);$('cancel').onclick=clearEditor;$('refresh').onclick=()=>refresh().catch(e=>message(e.message,true));
$('logout').onclick=async()=>{try{await api('logout',{});lock();notifyAccountChange();message('已退出登录。')}catch(e){lock();message(e.message,true)}};
$('account-form').addEventListener('submit',async e=>{e.preventDefault();if(busy||!isLogged)return;busy=true;$('save').disabled=true;try{const data=await api('accounts-save',{id:currentId,email:$('email').value,password:$('account-password').value,status:$('state').value,notes:$('notes').value});$('account-password').value='';if(!isLogged)return;records=[data.record,...records.filter(r=>r.id!==data.record.id)];render();clearEditor();notifyAccountChange();message(data.publicStatusSynced===false?'账号已保存，但公开状态同步失败；请稍后刷新列表。':'已保存，公开状态将在缓存刷新后同步。',data.publicStatusSynced===false)}catch(e){message(e.message,true)}finally{busy=false;$('save').disabled=false}});
window.addEventListener('pagehide',lock);
(async()=>{try{if((await api('session')).authenticated)await unlock()}catch(e){message(e.message,true)}})();
