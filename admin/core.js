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
 const re=/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g;
 for(const m of s.matchAll(re)){result+=esc(s.slice(last,m.index));const url=safeLink(m[2]);result+=url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(m[1])+'</a>':esc(m[0]);last=m.index+m[0].length}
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
function regionOffer(region,placement){
 const end=placement==='end';
 const name={us:'美区',hk:'港区',tw:'台区',jp:'日区',kr:'韩区'}[region];
 const title=end?'排查后仍需新账号？先确认商店地区':'想用独享账号？看看'+name+' Apple ID';
 return '<div class="ms-choice region-offer'+(end?' ms-choice-end':'')+'" data-placement="'+placement+'" role="region" aria-label="米盛商城推荐方案">'+
  '<div><strong>'+title+'</strong><div>24 小时自动发货 · 附带安全登录与账号保护指南 · 首次登录遇到问题，请查看商品页的售后说明</div></div>'+
  '<a class="region-buy" data-shop-target="apple-id" href="https://haiwaizhanghao.cn" target="_blank" rel="sponsored noopener noreferrer">去米盛商城看看 ↗</a></div>';
}
function regionFix(rows){
 const header=rows[0].map(cell=>'<th scope="col">'+esc(cell)+'</th>').join('');
 const body=rows.slice(1).map(([problem,action])=>'<tr><th scope="row">'+esc(problem)+'</th><td>'+esc(action)+'</td></tr>').join('');
 return '<table class="region-fix"><thead><tr>'+header+'</tr></thead><tbody>'+body+'</tbody></table>';
}
function regionBody(d,region,imageMap,preview=false){
 const lines=d.body.split(/\r?\n/).filter(line=>!isAppleCardLine(line));
 const end=regionOffer(region,'end');
 const card='<div id="'+region+'-public-cards" data-note-region="'+region+'" style="display:block;width:100%;min-width:0;scroll-margin-top:92px">'+
  '<div data-card-mount></div><a href="/cards/?region='+region+'&amp;embed=1">单独打开'+regionLabels[region]+'卡片</a></div>';
 const intro=card+'\n'+regionOffer(region,'mid');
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
  const purchase='https://haiwaizhanghao.cn/categories/apple-app-id?utm_source=misheng88.cn&amp;utm_medium=referral&amp;utm_campaign=tutorials&amp;utm_content=intro_'+d.slug;
  const anchor='<a href="'+purchase+'" target="_blank" rel="noopener noreferrer">';
  const before=render(lines.slice(0,offset));
  const after=lines.slice(stop);
  if(start>0&&rows.length>=6&&rows[0].join('\t')==='看到的问题\t建议操作'&&
     rows.every(row=>row.length===2&&row.every(Boolean))&&before.includes(anchor)&&
     after.some(line=>line.trim())&&!after.some(line=>line.includes('\t')||/^\s*#/.test(line))){
   content=before.replace(anchor,anchor.replace('rel="noopener','rel="sponsored noopener'))+'\n'+regionFix(rows)+end+render(after);
  }
 }else{
  const help=lines.findIndex(line=>line.trim()==='## 官方帮助');
  const checks=lines.slice(start+1,help).filter(line=>line.trim());
  if(start>0&&help>start&&checks.length>=5&&checks.every(line=>/^\s*[-*]\s+\S/.test(line))){
   content=render(lines).replace(/<h2 id="section-\d+">官方帮助<\/h2>/,match=>end+'\n'+match);
  }
 }
 if(!content||!content.startsWith('<p>')||!content.includes(end)){
  const warning='请检查首段、购买链接和排错小节的结构，地区模板未能完整生成。';
  if(!preview)throw Error(warning);
  return '<p role="alert">'+warning+'</p>'+intro+render(lines);
 }
 return content.replace('</p>',()=>'</p>\n'+intro);
}
function banner(slug){
 const regional=regionGuides.has(slug);
 const action=regional?'自动发货直通':'了解详情';
 const target=regional?'categories/apple-app-id':'';
 return '<div class="ms-promo ms-banner" role="region" aria-label="米盛商城推荐方案"><span class="ms-banner-logo" aria-hidden="true"></span><span class="ms-banner-body"><strong class="ms-banner-title">米盛商城 | 海外App应用账号</strong><span class="ms-banner-icons" role="img" aria-label="App Store、Telegram、Google、Instagram、TikTok、ChatGPT、X、Facebook"></span></span><a class="ms-go" href="https://haiwaizhanghao.cn/'+target+'?utm_source=misheng88.cn&amp;utm_medium=referral&amp;utm_campaign=tutorials&amp;utm_content='+(regional?'banner_':'')+slug+'" target="_blank" rel="sponsored noopener noreferrer" aria-label="'+action+' · 米盛商城（新窗口打开）">'+action+' ↗</a><span class="ms-banner-ad">推荐方案</span></div>'}
function renderPreviewBody(d,imageMap){
 const region=regionGuides.get(d.slug);
 if(!region)return '<div class="ad-preview">米盛商城 | 海外App应用账号 · 推荐方案</div>'+renderBody(d.body,imageMap);
 return shopCSS+regionCSS+banner(d.slug)+'<div class="article-content">'+regionBody(d,region,imageMap,true)+'</div>';
}
function page(d){
 const region=regionGuides.get(d.slug);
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
  '<meta property="og:type" content="article"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+desc+'"><meta property="og:url" content="'+url+'"><meta property="og:site_name" content="米盛教程"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/style.css">' + (region?shopCSS:'<link rel="stylesheet" href="/assets/misheng-store.css?v=20261223-banner-click">') + (region||hasCard?'<meta http-equiv="Content-Security-Policy" content="script-src &apos;self&apos;; connect-src &apos;self&apos;; object-src &apos;none&apos;; base-uri &apos;self&apos;">'+(hasCard?'<link rel="stylesheet" href="/assets/apple-id-card.css?v=5-one-card"><script src="/assets/apple-invite.js?v=1" defer></script><script src="/assets/apple-id-status.js?v=8-regions" defer></script><script src="/assets/apple-id-owner.js?v=8-regions" defer></script>':'')+(region&&region!=='us'?regionCSS:''):'')+'<script type="application/ld+json">'+schema(d)+'</script>'+cardAssets+(region==='us'?regionCSS+'\n':'')+'</head>\n'+
  '<body><header class="site-header"><div class="container nav-wrap"><a class="brand" href="/"><span class="brand-mark">米</span><span>米盛教程</span></a><nav class="main-nav"><a href="/articles/">教程中心</a><a href="/">首页</a></nav></div></header>\n'+
  '<main><section class="article-page-head"><div class="container"><div class="breadcrumbs"><a href="/">首页</a> / <a href="/articles/">教程中心</a> / '+esc(CATS[d.category])+'</div><h1 class="page-title">'+title+'</h1><p class="page-intro">'+esc(pageIntro(d))+'</p><div class="article-byline"><span>'+esc(CATS[d.category])+'</span><span>'+esc(d.readTime)+'</span><span>更新：'+d.date+'</span></div></div></section><section class="container section">'+layout+'<article class="article-main">'+banner(d.slug)+'<div class="article-content" data-article-content>'+content+'</div><div class="article-footer-nav">'+(region||hasCard?'<a class="ms-customer" href="https://tawk.to/chat/6b223f0109ad0043b3f7f062/1k9usc7tq" target="_blank" rel="noopener noreferrer">在线客服（教程帮助）</a>':'')+'<a href="/articles/">← 返回教程中心</a><a href="/">返回首页 ↑</a></div></article>'+toc+'</div></section></main>\n'+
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
