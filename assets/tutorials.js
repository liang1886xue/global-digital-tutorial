// 教程目录数据：发布新教程时，在此数组中登记文章信息。
window.TUTORIALS = [
  {
    title: "账号安全基础：建立更可靠的账号保护习惯",
    description: "从独立密码、双重验证、恢复方式、登录提醒和防钓鱼检查入手，了解保护常见在线账号的实用方法。",
    category: "security",
    date: "2026-12-08",
    readTime: "约 5 分钟",
    keywords: ["账号保护", "密码安全", "双重验证", "多因素验证", "防钓鱼", "登录设备"],
    url: "/articles/account-security-basics/"
  },
  {
    title: "如何安全下载和安装海外软件：官网核验与风险检查",
    description: "介绍如何确认软件官方网站、避开仿冒下载按钮、检查 Windows 数字签名和文件哈希，并在安装前做好安全检查。",
    category: "software",
    date: "2026-12-08",
    readTime: "约 6 分钟",
    keywords: ["软件下载", "海外软件", "官方网站", "数字签名", "SHA-256", "安装安全", "仿冒网站"],
    url: "/articles/software-download-safety/"
  }
,
  {"title":"OKX 欧易官方网站识别指南：如何核对网址与官方信息","description":"介绍如何通过官方域名、帮助中心和应用发布者信息核对 OKX 来源，并识别仿冒网站、搜索广告与假客服。","category":"exchanges","platform":"okx","date":"2026-12-08","readTime":"约 5 分钟","keywords":["OKX官网","欧易官网","官方入口","仿冒网站","钓鱼网站","假客服"],"url":"/articles/okx-official-site-guide/"},
  {"title":"OKX 官方 App 下载与安装安全指南","description":"说明如何从 OKX 官方下载页核验应用来源，并了解 iOS、Android 下载渠道与地区可用性限制。","category":"exchanges","platform":"okx","date":"2026-12-08","readTime":"约 6 分钟","keywords":["OKX下载","欧易APP","官方App","安卓下载","iOS下载","应用安全"],"url":"/articles/okx-app-download-safety/"},
  {"title":"OKX 账户注册流程与资格要求：注册前先看地区规则","description":"梳理 OKX 官方注册说明、年龄与身份核验要求，以及居住地、手机号和产品可用性限制。","category":"exchanges","platform":"okx","date":"2026-12-08","readTime":"约 6 分钟","keywords":["OKX注册","欧易注册","注册资格","地区限制","身份认证","手机号"],"url":"/articles/okx-registration-eligibility/"},
  {"title":"OKX 账户安全设置指南：验证器、通行密钥与防钓鱼码","description":"根据 OKX 官方安全说明，介绍验证器、通行密钥、防钓鱼码和设备检查等账户防护措施。","category":"exchanges","platform":"okx","date":"2026-12-08","readTime":"约 7 分钟","keywords":["OKX账户安全","双重验证","验证器","通行密钥","防钓鱼码","登录设备"],"url":"/articles/okx-account-security/"},
  {"title":"OKX 登录异常与常见问题排查：安全、设备和验证检查","description":"整理登录失败、收不到验证码、设备风险提示等常见情况的安全排查方法，并指向官方支持渠道。","category":"exchanges","platform":"okx","date":"2026-12-08","readTime":"约 6 分钟","keywords":["OKX登录失败","验证码收不到","设备风险","账号恢复","登录异常","官方客服"],"url":"/articles/okx-login-troubleshooting/"}
,
  {"title":"Google 账号安全设置完整教程：安全检查、恢复方式与两步验证","description":"一步步检查 Google 账号安全状态，更新恢复邮箱和电话，启用两步验证或通行密钥，并检查已登录设备。","category":"accounts","date":"2026-12-08","readTime":"约 8 分钟","keywords":["Google账号安全","Google两步验证","谷歌账号恢复","Google安全检查","通行密钥"],"url":"/articles/google-account-security-checkup/"},
  {"title":"Telegram 下载与登录完整教程：安卓、苹果 iPhone、Windows 和 Mac 安装指南","description":"Telegram 官方下载与登录教程，详细介绍 Android 安卓、iPhone/iPad、Windows、macOS、Linux 和网页版的下载入口、安装步骤、手机号注册及登录方式，并解答收不到验证码等常见问题。","category":"accounts","date":"2026-12-08","readTime":"约 10–12 分钟","keywords":["Telegram下载","Telegram登录","Telegram注册","Telegram安卓下载","Telegram苹果下载","Telegram电脑版","Telegram iPhone","Telegram网页版"],"url":"/articles/telegram-account-security-guide/"},
  {"title":"Apple 账户创建与安全设置教程：官方注册、双重认证和设备检查","description":"按照 Apple 官方流程创建个人 Apple 账户，核对地区信息，开启双重认证并检查受信任设备。","category":"accounts","date":"2026-12-08","readTime":"约 8 分钟","keywords":["Apple账户注册","Apple ID注册","Apple双重认证","Apple账户安全","受信任设备"],"url":"/articles/apple-account-create-security/"},
  {"title":"Chrome 浏览器安全设置教程：安全浏览、下载检查与网站权限","description":"逐步检查 Chrome 安全浏览保护级别、下载风险提示、扩展程序和网站权限，降低钓鱼与恶意下载风险。","category":"software","date":"2026-12-08","readTime":"约 7 分钟","keywords":["Chrome安全设置","Chrome安全浏览","浏览器下载安全","网站权限管理","Chrome扩展程序"],"url":"/articles/chrome-safe-browsing-downloads/"},
  {"title":"Windows 软件下载与安装安全教程：官网核验、SmartScreen 与安装检查","description":"从确认软件来源、检查发布者和数字签名，到理解 Microsoft Defender SmartScreen 提示，建立安全下载与安装流程。","category":"software","date":"2026-12-08","readTime":"约 8 分钟","keywords":["Windows软件下载","软件安装安全","Microsoft SmartScreen","数字签名","官网下载安装"],"url":"/articles/windows-safe-software-install/"}
  ,{
    title: "ChatGPT 下载教程：安卓、iPhone、Windows 和 Mac 官方安装步骤",
    description: "分设备介绍 ChatGPT 官方下载入口、Android 安卓、iPhone/iPad、Windows 和 Mac 安装步骤，以及应用发布者核验和常见问题。",
    category: "software",
    date: "2026-12-08",
    readTime: "约 10 分钟",
    keywords: ["ChatGPT下载","ChatGPT电脑版","ChatGPT安卓版","ChatGPT苹果版","OpenAI官方App","ChatGPT安装"],
    url: "/articles/chatgpt-download/"
  },
  {"title":"ChatGPT 下载、注册、登录完整教程","description":"OpenAI 的 AI 助手，支持问答、写作、学习、编程和多模态任务。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["ChatGPT","ChatGPT下载","ChatGPT注册","ChatGPT登录","海外App","官方入口"],"url":"/articles/overseas-apps/chatgpt/"},
  {"title":"Google Gemini 下载、注册、登录完整教程","description":"Google 的 AI 助手，可用于信息整理、写作、学习及协作。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Google Gemini","Google Gemini下载","Google Gemini注册","Google Gemini登录","海外App","官方入口"],"url":"/articles/overseas-apps/gemini/"},
  {"title":"Claude 下载、注册、登录完整教程","description":"Anthropic 的 AI 助手，适合写作、长文档理解、分析和编程辅助。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Claude","Claude下载","Claude注册","Claude登录","海外App","官方入口"],"url":"/articles/overseas-apps/claude/"},
  {"title":"Perplexity 下载、注册、登录完整教程","description":"AI 搜索与答案引擎，适合围绕问题检索资料并查看引用来源。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Perplexity","Perplexity下载","Perplexity注册","Perplexity登录","海外App","官方入口"],"url":"/articles/overseas-apps/perplexity/"},
  {"title":"Telegram 下载、注册、登录完整教程","description":"跨平台即时通讯工具，支持个人聊天、群组、频道和多设备使用。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Telegram","Telegram下载","Telegram注册","Telegram登录","海外App","官方入口"],"url":"/articles/overseas-apps/telegram/"},
  {"title":"WhatsApp 下载、注册、登录完整教程","description":"Meta 旗下即时通讯应用，支持消息、语音视频通话和多设备连接。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["WhatsApp","WhatsApp下载","WhatsApp注册","WhatsApp登录","海外App","官方入口"],"url":"/articles/overseas-apps/whatsapp/"},
  {"title":"Instagram 下载、注册、登录完整教程","description":"图片与短视频社交平台，支持动态、短视频、私信和创作者内容。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Instagram","Instagram下载","Instagram注册","Instagram登录","海外App","官方入口"],"url":"/articles/overseas-apps/instagram/"},
  {"title":"TikTok 下载、注册、登录完整教程","description":"短视频内容平台，提供视频浏览、创作、互动和内容推荐功能。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["TikTok","TikTok下载","TikTok注册","TikTok登录","海外App","官方入口"],"url":"/articles/overseas-apps/tiktok/"},
  {"title":"Facebook 下载、注册、登录完整教程","description":"Meta 社交网络服务，可用于个人主页、社群、内容分享和消息沟通。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Facebook","Facebook下载","Facebook注册","Facebook登录","海外App","官方入口"],"url":"/articles/overseas-apps/facebook/"},
  {"title":"Discord 下载、注册、登录完整教程","description":"面向社群和兴趣社区的沟通平台，支持服务器、文字频道、语音和视频。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Discord","Discord下载","Discord注册","Discord登录","海外App","官方入口"],"url":"/articles/overseas-apps/discord/"},
  {"title":"X 下载、注册、登录完整教程","description":"实时公共对话与社交平台，可浏览动态、关注账号并发布内容。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["X","X下载","X注册","X登录","海外App","官方入口"],"url":"/articles/overseas-apps/x/"},
  {"title":"Signal 下载、注册、登录完整教程","description":"注重隐私保护的通讯应用，支持端到端加密消息和通话。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Signal","Signal下载","Signal注册","Signal登录","海外App","官方入口"],"url":"/articles/overseas-apps/signal/"},
  {"title":"YouTube 下载、注册、登录完整教程","description":"Google 视频平台，可观看、发布和管理视频及频道内容。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["YouTube","YouTube下载","YouTube注册","YouTube登录","海外App","官方入口"],"url":"/articles/overseas-apps/youtube/"},
  {"title":"Netflix 下载、注册、登录完整教程","description":"订阅制影视流媒体服务，提供电影、剧集和纪录片等内容。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Netflix","Netflix下载","Netflix注册","Netflix登录","海外App","官方入口"],"url":"/articles/overseas-apps/netflix/"},
  {"title":"Spotify 下载、注册、登录完整教程","description":"音乐与播客流媒体服务，支持播放列表、收藏和多设备收听。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Spotify","Spotify下载","Spotify注册","Spotify登录","海外App","官方入口"],"url":"/articles/overseas-apps/spotify/"},
  {"title":"Canva 下载、注册、登录完整教程","description":"在线设计与协作工具，可制作海报、演示文稿、社交媒体图片和文档。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Canva","Canva下载","Canva注册","Canva登录","海外App","官方入口"],"url":"/articles/overseas-apps/canva/"},
  {"title":"Notion 下载、注册、登录完整教程","description":"笔记、知识库、项目管理与团队协作工作空间。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Notion","Notion下载","Notion注册","Notion登录","海外App","官方入口"],"url":"/articles/overseas-apps/notion/"},
  {"title":"Google Drive 下载、注册、登录完整教程","description":"Google 云端文件存储与协作服务，可管理文件并与他人共享。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Google Drive","Google Drive下载","Google Drive注册","Google Drive登录","海外App","官方入口"],"url":"/articles/overseas-apps/google-drive/"},
  {"title":"Zoom 下载、注册、登录完整教程","description":"视频会议与在线协作平台，支持会议、屏幕共享和团队沟通。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Zoom","Zoom下载","Zoom注册","Zoom登录","海外App","官方入口"],"url":"/articles/overseas-apps/zoom/"},
  {"title":"CapCut 下载、注册、登录完整教程","description":"视频剪辑与创作工具，提供剪辑、字幕、模板和多平台编辑功能。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["CapCut","CapCut下载","CapCut注册","CapCut登录","海外App","官方入口"],"url":"/articles/overseas-apps/capcut/"},
  {"title":"Google Maps 下载、注册、登录完整教程","description":"Google 地图与导航服务，可查找地点、规划路线并查看地点信息。","category":"software","date":"2026-12-08","readTime":"专题指南","keywords":["Google Maps","Google Maps下载","Google Maps注册","Google Maps登录","海外App","官方入口"],"url":"/articles/overseas-apps/google-maps/"},
  {"title":"ChatGPT 下载教程：iPhone、安卓、Windows、Mac 官方安装步骤","description":"按设备介绍 ChatGPT 官方下载中心、iPhone/iPad、Android、Windows、Mac 和网页版入口，核验 OpenAI 发布者并排查下载问题。","category":"software","date":"2026-12-08","readTime":"约 8–10 分钟","keywords":["ChatGPT下载","ChatGPT官方安装","ChatGPT iPhone下载","ChatGPT安卓下载","ChatGPT Windows下载","ChatGPT Mac下载","OpenAI官方App"],"url":"/articles/overseas-apps/chatgpt/download/"},
  {"title":"ChatGPT 注册教程：邮箱、Google、Apple 账户创建步骤","description":"从 OpenAI 官方入口创建 ChatGPT 账户，介绍邮箱和 Google、Apple、Microsoft 注册方式、验证流程、地区要求、账户安全与常见问题。","category":"software","date":"2026-12-08","readTime":"约 8–10 分钟","keywords":["ChatGPT注册","ChatGPT邮箱注册","ChatGPT Google注册","ChatGPT Apple注册","ChatGPT Microsoft注册","OpenAI账户","注册验证"],"url":"/articles/overseas-apps/chatgpt/register/"},
  {"title":"ChatGPT 登录教程：手机、电脑、网页登录及常见问题","description":"介绍 ChatGPT 网页、iPhone、Android、Windows 和 Mac 登录方式，邮箱与 Google、Apple、Microsoft 登录、验证码及登录失败排查。","category":"software","date":"2026-12-08","readTime":"约 10 分钟","keywords":["ChatGPT登录","ChatGPT无法登录","ChatGPT验证码","ChatGPT账号登录","OpenAI登录"],"url":"/articles/overseas-apps/chatgpt/login/"}
  ,{
    title: "如何创建其他国家或地区的 Apple Account：官方流程与安全注意事项",
    description: "介绍 Apple Account 官方创建入口、真实资料与验证要求、App Store 下载账户切换方式，以及共享 Apple ID 的安全风险。",
    category: "software", date: "2026-12-09", readTime: "约 7 分钟",
    keywords: ["海外Apple ID","Apple Account注册","苹果账号创建","App Store下载","Apple账户安全"],
    url: "/articles/apple-overseas-account-create/"
  },
  {
    title: "iPhone App Store 更改国家或地区教程：切换前检查与官方步骤",
    description: "说明更改 Apple Account 商店地区前需要处理的余额、订阅、家庭共享和付款信息，并整理 iPhone 官方操作路径。",
    category: "software", date: "2026-12-09", readTime: "约 7 分钟",
    keywords: ["App Store切换地区","Apple ID更改地区","苹果商店地区","iPhone地区设置"],
    url: "/articles/apple-appstore-change-region/"
  }
];
