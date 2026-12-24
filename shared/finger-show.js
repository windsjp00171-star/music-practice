/* shared/finger-show.js — 按法動畫（吉他指板／鋼琴鍵盤）
   吉他是「低頭看自己的琴」的方向：最上面是最粗的第 6 弦，左邊是琴頭。
   MP.fingerShow(box, {key, open, loop, compact}) → { show(inst,name,opts), chips(list), peek(), rest() }
   需要 chords.js（鋼琴認不得的和弦另需 song.js）。plan() 是純函式。 */
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};
  var NS = "http://www.w3.org/2000/svg";
  var BLACK = [1, 3, 6, 8, 10], NOTE = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
  var PIANO_FINGER = ["", "大拇指", "食指", "中指", "無名指", "小指"];

  function noteName(m){ return NOTE[m % 12] + (Math.floor(m / 12) - 1); }
  /* 右手指法：第一轉位（上面兩音隔四度）用 1-2-5，其他 1-3-5 */
  function rightFingers(n){ return n[2] - n[1] === 5 ? [1, 2, 5] : [1, 3, 5]; }

  /* 要畫什麼：dots 依手指落下的順序排 */
  function plan(inst, name, opts){
    opts = opts || {};
    if(inst === "piano"){
      var P = MP.chords.PIANO_PRACTICE;
      if(!P.bass[name] && MP.song) P = MP.song.practiceFor([name]);
      var hand = opts.hand || "R", dots = [];
      if(hand !== "R" && P.bass[name] !== undefined) dots.push({ id:"L5", hand:"L", finger:5, midi:P.bass[name] });
      var r = (P[opts.voicing || "inversion"] || {})[name] || [];
      if(hand !== "L" && r.length) rightFingers(r).forEach(function(f, i){ dots.push({ id:"R" + f, hand:"R", finger:f, midi:r[i] }); });
      if(!dots.length) return null;
      dots.forEach(function(d){
        d.text = (d.hand === "L" ? "左手" : "右手") + PIANO_FINGER[d.finger] + "：" + noteName(d.midi);
      });
      return { inst:inst, dots:dots, open:[], mute:[] };
    }
    var shape = MP.chords.GUITAR_SHAPES[name];
    if(!shape) return null;
    var x = MP.chords.describe(shape);
    return { inst:inst, open:x.open, mute:x.mute, dots:x.press.map(function(f){
      return { id:"F" + f.finger, finger:f.finger, string:f.string, to:f.barre ? f.toString : 0, fret:f.fret,
               text:f.name + "：" + (f.barre ? "橫壓第 " + f.string + "～" + f.toString + " 弦" : "第 " + f.string + " 弦") + "，第 " + f.fret + " 格" };
    }) };
  }

  function css(){
    if(document.getElementById("finger-css")) return;
    var s = document.createElement("style"); s.id = "finger-css";
    s.textContent =
      ".fs{margin-top:10px}.fs>button{width:100%;min-height:48px}.fs svg{display:block;width:100%;height:auto;margin-top:8px}" +
      ".fs .dot{transition:transform .5s cubic-bezier(.3,1.3,.5,1),opacity .25s}" +
      ".fs .str{transition:stroke .2s}.fs .str.on{stroke:#0B6B45;stroke-width:5}" +
      ".fs ul{list-style:none;padding:0;margin:8px 0 0 0}.fs li{margin-left:0}.fs li{padding:2px 8px;border-radius:6px}.fs li.on{background:var(--mark);font-weight:700}" +
      ".fs .cap{margin:6px 0 0;font-size:17px;min-height:1.6em;text-align:center;font-weight:700}" +
      ".fs .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.fs .chips button{min-width:56px}" +
      "@media (prefers-reduced-motion:reduce){.fs .dot,.fs .str{transition:none}}";
    document.head.appendChild(s);
  }
  function svg(tag, attrs, parent, text){
    var e = document.createElementNS(NS, tag);
    for(var k in attrs) e.setAttribute(k, attrs[k]);
    if(text !== undefined) e.textContent = text;
    parent.appendChild(e);
    return e;
  }

  /* ---------- 底圖：回傳每個手指點要去的座標 ---------- */
  function guitarBase(root, p){
    var frets = Math.max(3, Math.max.apply(null, p.dots.map(function(d){ return d.fret; }).concat(0)));
    var X = 58, W = 296 / frets, Y = 22, G = 26, strings = {};
    root.setAttribute("viewBox", "0 0 360 182");
    svg("rect", { x:X, y:Y - 10, width:296, height:G * 5 + 20, fill:"#F4EBDD" }, root);
    for(var f = 0; f <= frets; f++){
      svg("line", { x1:X + f * W, x2:X + f * W, y1:Y - 10, y2:Y + G * 5 + 10, stroke:"#111418", "stroke-width":f ? 2 : 8 }, root);
      if(f) svg("text", { x:X + (f - .5) * W, y:178, "text-anchor":"middle", "font-size":14, fill:"#4A525B" }, root, "第" + f + "格");
    }
    for(var i = 0; i < 6; i++){
      var no = 6 - i, y = Y + i * G, muted = p.mute.indexOf(no) >= 0;
      strings[no] = svg("line", { x1:X, x2:354, y1:y, y2:y, "class":"str", stroke:muted ? "#C3C8CE" : "#111418", "stroke-width":3.4 - i * .4 }, root);
      svg("text", { x:2, y:y + 5, "font-size":14, fill:"#111418" }, root, no + "弦");
      if(muted) svg("text", { x:40, y:y + 6, "font-size":18, fill:"#B3261E" }, root, "✕");
      else if(p.open.indexOf(no) >= 0) svg("circle", { cx:45, cy:y, r:6, fill:"none", stroke:"#111418", "stroke-width":2 }, root);
    }
    return { strings:strings, at:function(d){
      var y = Y + (6 - d.string) * G;
      return { x:X + (d.fret - .5) * W, y:y, h:d.to ? (d.string - d.to) * G : 0 };
    } };
  }
  function pianoBase(root){
    var LO = 41, HI = 72, whites = [], keys = {}, m;
    for(m = LO; m <= HI; m++) if(BLACK.indexOf(m % 12) < 0) whites.push(m);
    var w = 360 / whites.length;
    root.setAttribute("viewBox", "0 0 360 150");
    whites.forEach(function(n, i){
      keys[n] = { x:i * w + w / 2, y:118 };
      svg("rect", { x:i * w, y:10, width:w, height:130, fill:"#fff", stroke:"#111418" }, root);
      svg("text", { x:i * w + w / 2, y:137, "text-anchor":"middle", "font-size":11, fill:"#4A525B" }, root, n === 60 ? "中C" : NOTE[n % 12]);
    });
    for(m = LO; m <= HI; m++){
      if(BLACK.indexOf(m % 12) < 0) continue;
      var x = (whites.indexOf(m - 1) + 1) * w;
      keys[m] = { x:x, y:64 };
      svg("rect", { x:x - w * .32, y:10, width:w * .64, height:74, fill:"#111418" }, root);
    }
    return { strings:{}, at:function(d){ var k = keys[d.midi]; return k ? { x:k.x, y:k.y, h:0 } : null; } };
  }

  MP.fingerShow = function(box, o){
    o = o || {};
    css();
    box.classList.add("fs");
    var pref = o.key && MP.prefs ? MP.prefs.load("finger-" + o.key, { open:o.open !== false }) : { open:o.open !== false };
    var open = pref.open, peeking = false, cur = null, sig = "", base = null, dots = {}, timers = [];

    function el(tag, parent, cls){ var e = document.createElement(tag); if(cls) e.className = cls; parent.appendChild(e); return e; }
    var toggle = el("button", box); toggle.type = "button";
    var body = el("div", box), chipRow = el("div", body, "chips");
    var pic = document.createElementNS(NS, "svg"); body.appendChild(pic);
    pic.setAttribute("role", "img");
    var cap = el("p", body, "cap"), list = el("ul", body);
    list.hidden = !!o.compact;

    function visible(){ return open || peeking; }
    function paintToggle(){
      body.hidden = !visible();
      toggle.textContent = visible() ? "收起按法" : "看按法（動畫）";
      toggle.setAttribute("aria-expanded", String(visible()));
    }
    function stop(){ timers.forEach(clearTimeout); timers = []; }
    function later(ms, fn){ timers.push(setTimeout(fn, ms)); }

    function place(d, lifted){
      var at = base.at(d), g = dots[d.id];
      if(!at || !g) return;
      g.style.transform = "translate(" + at.x + "px," + (at.y - (lifted ? 34 : 0)) + "px)" + (lifted ? " scale(1.5)" : "");
      g.style.opacity = lifted ? 0 : 1;
      g.firstChild.setAttribute("height", 24 + at.h);
    }
    function makeDot(d){
      var g = svg("g", { "class":"dot" }, pic);
      var left = d.hand === "L";
      svg("rect", { x:-12, y:-12, width:24, height:24, rx:12, fill:left ? "#0B6B45" : "#FFE14D", stroke:"#111418", "stroke-width":2 }, g);
      svg("text", { x:0, y:6, "text-anchor":"middle", "font-size":17, "font-weight":800, fill:left ? "#fff" : "#111418" }, g, d.finger);
      return g;
    }
    function light(i){
      Array.prototype.forEach.call(list.children, function(li, k){ li.className = k === i ? "on" : ""; });
      if(o.compact) cap.textContent = i >= 0 && cur.dots[i] ? cur.dots[i].text : "";
    }
    /* 手指抬起，再一根一根放下；吉他最後把要刷的弦掃一遍 */
    function play(){
      stop();
      if(!cur || !visible()) return;
      var sweep = Object.keys(base.strings).map(Number).sort(function(a, b){ return b - a; })
        .filter(function(n){ return cur.mute.indexOf(n) < 0; });
      sweep.forEach(function(n){ base.strings[n].classList.remove("on"); });
      cur.dots.forEach(function(d){ place(d, true); });
      light(-1);
      cur.dots.forEach(function(d, i){ later(150 + i * 800, function(){ place(d, false); light(i); }); });
      var t = 150 + cur.dots.length * 800;
      later(t, function(){ light(-1); if(sweep.length) cap.textContent = "刷這幾條弦 ↓"; });
      sweep.forEach(function(n, i){ later(t + i * 90, function(){ base.strings[n].classList.add("on"); }); });
      later(t + 900, function(){ sweep.forEach(function(n){ base.strings[n].classList.remove("on"); }); });
      if(o.loop !== false) later(t + 3000, play);
    }

    function draw(p, slide){
      var old = {};
      if(slide) Object.keys(dots).forEach(function(k){ old[k] = dots[k].style.transform; });
      pic.textContent = ""; dots = {};
      base = p.inst === "piano" ? pianoBase(pic) : guitarBase(pic, p);
      list.textContent = "";
      p.dots.forEach(function(d){
        dots[d.id] = makeDot(d);
        el("li", list).textContent = d.text;
      });
      if(!p.dots.length) return;
      if(slide){                       /* 換和弦：手指從上一個位置滑過去 */
        p.dots.forEach(function(d){ if(old[d.id]){ dots[d.id].style.transform = old[d.id]; dots[d.id].style.opacity = 1; } else place(d, true); });
        pic.getBoundingClientRect();
        later(30, function(){ p.dots.forEach(function(d){ place(d, false); }); });
        cap.textContent = o.compact ? p.dots.map(function(d){ return d.finger; }).join("、") + " 號手指" : "";
        if(o.loop !== false) later(3000, play);
      }
    }

    var api = {
      show: function(inst, name, opts){
        var key = [inst, name, opts && opts.hand, opts && opts.voicing].join("|");
        if(key === sig) return;
        var slide = !!cur && cur.inst === inst && visible();
        sig = key; stop();
        cur = plan(inst, name, opts);
        pic.style.display = cur ? "" : "none";
        cap.textContent = "";
        if(!cur){ list.textContent = ""; dots = {}; cap.textContent = name + " 沒有按法資料"; return; }
        pic.setAttribute("aria-label", name + "：" + cur.dots.map(function(d){ return d.text; }).join("；"));
        draw(cur, slide);
        if(!slide) play();
      },
      /* 可以點選的和弦清單（練習前回頭看用） */
      chips: function(names, inst, opts){
        chipRow.textContent = "";
        var uniq = names.filter(function(n, i){ return names.indexOf(n) === i; });
        function pick(n){
          Array.prototype.forEach.call(chipRow.children, function(b){ b.setAttribute("aria-pressed", String(b.textContent === n)); });
          api.show(inst, n, opts);
        }
        uniq.forEach(function(n){ var b = el("button", chipRow); b.type = "button"; b.textContent = n; b.onclick = function(){ pick(n); }; });
        chipRow.hidden = uniq.length < 2;
        if(uniq.length) pick(uniq[0]);
      },
      peek: function(){ peeking = true; paintToggle(); play(); },
      rest: function(){ peeking = false; paintToggle(); if(!visible()) stop(); }
    };
    toggle.onclick = function(){
      open = !visible(); peeking = false; paintToggle();
      if(o.key && MP.prefs) MP.prefs.save("finger-" + o.key, { open:open });
      if(open) play(); else stop();
    };
    pic.addEventListener("click", play);      /* 點一下圖重播 */
    paintToggle();
    return api;
  };
  MP.fingerShow.plan = plan;
})(typeof window !== "undefined" ? window : globalThis);
