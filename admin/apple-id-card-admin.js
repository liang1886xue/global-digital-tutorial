/* Private editor preview only. All record access remains protected by the existing admin session. */
(function(root){
'use strict';
const MASK='••••••••••••';
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
function button(text,fn){const b=el('button',text,'ms-ac-action');b.type='button';b.addEventListener('click',fn);return b}
function field(group,name,value){const r=el('div',undefined,'ms-ac-field'),v=el('span',value,'ms-ac-value');r.append(el('span',name,'ms-ac-label'),v);group.append(r);return {r,v}}
function formatDate(value){const date=new Date(value);return Number.isNaN(date.getTime())?'未知':new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'medium',timeStyle:'short'}).format(date)}
function mount(container,records,request,live){
 if(!location.pathname.startsWith('/admin/')||!live())return;
 for(const card of container.querySelectorAll('[data-apple-id-card]')){
  const head=el('div',undefined,'ms-ac-heading');head.append(el('h3','共享美区 Apple ID'),el('span','管理员已授权','ms-ac-pill ms-ac-active'));
  card.replaceChildren(head,el('p','此处读取后台真实记录，仅授权管理员可见；不会写入文章。','ms-ac-description'));
  if(!records.length){card.append(el('p','后台尚未添加账号。','ms-ac-tip'));continue}
  for(const record of records){
   const group=el('div',undefined,'ms-ac-record'),msg=el('p','','ms-ac-status');msg.setAttribute('role','status');
   const active=record.status==='active';
   group.append(el('span',active?'正常':'暂停','ms-ac-pill '+(active?'ms-ac-active':'ms-ac-paused')));
   const email=field(group,'账号',String(record.email||'')),pass=field(group,'密码',MASK);
   let timer,visible=false,serial=0;
   const valid=()=>live()&&group.isConnected&&!document.hidden;
   const reset=()=>{serial++;clearTimeout(timer);visible=false;pass.v.textContent=MASK;reveal.textContent='显示'};
   const copy=async value=>{if(!valid())return;try{await navigator.clipboard.writeText(value);if(valid())msg.textContent='已复制。'}catch{if(valid())msg.textContent='复制失败，请在账号管理中操作。'}};
   const getSecret=async()=>{if(!valid())throw Error('not-authorized');const r=await request('accounts-reveal','POST',{id:record.id});if(!valid()||typeof r?.record?.password!=='string')throw Error('not-authorized');return r.record.password};
   const reveal=button('显示',async()=>{if(visible){reset();return}const op=++serial;reveal.disabled=true;try{const secret=await getSecret();if(!valid()||serial!==op)return;pass.v.textContent=secret;visible=true;reveal.textContent='隐藏';timer=setTimeout(reset,15000)}catch{if(valid())msg.textContent='无法读取，请重新登录。'}finally{reveal.disabled=false}});
   const copyPassword=button('复制密码',async()=>{copyPassword.disabled=true;try{const secret=await getSecret();if(valid())await copy(secret)}catch{if(valid())msg.textContent='无法读取，请重新登录。'}finally{copyPassword.disabled=false}});
   email.r.append(button('复制账号',()=>copy(String(record.email||''))));
   pass.r.append(reveal,copyPassword);
   group.append(el('div','更新时间：'+formatDate(record.updatedAt),'ms-ac-meta'),msg);
   card.append(group);
  }
  card.append(el('p','账号密码只保留在私有后台，公开文章显示授权提示。','ms-ac-tip'));
 }
}
root.MishengPrivateCard={mount};
})(window);
