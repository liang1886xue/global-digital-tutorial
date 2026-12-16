/* 全球数字教程网：Tawk.to 在线客服加载器（新客服账号） */
(function () {
  if (window.__globalDigitalTutorialTawkLoaded) return;
  window.__globalDigitalTutorialTawkLoaded = true;

  var Tawk_API = window.Tawk_API = window.Tawk_API || {};
  window.Tawk_LoadStart = new Date();

  (function () {
    var s1 = document.createElement("script");
    var s0 = document.getElementsByTagName("script")[0];
    s1.async = true;
    s1.src = "https://embed.tawk.to/6b223f0109ad0043b3f7f062/1k9usc7tq";
    s1.charset = "UTF-8";
    s1.setAttribute("crossorigin", "*");
    if (s0 && s0.parentNode) {
      s0.parentNode.insertBefore(s1, s0);
    } else {
      (document.head || document.body).appendChild(s1);
    }
  })();
})();
