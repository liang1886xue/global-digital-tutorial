/* Pure publishing transforms, shared by the editor and its tests. */
(function(root){
'use strict';
const BASE='https://misheng88.cn', CATS={software:'海外软件教程',accounts:'账号注册指南',security:'账号安全',tools:'实用工具',faq:'常见问题',exchanges:'交易所教程'};
const PLATFORMS={okx:'OKX（欧易）',binance:'币安（Binance）',htx:'火币（HTX）',gateio:'Gate.io'};
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;');
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const urlFor=slug=>'/articles/'+slug+'/';
const validSlug=s=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&s.length<=80;
const validImage=p=>/^\/assets\/images\/cms\/[a-z0-9-]+\/[a-f0-9]{32}\.(webp|jpg|png)$/.test(p);
const isAppleCardLine=s=>/^(?:\[apple-id-card\]|apple-id-card)$/.test(String(s).trim());
const appleCard=()=>'<section class="ms-apple-card" data-apple-id-card aria-label="共享美区 Apple ID 账号卡片"><div class="ms-ac-heading"><h3>共享美区 Apple ID</h3><span class="ms-ac-pill" data-apple-status role="status">查询状态中</span></div><ol class="ms-ac-instructions"><li>请先阅读下方的 <strong>App Store 登录教程</strong>，使用本人有权使用的 Apple 账户查找并下载所需应用。</li><li>请在 <strong>App Store 内完成登录</strong>，不要将他人账户登录为设备主账号；遇到安全验证请按 Apple 官方提示处理。</li></ol><p class="ms-ac-description">公开账号无需登录即可查看和复制。</p><div class="ms-ac-record" data-apple-public-email><div class="ms-ac-field"><span class="ms-ac-label">账号</span><span class="ms-ac-value" data-public-email-value>暂未公开账号</span><button type="button" class="ms-ac-action" data-public-email-copy disabled>复制</button></div><p class="ms-ac-status" data-public-email-message role="status"></p></div><div class="ms-ac-record" data-apple-owner hidden></div><div class="ms-ac-meta" data-apple-updated>更新时间：读取中…</div><p class="ms-ac-status" data-apple-contact-message role="status"></p><div class="ms-ac-tip"><strong>安全提醒</strong><p>请勿将他人 Apple 账户用于 iCloud、“查找”或设备主账号。</p><p>如遇登录异常或账号锁定，请停止重复尝试，联系账号持有人。状态由站长维护，不代表实时登录验证。</p></div></section>';
const summary=s=>s.split('\n').map(l=>l.trim()).filter(l=>l&&l!=='[us-account-demo]'&&!isAppleCardLine(l)&&!/^#|^!\[/.test(l)).join(' ').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/^[-*]\s+|^\d+\.\s+/,'').slice(0,155).trim();
function safeLink(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname!=='misheng88.cn'&&u.hostname!=='www.misheng88.cn'?u.href:null}catch{return null}}
function inline(s){
 let result='',last=0;
 const re=/\[([^\]\n]+)\]\((https:\/\/[^\s)]+|\/articles\/us-apple-id-[a-z0-9-]+\/)\)/g;
 for(const m of s.matchAll(re)){result+=esc(s.slice(last,m.index));const local=m[2].startsWith('/articles/')&&usGuides.has(m[2].split('/')[2]);
 const url=local?null:safeLink(m[2]);result+=local?'<a href="'+esc(m[2])+'">'+esc(m[1])+'</a>':url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(m[1])+'</a>':esc(m[0]);last=m.index+m[0].length}
 return result+esc(s.slice(last));
}
function renderBody(body,imageMap={}){
 let html=[],list=null,paragraph=[],heading=0;
 function flush(){if(paragraph.length){html.push('<p>'+paragraph.map(inline).join('<br>')+'</p>');paragraph=[]}if(list){html.push('</'+list+'>');list=null}}
 for(const line of body.replace(/\r/g,'').split('\n')){
 const l=line.trim(); if(!l){flush();continue}
 if(l.trim()==='[us-account-demo]')continue;
 if(isAppleCardLine(l)){flush();html.push(appleCard());continue}
 const hdr=l.match(/^(#{1,6})\s+(.+)$/),pic=l.match(/^!\[([^\]\n]+)\]\(([^)]+)\)$/),li=l.match(/^([-*]|\d+\.)\s+(.+)$/);
 if(hdr){flush();const tag=hdr[1].length<=2?'h2':'h3';html.push('<'+tag+' id="section-'+(++heading)+'">'+inline(hdr[2])+'</'+tag+'>')}
 else if(pic&&validImage(pic[2])){flush();html.push('<figure class="tutorial-figure"><img src="'+esc(imageMap[pic[2]]||pic[2])+'" alt="'+esc(pic[1])+'" loading="lazy" decoding="async"><figcaption>'+esc(pic[1])+'</figcaption></figure>')}
 else if(li){if(paragraph.length)flush();const kind=/^\d/.test(li[1])?'ol':'ul';if(list!==kind){flush();html.push('<'+kind+'>');list=kind}html.push('<li>'+inline(li[2])+'</li>')}
 else {if(list)flush();paragraph.push(l)}
 }
 flush();return html.join('\n');
}
function normalize(d){
 const title=d.title.trim(),body=d.body.trim(),slug=d.slug.trim(),description=d.description.trim()||summary(body);
 if(title.length<5||title.length>100)throw Error('标题需要 5–100 个字符。');
 if(body.length<60)throw Error('请填写至少 60 字的实用正文。');
 if(!validSlug(slug))throw Error('网址短名只能使用小写英文字母、数字和连字符。');
 if(!description||description.length<15||description.length>180)throw Error('SEO 描述需要 15–180 个字符。');
 if(!Object.hasOwn(CATS,d.category)||d.category==='exchanges')throw Error('请选择有效分类。');
 const keywords=(d.keywords||title).split(/[,，、]/).map(x=>x.trim()).filter(Boolean).slice(0,12);if(!keywords.length)keywords.push(title);
 return {title,body,slug,category:d.category,description,keywords,datePublished:/^\d{4}-\d{2}-\d{2}$/.test(d.datePublished||'')?d.datePublished:today(),date:today(),readTime:'约 '+Math.max(1,Math.ceil(body.length/400))+' 分钟'};
}
function schema(d){
 const canonical=BASE+urlFor(d.slug),org={'@type':'Organization','@id':BASE+'/#organization',name:'米盛 · 全球数字教程',url:BASE+'/'};
 return JSON.stringify({'@context':'https://schema.org','@graph':[{'@type':'Article','@id':canonical+'#article',mainEntityOfPage:{'@type':'WebPage','@id':canonical},headline:d.title,description:d.description,datePublished:d.datePublished,dateModified:d.date,inLanguage:'zh-CN',author:org,publisher:org,isPartOf:{'@id':BASE+'/#website'}},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'首页',item:BASE+'/'},{'@type':'ListItem',position:2,name:'教程中心',item:BASE+'/articles/'},{'@type':'ListItem',position:3,name:d.title,item:canonical}]}]}).replace(/</g,'\\u003c');
}
// Only these five guides use the public regional card layout.
const regionGuides=new Map([
 ['tutorial-20261224-49c0fe32','us'],
 ['apple-id-hk-app-store-login','hk'],
 ['apple-id-tw-app-store-login','tw'],
 ['apple-id-jp-app-store-login','jp'],
 ['apple-id-kr-app-store-login','kr']
]);
const regionLabels={us:'美区',hk:'香港',tw:'台湾',jp:'日本',kr:'韩国'};
const regionCSS='<link rel="stylesheet" href="/assets/region-guide.css">';
const shopCSS='<link rel="stylesheet" href="/assets/misheng-store.css?v=20261225-choice">';
// The US guide has a separate visible lead and SEO description.
function pageIntro(d){
 return regionGuides.get(d.slug)==='us'?'图解如何在 iPhone 或 iPad 上切换到美区 App Store、登录 Apple ID 和下载应用。遇到验证或更新问题，可查看文末的排查步骤。':d.description;
}
const pilotCSS='<link rel="stylesheet" href="/assets/pilot-guide.css?v=1">';
// Each step names its target heading as well as its position. Never guess after an edit.
const regionPilots={
 us:{
  lead:"只想下载美区应用？先确认要切换的是商店账号。",
  steps:[
   [1, "如何在 iPhone 上退出 Apple ID？", "退出前先看位置", "从 App Store 头像进入，保留 iCloud 登录"],
   [2, "如何登录自己的美区 Apple ID？", "登录后找应用", "核对当前商店和应用开发者"],
   [4, "登录、下载或更新失败怎么办？", "更新时又要验证", "先确认最初用哪个账号下载"]
  ],
  tip:"下载新应用和更新旧应用，可能需要不同的账号。",
  limit:"Apple 建议不要共用账户。请使用本人账户，不向他人提供密码或验证码。只切换 App Store，保留本人 iCloud 登录。先备份重要数据，不要直接删除存有草稿的应用。",
  figure:"<!-- P0-FIG tutorial-20261224-49c0fe32.webp | 标注更新时提示的账户位置，遮住完整邮箱、头像和验证码。 -->",
  scene:"确认目标应用在美区上架后，再对照账号的使用范围和更新要求。",
  shop:"https://haiwaizhanghao.cn/products/apple-id-us-private",
  label:"查看美区下载账号规格 →",
  next:"/articles/us-apple-id-purchase-download-guide/",
  nextLabel:"购买前检查 →",
 },
 hk:{
  lead:"商店显示繁体中文，怎么确认自己在港区？",
  steps:[
   [2, "登录前先确认商店地区", "先看账户地区", "对照商店信息，别只看界面语言"],
   [4, "如何登录自己的香港 Apple ID", "切换到香港商店", "从商店入口登录本人有权使用的账号"],
   [5, "港区 App Store 搜索与下载注意事项", "搜不到同名应用", "用开发者名称和官方链接交叉核对"]
  ],
  tip:"香港和台湾商店都可能显示繁体中文，应用名称也可能不同。",
  limit:"需要更新已购应用时，先核对原购买账号。不要退出设备主账号。",
  figure:"<!-- P0-FIG apple-id-hk-app-store-login.webp | 在香港商店的公开详情页标注开发者和应用名称，避开个人资料。 -->",
  scene:"确认应用在香港商店上架后，可到下载分类核对是否有港区选项。",
  shop:"https://haiwaizhanghao.cn/categories/apple-app-id",
  label:"查看商店地区选项 →",
  next:"/articles/apple-appstore-switch-account/",
  nextLabel:"切换商店账号 →",
 },
 tw:{
  lead:"看到「取得」和「訂閱」，先分清要进行的操作。",
  steps:[
   [5, "台区 App Store 搜索与下载注意事项", "看懂商店按钮", "先核对开发者和应用内购买说明"],
   [2, "登录前先确认商店地区", "确认是不是台区", "从账户地区判断，别只看繁体界面"],
   [4, "如何登录自己的台湾 Apple ID", "登录后再核对", "确认当前商店与目标应用相符"]
  ],
  tip:"下载应用和开通应用里的付费服务是两步。",
  limit:"若出现账单验证，请核对本人付款资料，不要借用他人信息。",
  figure:"<!-- P0-FIG apple-id-tw-app-store-login.webp | 用台区应用公开页面标注「取得」和订阅说明，去除个人信息。 -->",
  scene:"只需要下载台区应用时，可先比较商店地区，不必先开通应用内订阅。",
  shop:"https://haiwaizhanghao.cn/categories/apple-app-id",
  label:"查看商店地区选项 →",
  next:"/articles/app-store-download-fix/",
  nextLabel:"排查下载失败 →",
 },
 jp:{
  lead:"日区搜不到应用？先试日文正式名称。",
  steps:[
   [5, "日区 App Store 搜索与下载注意事项", "用日文名查找", "对照开发者和「入手」按钮"],
   [2, "登录前先确认商店地区", "检查商店地区", "核对账号地区，避免只改手机语言"],
   [6, "常见问题排查", "下载时弹出提示", "按报错区分验证、兼容性和下载问题"]
  ],
  tip:"看见「入手」也要留意应用内购买说明。",
  limit:"没看懂订阅周期或付款提示时，先不要确认。换区不会改变设备兼容性。",
  figure:"<!-- P0-FIG apple-id-jp-app-store-login.webp | 标注日文名称、开发者和「入手」按钮，遮住头像与支付信息。 -->",
  scene:"查到日区应用详情后，先看设备要求，再到下载分类核对日区选项。",
  shop:"https://haiwaizhanghao.cn/categories/apple-app-id",
  label:"查看商店地区选项 →",
  next:"/articles/apple-appstore-change-region/",
  nextLabel:"核对改区条件 →",
 },
 kr:{
  lead:"先分清是找不到应用，还是装好后无法使用。",
  steps:[
   [5, "韩区 App Store 搜索与下载注意事项", "韩文名称怎么查？", "从开发者官网核对应用名称和商店链接"],
   [2, "登录前先确认商店地区", "确认商店地区", "核对当前 Apple 账户所属地区"],
   [6, "常见问题排查", "下载或验证失败", "按页面提示检查设备和服务要求"]
  ],
  tip:"商店能下载，不代表应用内的身份或年龄验证已经完成。",
  limit:"如果卡在应用内资格审核，请先查开发者要求，不要反复更换商店账号。",
  figure:"<!-- P0-FIG apple-id-kr-app-store-login.webp | 标注韩国商店的韩文应用名和开发者名称，不展示用户账号。 -->",
  scene:"如果问题仅在商店地区，确认应用在韩区上架后再比较下载选项。",
  shop:"https://haiwaizhanghao.cn/categories/apple-app-id",
  label:"查看商店地区选项 →",
  next:"/articles/app-store-download-fix/",
  nextLabel:"检查兼容性 →",
 },
};
function regionPanel(p){
 const steps=p.steps.map(([n,,title,hint],i)=>
  '<li><a href="#'+(p.stepIds?.[i]||"section-"+n)+'"><b>0'+(i+1)+' ↗</b><strong>'+esc(title)+'</strong><span>'+esc(hint)+'</span></a></li>');
 return '<section class="p0-panel" aria-label="先自查 · 3 步">'+
  '<span class="p0-kicker">先自查 · 3 步</span><strong class="p0-lead">'+esc(p.lead)+'</strong>'+
  '<ol>'+steps.join('')+'</ol><p class="p0-tip"><strong>容易忽略</strong>　'+esc(p.tip)+'</p>'+
  '<p class="p0-limit">'+esc(p.limit)+'</p></section>';
}
function regionFooter(p,slug){
 const url=p.shop+'?utm_source=misheng88.cn&utm_medium=referral&utm_campaign=tutorials&utm_content=end_'+slug;
 return '<div class="ms-promo p0-route" data-context-cta><div><span>米盛商城 · 推广</span>'+esc(p.scene)+'</div>'+
  '<a class="ms-go" href="'+esc(url)+'" rel="sponsored noopener noreferrer" target="_blank" data-shop-target="apple-id">'+esc(p.label)+'</a></div>'+
  '<nav class="p0-back" aria-label="下一步"><a href="/articles/apple-id/">← Apple ID 教程</a>'+
  '<a href="'+esc(p.next)+'">'+esc(p.nextLabel)+'</a></nav>';
}
function regionFix(rows){
 const header=rows[0].map(cell=>'<th scope="col">'+esc(cell)+'</th>').join('');
 const body=rows.slice(1).map(([problem,action])=>'<tr><th scope="row">'+esc(problem)+'</th><td>'+esc(action)+'</td></tr>').join('');
 return '<table class="region-fix"><thead><tr>'+header+'</tr></thead><tbody>'+body+'</tbody></table>';
}
function regionBody(d,region,imageMap,preview=false){
 const lines=d.body.split(/\r?\n/).filter(line=>!isAppleCardLine(line));
 const p=regionPilots[region];
 const card='<div id="'+region+'-public-cards" data-note-region="'+region+'" style="display:block;width:100%;min-width:0;scroll-margin-top:92px">'+
  '<div data-card-mount></div><a href="/cards/?region='+region+'&amp;embed=1">单独打开'+regionLabels[region]+'卡片</a></div>';
 const render=rows=>renderBody(rows.join('\n'),imageMap);
 const us=region==='us';
 const heading=us?'## 登录、下载或更新失败怎么办？':'## 常见问题排查';
 const start=lines.findIndex(line=>line.trim()===heading);
 let content;
 if(us){
  let offset=start+1;
  while(offset<lines.length&&!lines[offset].trim())offset++;
  let stop=offset;
  while(stop<lines.length&&lines[stop].includes('\t'))stop++;
  const rows=lines.slice(offset,stop).map(line=>line.split('\t').map(cell=>cell.trim()));
  // Only migrate the known legacy opening. Preserve custom text.
  const first=lines.findIndex(line=>line.trim());
  if(lines[first]?.trim()==="想在 iPhone 或 iPad 上下载美区 App Store 的应用？你可以先阅读下方的登录教程，也可以选择[购买独享美区 Apple ID](https://haiwaizhanghao.cn/categories/apple-app-id?utm_source=misheng88.cn&utm_medium=referral&utm_campaign=tutorials&utm_content=intro_tutorial-20261224-49c0fe32)。本文介绍如何退出当前商店账号并登录美区账号。")lines[first]="下面用 iPhone 和 iPad 演示如何退出当前 App Store 账号、登录美区商店并查找应用。";
  const before=render(lines.slice(0,offset));
  const after=lines.slice(stop);
  if(start>0&&rows.length>=6&&rows[0].join('\t')==='看到的问题\t建议操作'&&
     rows.every(row=>row.length===2&&row.every(Boolean))&&
     after.some(line=>line.trim())&&!after.some(line=>line.includes('\t')||/^\s*#/.test(line))){
   content=before+'<div class="p0-scroll" role="region" aria-label="常见问题排查表" tabindex="0">'+
    regionFix(rows)+'</div>'+render(after);
  }
 }else{
  const help=lines.findIndex(line=>line.trim()==='## 官方帮助');
  const checks=lines.slice(start+1,help).filter(line=>line.trim());
  if(start>0&&help>start&&checks.length>=5&&checks.every(line=>/^\s*[-*]\s+\S/.test(line))){
   content=render(lines);
  }
 }
 if(/<a href="https:\/\/(?:www\.)?haiwaizhanghao\.cn\.?(?::\d+)?\//i.test(content||'')){
  const warning='正文已有商城链接，请核对旧入口。文末会自动生成地区商城入口。';
  if(preview)return '<p role="alert">'+warning+'</p>';
  throw Error(warning);
 }
 const targets=p.steps.map(([n,title])=>'<h2 id="section-'+n+'">'+esc(title)+'</h2>');
 const valid=content?.startsWith('<p>')&&targets.every(h=>content.includes(h));
 if(!valid){
  const warning='请检查首段、自查目标章节及排错小节，地区模板未能完整生成。';
  if(preview)return '<p role="alert">'+warning+'</p>'+card+render(lines);
  throw Error(warning);
 }
 const figureHeading=targets[p.steps.findIndex(([n])=>n===(us?4:5))];
 return content.replace('</p>',()=>'</p>\n'+card)
  .replace(figureHeading,()=>figureHeading+'\n'+p.figure);
}
function banner(slug){
 const regional=regionGuides.has(slug);
 const action=regional?'自动发货直通':'了解详情';
 const target=regional?'categories/apple-app-id':'';
 return '<div class="ms-promo ms-banner" role="region" aria-label="米盛商城推荐方案"><span class="ms-banner-logo" aria-hidden="true"></span><span class="ms-banner-body"><strong class="ms-banner-title">米盛商城 | 海外App应用账号</strong><span class="ms-banner-icons" role="img" aria-label="App Store、Telegram、Google、Instagram、TikTok、ChatGPT、X、Facebook"></span></span><a class="ms-go" href="https://haiwaizhanghao.cn/'+target+'?utm_source=misheng88.cn&amp;utm_medium=referral&amp;utm_campaign=tutorials&amp;utm_content='+(regional?'banner_':'')+slug+'" target="_blank" rel="sponsored noopener noreferrer" aria-label="'+action+' · 米盛商城（新窗口打开）">'+action+' ↗</a><span class="ms-banner-ad">推荐方案</span></div>'}
function renderPreviewBody(d,imageMap){
 const guide=usGuides.get(d.slug);
 if(guide){
  try{return usStoreCSS+usTableCSS.replace(/\.(article-main|compare|shop-ref)\b/g,'.p0 .$1')+pilotCSS+'<div class="p0"><div class="article-main">'+usGuideContent(d,guide,imageMap)+'</div></div>'}
  catch(error){return '<p role="alert">'+esc(error.message)+'</p>'}
 }
 const region=regionGuides.get(d.slug);
 if(!region)return '<div class="ad-preview">米盛商城 | 海外App应用账号 · 推荐方案</div>'+renderBody(d.body,imageMap);
 const p=regionPilots[region],body=regionBody(d,region,imageMap,true);
 if(body.startsWith('<p role="alert">'))return body;
 return shopCSS+regionCSS+pilotCSS+'<div class="p0">'+regionPanel(p)+
  '<div class="article-content">'+body+'</div>'+regionFooter(p,d.slug)+'</div>';
}
// Dedicated US buying guides. Keep these separate from card-bearing regional pages.
const usProduct='https://haiwaizhanghao.cn/products/apple-id-us-private';
const usGuides=new Map([
 ["us-apple-id-security-question-change",{
  lead:"看到“可改密保”，先确认哪些资料需要原号码验证。",
  steps:[
   [2, "商品写着“可改密保”，还需要问什么？", "下单前要问什么？", "逐项核对密保、邮箱和受信任号码"],
   [3, "准备改密码和密保，先做哪一步？", "准备修改资料", "先看当前验证条件，再决定操作顺序"],
   [4, "验证发到了陌生号码，怎么办？", "验证发到陌生号码？", "暂停操作，核对现有的恢复方式"]
  ],
  tip:"改完密码后，受信任号码可能仍是原来的号码。",
  limit:"不要向他人发送验证码、密保答案或完整的账户截图。",
  figure:"<!-- P0-FIG us-apple-id-security-question-change.webp | 用空白核对表列出密码、密保、邮箱、受信任号码，不填写实际资料。 -->",
  figureSection:2,
  scene:"下单前，把你必须能修改的项目和商品说明逐项对照。未写明的权限先问清楚。",
  label:"查看资料修改范围 →",
  next:"/articles/us-apple-id-first-login-verification/",
  nextLabel:"首次登录验证 →",
  oldMid:"点击下方链接，查看这款账号列出的密码和密保修改范围。",
  oldEnd:"想确认这款账号是否符合你的使用需求，点击下方链接查看详情。",
 }],
 ["us-apple-id-app-update-device-change",{
  lead:"先别清空旧手机，确认新设备能打开常用应用。",
  steps:[
   [1, "美区 Apple ID 应用更新时，为什么弹出另一个邮箱？", "更新时出现陌生邮箱", "先查最初下载应用的商店账号"],
   [2, "换机前，在旧手机上做一次小检查", "还没换机", "在旧设备上核对下载记录和资料备份"],
   [4, "新手机有图标，点进去却下载不了", "新手机只剩图标", "分清重新下载失败和数据恢复问题"]
  ],
  tip:"新手机上出现应用图标，不等于应用和数据都已恢复。",
  limit:"换账号不能转移旧账号的购买记录。清空旧机前先确认重要数据可用。",
  figure:"<!-- P0-FIG us-apple-id-app-update-device-change.webp | 对比等待下载和已完成安装的图标状态，裁去通知、头像和个人应用。 -->",
  figureSection:4,
  scene:"需要为以后下载新应用做准备？先看账号的使用范围。旧应用更新请先查原下载账号。",
  label:"查看美区下载账号说明 →",
  next:"/articles/app-store-redownload-purchased-apps/",
  nextLabel:"重新下载已购应用 →",
  oldMid:"如果还打算下载其他应用，可以点击下方链接查看美区账号的管理权限。换一个账号不能替代旧应用的购买记录。",
  oldEnd:"准备换机或重新下载应用，可以点击下方链接查看账号使用范围与相关规则。",
 }],
 ["us-apple-id-first-login-verification",{
  storeImage:"<figure class=\"tutorial-figure\" style=\"max-width:572px;margin:24px auto;box-sizing:border-box\"><img src=\"/assets/screenshots/us-apple-id-first-login-verification.webp\" alt=\"App Store 右上角的账户入口\" width=\"572\" height=\"240\" loading=\"lazy\" decoding=\"async\" style=\"width:100%;height:auto;display:block;cursor:zoom-in\"><figcaption style=\"font-size:14px;text-align:center;line-height:1.65;padding-top:8px\">站内截图 · 在 App Store 的 Today 页点右上角头像，核对购买账号。 · 点击放大</figcaption></figure>",
  checkImage:"<figure class=\"tutorial-figure\" style=\"max-width:540px;margin:24px auto;box-sizing:border-box\"><img src=\"/assets/screenshots/apple-check-guide.svg\" alt=\"收到登录请求怎么办？，确认是否刚刚发起登录，是本人操作 → 核对后允许，非本人或存疑 → 不允许（示意图）\" width=\"720\" height=\"468\" loading=\"lazy\" decoding=\"async\" style=\"width:100%;height:auto;display:block;cursor:zoom-in\"><figcaption style=\"font-size:14px;text-align:center;line-height:1.65;padding-top:8px\">步骤示意图 · 不要把验证码交给他人 · 点击放大</figcaption></figure>",
  checkAfter:"如果是自己刚发起的登录，按[Apple 双重认证说明](https://support.apple.com/zh-cn/102660)检查受信任设备或电话号码。号码尾号陌生且无法核实时，先停止操作。",
  stepIds:["store-entry",null,"read-prompt"],
  checkFigure:"<!-- P0-FIG apple-check.webp | 仅截本人测试账号的提示标题和按钮，覆盖完整邮箱、受信任号码和六位码。 -->",
  lead:"先看提示要你做什么，别急着重置密码。",
  steps:[
   [1, "美区 Apple ID 首次登录验证失败，先检查这三个地方", "看入口", "确认打开的是 App Store 账户页。"],
   [1, "美区 Apple ID 首次登录验证失败，先检查这三个地方", "查输入", "检查邮箱和密码首尾是否多了空格。"],
   [5, "登录仍然失败，怎样反馈问题更有效？", "记提示", "分清密码错误、验证码和账户锁定。"]
  ],
  tip:"复制邮箱时，末尾的空格很难看出来。先检查输入，再决定要不要重试。",
  limit:"不要把他人账户登录到设备设置或 iCloud。遇到账户锁定，停止连续尝试。",
  figure:"<!-- P0-FIG us-apple-id-first-login-verification.webp | App Store 头像入口与验证提示。遮住邮箱、设备名和验证码。 -->",
  figureSection:1,
  scene:"仅在考虑新账号时查看规格。原账号验证失败请先按上文处理。",
  label:"查看美区账号说明 →",
  next:"/articles/apple-account-locked-disabled/",
  nextLabel:"账户被锁定怎么办 →",
  oldMid:"如果你准备另选下载账号，点击下方链接查看可修改的资料。现有账户的验证问题仍需单独处理。",
  oldEnd:"如果你正在挑选用于下载美区应用的账号，可以点击下方链接，查看这款商品的使用范围、密保权限及购买规则。",
  figureAfter:"如果购买账号的目的是下载美区应用，可以直接打开 App Store，点击右上角的头像，查看当前登录的账号。",
 }],
 ["us-apple-id-purchase-download-guide",{
  lead:"先确认目标应用能下载，再比较账号规格。",
  steps:[
   [1, "美区 Apple ID 购买前，先确认目标应用能不能下载", "搜不到目标应用", "检查商店上架情况和系统要求"],
   [3, "个人带密保、可改密码及密保，具体是什么意思？", "哪些资料能改？", "分清密码、密保与恢复方式的权限"],
   [5, "应用下载完成后，账号资料还要留着吗？", "换机后还要更新？", "确认以后重新下载时能否完成验证"]
  ],
  tip:"能改密码，不代表邮箱、手机号和所有恢复方式都能修改。",
  limit:"若应用本身不兼容，换账号也解决不了。请保留自己的 iCloud 登录。",
  figure:"<!-- P0-FIG us-apple-id-purchase-download-guide.webp | 截取应用商品页中的兼容性和系统版本要求，标注商店地区，隐藏个人资料。 -->",
  figureSection:1,
  scene:"已确认应用在美区上架且设备兼容？下单前再核对可修改的资料和使用规则。",
  label:"查看美区账号规格 →",
  next:"/articles/us-apple-id-first-login-verification/",
  nextLabel:"首次登录验证 →",
  oldMid:"如果你已经选好需要下载的应用，可以点击下方链接，查看这款账号的使用范围和密保修改说明。",
  oldEnd:"想省去自行注册的准备工作，点击下方链接查看美区账号的具体规格与购买规则。",
 }],
 ["us-apple-id-private-vs-shared",{
  lead:"先想清楚：这款应用以后还要更新或换机重装吗？",
  steps:[
   [3, "便宜共享号、成品号和自己注册，哪种更适合你？", "比较三种方案", "按使用频率和管理需求看对比表"],
   [2, "能改密码和能改密保，为什么要分开看？", "看清能改哪些资料", "把密码、密保和恢复方式分开核对"],
   [5, "经常更新应用的用户，还要留意哪些细节？", "准备长期用", "确认以后更新时还能完成验证"]
  ],
  tip:"能登录一次，不代表换机时还能通过验证。",
  limit:"有重要数据的应用别急着卸载。保留自己的 iCloud 登录。",
  figure:"<!-- P0-FIG us-apple-id-private-vs-shared.webp | 标出三种方案在后续更新和恢复权限上的区别，避免展示账号资料。 -->",
  figureSection:3,
  scene:"已经确定要在美区下载？先对照自己需要的管理权限，再看商品说明。",
  label:"核对美区账号规格 →",
  next:"/articles/us-apple-id-security-question-change/",
  nextLabel:"核对密保权限 →",
  oldMid:"如果你更关注密码和密保能否自行修改，可以点击下方链接查看商品标明的具体权限。",
  oldEnd:"如果你希望减少自行注册的麻烦，同时重视密码和密保管理，点击下方链接查看对应商品的详细规则。",
 }],
]);
const usStoreCSS='<link rel="stylesheet" href="/assets/misheng-store.css?v=20261220-support">';
const usTableCSS='<style>.article-main{min-width:0}.compare{max-width:100%;overflow-x:auto;margin:1.3em 0}.compare table{width:100%;min-width:34rem;border-collapse:collapse;table-layout:fixed}.compare th,.compare td{border:1px solid #cbd5e1;padding:.8em;text-align:left;vertical-align:top}.compare th,.shop-ref{background:#f1f6fb;color:#122b44}.shop-ref{padding:1em;border-radius:12px}.shop-ref small{color:#52677c}.shop-ref a{font-weight:700;overflow-wrap:anywhere}</style>';

function usComparison(lines){
 const rows=lines.map(line=>line.slice(1,-1).split('|').map(cell=>cell.trim()));
 if(rows.length!==7||!lines.every(line=>line.endsWith('|'))||
    !rows.every(row=>row.length===3&&row.every(Boolean))||!rows[1].every(cell=>/^-{3,}$/.test(cell))){
  throw Error('请检查三列对比表的表头、分隔行和五行内容。');
 }
 const head=rows[0].map(cell=>'<th scope="col">'+esc(cell)+'</th>').join('');
 const body=rows.slice(2).map(row=>'<tr>'+row.map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('');
 return '<div class="compare" role="region" tabindex="0" aria-label="'+esc(rows[0].join("、"))+'">'+
  '<table><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table></div>';
}

function usGuideContent(d,p,imageMap){
 const blocks=d.body.replace(/\r/g,'').trim().split(/\n[ \t]*\n+/).map(s=>s.trim());
 // Accept only the two configured product links, in their designated positions.
 const midLabel='查看美区 Apple ID 规格与改密保说明';
 const endLabel='查看美区 Apple ID 详情与规则';
 const midIndex=blocks.indexOf('👉 ['+midLabel+']('+usProduct+')');
 const endIndex=blocks.indexOf('👉 ['+endLabel+']('+usProduct+')');
 if(midIndex<2||!blocks[midIndex-2].startsWith('|')||blocks[midIndex-1]!==p.oldMid||
    endIndex!==blocks.length-1||blocks[endIndex-1]!==p.oldEnd){
  throw Error('请保留表格后及文末的商城引导句和原商品链接。');
 }
 blocks.splice(endIndex-1,2);
 blocks.splice(midIndex-1,2);
 if(blocks.some(b=>/haiwaizhanghao\.cn/i.test(b)||b.split('\n').some(isAppleCardLine))){
  throw Error('请核对正文中手动修改的商城入口或卡片，已暂停生成。');
 }
 const tables=blocks.filter(b=>b.startsWith('|'));
 if(tables.length!==1)throw Error('请保留一张完整的三列表格。');
 const table=usComparison(tables[0].split('\n').map(s=>s.trim()));
 const rawTable=renderBody(tables[0]);
 let body=renderBody(blocks.filter(Boolean).join('\n\n'),imageMap);
 if(!body.includes(rawTable))throw Error('无法定位三列表格。');
 // Only promote leading emphasis in escaped paragraph/list text, never in attributes.
 const productLink=position=>esc(usProduct+'?utm_source=misheng88.cn&utm_medium=referral&utm_campaign=tutorials&utm_content='+position+'_'+d.slug);
 const middle='<p>'+esc(p.oldMid)+'</p><p class="shop-ref"><small>商城推广</small> 👉 <a href="'+productLink('mid')+'" target="_blank" rel="sponsored noopener noreferrer">'+midLabel+'</a></p>';
 body=body.replace(rawTable,()=>table+'\n'+middle)
  .replace(/(<(?:p|li)>)\*\*([^*<\n]+)\*\*/g,'$1<strong>$2</strong>');
 const heading=(n,title)=>'<h2 id="section-'+n+'">'+esc(title)+'</h2>';
 if(!p.steps.every(([n,title])=>body.includes(heading(n,title)))){
  throw Error('自查步骤与正文章节不一致，请核对章节标题和顺序。');
 }
 const [section,title]=p.steps.find(([n])=>n===p.figureSection);
 const paragraph='<p>'+esc(p.figureAfter)+'</p>';
 const marker=p.figureAfter&&body.includes(paragraph)?paragraph:heading(section,title);
 if(!p.stepIds)body=body.replace(marker,()=>marker+'\n'+p.figure);
 if(p.stepIds){
  const targets=[
   ['<p><strong>2. 是否选对了登录入口</strong></p>',p.stepIds[0]],
   ['<p><strong>3. 屏幕上具体提示了什么</strong></p>',p.stepIds[2]]
  ];
  const next='<h2 id="section-2">';
  let last=body.indexOf('<h2 id="section-1">');
  for(const [tag,id] of targets){
   const pos=body.indexOf(tag);
   if(pos<=last||pos!==body.lastIndexOf(tag)||pos>=body.indexOf(next))
    throw Error('请核对首次登录自查段落及顺序。');
   body=body.replace(tag,()=>tag.replace('<p>','<p id="'+id+'">'));
   last=pos;
  }
  const attach=(tag,from,to,note,figure)=>{
   const pos=body.indexOf(tag);
   if(pos<0||pos!==body.lastIndexOf(tag)||body.indexOf(from)<0||
      pos<=body.indexOf(from)||pos>=body.indexOf(to))
    throw Error('请核对首次登录配图对应段落及顺序。');
   body=body.replace(tag,()=>tag+'\n'+note+'\n'+figure);
  };
  attach(paragraph,'id="store-entry"','id="read-prompt"',p.figure,p.storeImage);
  attach(renderBody(p.checkAfter),next,'<h2 id="section-3">',p.checkFigure,p.checkImage);
 }
 return regionPanel(p)+'<div class="article-notice">本站为独立教程网站，并非文中第三方平台的官方网站。功能、界面、地区资格和系统要求可能变化，请以实际所在地适用规则和平台官方最新说明为准。本站不会索取密码、验证码、恢复码、私钥或助记词。</div>'+
  '<div class="article-content" data-article-content>'+body+'</div>'+
  '<div class="ms-promo p0-route" data-context-cta><div><span>米盛商城 · 推广</span>'+esc(p.scene)+'</div>'+
  '<a class="ms-go" href="'+productLink('end')+'" rel="sponsored noopener noreferrer" target="_blank">'+endLabel+'</a></div>'+
  '<nav class="p0-back" aria-label="下一步"><a href="/articles/apple-id/">← Apple ID 教程</a>'+
  '<a href="'+esc(p.next)+'">'+esc(p.nextLabel)+'</a></nav>';
}

function usGuidePage(d,p){
 const title=esc(d.title),desc=esc(d.description),category=esc(CATS[d.category]),url=BASE+urlFor(d.slug);
 const org={'@type':'Organization',name:'米盛 · 全球数字教程'};
 const ld=JSON.stringify({'@context':'https://schema.org','@type':'Article',headline:d.title,
  description:d.description,datePublished:d.datePublished,dateModified:d.date,inLanguage:'zh-CN',
  mainEntityOfPage:url,author:org,publisher:org}).replace(/</g,'\\u003c');
 return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}｜米盛教程</title>
  <meta name="description" content="${desc}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${title}｜米盛教程">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${url}">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/style.css">
  ${usStoreCSS}
  <script type="application/ld+json">${ld}</script>
  <meta property="og:site_name" content="米盛教程">
  ${usTableCSS}${pilotCSS}
</head>
<body class="p0">
  <header class="site-header"><div class="container nav-wrap">
    <a class="brand" href="/"><span class="brand-mark">米</span><span>米盛 · 全球数字教程</span></a>
    <nav class="main-nav" aria-label="主导航"><a href="/#categories">教程分类</a><a href="/articles/">教程中心</a>${d.slug==='us-apple-id-first-login-verification'?'<a href="/articles/problems/">常见问题中心</a>':''}<a href="/#about">关于我们</a></nav>
  </div></header>
  <main>
    <section class="article-page-head"><div class="container">
      <div class="breadcrumbs"><a href="/">首页</a> / <a href="/articles/">教程中心</a> / ${category}</div>
      <p class="eyebrow dark">GLOBAL DIGITAL TUTORIALS</p>
      <h1 class="page-title">${title}</h1>
      <p class="page-intro">${desc}</p>
      <div class="article-byline"><span>分类：${category}</span><span>发布时间：${esc(d.datePublished)}</span><span>更新时间：<time data-updated>${esc(d.date)}</time></span></div>
    </div></section>
    <section class="container section">
      <div class="article-layout p0-check">
        <article class="article-main">
${usGuideContent(d,p)}
<div class="article-footer-nav"><a href="/articles/">← 返回教程中心</a><a href="/">返回首页 ↑</a></div>
        </article>
      </div>
    </section>
  </main>
  <footer class="site-footer"><div class="container footer-inner">
    <a class="brand footer-brand" href="/"><span class="brand-mark">米</span><span>米盛 · 全球数字教程</span></a>
    <div class="footer-links"><a href="/privacy">隐私政策</a><a href="/disclaimer">免责声明</a></div>
    <p>© <span id="year">${esc(d.date.slice(0,4))}</span> 米盛 · 全球数字教程。保留所有权利。</p>
  </div></footer>
  <script src="/assets/article.js"></script>
  <script src="/assets/tawk.js?v=p0-1"></script>
</body>
</html>`;
}
function page(d){
 const guide=usGuides.get(d.slug);
 if(guide)return usGuidePage(d,guide);
 const region=regionGuides.get(d.slug);
 const pilot=regionPilots[region];
 const hasCard=!region&&d.body.split(/\r?\n/).some(isAppleCardLine);
 const content=region?regionBody(d,region,undefined,true):renderBody(d.body);
 const url=BASE+urlFor(d.slug),title=esc(d.title),desc=esc(d.description);
 const cardAssets=region?'<script src="/cards/app.js?v='+(region==='us'?'4-layout':'5-regional')+'" type="module"></script>':'';
 const layout=region?'<div style="max-width:860px;margin-inline:auto">':'<div class="article-layout">';
 const toc=region?'':'<aside class="article-toc"><h2>本文目录</h2><ol id="article-toc-list"></ol></aside>';
 const articleScript=region&&region!=='us'?'/assets/article.js?v=regional-1':'/assets/article.js';
 return '<!doctype html>\n'+
  '<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'+
  '<title>'+title+'｜米盛教程</title><meta name="description" content="'+desc+'"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="'+url+'">\n'+
  '<meta property="og:type" content="article"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+desc+'"><meta property="og:url" content="'+url+'"><meta property="og:site_name" content="米盛教程"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/style.css">' + (region?shopCSS:'<link rel="stylesheet" href="/assets/misheng-store.css?v=20261223-banner-click">') + (region||hasCard?'<meta http-equiv="Content-Security-Policy" content="script-src &apos;self&apos;; connect-src &apos;self&apos;; object-src &apos;none&apos;; base-uri &apos;self&apos;">'+(hasCard?'<link rel="stylesheet" href="/assets/apple-id-card.css?v=5-one-card"><script src="/assets/apple-invite.js?v=1" defer></script><script src="/assets/apple-id-status.js?v=8-regions" defer></script><script src="/assets/apple-id-owner.js?v=8-regions" defer></script>':'')+(region&&region!=='us'?regionCSS:''):'')+'<script type="application/ld+json">'+schema(d)+'</script>'+cardAssets+(region==='us'?regionCSS+'\n':'')+(region?pilotCSS:'')+'</head>\n'+
  (region?'<body class="p0">':'<body>')+'<header class="site-header"><div class="container nav-wrap"><a class="brand" href="/"><span class="brand-mark">米</span><span>米盛教程</span></a><nav class="main-nav"><a href="/articles/">教程中心</a><a href="/">首页</a></nav></div></header>\n'+
  '<main><section class="article-page-head"><div class="container"><div class="breadcrumbs"><a href="/">首页</a> / <a href="/articles/">教程中心</a> / '+esc(CATS[d.category])+'</div><h1 class="page-title">'+title+'</h1><p class="page-intro">'+esc(pageIntro(d))+'</p><div class="article-byline"><span>'+esc(CATS[d.category])+'</span><span>'+esc(d.readTime)+'</span><span>更新：'+d.date+'</span></div></div></section><section class="container section">'+layout+'<article class="article-main">'+(region?regionPanel(pilot):banner(d.slug))+'<div class="article-content" data-article-content>'+content+'</div>'+(region?regionFooter(pilot,d.slug):'')+'<div class="article-footer-nav">'+(region||hasCard?'<a class="ms-customer" href="https://tawk.to/chat/6b223f0109ad0043b3f7f062/1k9usc7tq" target="_blank" rel="noopener noreferrer">在线客服（教程帮助）</a>':'')+'<a href="/articles/">← 返回教程中心</a><a href="/">返回首页 ↑</a></div></article>'+toc+'</div></section></main>\n'+
  '<footer class="site-footer"><div class="container footer-inner"><a class="brand footer-brand" href="/"><span class="brand-mark">米</span><span>米盛 · 全球数字教程</span></a><div class="footer-links"><a href="/privacy">隐私政策</a><a href="/disclaimer">免责声明</a></div><p>© 米盛 · 全球数字教程</p></div></footer><script src="'+articleScript+'"></script>'+(region||hasCard?'':'<script src="/assets/tawk.js?v=20261223-banner-click"></script>')+'</body></html>\n';
}
function parseCatalog(raw){const m=raw.match(/window\.TUTORIALS\s*=\s*(\[[\s\S]*\])\s*;\s*$/);if(!m)throw Error('无法识别现有教程目录。');return JSON.parse(m[1])}
function card(item,home=false){const cat=!home&&item.category==='exchanges'?(PLATFORMS[item.platform]||CATS[item.category]):(CATS[item.category]||'教程');const h=home?'h3':'h2',u=esc(item.url);return '<article class="article-card"><div class="article-meta"><span>'+esc(cat)+'</span><span>'+esc(item.date)+'</span></div><'+h+'><a href="'+u+'">'+esc(item.title)+'</a></'+h+'><p>'+esc(item.description)+'</p><div class="article-card-foot"><span>'+esc(item.readTime||(home?'阅读时间以正文为准':'教程'))+'</span><a href="'+u+'">阅读教程 →</a></div></article>'}
function grid(html,id,cards){const open='<div class="article-grid" id="'+id+'">',start=open+'<!-- CATALOG:START -->',end='<!-- CATALOG:END --></div>';const i=html.indexOf(start),j=html.indexOf(end,i);if(i<0||j<0||html.indexOf(start,i+1)>=0)throw Error('教程目录标记不完整，已停止发布。');return html.slice(0,i)+start+'\n'+cards.join('\n')+'\n'+end+html.slice(j+end.length)}
function renderCatalog(raw,home,center,d,editing){
 let records=parseCatalog(raw);const existing=records.find(x=>x.url===urlFor(d.slug));if(editing&&!existing?.cms)throw Error('此旧文章不支持后台直接覆盖。');if(!editing&&existing)throw Error('网址已存在，请换一个短名。');
 const norm=s=>String(s).toLowerCase().trim().replace(/\s+/g,' ');if(records.some(x=>x.url!==urlFor(d.slug)&&(norm(x.title)===norm(d.title)||norm(x.description)===norm(d.description))))throw Error('已有相同标题或摘要，请调整以避免重复内容。');
 records=records.filter(x=>x.url!==urlFor(d.slug));records.unshift({title:d.title,description:d.description,category:d.category,date:d.date,readTime:d.readTime,keywords:d.keywords,url:urlFor(d.slug),cms:true});
 const latest=[...records].sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,6);
 center=grid(center,'article-list',records.map(x=>card(x)));const count=/<span class="listing-count" id="listing-count" aria-live="polite">[^<]*<\/span>/g;if([...center.matchAll(count)].length!==1)throw Error('目录计数标记异常。');center=center.replace(count,'<span class="listing-count" id="listing-count" aria-live="polite">共 '+records.length+' 篇教程</span>');
 const version='cms-'+Date.now();const refresh=html=>html.replace(/tutorials\.js(?:\?[^"']*)?/g,'tutorials.js?v='+version);
 return {catalog:'window.TUTORIALS = '+JSON.stringify(records,null,2)+';\n',home:refresh(grid(home,'home-latest-grid',latest.map(x=>card(x,true)))),center:refresh(center)};
}
function sitemap(xml,d){const canonical=BASE+urlFor(d.slug);if(!xml.includes('</urlset>'))throw Error('网站地图格式异常。');let found=false;xml=xml.replace(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g,(m,url)=>{if([canonical,BASE+'/',BASE+'/articles/'].includes(url)){if(url===canonical){if(found)throw Error('网站地图网址重复。');found=true}return m.includes('<lastmod>')?m.replace(/<lastmod>[^<]*<\/lastmod>/,'<lastmod>'+d.date+'</lastmod>'):m.replace('</url>','<lastmod>'+d.date+'</lastmod></url>')}return m});return found?xml:xml.replace('</urlset>','  <url><loc>'+canonical+'</loc><lastmod>'+d.date+'</lastmod></url>\n</urlset>')}
root.CMS={BASE,CATS,esc,today,urlFor,validSlug,validImage,isAppleCardLine,summary,normalize,renderBody,pageIntro,renderPreviewBody,page,parseCatalog,renderCatalog,sitemap};
})(typeof module==='object'?module.exports:window);
