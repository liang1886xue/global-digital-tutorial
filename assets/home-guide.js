// Homepage links work without JS. Only forward allowlisted traffic labels.
(() => {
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
  for (const link of document.querySelectorAll('a.ms-shop[href]')) {
    const url = new URL(link.href);
    if (url.origin !== 'https://haiwaizhanghao.cn') continue;
    url.searchParams.set('ms_from', source);
    url.searchParams.set('ms_topic', 'home');
    link.href = url.href;
  }
})();
