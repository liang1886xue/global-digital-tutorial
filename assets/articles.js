(() => {
  const items = Array.isArray(window.TUTORIALS) ? window.TUTORIALS : [];
  // Keep the pre-rendered directory usable if the search scripts cannot load.
  if (!items.length || !window.MS_TUTORIAL_SEARCH) return;
  const names = {all:'全部教程',software:'海外软件教程',accounts:'账号注册指南',security:'账号安全',tools:'实用工具',faq:'常见问题',exchanges:'交易所教程'};
  const platforms = {all:'全部平台',okx:'OKX（欧易）',binance:'币安（Binance）',htx:'火币（HTX）',gateio:'Gate.io'};
  const categorySearchNames = {software:'海外软件教程 软件应用',accounts:'账号注册指南 注册账号',security:'账号安全 账户保护',tools:'实用工具 效率工具',faq:'常见问题 故障排查',exchanges:'交易所教程 数字资产平台'};
  const params = new URLSearchParams(location.search);
  let active = names[params.get('category')] ? params.get('category') : 'all';
  let activePlatform = platforms[params.get('platform')] ? params.get('platform') : 'all';
  const list = document.getElementById('article-list');
  const empty = document.getElementById('listing-empty');
  const search = document.getElementById('article-search');
  const count = document.getElementById('listing-count');
  const filters = document.getElementById('category-filters');
  const platformFilters = document.getElementById('platform-filters');
  const platformFeaturedLink = document.getElementById('platform-featured-link');
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const card = item => `<article class="article-card"><div class="article-meta"><span>${esc(item.category==='exchanges' ? (platforms[item.platform]||'交易所教程') : (names[item.category]||'教程'))}</span><span>${esc(item.date||'')}</span></div><h2><a href="${esc(item.url)}">${esc(item.title)}</a></h2><p>${esc(item.description)}</p><div class="article-card-foot"><span>${esc(item.readTime||'教程')}</span><a href="${esc(item.url)}">阅读教程 →</a></div></article>`;
  function drawFilters(){
    filters.innerHTML = Object.entries(names).map(([key,label])=>`<button class="filter-chip" type="button" data-category="${key}" aria-pressed="${active===key}">${label}</button>`).join('');
    filters.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>{
      active=btn.dataset.category; activePlatform='all';
      const url=new URL(location.href);
      if(active==='all')url.searchParams.delete('category');else url.searchParams.set('category',active);
      url.searchParams.delete('platform');history.replaceState({},'',url);
      drawFilters();drawPlatformFilters();render();
    }));
  }
  function drawPlatformFilters(){
    const show = active === 'exchanges';
    platformFilters.hidden = !show;
    if (platformFeaturedLink) platformFeaturedLink.hidden = !(show && activePlatform === 'okx');
    if (!show) { platformFilters.innerHTML = ''; return; }
    platformFilters.innerHTML = Object.entries(platforms).map(([key,label])=>`<button class="filter-chip" type="button" data-platform="${key}" aria-pressed="${activePlatform===key}">${label}</button>`).join('');
    platformFilters.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>{
      activePlatform=btn.dataset.platform;
      const url=new URL(location.href);
      if(activePlatform==='all')url.searchParams.delete('platform');else url.searchParams.set('platform',activePlatform);
      history.replaceState({},'',url);drawPlatformFilters();render();
    }));
  }
  function render(){
    const q=(search ? search.value : '').trim().toLowerCase();
    const filtered=items.filter(item=>(active==='all'||item.category===active)&&(active!=='exchanges'||activePlatform==='all'||item.platform===activePlatform));
    const shown=window.MS_TUTORIAL_SEARCH.rank(filtered,q,item=>[categorySearchNames[item.category],platforms[item.platform]].join(' '));
    list.innerHTML=shown.map(card).join('');
    empty.hidden=shown.length!==0;
    if(active==='exchanges'&&shown.length===0){empty.querySelector('h2').textContent='该平台教程正在整理中';empty.querySelector('p').textContent='我们会按平台整理官方规则、账户安全和功能使用指南。请以平台官方公告及当地适用规定为准。';}
    else if(q){empty.querySelector('h2').textContent='没有找到匹配的教程';empty.querySelector('p').textContent='试试更短的关键词，或切换到全部教程。';}
    else{empty.querySelector('h2').textContent='暂时还没有发布教程';empty.querySelector('p').textContent='我们正在整理原创、可验证、步骤清晰的教程内容，敬请期待。';}
    count.textContent=`共 ${shown.length} 篇教程`;
  }
  if (search) {
    search.disabled = false;
    if (params.has('q')) search.value = params.get('q').slice(0,200);
    search.addEventListener('input',render);
  }
  drawFilters();drawPlatformFilters();
  if (active !== 'all' || activePlatform !== 'all' || (search && search.value.trim()) ||
      list.querySelectorAll('.article-card').length !== items.length) render();
  document.getElementById('year').textContent=new Date().getFullYear();
})();