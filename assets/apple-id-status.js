(function(root){
'use strict';
const labels={active:'有正常记录',paused:'维护中',empty:'暂无记录',preview:'预览环境',unavailable:'状态暂不可用'};
let refreshing=false;
async function refresh(){
 const cards=[...document.querySelectorAll('[data-apple-id-card]')].filter(c=>c.querySelector('[data-apple-status]'));
 if(!cards.length||refreshing)return;refreshing=true;
 let data={status:'unavailable',updatedAt:null};
 try{const r=await fetch('/public-api/apple-id-status',{credentials:'omit',cache:'no-cache',redirect:'error'});if(r.ok){const d=await r.json();if(Object.hasOwn(labels,d.status))data=d}}catch{}
 finally{refreshing=false}
 for(const card of cards){
  if(!card.isConnected)continue;
  const pill=card.querySelector('[data-apple-status]'),updated=card.querySelector('[data-apple-updated]');
  if(!pill||!updated)continue;
  pill.textContent=labels[data.status]||labels.unavailable;
  pill.classList.toggle('ms-ac-active',data.status==='active');pill.classList.toggle('ms-ac-paused',data.status==='paused');
  if(data.status==='preview'){updated.textContent='预览环境不连接正式账号库。';continue}
  const date=new Date(data.updatedAt||'');
  updated.textContent='更新时间：'+(Number.isFinite(date.getTime())?new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'medium',timeStyle:'short'}).format(date):'暂无');
 }
}
document.addEventListener('click',e=>{
 const button=e.target.closest?.('[data-apple-contact]');if(!button)return;
 const msg=button.closest('[data-apple-id-card]')?.querySelector('[data-apple-contact-message]');
 if(typeof root.Tawk_API?.maximize==='function'){try{root.Tawk_API.maximize();if(msg)msg.textContent='请在客服窗口说明申请授权的用途。';return}catch{}}
 if(msg)msg.textContent='请通过页面右下角在线客服提交申请；若暂未加载，请稍后重试。';
});
// Layout-only demo. Restricted to Pages previews, never uses or requests a real account.
function mountLayoutDemo(){
 if(!/^[a-z0-9-]+\.global-digital-tutorial\.pages\.dev$/.test(location.hostname)||new URLSearchParams(location.search).get('card-preview')!=='1'||!location.pathname.startsWith('/articles/'))return false;
 const exampleEmail='preview@example.invalid',examplePassword='Preview-Only-2026',mask='••••••••••••';
 function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
 function button(text,fn){const b=el('button',text,'ms-ac-action');b.type='button';b.addEventListener('click',fn);return b}
 for(const card of document.querySelectorAll('[data-apple-id-card]')){
  const head=el('div',undefined,'ms-ac-heading');head.append(el('h3','共享美区 Apple ID'),el('span','交互预览 · 示例','ms-ac-pill'));
  const info=el('p','以下为不可登录的示例数据，仅供查看卡片设计与复制功能。','ms-ac-description');
  const rows=el('div',undefined,'ms-ac-record'),message=el('p','','ms-ac-status');message.setAttribute('role','status');
  function field(name,value){const row=el('div',undefined,'ms-ac-field'),display=el('span',value,'ms-ac-value');row.append(el('span',name,'ms-ac-label'),display);rows.append(row);return {row,display}}
  async function copy(value,label){try{await navigator.clipboard.writeText(value);message.textContent=label+'已复制。'}catch{message.textContent='无法自动复制，请手动复制示例内容。'}}
  const mail=field('账号',exampleEmail);mail.row.append(button('复制',()=>copy(exampleEmail,'示例账号')));
  const pass=field('密码',mask);let shown=false;
  const reveal=button('查看',()=>{shown=!shown;pass.display.textContent=shown?examplePassword:mask;reveal.textContent=shown?'隐藏':'查看';reveal.setAttribute('aria-pressed',String(shown))});
  reveal.setAttribute('aria-pressed','false');reveal.setAttribute('aria-label','查看或隐藏示例密码');
  pass.row.append(reveal,button('复制',()=>copy(examplePassword,'示例密码')));
  card.replaceChildren(head,info,rows,message,el('p','请勿使用他人账号登录 iCloud。此预览不会连接正式账号库或公开真实登录凭据。','ms-ac-tip'));
 }
 return true;
}
root.MishengPublicStatus={refresh};
if(location.pathname.startsWith('/articles/')&&!mountLayoutDemo()){refresh();setInterval(()=>{if(!document.hidden)refresh()},90000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})}
})(window);
