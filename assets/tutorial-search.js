// Normalize mixed Chinese/English searches and rank exact topic matches first.
(() => {
  const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '');
  const score = (item, query, context = '') => {
    const q = normalize(query);
    if (!q) return 0;
    const terms = String(query).trim().split(/\s+/).map(normalize).filter(Boolean);
    const title = normalize(item.title);
    const keywords = (Array.isArray(item.keywords) ? item.keywords : []).map(normalize);
    const description = normalize(item.description);
    const additional = normalize([item.category, item.platform, context].join(' '));
    const fields = [title, ...keywords, description, additional];
    if (!fields.some(field => field.includes(q)) &&
        !(terms.length > 1 && terms.every(term => fields.some(field => field.includes(term))))) return -1;
    if (keywords.includes(q)) return 120;
    if (title === q) return 115;
    if (title.startsWith(q)) return 95;
    if (title.includes(q)) return 82;
    if (keywords.some(term => term.includes(q))) return 75;
    if (description.includes(q)) return 55;
    if (terms.length > 1 && terms.every(term => title.includes(term) || keywords.some(key => key.includes(term)))) return 65;
    return 30;
  };
  const rank = (items, query, context = () => '') => items
    .map((item, order) => ({item, order, score: score(item, query, context(item))}))
    .filter(result => result.score >= 0)
    .sort((a, b) => b.score - a.score ||
      String(b.item.date || '').localeCompare(String(a.item.date || '')) ||
      a.order - b.order)
    .map(result => result.item);
  window.MS_TUTORIAL_SEARCH = { normalize, rank };
})();
