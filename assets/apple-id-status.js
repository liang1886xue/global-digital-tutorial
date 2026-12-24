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
root.MishengPublicStatus={refresh};
if(location.pathname.startsWith('/articles/')){refresh();setInterval(()=>{if(!document.hidden)refresh()},90000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})}
})(window);
