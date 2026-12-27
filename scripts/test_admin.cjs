const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const C=require('../admin/core.js').CMS;
const root=process.argv[2]||path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const input={title:'CMS 本地测试教程：特殊字符 < 与 &',slug:'cms-test-unpublished',category:'accounts',description:'用于测试管理后台生成的搜索摘要及文章页面，确保内容不会真正发布到生产网站。',body:'## 操作步骤\n这里是一段测试内容，检查文章排版和标题。\n1. 首先进行检查\n2. 继续检查\n\n<img src=x onerror=alert(1)>\n[官方资料](https://support.apple.com/zh-cn/)\n![测试截图](/assets/images/cms/cms-test-unpublished/0123456789abcdef0123456789abcdef.webp)',keywords:'测试，后台'};
const d=C.normalize(input);
assert.match(d.date,/^\d{4}-\d{2}-\d{2}$/);
const html=C.page(d);
assert.equal((html.match(/<h1\b/g)||[]).length,1);
assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
assert.ok(html.includes('rel="sponsored noopener noreferrer"'));
assert.ok(html.includes('alt="测试截图"'));
assert.ok(!C.renderBody('[bad](javascript:alert(1))').includes('<a '));
assert.ok(!C.renderBody('[bad](https://misheng88.cn/broken/)').includes('<a '));
assert.ok(!C.renderBody('![bad](https://example.com/evil.svg)').includes('<img'));
// Standalone shorthand must render identically in preview and published HTML.
const cardBody='账号安全教程正文。\n[apple-id-card]\n请使用自己的 Apple 账户。';
const bareBody=cardBody.replace('[apple-id-card]','apple-id-card');
assert.equal(C.renderBody(cardBody),C.renderBody(bareBody));
assert.match(C.renderBody(cardBody),/data-apple-id-card/);
assert.match(C.renderBody(cardBody),/共享美区 Apple ID/);
assert.match(C.renderBody(cardBody),/公开账号无需登录/);
assert.match(C.renderBody(cardBody),/data-apple-contact-message/);
assert.ok(!C.renderBody(cardBody).includes('/admin/accounts/'));
assert.ok(!C.renderBody('普通文字 apple-id-card').includes('data-apple-id-card'));
assert.ok(!C.renderBody('\x60apple-id-card\x60').includes('data-apple-id-card'));
assert.ok(!C.summary(cardBody).includes('apple-id-card'));
assert.ok(!C.summary(bareBody).includes('apple-id-card'));
const renderedCard=C.page({...d,body:d.body+'\n\n[apple-id-card]'});
assert.match(renderedCard,/<link rel="stylesheet" href="\/assets\/apple-id-card\.css\?v=5-one-card">/);
assert.ok(!html.includes('apple-id-card.css'));
assert.ok(!renderedCard.includes('apple-id-card-admin.js'));
assert.match(renderedCard,/data-apple-status/);
assert.match(renderedCard,/data-apple-public-email/);
assert.match(renderedCard,/data-public-email-copy disabled/);
assert.match(renderedCard,/ms-ac-instructions/);
assert.match(renderedCard,/安全提醒/);
assert.match(renderedCard,/apple-id-status\.js/);
assert.match(renderedCard,/apple-id-owner\.js/);
assert.match(renderedCard,/script-src &apos;self&apos;/);
assert.ok(!renderedCard.includes('tawk.js'));
// Card pages keep the restrictive CSP; support uses a normal external link, never a widget.
const support = 'https://tawk.to/chat/6b223f0109ad0043b3f7f062/1k9usc7tq';
assert.equal(renderedCard.split(support).length,2);
assert.match(renderedCard, /class="ms-customer"/);
// Validate both the editor output and the deployed template, including region isolation.
// Exercise the article adapter against CMS output without a network request.
function republished(page, slug) {
 const legacy=/<section class="ms-apple-card"[^]*?<\/section>|<iframe[^>]*data-note-region[^>]*><\/iframe>/g;
 const paragraph={insertAdjacentHTML(position,html){
   assert.equal(position,'afterend');
   page=page.replace('data-article-content>','data-article-content>'+html);
 }};
 const content={
   closest:()=>null, addEventListener(){},
   querySelector:q=>q===':scope > p'?paragraph:null,
   querySelectorAll:q=>q.includes('data-apple-id-card')?[{remove(){page=page.replace(legacy,'')}}]:[]
 };
 const document={
   querySelector:q=>q==='[data-article-content]'?content:null,
   getElementById:()=>null, createElement:()=>({}),
   head:{append(el){if(el.src)page+='<script src="'+el.src+'" type="'+el.type+'"></script>'}}
 };
 const script=read('assets/article.js');
 require('node:vm').runInNewContext(script,
   {location:{pathname:'/articles/'+slug+'/'},document});
 return page;
}
function checkRegion(page, region, label) {
 const mounts=page.match(/<(?:div|iframe)\b[^>]*\bdata-note-region="[^"]*"[^>]*>/g)||[];
 assert.equal(mounts.length,1,label+' must contain exactly one regional card');
 assert.ok(mounts[0].includes('data-note-region="'+region+'"'),label+' wrong card region');
 const target='/cards/?region='+region+'&amp;embed=1';
 {
  assert.match(mounts[0],/^<div\b/);
  assert.equal((page.match(/\bdata-card-mount\b/g)||[]).length,1);
  assert.match(page,/<script\b[^>]*src="\/cards\/app\.js(?:\?[^"]*)?"/);
  assert.ok(page.includes('href="'+target+'"'),label+' wrong fallback link');
 }
 assert.ok(!page.includes('data-apple-id-card'),label+' duplicate legacy card');
 assert.equal(page.split(support).length,2,label+' support link');
 assert.ok(!page.includes('tawk.js'),label+' embedded widget');
 assert.match(page,/script-src &apos;self&apos;/);
}
for (const region of ['us','hk','jp','tw','kr']) {
 const slug=region==='us'?'tutorial-20261224-49c0fe32':'apple-id-'+region+'-app-store-login';
 checkRegion(C.page({...d,slug}),region,slug+' preview');
 const published=read('articles/'+slug+'/index.html');
 const legacy=published.includes('data-apple-id-card')||published.includes('<iframe title="地区公开卡片"');
 if(legacy)assert.match(published,/<script src="\/assets\/article\.js/);
 checkRegion(legacy?republished(published,slug):published,region,slug+' published');
 const simulated=renderedCard.replace('data-apple-id-card','data-apple-id-card data-region="'+region+'"');
 checkRegion(republished(simulated,slug),region,slug+' after editing');
}
assert.ok(!html.includes(support));

assert.ok(fs.readFileSync(path.join(__dirname,'..','admin/index.html'),'utf8').includes('apple-id-card-admin.js'));
assert.ok(!renderedCard.includes('/admin-api/')&&!renderedCard.includes('accounts-reveal')&&!renderedCard.includes('demo@example.com'));
(async()=>{const {CMS:S}=await import('../functions/_lib/cms.mjs');assert.equal(S.renderBody(cardBody),C.renderBody(cardBody));assert.equal(S.page({...d,body:cardBody}),C.page({...d,body:cardBody}));console.log('Apple ID shortcode and server/editor parity passed.')})().catch(err=>{console.error(err);process.exitCode=1});
const old=read('assets/tutorials.js'),home=read('index.html'),center=read('articles/index.html');
const result=C.renderCatalog(old,home,center,d,false);
assert.equal(C.parseCatalog(result.catalog).length,C.parseCatalog(old).length+1);
assert.ok(result.center.includes(C.urlFor(d.slug)));
assert.ok(result.home.includes(C.urlFor(d.slug)));
assert.throws(()=>C.renderCatalog(result.catalog,result.home,result.center,d,false));
assert.equal(C.parseCatalog(C.renderCatalog(result.catalog,result.home,result.center,d,true).catalog).length,C.parseCatalog(old).length+1);
const xml=C.sitemap(read('sitemap.xml'),d);
assert.equal(xml.split(C.BASE+C.urlFor(d.slug)).length,2);
assert.equal(C.sitemap(xml,d).split(C.BASE+C.urlFor(d.slug)).length,2);
if(process.env.CMS_TEST_WRITE==='1'){fs.writeFileSync(path.join(root,'assets/tutorials.js'),result.catalog);fs.writeFileSync(path.join(root,'index.html'),result.home);fs.writeFileSync(path.join(root,'articles/index.html'),result.center);fs.writeFileSync(path.join(root,'sitemap.xml'),xml);fs.writeFileSync(path.join(root,'preview-test.html'),html)}
console.log('CMS publication transforms passed.');

require("./test_private_card.cjs");

require("./test_public_card_demo.cjs");

for(const item of C.parseCatalog(read('assets/tutorials.js')).filter(x=>/^\/articles\/us-apple-id-(purchase-download-guide|private-vs-shared|security-question-change|first-login-verification|app-update-device-change)\/$/.test(x.url))){
 const guide=JSON.parse(read(item.url.slice(1)+'source.json'));
 for(const html of [C.page(guide),C.renderPreviewBody(guide,{}),read(item.url.slice(1)+'index.html')]){
  assert.equal(html.split('haiwaizhanghao.cn/products/apple-id-us-private?').length-1,2,guide.slug);
  for(const slot of ['mid','end'])assert.ok(html.includes('utm_content='+slot+'_'+guide.slug));
  assert.ok(html.includes('href="/articles/us-apple-id-'));
  assert.ok(html.includes('href="https://support.apple.com/zh-cn/'));
  assert.equal((html.match(/<td>/g)||[]).length,15);
 }
 assert.throws(()=>C.page({...guide,body:guide.body.replace('apple-id-us-private','unapproved-target')}));
}
