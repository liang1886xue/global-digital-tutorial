// Match only the public article mount, never the management form.
const inline=document.querySelector("article div[data-note-region] > [data-card-mount]")?.parentElement
const admin=!inline&&document.body.hasAttribute('data-admin')
let root=document
if(inline){
 const mount=inline.querySelector('[data-card-mount]')
 root=mount.attachShadow({mode:'open'})
 root.innerHTML='<link rel="stylesheet" href="/cards/style.css?v=4-layout"><div class="embed" style="font:16px/1.6 system-ui,sans-serif;color:#142b4a;text-align:left"><main><nav id="tabs" hidden></nav><header><h2 id="title"></h2><span id="count"></span></header><div id="list"></div><p id="notice" role="status"></p></main></div>'
}
const $=id=>root.getElementById(id)
const regions={us:'美国',hk:'香港',tw:'台湾',jp:'日本',kr:'韩国'}
const query=new URLSearchParams(location.search),embed=!admin&&(query.get('embed')==='1'||self!==top)
let region=inline?inline.dataset.noteRegion:Object.prototype.hasOwnProperty.call(regions,query.get('region'))?query.get('region'):'us'
const updates=typeof BroadcastChannel==="function"?new BroadcastChannel("region-card-saves"):null
let data=null,editId=null,busy=false,timer
function note(s,temporary=false){clearTimeout(timer);$('notice').textContent=s;if(temporary)timer=setTimeout(()=>note(''),3000)}
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
function button(label,fn,cls){const b=el('button',label,cls);b.type='button';b.onclick=fn;return b}
async function copy(text){
 try{await navigator.clipboard.writeText(text);note('已复制到剪贴板。',true)}
 catch{window.prompt('浏览器未允许自动复制，请手动复制。',text)}
}
function lock(){conceal();masks.clear();
 $('manager').hidden=$('logout').hidden=true;$('login').hidden=false;$('password').value=''
 $('list').replaceChildren();data=null;closeEditor()
}
async function api(path,body){
 const res=await fetch('/admin-api/'+path,{method:body?'POST':'GET',credentials:admin||body?.action==='reveal'?'same-origin':'omit',cache:'no-store',redirect:'error',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
 if(res.status===401&&admin)lock();if(res.status===401&&!admin)throw Error('AUTH')
 const response=await res.json()
 if(!res.ok)throw Error(response.error||'操作失败。')
 return response
}
async function run(fn){
 if(busy)return
 busy=true;note('处理中…')
 try{await fn()}catch(e){note(e.message||'请稍后重试。')}finally{busy=false}
}
function closeEditor(){$('editor').hidden=true;$('editor').reset();editId=null}
const demo=!admin&&!inline&&query.get('demo')==='1'
const regionLabel=()=>region==='us'?'美区':regions[region]
const defaultGuide=()=> '请【根据下方页面的登录教程】，在 App Store 登录本站提供的'+regionLabel()+'账号下载客户端。\n【仅在 App Store 登录。】为了防止您的设备被锁定，请勿在手机设置里直接登录，提示绑定手机号，请点击跳过。'
const defaultWarning='此 Apple ID 为共享账号，请勿使用账号登录 iCloud。\n如果遇到账号无法使用请等待一段时间后重试'
const defaultTitle=()=>'共享'+regionLabel()+'Apple ID'
function edit(item){
 if(busy||!data)return
 editId=item?.id??null
 $('formtitle').textContent=regions[region]+' · '+(item?'编辑卡片':'新增卡片')
 $('heading').value=item?.title||defaultTitle()
 $('guide').value=item?.guide||defaultGuide()
 $('warning').value=item?.warning||defaultWarning
 $('email').value=item?.email||''
 $('secret').value='';$('secret').required=!item
 $('secret').placeholder=item?'留空保留原密码':'输入密码'
 $('editor').hidden=false;$('heading').focus()
}
const masks=new Set()
function conceal(){for(const hide of masks)hide()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)conceal()})
window.addEventListener('pagehide',conceal)
function instruction(text){
 const li=el('li','')
 for(const piece of text.split(/(【[^】]+】)/g)){
  if(piece.startsWith('【')&&piece.endsWith('】'))li.append(el('span',piece.slice(1,-1),'accent'))
  else li.append(document.createTextNode(piece))
 }
 return li
}
function render(){
 conceal();masks.clear()
 const list=$('list');list.replaceChildren()
 $('count').textContent='共 '+data.items.length+' 条'
 if(!admin)$('title').parentElement.hidden=true
 if(!data.items.length)list.append(el('p','该分类暂无内容。','empty'))
 for(const item of data.items){
  const card=el('article','','identity'),instructions=el('ol','','instructions')
  const title=el('h2',item.title||defaultTitle(),'capsule')
  const feedback=el('div','','feedback');feedback.setAttribute('role','status')
  let clear
  function tip(message){clearTimeout(clear);feedback.textContent=message;clear=setTimeout(()=>feedback.textContent='',3200)}
  for(const line of (item.guide||defaultGuide()).split(/\r?\n/).map(s=>s.trim()).filter(Boolean))instructions.append(instruction(line))
  card.append(title)
  if(demo)card.append(el('div','交互演示 · 示例数据不可登录','sample'))
  card.append(instructions)
  function field(label,value){
   const line=el('div','','entry'),input=el('input',''),group=el('div','','controls')
   input.type='text';input.readOnly=true;input.autocomplete='off';input.value=value;input.setAttribute('aria-label',label)
   group.append(input);line.append(el('span',label,'field-label'),group);card.append(line)
   return {input,group}
  }
  const mail=field('邮箱',item.email),pass=field('密码','••••••••••')
  let hideTimer,epoch=0,shown=false
  function hide(){
   ++epoch;shown=false;clearTimeout(hideTimer);pass.input.value='••••••••••'
   toggle.textContent='显示';toggle.setAttribute('aria-pressed','false')
  }
  async function retrieve(){
   if(demo)return 'Demo-Only-2026'
   const result=await api('cards/'+region,{action:'reveal',id:item.id,revision:data.revision})
   if(!result.value)throw Error('暂无密码。')
   return result.value
  }
  function report(e){tip(e.message==='AUTH'?'仅已登录管理员可查看和复制密码。':e.message||'请稍后重试。')}
  const toggle=button('显示',async()=>{
   if(shown){hide();return}
   const n=++epoch;toggle.disabled=true
   try{
    const value=await retrieve()
    if(document.hidden||n!==epoch||!card.isConnected)return
    pass.input.value=value;shown=true;toggle.textContent='隐藏';toggle.setAttribute('aria-pressed','true')
    hideTimer=setTimeout(hide,15000)
   }catch(e){report(e)}finally{toggle.disabled=false}
  },'show')
  toggle.setAttribute('aria-pressed','false')
  masks.add(hide)
  function copyButton(label,secret){
   const b=button('复制',async()=>{
    const n=epoch
    try{
     if(!navigator.clipboard?.writeText)throw Error('请先显示内容，再长按手动复制。')
     if(!secret)await navigator.clipboard.writeText(item.email)
     else if(shown)await navigator.clipboard.writeText(pass.input.value)
     else{
      const value=retrieve().then(s=>{if(document.hidden||n!==epoch||!card.isConnected)throw Error('操作已取消。');return s})
      if(typeof ClipboardItem!=='undefined'&&navigator.clipboard.write){
       const result=navigator.clipboard.write([new ClipboardItem({'text/plain':value.then(t=>new Blob([t],{type:'text/plain'}))})])
       await Promise.all([value,result])
      }else await navigator.clipboard.writeText(await value)
     }
     tip('已复制')
    }catch(e){if(e.name==='NotAllowedError')tip('复制受限，请长按手动复制。');else report(e)}
   },'take')
   b.setAttribute('aria-label','复制'+label);return b
  }
  mail.group.append(copyButton('邮箱',false));pass.group.append(toggle,copyButton('密码',true))
  card.append(feedback,el('div',item.warning||defaultWarning,'warning'))
  if(admin){
   const actions=el('div','','actions')
   actions.append(button('编辑',()=>edit(item)),button('删除',()=>{
    if(!busy&&confirm('确定删除「'+item.title+'」的卡片？'))save({action:'delete',id:item.id})
   },'delete'));card.append(actions)
  }
  list.append(card)
 }
}
function save(payload){return run(async()=>{
 data=await api('cards/'+region,{...payload,revision:data.revision})
 updates?.postMessage({region,revision:data.revision});closeEditor();render();note('已保存，前台同步可能稍有延迟。',true)
})}
async function load(){
 data=null;$('list').replaceChildren();$('count').textContent=''
 if(admin){closeEditor();$('add').disabled=true}
 $('title').textContent=regions[region]+(admin?' · 前台嵌入链接':' · 公开卡片')
 $('tabs').replaceChildren()
 for(const [id,name] of Object.entries(regions)){
  const b=button(name,()=>{if(!busy&&id!==region)run(async()=>{
   region=id;history.replaceState(null,'','?region='+id);await load()
  })})
  if(id===region)b.setAttribute('aria-current','page')
  $('tabs').append(b)
 }
 if(admin){
  const link=location.origin+'/cards/?region='+region+'&embed=1'
  $('link').href=link;$('link').textContent=link
  $('copylink').onclick=()=>copy(link)
  $('embed').onclick=()=>copy('<iframe title="'+regions[region]+'公开卡片" src="'+link.replace('&','&amp;')+'" width="100%" height="560" style="border:0" loading="lazy" allow="clipboard-write"></iframe>')
 }
 data=demo?{items:[{id:'demo',email:region+'-demo@example.invalid',title:defaultTitle()}]}:await api('cards/'+region);render();note('')
 if(inline){
  inline.style.display=data.items.length?'block':'none'
  inline.querySelector('a').hidden=true
 }
 if(admin)$('add').disabled=false
}
async function unlock(){
 $('login').hidden=true;$('manager').hidden=$('logout').hidden=false;await load()
}
if(admin){
 $('login').onsubmit=e=>{e.preventDefault();run(async()=>{
  const password=$('password').value;$('password').value=''
  await api('login',{username:$('username').value,password});await unlock()
 })}
 $('logout').onclick=()=>run(async()=>{await api('logout',{});lock();note('已退出登录。',true)})
 $('add').onclick=()=>edit(null);$('cancel').onclick=closeEditor;$('reload').onclick=()=>run(load)
 $('editor').onsubmit=e=>{e.preventDefault();save({action:editId?'update':'create',id:editId,title:$('heading').value,email:$('email').value,secret:$('secret').value,guide:$('guide').value,warning:$('warning').value})}
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 lock();run(async()=>{if((await api('session')).authenticated)await unlock();else note('')})
}else if(inline){
 const refresh=()=>run(async()=>{
  try{await load()}catch{
   inline.style.display='block'
   inline.querySelector('a').hidden=false
   note('卡片加载失败，请重试或单独打开。')
   $('list').replaceChildren(button('重试',refresh))
  }
 })
 refresh()
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
}else{
 document.body.classList.toggle('embed',embed);document.body.classList.toggle('standalone',self===top);$('tabs').hidden=embed;run(load)
}

if(!inline&&embed&&self!==top){
 const send=()=>parent.postMessage({type:'tutorial-card-height',region,height:data&&!data.items.length?0:Math.ceil(document.querySelector('main').getBoundingClientRect().height)},location.origin)
 new ResizeObserver(send).observe(document.querySelector('main'))
 window.addEventListener('load',send)
}

if(!admin&&!demo){
 let refreshing=false
 async function sync(){
  if(document.hidden||refreshing||busy||!data)return
  refreshing=true
  const requested=region
  try{
   const next=await api('cards/'+requested)
   if(requested===region&&!busy&&data&&next.revision!==data.revision){
    data=next;render()
    if(inline)inline.style.display=data.items.length?'block':'none'
   }
  }catch{}finally{refreshing=false}
 }
 window.addEventListener('focus',sync)
 if(!inline)document.addEventListener('visibilitychange',sync)
 if(updates)updates.onmessage=e=>{if(e.data?.region===region)sync()}
 setInterval(sync,20000)
}
