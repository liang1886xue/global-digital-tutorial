(()=>{
 'use strict';
 const card=document.querySelector('[data-apple-id-card]');
 if(!card||location.origin!=='https://misheng88.cn')return;
 const region=card.dataset.region||'us';
 const match=/^#invite=([a-f0-9]{48})$/.exec(location.hash);
 let code=match?.[1];
 if(code)history.replaceState(null,'',location.pathname+location.search);
 const pub=card.querySelector('[data-apple-public-email]');
 if(!pub)return;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e};
 const row=make('div','ms-ac-field',''),value=make('span','ms-ac-value','••••••••••'),msg=make('p','ms-ac-status','');
 const reveal=make('button','ms-ac-action','获取密码'),copy=make('button','ms-ac-action','复制');
 reveal.type=copy.type='button';copy.hidden=true;copy.setAttribute('aria-label','复制密码');
 value.style.overflowWrap='anywhere';msg.setAttribute('role','status');
 row.append(make('span','ms-ac-label','密码'),value,reveal,copy);
 const box=make('div','','');
 box.append(row,msg);pub.append(box);
 const update=()=>{box.hidden=!code&&pub.querySelector('[data-public-email-copy]')?.disabled===true};
 new MutationObserver(update).observe(pub.querySelector('[data-public-email-copy]'),{attributes:true,attributeFilter:['disabled']});update();
 let timer,seq=0,visible=false;
 function hide(){
  seq++;clearTimeout(timer);value.textContent='••••••••••';visible=false;
  copy.hidden=true;reveal.disabled=false;reveal.textContent='获取密码';msg.textContent='';
 }
 reveal.onclick=async()=>{
  if(visible){hide();return}
  if(!code){msg.textContent='请使用站长提供的临时授权链接打开本页，无需注册或登录。';return}
  const ticket=++seq,start=performance.now();reveal.disabled=true;
  try{
   const res=await fetch('/admin-api/invite-use',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({region,code,action:'view'})});
   if(!res.ok)throw Error();
   const d=await res.json(),ms=Math.min(15000,d.remaining-(performance.now()-start));
   if(ticket!==seq||document.hidden)return;
   if(!(ms>0)||typeof d.password!=='string'||![...pub.querySelectorAll('[data-public-email-value]')].some(e=>e.textContent===d.email))throw Error();
   value.textContent=d.password;visible=true;copy.hidden=false;reveal.textContent='隐藏';
   msg.textContent='对应账号 '+d.email+'，密码将在 '+Math.ceil(ms/1000)+' 秒后隐藏。';
   timer=setTimeout(hide,ms);
  }catch{if(ticket===seq)msg.textContent='暂时无法获取密码。请检查授权链接是否有效，或稍后重试。'}
  finally{if(ticket===seq)reveal.disabled=false}
 };
 copy.onclick=async()=>{
  if(!visible)return;
  try{await navigator.clipboard.writeText(value.textContent);if(visible)msg.textContent='密码已复制。'}catch{if(visible)msg.textContent='请长按密码手动复制。'}
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
 window.addEventListener('pagehide',()=>{hide();code=null});
})();
