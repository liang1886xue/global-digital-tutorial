// Separate, explicitly public email field. No access to private account records.
const key='public:apple-id-display:v1';
export function validPublicEmail(value){
 return typeof value==='string'&&value.length<=254&&/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(value);
}
export async function readPublicEmail(kv){
 if(!kv||typeof kv.get!=='function')throw Error('storage unavailable');
 const raw=await kv.get(key);
 if(!raw)return null;
 const data=JSON.parse(raw);
 return validPublicEmail(data?.email)?data.email:null;
}
export async function writePublicEmail(kv,input){
 if(!kv||typeof kv.put!=='function')throw Object.assign(Error('存储尚未配置。'),{status:503});
 const email=typeof input?.email==='string'?input.email.trim():null;
 if(email===null||(email!==''&&(!validPublicEmail(email)||input.confirmPublic!==true)))throw Object.assign(Error('请输入正确邮箱，并确认该邮箱可以公开展示。'),{status:400});
 // Clear through an explicit empty value; never enumerate or read the vault.
 await kv.put(key,JSON.stringify({email:email||null}));
 return {publicEmail:email||null};
}
