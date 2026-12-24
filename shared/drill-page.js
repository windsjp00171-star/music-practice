/* shared/drill-page.js — 閃卡頁與換和弦頁共用的畫面小工具 */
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
  /* 吉他寫哪根手指按哪裡，鋼琴寫右手的鍵。一律用文字，不畫指板圖。 */
  function howTo(box, inst, name, voicing){
    box.textContent = "";
    if(inst === "piano"){
      var keys = MP.listen.notes(inst, name, voicing).map(function(m){ return MP.pitch.nameOf(m) + MP.pitch.octOf(m); });
      box.appendChild(el("p", "右手由低到高：" + keys.join("、")));
      return;
    }
    var x = MP.chords.describe(MP.chords.GUITAR_SHAPES[name]);
    x.press.forEach(function(f){ box.appendChild(el("p", f.name + "：第 " + f.string + " 弦，第 " + f.fret + " 格")); });
    box.appendChild(el("p", x.mute.length ? "不要刷到第 " + x.mute.join("、") + " 弦" : "六條弦全部都刷"));
  }
  /* 吉他／鋼琴切換：記住上次的選擇 */
  function instrument(data, onChange){
    var box = $("inst");
    function paint(){
      Array.prototype.forEach.call(box.children, function(b){
        b.setAttribute("aria-pressed", String(b.dataset.v === data.lastInstrument));
      });
    }
    box.addEventListener("click", function(e){
      var b = e.target.closest("button"); if(!b) return;
      data.lastInstrument = b.dataset.v;
      MP.drill.save(data).catch(function(){});
      paint(); onChange();
    });
    paint();
  }
  MP.drillPage = { $: $, el: el, howTo: howTo, instrument: instrument };
})(window);
