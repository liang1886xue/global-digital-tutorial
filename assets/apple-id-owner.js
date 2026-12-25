(function(){
'use strict';
// This script never exposes vault data to anonymous visitors or preview hosts.
// Card pages also omit the third-party chat loader and use a same-origin CSP.
if(location.origin!=='https://misheng88.cn'||!location.pathname.startsWith('/articles/'))return;
const mask='••••••••••••';
const cards=[...document.querySelectorAll('[data-apple-owner]')];
if(!cards.length)return;
let generation=0;
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
function btn(text,fn){const b=el('button',text,'ms-ac-action');b.type='button';b.addEventListener('click',fn);return b}
async function request(route,body){
 const r=await fetch('/admin-api/'+route,{credentials:'same-origin',cache:'no-store',redirect:'error',method:body?'POST':'GET',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error('session');return r.json()
}
function publicPart(card){return card.parentElement?.querySelector('[data-apple-public-email]')}
function clear(){generation++;for(const card of cards){card.replaceChildren();card.hidden=true;const pub=publicPart(card);if(pub)pub.hidden=false}}
function render(card,records,gen){
 const valid=()=>gen===generation&&!document.hidden&&card.isConnected;
 const owned=records.filter(r=>(r.region||'us')===(card.closest('[data-apple-id-card]').dataset.region||'us')&&typeof r.id==='string'&&typeof r.email==='string');
 if(!owned.length)return;
 const pub=publicPart(card);if(pub)pub.hidden=true;card.hidden=false;card.replaceChildren();
 for(const record of owned){
  if(typeof record.id!=='string'||typeof record.email!=='string')continue;
  const group=el('div',undefined,'ms-ac-record'),msg=el('p','','ms-ac-status');msg.setAttribute('role','status');
  function field(name,value){const row=el('div',undefined,'ms-ac-field'),v=el('span',value,'ms-ac-value');row.append(el('span',name,'ms-ac-label'),v);group.append(row);return {row,v}}
  const mail=field('账号',record.email),pass=field('密码',mask);
  let shown=false,timer=null,op=0;
  const reset=()=>{op++;clearTimeout(timer);pass.v.textContent=mask;shown=false;reveal.textContent='查看';reveal.setAttribute('aria-pressed','false')};
  async function secret(){if(!valid())throw Error('session');const data=await request('accounts-reveal',{id:record.id});if(!valid()||typeof data?.record?.password!=='string')throw Error('session');return data.record.password}
  async function copy(text){if(!valid())return;await navigator.clipboard.writeText(text);if(valid())msg.textContent='已复制。'}
  const reveal=btn('查看',async()=>{if(shown){reset();return}const current=++op;reveal.disabled=true;try{const value=await secret();if(!valid()||current!==op)return;pass.v.textContent=value;shown=true;reveal.textContent='隐藏';reveal.setAttribute('aria-pressed','true');timer=setTimeout(reset,15000)}catch{if(valid())msg.textContent='查看失败，请检查后台登录。'}finally{reveal.disabled=false}});
  reveal.setAttribute('aria-pressed','false');
  mail.row.append(btn('复制',async()=>{try{const session=await request('session');if(!session.authenticated){clear();return}await copy(record.email)}catch{if(valid())msg.textContent='复制失败，请检查后台登录。'}}));
  pass.row.append(reveal,btn('复制',async()=>{try{await copy(await secret())}catch{if(valid())msg.textContent='复制失败，请检查后台登录。'}}));
  group.append(msg);card.append(group);
 }
}
async function refresh(){
 clear();if(document.hidden)return;const gen=generation;
 try{
  const session=await request('session');if(gen!==generation||document.hidden||session.authenticated!==true)return;
  const data=await request('accounts-list');
  if(gen!==generation||document.hidden||!Array.isArray(data.records))return;
  for(const card of cards)render(card,data.records,gen);
 }catch{if(gen===generation)clear()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();else refresh()});
window.addEventListener('pagehide',clear);
window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
window.addEventListener('focus',()=>{if(!document.hidden)refresh()});
setInterval(()=>{if(!document.hidden)refresh()},90000);
refresh();
})();
