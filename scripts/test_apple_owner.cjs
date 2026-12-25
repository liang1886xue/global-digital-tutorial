const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync(require('node:path').join(__dirname,'../assets/apple-id-owner.js'),'utf8');
class E{constructor(){this.children=[];this.textContent='';this.events={};this.isConnected=true}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}addEventListener(k,f){this.events[k]=f}setAttribute(){}}
const flush=()=>new Promise(r=>setImmediate(r));
async function run(origin,authorized) {
 const card=new E(),publicPart=new E(),calls=[],events={},clip=[],timers=[],doc={hidden:false,querySelectorAll:()=>[card],createElement:()=>new E(),addEventListener:(k,f)=>events[k]=f};
 card.parentElement={querySelector:()=>publicPart};
 const ctx={location:{origin,pathname:'/articles/sample/'},document:doc,window:{addEventListener:(k,f)=>events[k]=f},navigator:{clipboard:{writeText:async v=>clip.push(v)}},setInterval(){},setTimeout:f=>(timers.push(f),timers.length),clearTimeout(){},fetch:async(url,opts)=>{calls.push([url,opts]);assert.equal(opts.credentials,'same-origin');assert.equal(opts.cache,'no-store');const data=url.endsWith('/session')?{authenticated:authorized}:url.endsWith('/accounts-list')?{records:[{id:'fixture',email:'fixture@example.invalid'}]}:{record:{password:'fixture-only'}};return{ok:true,json:async()=>data}}};
 vm.runInNewContext(code,ctx);await flush();
 const nodes=()=>{let out=[];function visit(n){out.push(n);n.children.forEach(visit)}visit(card);return out};
 return {card,publicPart,calls,events,clip,timers,doc,nodes,find:t=>nodes().find(x=>x.textContent===t)}
}
(async()=>{
 let x=await run('https://preview.pages.dev',true);assert.equal(x.calls.length,0);
 x=await run('https://misheng88.cn',false);assert.equal(x.calls.length,1);assert.ok(x.card.hidden&&!x.publicPart.hidden);assert.ok(!x.find('fixture@example.invalid'));
 x=await run('https://misheng88.cn',true);assert.equal(x.calls.length,2);assert.ok(!x.card.hidden&&x.publicPart.hidden);assert.ok(x.find('fixture@example.invalid'));assert.ok(x.find('••••••••••••'));assert.ok(!x.find('fixture-only'));
 await x.find('查看').events.click();assert.ok(x.find('fixture-only'));assert.equal(x.calls.at(-1)[1].method,'POST');
 x.timers.at(-1)();assert.ok(!x.find('fixture-only'));
 const copies=x.nodes().filter(n=>n.textContent==='复制');await copies[0].events.click();await copies[1].events.click();assert.deepEqual(x.clip,['fixture@example.invalid','fixture-only']);
 x.doc.hidden=true;x.events.visibilitychange();assert.ok(x.card.hidden&&!x.publicPart.hidden);assert.ok(!x.find('fixture@example.invalid'));assert.ok(!x.find('fixture-only'));
 console.log('Owner card: production only, session required, masked reveal and copy, clearing on hide passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
