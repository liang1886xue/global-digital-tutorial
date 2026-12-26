// The CMS can republish the old card or an iframe. Normalize only the five
// regional tutorials before the legacy deferred scripts inspect the document.
(() => {
  const match = /^\/articles\/(?:apple-id-(hk|jp|tw|kr)-app-store-login|tutorial-20261224-49c0fe32)(?:\/index\.html|\/)?$/.exec(location.pathname);
  if (!match) return;
  const region = match[1] || 'us';
  const label = {us:'美区',hk:'香港',tw:'台湾',jp:'日本',kr:'韩国'}[region];
  const content = document.querySelector('[data-article-content]');
  if (!content) return;
  const mount = content.querySelector('div[data-note-region] [data-card-mount]');
  if (!mount) {
    content.querySelectorAll('[data-apple-id-card], iframe[data-note-region]').forEach(el => el.remove());
    const first = content.querySelector(':scope > p');
    const card = '<div id="'+region+'-public-cards" data-note-region="'+region+'" style="min-width:0;scroll-margin-top:92px"><div data-card-mount></div><a href="/cards/?region='+region+'&amp;embed=1">单独打开'+label+'卡片</a></div>';
    (first || content).insertAdjacentHTML(first ? 'afterend' : 'afterbegin', card);
  }
  if (!document.querySelector('script[src^="/cards/app.js"]')) {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = '/cards/app.js?v=5-regional';
    document.head.append(script);
  }
  const layout = content.closest('.article-layout');
  if (layout) {
    layout.querySelector('.article-toc')?.remove();
    layout.style.cssText='display:block;max-width:860px;margin-inline:auto';
  }
  if (!document.querySelector('link[href^="/assets/region-guide.css"]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/assets/region-guide.css';
    document.head.append(css);
  }
  const banner = document.querySelector('.ms-banner');
  if (banner) {
    banner.setAttribute('aria-label','米盛商城推荐方案');
    const badge = banner.querySelector('.ms-banner-ad');
    if (badge) badge.textContent='推荐方案';
    const go = banner.querySelector('.ms-go');
    if (go) {
      go.textContent='自动发货直通 ↗';
      go.setAttribute('aria-label','自动发货直通 · 米盛商城（新窗口打开）');
    }
  }
})();

(() => {
  const content = document.querySelector('[data-article-content]');
  const toc = document.getElementById('article-toc-list');
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  if (!content) return;
  if (toc) {
    const headings = [...content.querySelectorAll('h2, h3')];
    const used = new Set();
    const slugify = text => text.toLowerCase().trim().replace(/[^\u4e00-\u9fa5a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'section';
    headings.forEach(heading => {
      if (!heading.id) {
        const base = slugify(heading.textContent);
        let id = base, n = 2;
        while (used.has(id) || document.getElementById(id)) id = base + '-' + n++;
        heading.id = id;
      }
      used.add(heading.id);
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '#' + encodeURIComponent(heading.id);
      a.textContent = heading.textContent;
      li.appendChild(a);
      if (heading.tagName === 'H3') li.style.marginLeft = '14px';
      toc.appendChild(li);
    });
  }
  content.querySelectorAll('figure.tutorial-figure').forEach((figure, index) => {
    const img = figure.querySelector('img');
    if (!img) return;
    if (!img.alt) img.alt = '教程操作截图 ' + (index + 1);
    img.loading = 'lazy';
    img.decoding = 'async';
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', '放大查看：' + img.alt);
  });
  let dialog;
  function closeViewer() {
    if (dialog) { dialog.remove(); dialog = null; document.removeEventListener('keydown', onKeyDown); }
  }
  function onKeyDown(event) { if (event.key === 'Escape') closeViewer(); }
  function openViewer(img, captionText) {
    closeViewer();
    dialog = document.createElement('div');
    dialog.className = 'image-viewer';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', '教程截图放大查看');
    const panel = document.createElement('div');
    panel.className = 'image-viewer-panel';
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'image-viewer-close'; close.textContent = '关闭 ✕';
    close.addEventListener('click', closeViewer);
    const large = document.createElement('img'); large.src = img.currentSrc || img.src; large.alt = img.alt || '';
    const caption = document.createElement('p'); caption.textContent = captionText || img.alt || '教程截图';
    panel.append(close, large, caption); dialog.appendChild(panel);
    dialog.addEventListener('click', event => { if (event.target === dialog) closeViewer(); });
    document.body.appendChild(dialog); document.addEventListener('keydown', onKeyDown); close.focus();
  }
  content.addEventListener('click', event => {
    const figure = event.target.closest('figure.tutorial-figure');
    if (!figure || !content.contains(figure)) return;
    const img = figure.querySelector('img');
    if (img) openViewer(img, figure.querySelector('figcaption')?.textContent || '');
  });
  content.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('figure.tutorial-figure img')) {
      event.preventDefault();
      const figure = event.target.closest('figure');
      openViewer(event.target, figure.querySelector('figcaption')?.textContent || '');
    }
  });
  const updated = document.querySelector('[data-updated]');
  if (updated && !updated.textContent.trim()) updated.textContent = '以页面标注日期为准';
})();