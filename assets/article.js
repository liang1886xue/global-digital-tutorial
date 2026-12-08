(() => {
  const content = document.querySelector('[data-article-content]');
  const toc = document.getElementById('article-toc-list');
  if (!content || !toc) return;
  const headings = [...content.querySelectorAll('h2, h3')];
  const used = new Set();
  const slugify = text => text.toLowerCase().trim().replace(/[^\u4e00-\u9fa5a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'section';
  headings.forEach((heading,index) => {
    if (!heading.id) {
      const base=slugify(heading.textContent);
      let id=base,n=2;
      while(used.has(id)||document.getElementById(id)){id=base+'-'+n++;}
      heading.id=id;
    }
    used.add(heading.id);
    const li=document.createElement('li');
    const a=document.createElement('a');
    a.href='#'+encodeURIComponent(heading.id);
    a.textContent=heading.textContent;
    li.appendChild(a);
    if(heading.tagName==='H3') li.style.marginLeft='14px';
    toc.appendChild(li);
  });
  const updated=document.querySelector('[data-updated]');
  if(updated && !updated.textContent.trim()) updated.textContent='以页面标注日期为准';
})();