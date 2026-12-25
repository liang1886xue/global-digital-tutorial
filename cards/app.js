// The US article participates in normal document flow, without iframe sizing.
const inline=document.getElementById('us-public-cards')
const admin=!inline&&document.body.hasAttribute('data-admin')
let root=document
if(inline){
 const mount=inline.querySelector('[data-card-mount]')
 root=mount.attachShadow({mode:'open'})
 root.innerHTML='<link rel="stylesheet" href="/cards/style.css?v=3-mobile"><div class="embed" style="font:16px/1.6 system-ui,sans-serif;color:#142b4a;text-align:left"><main><nav id="tabs" hidden></nav><header><h2 id="title"></h2><span id="count"></span></header><div id="list"></div><p id="notice" role="status"></p></main></div>'
}
const $=id=>root.getElementById(id)
const regions={us:'美国',hk:'香港',tw:'台湾',jp:'日本',kr:'韩国'}
const query=new URLSearchParams(location.search),embed=!admin&&(query.get('embed')==='1'||self!==top)
let region=!inline&&Object.prototype.hasOwnProperty.call(regions,query.get('region'))?query.get('region'):'us'
let data=null,editId=null,busy=false,timer
function note(s,temporary=false){clearTimeout(timer);$('notice').textContent=s;if(temporary)timer=setTimeout(()=>note(''),3000)}
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
function button(label,fn,cls){const b=el('button',label,cls);b.type='button';b.onclick=fn;return b}
async function copy(text){
 try{await navigator.clipboard.writeText(text);note('已复制到剪贴板。',true)}
 catch{window.prompt('浏览器未允许自动复制，请手动复制。',text)}
}
function lock(){
 $('manager').hidden=$('logout').hidden=true;$('login').hidden=false;$('password').value=''
 $('list').replaceChildren();data=null;closeEditor()
}
async function api(path,body){
 const res=await fetch('/admin-api/'+path,{method:body?'POST':'GET',credentials:admin?'same-origin':'omit',cache:'no-store',redirect:'error',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
 if(res.status===401&&admin)lock()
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
function edit(item){
 if(busy||!data)return
 editId=item?.id??null
 $('formtitle').textContent=regions[region]+' · '+(item?'编辑条目':'新增条目')
 $('heading').value=item?.title||'';$('tag').value=item?.status||'正常';$('text').value=item?.text||''
 $('editor').hidden=false;$('heading').focus()
}
function render(){
 const list=$('list');list.replaceChildren()
 $('count').textContent='共 '+data.items.length+' 条'
 if(!data.items.length)list.append(el('p','该分类暂无内容。'))
 for(const item of data.items){
  const card=el('article',''),row=el('div','','row'),actions=el('div','','actions')
  row.append(el('strong','公开条目 '+(list.children.length+1)),el('span',item.status,'tag'))
  function field(name,text,collapsed){
   const line=el('div','','field'),value=el('span',text,'value')
   const copyBtn=button('复制',()=>copy(text),'primary')
   copyBtn.setAttribute('aria-label','复制'+name)
   line.append(el('span',name,'label'),value)
   if(collapsed){
    value.id='note-'+item.id;value.hidden=true
    const hint=el('span','已收起','hint')
    const toggle=button('查看',()=>{
     value.hidden=!value.hidden;hint.hidden=!value.hidden
     toggle.textContent=value.hidden?'查看':'收起'
     toggle.setAttribute('aria-expanded',String(!value.hidden))
    })
    toggle.setAttribute('aria-controls',value.id);toggle.setAttribute('aria-expanded','false')
    line.append(hint,toggle)
   }
   line.append(copyBtn);return line
  }
  card.append(row,field('字段A',item.title,false),field('字段B',item.text,true))
  if(admin)actions.append(button('编辑',()=>edit(item)),button('删除',()=>{
   if(!busy&&confirm('确定删除「'+item.title+'」？'))save({action:'delete',id:item.id})
  },'delete'))
  if(admin)card.append(actions);list.append(card)
 }
}
function save(payload){return run(async()=>{
 data=await api('cards/'+region,{...payload,revision:data.revision})
 closeEditor();render();note('已保存，前台同步可能稍有延迟。',true)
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
  $('embed').onclick=()=>copy('<iframe title="'+regions[region]+'公开卡片" src="'+link.replace('&','&amp;')+'" width="100%" height="440" style="border:0" loading="lazy" allow="clipboard-write"></iframe>')
 }
 data=await api('cards/'+region);render();note('')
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
 $('editor').onsubmit=e=>{e.preventDefault();save({action:editId?'update':'create',id:editId,title:$('heading').value,status:$('tag').value,text:$('text').value})}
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
 document.body.classList.toggle('embed',embed);$('tabs').hidden=embed;run(load)
}

if(!inline&&embed&&self!==top){
 const send=()=>parent.postMessage({type:'tutorial-card-height',region,height:data&&!data.items.length?0:Math.ceil(document.querySelector('main').getBoundingClientRect().height)},location.origin)
 new ResizeObserver(send).observe(document.querySelector('main'))
 window.addEventListener('load',send)
}
