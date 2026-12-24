const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
class Node {
 constructor(){this.children=[];this.textContent='';this.isConnected=true;this.listeners={}}
 append(...x){this.children.push(...x)}
 replaceChildren(...x){this.children=x}
 setAttribute(){}
 addEventListener(name,fn){this.listeners[name]=fn}
}
(async()=>{
 const card=new Node(),root={querySelectorAll:()=>[card]},win={},loc={pathname:'/articles/sample/'};
 const clip=[],calls=[],timers=[];
 const ctx={window:win,location:loc,document:{hidden:false,createElement:()=>new Node()},navigator:{clipboard:{writeText:async v=>clip.push(v)}},setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout:()=>{}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../admin/apple-id-card-admin.js'),'utf8'),ctx);
 const record={id:'fixture-id',email:'demo@example.invalid',status:'active',updatedAt:'2026-12-24T00:00:00Z'},secret='fixture-only';
 const api=async(...a)=>{calls.push(a);return {record:{password:secret}}};
 let live=true;
 const mount=()=>win.MishengPrivateCard.mount(root,[record],api,()=>live);
 mount();assert.equal(card.children.length,0);
 loc.pathname='/admin/';live=false;mount();assert.equal(card.children.length,0);
 live=true;mount();
 const nodes=()=>{const a=[];function visit(n){a.push(n);n.children.forEach(visit)}visit(card);return a};
 const find=t=>nodes().find(n=>n.textContent===t);
 assert.ok(find(record.email));assert.ok(find('••••••••••••'));assert.equal(calls.length,0);assert.ok(!find(secret));
 await find('显示').listeners.click();assert.ok(find(secret));assert.equal(calls[0][0],'accounts-reveal');assert.equal(calls[0][2].id,record.id);
 timers.at(-1)();assert.ok(!find(secret));assert.ok(find('显示'));
 await find('复制密码').listeners.click();assert.equal(clip.at(-1),secret);
 live=false;await find('复制密码').listeners.click();assert.equal(calls.length,2);
 console.log('Private preview: route/session gating, explicit reveal, remasking, and copy passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
