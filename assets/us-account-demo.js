(function(){
  var data = [{"id":"demo_us_1","region":"US","account":"us_demo_01@example.com","password":"UsDemo#2026!","status":"正常","note":"【演示数据】示例账号无法登录，可试用显示和复制功能。"},{"id":"demo_us_2","region":"US","account":"us_demo_02@example.com","password":"UsBackup#8899","status":"已更新","note":"【演示数据】备用示例账号，无法登录。"}];
  var root = document.getElementById("accwdg_us_root");
  if(!root) return;
  var shown = {};
  var toast = document.createElement("div");
  toast.className = "accwdg_us-toast";
  toast.setAttribute("role","status");document.body.appendChild(toast);
  var timer;
  function esc(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  function tip(m){toast.textContent=m;toast.classList.add("show");clearTimeout(timer);timer=setTimeout(function(){toast.classList.remove("show");},1900);}
  function cp(t,m){
    if(navigator.clipboard && window.isSecureContext){navigator.clipboard.writeText(t).then(function(){tip(m);}).catch(fb);}else{fb();}
    function fb(){var a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.top="-9999px";document.body.appendChild(a);a.select();try{tip(document.execCommand("copy")?m:"请手动复制");}catch(e){tip("请手动复制");}document.body.removeChild(a);}
  }
  function stCls(s){if(s==="已更新")return "accwdg_us-st accwdg_us-st-up";if(s==="维护中")return "accwdg_us-st accwdg_us-st-mt";return "accwdg_us-st accwdg_us-st-ok";}
  function render(){
    var h = "<div class=\"accwdg_us-panel\"><div class=\"accwdg_us-head\"><div class=\"accwdg_us-title\">🇺🇸 美国区账号信息 · 仅供演示</div><span class=\"accwdg_us-count\">共 " + data.length + " 个</span></div>";
    if(!data.length){h += "<div class=\"accwdg_us-empty\">暂无账号信息</div>";}
    for(var i=0;i<data.length;i++){
      var it = data[i], isOpen = !!shown[i];
      h += "<div class=\"accwdg_us-item\"><div class=\"accwdg_us-item-top\"><span class=\"accwdg_us-idx\">账号 #" + (i+1) + "</span><span class=\"" + stCls(it.status) + "\">" + esc(it.status||"正常") + "</span></div>";
      h += "<div class=\"accwdg_us-field\"><div class=\"accwdg_us-lbl\">账号 / 邮箱</div><div class=\"accwdg_us-row\"><span class=\"accwdg_us-val\">" + esc(it.account) + "</span><button type=\"button\" class=\"accwdg_us-btn accwdg_us-btn-soft\" data-ca=\"" + i + "\">复制账号</button></div></div>";
      h += "<div class=\"accwdg_us-field\"><div class=\"accwdg_us-lbl\">密码</div><div class=\"accwdg_us-row\"><span class=\"accwdg_us-val " + (isOpen?"":"accwdg_us-mask") + "\">" + (isOpen?esc(it.password):"••••••••") + "</span><div class=\"accwdg_us-btns\"><button type=\"button\" class=\"accwdg_us-btn accwdg_us-btn-gray\" data-tg=\"" + i + "\">" + (isOpen?"隐藏密码":"显示密码") + "</button><button type=\"button\" class=\"accwdg_us-btn accwdg_us-btn-pri\" data-cp=\"" + i + "\">复制密码</button></div></div></div>";
      if(it.note){h += "<div class=\"accwdg_us-note\">备注：" + esc(it.note) + "</div>";}
      h += "</div>";
    }
    h += "</div>";
    root.innerHTML = h;
    root.querySelectorAll("[data-ca]").forEach(function(b){b.onclick=function(){var x=data[b.getAttribute("data-ca")];if(x)cp(x.account,"已复制账号");};});
    root.querySelectorAll("[data-cp]").forEach(function(b){b.onclick=function(){var x=data[b.getAttribute("data-cp")];if(x)cp(x.password,"已复制密码");};});
    root.querySelectorAll("[data-tg]").forEach(function(b){b.onclick=function(){var k=b.getAttribute("data-tg");shown[k]=!shown[k];render();};});
  }
  render();
})();
