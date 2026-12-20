# 全球数字教程网

面向中文读者的独立数字知识与教程网站，涵盖海外软件使用、账号安全、数字平台基础知识和实用工具。本站优先采用官方资料，注明适用地区与限制，不提供绕过安全验证或未经授权访问的教程。

## 网站技术
- 纯静态 HTML、CSS、JavaScript
- GitHub 作为代码仓库
- Cloudflare Pages 自动部署
- 无需数据库或服务器端运行环境

## 主要目录
- `index.html`：网站首页
- `articles/index.html`：教程中心
- `articles/<文章目录>/index.html`：每篇教程的独立页面
- `assets/tutorials.js`：教程目录数据，首页和教程中心读取此文件
- `assets/articles.js`：教程中心搜索与分类筛选
- `scripts/render_catalog.py`：根据目录数据预生成教程中心和首页最新文章卡片，确保关闭 JavaScript 时也可直接访问文章
- `assets/article.js`：文章目录自动生成、教程截图点击放大
- `assets/images/`：教程真实截图与配图，按文章短路径分目录保存
- `assets/style.css`：全站样式
- `templates/article-template.html`：新文章页面模板
- `robots.txt`：搜索引擎抓取规则
- `sitemap.xml`：网站地图
- `privacy.html`、`disclaimer.html`：隐私政策与免责声明

## 发布新教程
1. 复制 `templates/article-template.html`，新建 `articles/<英文短路径>/index.html`。
2. 替换页面标题、摘要、分类、发布日期、更新时间、规范网址和正文。
3. 将文章中的 `noindex,follow` 改为 `index,follow,max-image-preview:large`，仅在文章完成审核并准备公开收录时操作。
4. 在 `assets/tutorials.js` 的 `window.TUTORIALS` JSON 数组中添加文章对象（使用双引号及合法 JSON，不要添加尾随逗号），字段包括 `title`、`description`、`category`、`date`、`readTime`、`keywords` 和 `url`。
5. 在 `sitemap.xml` 中增加文章的规范网址，并更新 `lastmod`。
6. 运行 `python scripts/render_catalog.py` 更新静态文章目录，再运行 `python scripts/check_site.py` 检查。
7. 提交到 GitHub 的 `main` 分支，等待 Cloudflare Pages 部署完成后检查页面、链接和移动端显示。

## 分类代码
- `software`：海外软件教程
- `accounts`：账号注册指南
- `security`：账号安全
- `exchanges`：交易所教程（使用 `platform` 字段细分 `okx`、`binance`、`htx`、`gateio`）
- `tools`：实用工具
- `faq`：常见问题

## 内容编辑原则
- 不把本站描述为第三方平台的官方站点、代理或授权服务。
- 涉及注册、下载、验证和地区支持时，优先引用平台官方资料，并提醒读者核对实际居住地规则。
- 不发布未经核验的返利、收益或下载承诺；商业合作或推广内容如未来启用，须明确标识并另行审核。
- 不收集或要求读者提供密码、验证码、私钥、助记词等敏感凭据。

## 文章发布标准（每篇文章都按此执行）
1. **标题**：准确描述文章解决的问题，不堆砌关键词。
2. **摘要**：用 1–2 句话说明适用对象、内容范围和读者能获得什么。
3. **分类**：从 `software`、`accounts`、`security`、`tools`、`faq`、`exchanges` 中选择一个；交易所文章额外填写 `platform`（`okx`、`binance`、`htx`、`gateio`）。
4. **正文**：说明适用地区、系统/应用版本、准备事项、分步操作、常见问题、安全提醒和官方参考资料。
5. **关键词**：添加读者实际会搜索的 4–8 个短语；不要重复堆砌。
6. **图片**：每个关键操作步骤尽量配真实截图；每张图必须有描述性 `alt` 和 `figcaption`。截图先遮挡姓名、邮箱、手机号、用户 ID、订单号、余额、二维码、验证码等隐私或安全信息。
7. **图片路径**：按 `assets/images/文章短路径/` 存放，建议使用 WebP，文件名按 `step-01.webp`、`step-02.webp` 顺序命名。
8. **放大查看**：正文截图使用 `<figure class="tutorial-figure">...</figure>` 结构，点击图片可放大，按 Esc 或点击遮罩可关闭。
9. **核验**：发布前检查链接、截图与当前界面是否一致；过时内容应更新或明确标注。
10. **收录**：只有完成核验、具备实际帮助价值的文章才加入 `assets/tutorials.js` 和 `sitemap.xml`。

### 截图 HTML 示例
```html
<figure class="tutorial-figure">
  <img src="/assets/images/example-guide/step-01.webp" alt="账户安全页面中双重验证设置入口">
  <figcaption>图 1：在账户安全页面找到双重验证设置入口。</figcaption>
</figure>
```

**重要：** 不得伪造第三方软件界面、编造操作截图或把概念示意图标注为真实页面截图。无法取得真实截图时，应使用明确标注的原创示意图，或暂不发布该步骤的配图。

## SEO 发布检查
- 每篇文章使用唯一、准确的 `title` 和 `description`。下载、注册、登录、具体报错和账号安全分别对应不同页面；使用符合页面真实内容的常用中文名称和长尾问题，不堆砌关键词。`assets/tutorials.js` 中的关键词用于站内搜索，不等同于搜索引擎排名，也不代表已有搜索量。
- 每篇文章使用唯一规范网址（canonical），必须是 `https://misheng88.cn/` 下实际公开的最终网址，与 sitemap 一致；不得使用 Cloudflare Pages 临时域名或跳转地址。
- 只对原创、完整、已核验的正式文章开放索引。
- 检查 `https://misheng88.cn/robots.txt` 和 `/sitemap.xml` 是否可访问。
- 错误页面由 `404.html` 处理，保持 `noindex,follow` 且不加入 sitemap，避免不存在的网址返回首页内容。
- 发布前运行 `python scripts/render_catalog.py --check`，确保可抓取的文章目录与搜索数据一致；然后运行 `python scripts/check_site.py`，自动检查地图、规范网址、索引规则、错误页、站内相对与绝对链接，以及教程目录是否遗漏 Sitemap。
- 搜索引擎收录不保证即时发生，也不保证排名。
- 文章引用第三方资料时应优先链接官方来源，并注明适用版本或日期。

## 本地预览
直接用浏览器打开 `index.html` 即可预览首页；文章页可直接打开相应目录中的 `index.html`。

## 自动通知搜索引擎（IndexNow）

`scripts/submit_indexnow.py` 和 `.github/workflows/indexnow.yml` 在主分支正式页面更新时，先核对站点公开的 IndexNow 验证文件及 Sitemap，再仅通知参与 IndexNow 的搜索引擎本次新增、修改或移除的规范网址。验证文件为公开所有权标识，不能用于登录任何账户。可在 GitHub Actions 查看 HTTP 200（已接收）或 202（等待验证）；被接受不等于已收录。没有新变化时不会重复提交。Google 与百度仍通过各自的站长平台和 Sitemap 处理，不由 IndexNow 代替。失败时应检查部署、配额或验证状态后再处理。

## 账号专题目录

- `articles/gmail/` 整理 Gmail 邮箱和 Google 账号的注册、收信、恢复与安全教程。
- `articles/apple-id/` 整理 Apple ID / Apple Account 创建、App Store 地区、验证码、下载更新及故障排查。
- 首页保留直达原教程的入口，专题页仅作为额外浏览入口。相关专题和实际收录文章之间使用静态链接，并同步维护目录数据与 sitemap。

## 自动提交校验
- IndexNow 自动流程先比对线上所有权文件、Sitemap，再核验变更页面的实际静态 HTML（小批全部核验，大批均匀抽样八页、另含变更首页和所有移除网址）。仅验证成功才通知搜索引擎；HTTP 200 不代表已收录。
- 页面签名比较标题、摘要、规范网址、结构化数据、正文、链接和站内脚本版本等，并忽略 CDN 注入的第三方脚本。通过 `python -m unittest discover -s scripts -p 'test_submit_indexnow.py'` 运行回归测试。
