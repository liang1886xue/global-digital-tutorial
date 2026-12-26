/* 全球数字教程网：Tawk.to 在线客服加载器（新客服账号） */
(function () {
  if (window.__globalDigitalTutorialTawkLoaded) return;
  window.__globalDigitalTutorialTawkLoaded = true;

  var Tawk_API = window.Tawk_API = window.Tawk_API || {};
  window.Tawk_LoadStart = new Date();

  (function () {
    var s1 = document.createElement("script");
    var s0 = document.getElementsByTagName("script")[0];
    s1.async = true;
    s1.src = "https://embed.tawk.to/6b223f0109ad0043b3f7f062/1k9usc7tq";
    s1.charset = "UTF-8";
    s1.setAttribute("crossorigin", "*");
    if (s0 && s0.parentNode) {
      s0.parentNode.insertBefore(s1, s0);
    } else {
      (document.head || document.body).appendChild(s1);
    }
  })();
})();

/* Shared storefront presentation: all tutorial articles, topic pages and homepage. */
(function () {
  if (window.__mishengStoreBannerLoaded) return;
  window.__mishengStoreBannerLoaded = true;
  function init() {
    if (location.pathname !== '/' && !location.pathname.startsWith('/articles/')) return;
    // A versioned stylesheet also covers older pages without an ad stylesheet.
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/assets/misheng-store.css?v=20261225-choice';
    if (!document.querySelector('link[href="/assets/misheng-store.css?v=20261225-choice"]')) document.head.appendChild(style);
    const isHome = location.pathname === '/';
    const title = '米盛商城 | 海外App应用账号';
    function render(box) {
      if (box.hasAttribute("data-context-cta")) return;
      let anchor = box.querySelector('a.ms-go[href], a[href*="haiwaizhanghao.cn"]');
      const href = anchor ? anchor.href : 'https://haiwaizhanghao.cn/?utm_source=misheng88.cn&utm_medium=referral&utm_campaign=tutorials&utm_content=' + (isHome ? 'home' : 'article');
      const url = new URL(href);
      if (url.origin !== 'https://haiwaizhanghao.cn') return;
      box.classList.add('ms-promo', 'ms-banner');
      box.classList.toggle('ms-home', isHome);
      box.setAttribute('role','region');
      box.setAttribute('aria-label','米盛商城推荐方案');
      const logo = document.createElement('span');
      logo.className = 'ms-banner-logo';
      logo.setAttribute('aria-hidden','true');
      const body = document.createElement('span');
      body.className = 'ms-banner-body';
      const label = document.createElement('strong');
      label.className = 'ms-banner-title';
      label.textContent = title;
      const icons = document.createElement('span');
      icons.className = 'ms-banner-icons';
      icons.setAttribute('role','img');
      icons.setAttribute('aria-label','App Store、Telegram、Google、Instagram、TikTok、ChatGPT、X、Facebook');
      body.append(label, icons);
      const button = document.createElement('a');
      button.className = 'ms-go';
      button.href = url.href;
      button.target = '_blank';
      button.rel = 'sponsored noopener noreferrer';
      button.setAttribute('aria-label','自动发货直通 · 米盛商城（新窗口打开）');
      button.textContent = '自动发货直通 ↗';
      const ad = document.createElement('span');
      ad.className = 'ms-banner-ad';
      ad.textContent = '推荐方案';
      box.replaceChildren(logo,body,button,ad);
    }
    let boxes = [...document.querySelectorAll('.ms-promo')];
    if (!boxes.length) {
      const box = document.createElement('div');
      const hero = isHome && document.querySelector('.hero');
      const article = document.querySelector('article.article-main, .lesson article, main article:not(.article-card), article:not(.article-card)');
      const h1 = document.querySelector('main h1, .page-title, h1');
      const notice = article && article.querySelector('.article-notice');
      if (hero) hero.after(box);
      else if (notice && notice === article.firstElementChild) notice.after(box);
      else if (article) {
        const heading = article.querySelector('h1');
        if (heading) heading.after(box); else article.prepend(box);
      } else {
        box.classList.add('ms-hub');
        const section = h1 && h1.closest('section');
        if (section) section.after(box);
        else if (h1) h1.after(box);
        else if (document.querySelector('main')) document.querySelector('main').prepend(box);
        else return;
      }
      boxes = [box];
    }
    boxes.forEach(render);
  }
  // Scripts are loaded after page markup; use a readiness guard for new templates.
  if (document.readyState === 'loading' && !document.body) document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();

/* Attribute store arrivals using fixed labels only. No storage or extra requests. */
(function () {
  const channels = {
    douyin: ['douyin.com'], zhihu: ['zhihu.com'], xiaohongshu: ['xiaohongshu.com','xhslink.com'],
    baidu: ['baidu.com'], google: ['google.com','google.com.hk','google.cn'],
    bing: ['bing.com']
  };
  let host = '';
  try { host = new URL(document.referrer).hostname; } catch {}
  const query = new URLSearchParams(location.search);
  const raw = (query.get('utm_source') || '').trim().toLowerCase();
  const tag = raw === 'xhs' ? 'xiaohongshu' : raw === 'dy' ? 'douyin' : raw;
  const source = Object.keys(channels).find(k => k === tag) ||
    Object.keys(channels).find(k => channels[k].some(h => host === h || host.endsWith('.' + h))) ||
    (host === location.hostname ? 'internal' : host ? 'other' : 'unknown');
  const topic = location.pathname === '/' ? 'home' :
    ['app-store','apple','gmail','iphone','chatgpt','telegram','gemini','tiktok','google'].find(k =>
      location.pathname.split('/').some(part => part === k || part.startsWith(k + '-'))) || 'other';
  document.querySelectorAll('a.ms-shop[href], a.ms-go[href]').forEach(a => {
    const url = new URL(a.href);
    if (url.origin !== 'https://haiwaizhanghao.cn') return;
    url.searchParams.set('ms_from', source);
    url.searchParams.set('ms_topic', topic);
    a.href = url.href;
    if (a.closest("[data-context-cta]")) return;
    if (!a.classList.contains('ms-go')) return;
    // Preserve the unified banner call to action after attribution parameters are added.
    if (!a.closest('.ms-banner')) a.textContent = '自动发货直通 ↗';
    const box = a.closest('.ms-promo');
    const footer = box && box.previousElementSibling;
    if (footer && footer.matches('article > footer')) footer.before(box);
  });
})();
