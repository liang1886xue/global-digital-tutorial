(() => {
  const items = Array.isArray(window.TUTORIALS) ? window.TUTORIALS : [];
  const names = {all:'全部教程',software:'海外软件教程',accounts:'账号注册指南',security:'账号安全',games:'游戏教程',tools:'实用工具',faq:'常见问题'};
  const params = new URLSearchParams(location.search);
  let active = names[params.get('category')] ? params.get('category') : 'all';
  const list = document.getElementById('article-list');
  const empty = document.getElementById('listing-empty');
  const search = document.getElementById('article-search');
  const count = document.getElementById('listing-count');
  const filters = document.getElementById('category-filters');
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const card = item => `<article class="article-card"><div class="article-meta"><span>${esc(names[item.category]||'教程')}</span><span>${esc(item.date||'')}</span></div><h2><a href="../${esc(item.url)}">${esc(item.title)}</a></h2><p>${esc(item.description)}</p><div class="article-card-foot"><span>${esc(item.readTime||'教程')}</span><a href="../${esc(item.url)}">阅读教程 →</a></div></article>`;
  function drawFilters(){
    filters.innerHTML = Object.entries(names).map(([key,label])=>`<button class="filter-chip" type="button" data-category="${key}" aria-pressed="${active===key}">${label}</button>`).join('');
    filters.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>{active=btn.dataset.category;const url=new URL(location.href);if(active==='all')url.searchParams.delete('category');else url.searchParams.set('category',active);history.replaceState({},'',url);drawFilters();render();}));
  }
  function render(){
    const q=search.value.trim().toLowerCase();
    const shown=items.filter(item=>(active==='all'||item.category===active)&&(!q||[item.title,item.description,item.category,...(item.keywords||[])].join(' ').toLowerCase().includes(q))).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    list.innerHTML=shown.map(card).join('');
    empty.hidden=shown.length!==0;
    count.textContent=`共 ${shown.length} 篇教程`;
  }
  search.addEventListener('input',render);
  drawFilters();render();
  document.getElementById('year').textContent=new Date().getFullYear();
})();