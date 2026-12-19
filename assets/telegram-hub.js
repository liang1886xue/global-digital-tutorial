(() => {
  const root=document.querySelector('.tg-hub');
  if(!root)return;
  const control=root.querySelector('#tg-search-controls'), input=root.querySelector('#tg-search'), clear=root.querySelector('#tg-clear'), status=root.querySelector('#tg-search-result');
  const groups=[...root.querySelectorAll('.tg-category')];
  const links=groups.flatMap(group=>[...group.querySelectorAll('.article-related-grid a')]);
  const synonyms=[['验证码','收码','短信','登录代码','sms'],['中文','汉化','语言'],['iphone','ipad','ios','苹果'],['android','安卓','apk'],['会员','premium','订阅'],['机器人','bot'],['电脑','desktop','windows','mac','linux','桌面'],['隐私','安全','防骗'],['封禁','限制','受限']];
  const normalize=s=>s.toLowerCase().replace(/telegram|电报|纸飞机/g,'').trim();
  function update(){
    const terms=normalize(input.value).split(/\s+/).filter(Boolean);
    let total=0;
    for(const a of links){
      const name=a.textContent.toLowerCase(), url=a.getAttribute('href').toLowerCase();
      a.hidden=!terms.every(t=>name.includes(t)||url.includes(t)||synonyms.some(list=>list.includes(t)&&list.some(word=>name.includes(word)||url.includes(word))));
      if(!a.hidden)total++;
    }
    for(const group of groups)group.hidden=![...group.querySelectorAll('.article-related-grid a')].some(a=>!a.hidden);
    status.textContent=terms.length?(total?'找到 '+total+' 篇教程':'没有匹配的教程，请尝试其他关键词'):'共 '+links.length+' 篇分类教程';
  }
  input.addEventListener('input',update);
  clear.addEventListener('click',()=>{input.value='';update();input.focus()});
  root.querySelectorAll('.tg-categories a').forEach(a=>a.addEventListener('click',()=>{input.value='';update()}));
  update();
  control.hidden=false;
})();
