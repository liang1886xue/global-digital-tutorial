const search = document.getElementById('site-search');
const clear = document.getElementById('clear-search');
const cards = [...document.querySelectorAll('.category-card')];
const empty = document.getElementById('empty-state');
const status = document.getElementById('search-status');
function filterCards(){
  const q = search.value.trim().toLowerCase();
  let shown = 0;
  cards.forEach(card => {
    const haystack = (card.innerText + ' ' + (card.dataset.search || '')).toLowerCase();
    const match = !q || haystack.includes(q);
    card.hidden = !match;
    if(match) shown++;
  });
  empty.hidden = shown !== 0;
  status.textContent = q ? `找到 ${shown} 个相关分类` : '输入关键词，快速查找相关教程分类';
}
search.addEventListener('input', filterCards);
clear.addEventListener('click', () => { search.value=''; filterCards(); search.focus(); });
document.getElementById('year').textContent = new Date().getFullYear();
