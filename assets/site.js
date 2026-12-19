(() => {
  const tutorials = Array.isArray(window.TUTORIALS) ? window.TUTORIALS : [];
  const search = document.getElementById('site-search');
  const clear = document.getElementById('clear-search');
  const cards = [...document.querySelectorAll('.category-card')];
  const empty = document.getElementById('empty-state');
  const status = document.getElementById('search-status');
  const results = document.getElementById('home-search-results');
  const latestGrid = document.getElementById('home-latest-grid');
  const latestEmpty = document.getElementById('home-empty-articles');
  const categoryNames = {software:'海外软件教程',accounts:'账号注册指南',security:'账号安全',tools:'实用工具',faq:'常见问题',exchanges:'交易所教程'};
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const articleCard = item => `<article class="article-card">
    <div class="article-meta"><span>${esc(categoryNames[item.category] || '教程')}</span><span>${esc(item.date || '')}</span></div>
    <h3><a href="${esc(item.url)}">${esc(item.title)}</a></h3>
    <p>${esc(item.description)}</p>
    <div class="article-card-foot"><span>${esc(item.readTime || '阅读时间以正文为准')}</span><a href="${esc(item.url)}">阅读教程 →</a></div>
  </article>`;
  if (latestGrid && tutorials.length) {
    const latest = tutorials.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,6);
    const existing = [...latestGrid.querySelectorAll('.article-card h3 a')];
    if (existing.length !== latest.length || existing.some((a,i)=>a.getAttribute('href') !== latest[i].url)) {
      latestGrid.innerHTML = latest.map(articleCard).join('');
    }
    latestEmpty.hidden = true;
  }
  function filterCards() {
    if (!search) return;
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach(card => {
      const haystack = window.MS_TUTORIAL_SEARCH.normalize(card.innerText + ' ' + (card.dataset.search || ''));
      const match = !q || haystack.includes(window.MS_TUTORIAL_SEARCH.normalize(q));
      card.hidden = !match;
      if (match) shown++;
    });
    if (empty) empty.hidden = shown !== 0;
    const matches = q ? window.MS_TUTORIAL_SEARCH.rank(tutorials, q, item => categoryNames[item.category] || '') : [];
    if (results) {
      results.innerHTML = matches.length ? `<p class="search-results-title">找到 ${matches.length} 篇教程</p>${matches.slice(0,5).map(articleCard).join('')}` : (q ? '<p class="search-no-results">暂时没有匹配的教程文章。你可以先从下方分类进入。</p>' : '');
      results.hidden = !q;
    }
    if (status) status.textContent = q ? `找到 ${shown} 个相关分类、${matches.length} 篇教程` : '输入关键词，搜索教程标题、分类和关键词';
  }
  if (search) search.addEventListener('input', filterCards);
  if (clear && search) clear.addEventListener('click', () => { search.value=''; filterCards(); search.focus(); });
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();