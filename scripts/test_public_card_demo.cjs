const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
class E{constructor(){this.children=[];this.textContent='';this.events={}}append(...nodes){this.children.push(...nodes)}replaceChildren(...nodes){this.children=nodes}addEventListener(name,fn){this.events[name]=fn}setAttribute(){}querySelector(){return null}}
const code=fs.readFileSync(path.join(__dirname,'../assets/apple-id-status.js'),'utf8');
function run(host){
 const c=new E(),clip=[],win={};
 const ctx={window:win,document:{querySelectorAll:()=>[c],createElement:()=>new E(),addEventListener(){}},location:{hostname:host,pathname:'/articles/sample/',search:'?card-preview=1'},URLSearchParams,navigator:{clipboard:{writeText:async v=>clip.push(v)}},setInterval:()=>{},fetch:()=>{throw Error('Demo must never fetch secret records')}};
 vm.runInNewContext(code,ctx);
 const nodes=()=>{const a=[];function visit(n){a.push(n);n.children.forEach(visit)}visit(c);return a};
 return {nodes,clip};
}
(async()=>{
 const prod=run('misheng88.cn');assert.ok(!prod.nodes().some(n=>n.textContent==='preview@example.invalid'));
 const x=run('demo.global-digital-tutorial.pages.dev');
 assert.ok(x.nodes().some(n=>n.textContent==='preview@example.invalid'));
 assert.ok(!x.nodes().some(n=>n.textContent==='Preview-Only-2026'));
 const find=t=>x.nodes().find(n=>n.textContent===t);
 find('查看').events.click();assert.ok(find('Preview-Only-2026'));
 find('隐藏').events.click();assert.ok(!find('Preview-Only-2026'));
 const copy=x.nodes().filter(n=>n.textContent==='复制');assert.equal(copy.length,2);
 await copy[0].events.click();await copy[1].events.click();
 assert.deepEqual(x.clip,['preview@example.invalid','Preview-Only-2026']);
 console.log('Layout preview: preview-only isolation, mask, reveal, copy and no credential requests passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
