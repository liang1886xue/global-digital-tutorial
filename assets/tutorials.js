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
  }
];
