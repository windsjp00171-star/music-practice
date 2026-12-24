/* shared/lesson.js — 一步一步的入門教學（吉他、鋼琴共用）
   頁面要有 #card #progress #prev #next #help。 */
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};
  function $(id){ return document.getElementById(id); }

  function el(tag, text, cls){
    var e = document.createElement(tag);
    if(text !== undefined) e.textContent = text;
    if(cls) e.className = cls;
    return e;
  }
  function button(label, fn){
    var b = el("button", label);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function bullets(box, items){
    var ul = el("ul");
    items.forEach(function(t){ ul.appendChild(el("li", t)); });
    box.appendChild(ul);
  }
  /* 左邊是手指（粗字），右邊是按哪裡 */
  function press(box, finger, where){
    var p = el("p", undefined, "press");
    p.appendChild(el("b", finger));
    p.appendChild(document.createTextNode(where));
    box.appendChild(p);
  }
  function text(title, items, tip, extra){
    return { title:title, draw:function(box){
      bullets(box, items);
      if(tip) box.appendChild(el("p", tip, "tip"));
      if(extra) extra(box);
    } };
  }

  function start(steps){
    var at = 0;
    function show(i){
      at = Math.max(0, Math.min(steps.length - 1, i || 0));
      var box = $("card");
      box.textContent = "";
      box.appendChild(el("h2", steps[at].title));
      steps[at].draw(box);
      $("progress").textContent = "第 " + (at + 1) + " 步／共 " + steps.length + " 步";
      $("prev").disabled = at === 0;
      $("next").disabled = at === steps.length - 1;
      /* 步數記在網址上，重新整理或從別頁返回都停在同一步 */
      history.replaceState(null, "", "#" + (at + 1));
      global.scrollTo(0, 0);
    }
    $("prev").addEventListener("click", function(){ show(at - 1); });
    $("next").addEventListener("click", function(){ show(at + 1); });
    $("help").addEventListener("click", function(){
      MP.tour([
        ["card", "一次看一步，照著做完再往下。和弦那幾步可以點按鈕聽正確的聲音。"],
        ["nav", "用這兩顆按鈕前後移動，不用照順序也可以回頭看。"]
      ]);
    });
    show(parseInt(global.location.hash.slice(1), 10) - 1);
  }

  MP.lesson = { el:el, button:button, bullets:bullets, press:press, text:text, start:start };
})(window);
