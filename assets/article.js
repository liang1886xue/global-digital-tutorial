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