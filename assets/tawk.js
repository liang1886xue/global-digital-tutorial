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
    if (!a.classList.contains('ms-go')) return;
    // Keep the destination domain visible after attribution parameters are added.
    a.textContent = '访问商城：haiwaizhanghao.cn';
    const box = a.closest('.ms-promo');
    const footer = box && box.previousElementSibling;
    if (footer && footer.matches('article > footer')) footer.before(box);
  });
})();
