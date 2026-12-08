# 全球数字教程网（首页初版）

这是一个纯静态网站起步模板，适合部署到 Cloudflare Pages 等支持静态站点的托管服务。

## 文件结构
- `index.html`：首页
- `assets/style.css`：样式
- `assets/site.js`：首页分类搜索
- `assets/favicon.svg`：网站图标
- `privacy.html`：隐私政策初稿
- `disclaimer.html`：免责声明初稿

## 本地预览
直接用浏览器打开 `index.html` 即可预览。

## 发布到 Cloudflare Pages
1. 将本目录内的所有文件上传到 GitHub 仓库根目录。
2. 登录 Cloudflare，进入 Workers & Pages，选择 Create application / Pages。
3. 连接 GitHub，并选择你的仓库。
4. Framework preset 选择 None；Build command 留空；Build output directory 填 `/` 或 `.`（按界面要求）。
5. 部署成功后使用 Cloudflare 提供的预览域名访问。

## 发布前请修改
- 将 `mailto:contact@example.com` 换成真实联系邮箱。
- 完善隐私政策、免责声明及运营主体信息。
- 确认商业推广内容、商品资质及链接合规；推广内容应清楚标注。
- 只有真实原创文章完成后，才添加文章链接、结构化数据和 sitemap。
- 绑定自有域名后，再把域名写入 sitemap.xml 与 canonical 标签。
