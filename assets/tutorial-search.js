// Shared by the homepage, tutorial directory and problem cards.
(() => {
  const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '');

  // Apply the same phrase rules to queries and fields, after literal matching.
  // Keep specific failures distinct from broad topics (e.g. code vs password).
  const fold = text => text
    .replace(/苹果商店|苹果应用商店/g, 'appstore')
    .replace(/苹果(?:账号|账户|id)|appleaccount/g, 'appleid')
    .replace(/苹果/g, 'apple')
    .replace(/谷歌邮箱|google邮箱/g, 'gmail')
    .replace(/纸飞机|电报/g, 'telegram')
    .replace(/登陆/g, '登录')
    .replace(/(?:更改|切换|更换|修改|变更)(?:商店的?)?(?:国家或地区|国家和地区|国家地区|地区|区域|区服|国家)|地区切换|切换区|改区|换区|转区/g, '切区')
    .replace(/登录码|校验码|动态码|短信码/g, '验证码')
    .replace(/收不到(?:短信|邮箱|邮件)?验证码|(?:短信|邮箱|邮件)?验证码(?:收不到|没收到|收不着|未收到|没来|不来|一直没到)|(?:无法收到|未收到|没收到|没收到过|一直收不到)(?:短信|邮箱)?验证码|收不到码/g, '收不到验证码')
    .replace(/验证码(?:输入错误|不对|有误|无效)|错误的验证码/g, '验证码错误')
    .replace(/验证码(?:已过期|超时|失效)/g, '验证码过期')
    .replace(/(?:收不到|没收到)(?:邮件|邮箱邮件)|邮件收不到|邮件没收到/g, '收不到邮件')
    .replace(/(?:登录)?密码(?:错误|不对|有误)/g, '密码错误')
    .replace(/登不上去?|登录不上去?|登录不了|无法登录|不能登录|登录异常|登录报错|登录错误/g, '登录失败')
    .replace(/登录方式(?:不对|有误)|wrongauthenticationmethod/g, '登录方式错误')
    .replace(/下载不下来|无法下载|不能下载|下载不了|下载异常|下载报错|下不了|下载卡住|下载不动|下载卡死/g, '下载失败')
    .replace(/无法安装|安装不了|装不上/g, '安装失败')
    .replace(/无法更新|更新不了/g, '更新失败')
    .replace(/忘了密码|密码忘了|密码找回|找回密码|重置密码|密码重置/g, '忘记密码')
    .replace(/帐号|账户/g, '账号')
    .replace(/账号(?:已锁定|被锁定|被锁|锁定)/g, '账号被锁')
    .replace(/网络异常|网络故障|网络连接失败/g, '网络错误')
    .replace(/常见报错|常见错误|故障排查/g, '常见问题');

  // Phrases used on problem cards but missing from the article index.
  // Keys are existing article paths, never new destinations.
  const hints = {
    'apple-appstore-change-region': ['切区', '切区失败', '无法切区', '商店地区', 'appstore切区', 'appleid切区', 'apple切区', '美区切区', '国家或地区'],
    'apple-account-locked-disabled': ['账号被锁', '账号停用'],
    'us-apple-id-first-login-verification': ['首次登录失败', '验证失败', '登录验证失败', '密码错误', '验证码错误'],
    'apple-account-verification-code-lost-number': ['收不到验证码', '旧手机号'],
    'chatgpt-login-method': ['登录方式错误', '登录失败', '登录不上', '报错'],
    'chatgpt-mfa-lost-authenticator': ['换手机后无法验证', '验证器丢失'],
    'chatgpt-subscription-shows-free': ['扣费后仍显示free', '订阅未到账'],
    'telegram-login-code': ['收不到验证码', '登录码', '收不到短信', 'telegram验证码', '验证码错误', '验证码过期'],
    'telegram/telegram-no-sms-code': ['收不到短信', '短信没到', '收不到验证码'],
    'gmail-missing-mail': ['收不到邮件', '收不到验证码'],
    'gmail-signup-login': ['手机验证', '注册验证'],
    'overseas-apps/zoom/register': ['收不到验证码', '邮箱验证码', '验证码过期'],
    'app-store-download-fix': ['下载失败', '更新失败', '下载一直等待', '应用下载', '网络错误', '安装失败', '下载慢'],
    'tiktok-wont-open': ['闪退', '打不开', '加载失败']
  };
  const aliases = term => {
    if (term === 'tg') return 'telegram';
    if (term === '收码') return '验证码';
    if (term === '报错') return '常见问题';
    return term;
  };
  const prepare = query => {
    const q = normalize(query).replace(/^tg(?=[^a-z]|$)/, 'telegram');
    const literal = String(query).trim().split(/\s+/).map(normalize).filter(Boolean)
      .map(term => term === 'tg' ? 'telegram' : term);
    const phrase = aliases(fold(q));
    // Allow adjacent product + symptom, without dropping unrelated search words.
    const compound = phrase.match(/^(appstore|appleid|apple|chatgpt|gpt|telegram|gmail|tiktok|zoom|tg)(.*)$/);
    const terms = compound?.[2] ? compound.slice(1).map(aliases) : literal.map(t => aliases(fold(t)));
    return {q, literal, phrase, terms};
  };
  const score = (item, {q, literal, phrase, terms}, context = '') => {
    if (!q) return 0;
    const title = normalize(item.title);
    const keywords = (Array.isArray(item.keywords) ? item.keywords : []).map(normalize);
    const description = normalize(item.description);
    const additional = normalize([item.category, item.platform, context].join(' '));
    const fields = [title, ...keywords, description, additional];
    if (keywords.includes(q)) return 120;
    if (title === q) return 115;
    if (title.startsWith(q)) return 95;
    if (title.includes(q)) return 82;

    const slug = String(item.url || '').replace(/^\/articles\//, '').replace(/\/$/, '');
    const extra = Object.prototype.hasOwnProperty.call(hints, slug) ? hints[slug].slice() : [];
    if (item.category === 'faq') extra.push('常见问题');
    if (extra.includes(phrase)) return 90;
    if (keywords.some(term => term.includes(q))) return 75;
    const labels = [title, ...keywords, ...extra].map(fold);
    if (labels.includes(phrase)) return 73;
    if (labels.some(label => label.includes(phrase))) return 68;
    if (description.includes(q)) return 55;
    if (literal.length > 1 && literal.every(term => title.includes(term) || keywords.some(key => key.includes(term)))) return 65;
    if (additional.includes(q) || (literal.length > 1 && literal.every(term => fields.some(f => f.includes(term))))) return 30;
    const expanded = [...labels, fold(description), fold(additional)];
    if (expanded.some(f => f.includes(phrase))) return 45;
    if (terms.length > 1 && terms.every(term => expanded.some(f => f.includes(term)))) return 40;
    return -1;
  };
  const rank = (items, query, context = () => '') => {
    const search = prepare(query);
    return items
      .map((item, order) => ({item, order, score: score(item, search, context(item))}))
      .filter(result => result.score >= 0)
      .sort((a, b) => b.score - a.score ||
        String(b.item.date || '').localeCompare(String(a.item.date || '')) ||
        a.order - b.order)
      .map(result => result.item);
  };
  window.MS_TUTORIAL_SEARCH = { normalize, rank };
})();
