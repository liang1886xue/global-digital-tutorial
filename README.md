# 全球数字教程网

面向中文读者的数字工具、软件使用、账号安全与游戏知识教程网站。本站以原创、可验证、遵守平台规则的内容为主。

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
- `assets/article.js`：文章目录自动生成
- `assets/style.css`：全站样式
- `templates/article-template.html`：新文章页面模板
- `robots.txt`：搜索引擎抓取规则
- `sitemap.xml`：网站地图
- `privacy.html`、`disclaimer.html`：隐私政策与免责声明

## 发布新教程
1. 复制 `templates/article-template.html`，新建 `articles/<英文短路径>/index.html`。
2. 替换页面标题、摘要、分类、发布日期、更新时间、规范网址和正文。
3. 将文章中的 `noindex,follow` 改为 `index,follow,max-image-preview:large`，仅在文章完成审核并准备公开收录时操作。
4. 在 `assets/tutorials.js` 的 `window.TUTORIALS` 数组中添加文章对象，字段包括 `title`、`description`、`category`、`date`、`readTime`、`keywords` 和 `url`。
5. 在 `sitemap.xml` 中增加文章的规范网址，并更新 `lastmod`。
6. 提交到 GitHub 的 `main` 分支，等待 Cloudflare Pages 部署完成后检查页面、链接和移动端显示。

## 分类代码
- `software`：海外软件教程
- `accounts`：账号注册指南
- `security`：账号安全
- `games`：游戏教程
- `tools`：实用工具
- `faq`：常见问题

## SEO 发布检查
- 每篇文章使用唯一、准确的 `title` 和 `description`。
- 每篇文章使用唯一规范网址（canonical）。
- 只对原创、完整、已核验的正式文章开放索引。
- 检查 `https://global-digital-tutorial.pages.dev/robots.txt` 和 `/sitemap.xml` 是否可访问。
- 搜索引擎收录不保证即时发生，也不保证排名。
- 文章引用第三方资料时应优先链接官方来源，并注明适用版本或日期。

## 本地预览
直接用浏览器打开 `index.html` 即可预览首页；文章页可直接打开相应目录中的 `index.html`。
