// Private vault: derive a domain-separated encryption key from the existing
// protected CMS_AUTH sessionKey. Preserve that key during auth configuration changes.
const enc=new TextEncoder(), dec=new TextDecoder();
const prefix='acct:';
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
async function keyFor(config){
 const material=await crypto.subtle.importKey('raw',enc.encode(config.sessionKey),'HKDF',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('misheng88.cn/private-vault/v1'),info:enc.encode('account-encryption')},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function seal(key,id,record){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(prefix+id)},key,enc.encode(JSON.stringify(record)));
 return JSON.stringify({v:1,iv:b64(iv),ct:b64(ct)});
}
async function open(key,id,value){
 try{
 const {v,iv,ct}=JSON.parse(value);
 if(v!==1)throw Error();
 return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:enc.encode(prefix+id)},key,bytes(ct))));
 }catch{fail('无法解密记录，请联系站长检查密钥配置。',503)}
}
const small=(v,max)=>typeof v==='string'&&v.length<=max;
const regions=['us','hk','jp','tw','kr'];
const regionOf=r=>r.region||'us';
const safeRecord=r=>({id:r.id,email:r.email,status:r.status,notes:r.notes,updatedAt:r.updatedAt,region:regionOf(r)});
const summaryKey='public:apple-id-status:v1';
async function listRecords(kv,key){
 const out=[];let cursor;
 do{
 const page=await kv.list({prefix,limit:100,...(cursor?{cursor}:{})});
 const items=await Promise.all(page.keys.map(async ({name})=>{
 const id=name.slice(prefix.length);if(!idPattern.test(id))return null;
 const raw=await kv.get(name);return raw?safeRecord(await open(key,id,raw)):null;
 }));
 out.push(...items.filter(Boolean));
 if(page.list_complete)break;
 if(!page.cursor||page.cursor===cursor)fail('存储分页失败。',503);
 cursor=page.cursor;
 }while(true);
 return out.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
}
async function synchronizeStatus(kv,records){
 records=records.filter(r=>regionOf(r)==='us');
 const status=records.some(r=>r.status==='active')?'active':records.length?'paused':'empty';
 const updatedAt=records.reduce((latest,r)=>r.updatedAt>latest?r.updatedAt:latest,'')||null;
 const data=JSON.stringify({status,updatedAt});
 const previous=await kv.get(summaryKey);
 // A stale KV list must not overwrite a newer status snapshot.
 try{if((JSON.parse(previous)?.updatedAt||'')>(updatedAt||''))return}catch{}
 if(previous!==data)await kv.put(summaryKey,data);
}
export async function accountVault(env,config,route,input){
 const kv=env.CMS_ACCOUNT_VAULT;
 if(!kv||typeof kv.get!=='function'||typeof kv.put!=='function'||typeof kv.list!=='function')fail('私有存储尚未配置。',503);
 const key=await keyFor(config);
 if(route==='accounts-list'){
 const records=await listRecords(kv,key);
 let publicStatusSynced=true;
 try{await synchronizeStatus(kv,records)}catch{publicStatusSynced=false}
 return {records,...(!publicStatusSynced?{publicStatusSynced:false}:{})};
 }
 if(!input||typeof input!=='object')fail('参数错误。');
 const id=input.id||crypto.randomUUID();
 if(!idPattern.test(id)||typeof id!=='string')fail('记录编号无效。');
 const raw=input.id?await kv.get(prefix+id):null;
 if(input.id&&!raw)fail('记录不存在，请刷新。',404);
 if(route==='accounts-reveal'){
 if(!input.id)fail('请选择记录。');
 return {record:await open(key,id,raw)};
 }
 if(route!=='accounts-save')fail('接口不存在。',404);
 if(!small(input.email,254)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())||!small(input.password,512)||!small(input.notes,500)||!['active','paused'].includes(input.status))fail('请检查邮箱、密码、状态和备注。');
 const previous=raw?await open(key,id,raw):null;
 if(!input.password&&!previous)fail('请输入账号密码。');
 const region=input.region===undefined?(previous?regionOf(previous):'us'):input.region;
 if(!regions.includes(region))fail('请选择有效账号地区。');
 if(previous&&region!==regionOf(previous))fail('已有账号不能更换地区，请在对应地区添加新账号。');
 const record={id,region,email:input.email.trim(),password:input.password||previous.password,status:input.status,notes:input.notes,updatedAt:new Date().toISOString()};
 await kv.put(prefix+id,await seal(key,id,record));
 let publicStatusSynced=true;
 try{
 const records=await listRecords(kv,key);
 await synchronizeStatus(kv,[safeRecord(record),...records.filter(r=>r.id!==id)]);
 }catch{publicStatusSynced=false}
 return {record:safeRecord(record),publicStatusSynced};
}
