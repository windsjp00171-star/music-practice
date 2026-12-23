/* shared/tour.js — 「？ 教學」導覽
   MP.tour([[data-tour 名稱, 說明文字], …])　畫面上沒有的目標會略過。 */
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};
  var box = null, target = null;

  function el(tag, text){
    var e = document.createElement(tag);
    if(text) e.textContent = text;
    return e;
  }
  function end(){
    if(target) target.classList.remove("tour-on");
    if(box) box.remove();
    box = target = null;
  }
  function style(){
    if(document.getElementById("tour-css")) return;
    var s = el("style",
      ".tour-on{outline:3px solid var(--amber);outline-offset:3px}" +
      ".tour-box{position:fixed;left:12px;right:12px;bottom:12px;z-index:10;max-width:620px;margin:0 auto;" +
      "background:var(--paper);color:var(--ink);border-radius:12px;padding:14px;font-size:15px;line-height:1.7}" +
      ".tour-box button{min-height:44px;margin:10px 8px 0 0;padding:8px 16px;border:0;border-radius:9px;" +
      "background:var(--ink);color:var(--paper);font-family:inherit;font-size:14px;cursor:pointer}");
    s.id = "tour-css";
    document.head.appendChild(s);
  }

  MP.tour = function(steps){
    style();
    var list = steps.filter(function(s){ return document.querySelector('[data-tour="' + s[0] + '"]'); });
    (function show(i){
      end();
      if(i >= list.length) return;
      target = document.querySelector('[data-tour="' + list[i][0] + '"]');
      target.classList.add("tour-on");
      target.scrollIntoView({ block:"start" });
      box = el("div"); box.className = "tour-box";
      box.appendChild(el("p", (i + 1) + " / " + list.length + "　" + list[i][1]));
      var next = el("button", i === list.length - 1 ? "完成" : "下一步");
      next.addEventListener("click", function(){ show(i + 1); });
      var close = el("button", "關閉");
      close.addEventListener("click", end);
      box.appendChild(next); box.appendChild(close);
      document.body.appendChild(box);
    })(0);
  };
})(window);
