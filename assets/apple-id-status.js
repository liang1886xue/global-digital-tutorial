(function(root){
'use strict';
const labels={active:'可复制',paused:'维护中',empty:'暂无公开账号',preview:'预览环境',unavailable:'状态暂不可用'};
let refreshing=false;
async function refresh(){
 const cards=[...document.querySelectorAll('[data-apple-id-card]')].filter(c=>c.querySelector('[data-apple-status]'));
 if(!cards.length||refreshing)return;refreshing=true;
 const region=cards[0].dataset.region||'us';let data={status:'unavailable',updatedAt:null};
 try{const r=await fetch('/public-api/apple-id-status?region='+encodeURIComponent(region),{credentials:'omit',cache:'no-cache',redirect:'error'});if(r.ok){const d=await r.json();if((d.region===region||d.status==="preview")&&Object.hasOwn(labels,d.status))data=d}}catch{}
 finally{refreshing=false}
 for(const card of cards){
  if((card.dataset.region||"us")!==region||!card.isConnected)continue;
  const pill=card.querySelector('[data-apple-status]'),updated=card.querySelector('[data-apple-updated]');
  if(!pill||!updated)continue;
  pill.textContent=labels[data.status]||labels.unavailable;
  pill.classList.toggle('ms-ac-active',data.status==='active');pill.classList.toggle('ms-ac-paused',data.status==='paused');
  const value=card.querySelector('[data-public-email-value]'),copy=card.querySelector('[data-public-email-copy]'),msg=card.querySelector('[data-public-email-message]');
  if(value&&copy){
   const field=value.parentElement;
   card.querySelectorAll('[data-extra-email]').forEach(el=>el.remove());
   const emails=Array.isArray(data.publicEmails)?data.publicEmails:[];
   let last=field;
   for(const [index,email] of (emails.length?emails:[null]).entries()){
    const row=index===0?field:field.cloneNode(true);
    if(row!==field){row.dataset.extraEmail='';last.after(row);last=row}
    const btn=row.querySelector('[data-public-email-copy]');
    row.querySelector('[data-public-email-value]').textContent=email||'暂未公开账号';
    btn.disabled=!email;
    btn.onclick=email?async()=>{try{await navigator.clipboard.writeText(email);msg.textContent='账号已复制。'}catch{msg.textContent='复制失败，请手动复制账号。'}}:null;
   }
   if(msg)msg.textContent='';
  }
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
 if(!/^(?:[a-z0-9-]+\.)?global-digital-tutorial\.pages\.dev$/.test(location.hostname)||new URLSearchParams(location.search).get('card-preview')!=='1'||!location.pathname.startsWith('/articles/'))return false;
 const exampleEmail='preview@example.invalid',examplePassword='Preview-Only-2026',mask='••••••••••••';
 function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
 function button(text,fn){const b=el('button',text,'ms-ac-action');b.type='button';b.addEventListener('click',fn);return b}
 for(const card of document.querySelectorAll('[data-apple-id-card]')){
  const head=el('div',undefined,'ms-ac-heading');head.append(card.querySelector('h3')||el('h3','共享美区 Apple ID'),el('span','交互预览 · 示例','ms-ac-pill'));
  const instructions=card.querySelector('.ms-ac-instructions')||el('ol',undefined,'ms-ac-instructions');
  if(!instructions.children.length){instructions.append(el('li','请先阅读下方的 App Store 登录教程，使用本人有权使用的 Apple 账户查找并下载所需应用。'),el('li','请在 App Store 内完成登录，不要将他人账户登录为设备主账号；遇到安全验证请按 Apple 官方提示处理。'))}
  const info=el('p','以下为不可登录的示例数据，仅供查看卡片设计与复制功能。','ms-ac-description');
  const rows=el('div',undefined,'ms-ac-record'),message=el('p','','ms-ac-status');message.setAttribute('role','status');
  function field(name,value){const row=el('div',undefined,'ms-ac-field'),display=el('span',value,'ms-ac-value');row.append(el('span',name,'ms-ac-label'),display);rows.append(row);return {row,display}}
  async function copy(value,label){try{await navigator.clipboard.writeText(value);message.textContent=label+'已复制。'}catch{message.textContent='无法自动复制，请手动复制示例内容。'}}
  const mail=field('邮箱',exampleEmail);mail.row.append(button('复制',()=>copy(exampleEmail,'示例账号')));
  const pass=field('密码',mask);let shown=false;
  const reveal=button('查看',()=>{shown=!shown;pass.display.textContent=shown?examplePassword:mask;reveal.textContent=shown?'隐藏':'查看';reveal.setAttribute('aria-pressed',String(shown))});
  reveal.setAttribute('aria-pressed','false');reveal.setAttribute('aria-label','查看或隐藏示例密码');
  pass.row.append(reveal,button('复制',()=>copy(examplePassword,'示例密码')));
  const warning=el('div',undefined,'ms-ac-tip');warning.append(el('strong','安全提醒'),el('p','请勿将他人 Apple 账户用于 iCloud、“查找”或设备主账号。'),el('p','如遇登录异常或账号锁定，请停止重复尝试，联系账号持有人。'));
  card.replaceChildren(head,instructions,info,rows,message,warning);
 }
 return true;
}
root.MishengPublicStatus={refresh};
if(location.pathname.startsWith('/articles/')&&!mountLayoutDemo()){refresh();setInterval(()=>{if(!document.hidden)refresh()},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});if(typeof BroadcastChannel!=='undefined'){const channel=new BroadcastChannel('misheng-account-updated');channel.onmessage=()=>{if(!document.hidden)refresh()}}}
})(window);
