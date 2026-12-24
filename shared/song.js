/* shared/song.js — 合體與歌曲挑戰共用（吉他 song.html、鋼琴 piano-fall.html）
   曲目讀「我的曲目」的 songs-local-v1（songs.html 維護），這裡只讀不寫。
   需要 chords.js、theory.js、drill.js、store.js。前半是純函式。 */
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};

  var BUILTIN = { id:"", title:"G–D–Em–C（內建）", bars:["G","D","Em","C"], beats:4, bpm:60, sections:[] };
  var ROOTS = { C:0, "C#":1, Db:1, D:2, "D#":3, Eb:3, E:4, F:5, "F#":6, Gb:6, G:7, "G#":8, Ab:8, A:9, "A#":10, Bb:10, B:11 };

  /* 儲存格式 → 一小節一個和弦名（級數依曲目的調換算） */
  function resolve(raw){
    var bars = (raw.bars || []).map(function(t){
      return raw.mode === "degree" ? MP.theory.degreeToChord(t, raw.key).text : String(t);
    });
    var sections = (raw.sections || []).map(function(s, i){
      return { label: s.label || "第 " + (i + 1) + " 段", from: s.from, to: s.to };
    });
    return { id: raw.id, title: raw.title, bars: bars, beats: raw.beats || 4, bpm: raw.bpm || 72, sections: sections };
  }

  /* 鋼琴彈得出的和弦（大、小三和弦）。四個基本和弦用固定把位，其餘挑最靠近中央 C 的位置；
     認不得的和弦（掛留、七和弦…）不放音符。 */
  function practiceFor(names){
    var P = MP.chords.PIANO_PRACTICE, out = { root:{}, inversion:{}, bass:{} };
    names.forEach(function(n){
      if(P.bass[n] !== undefined){
        out.root[n] = P.root[n]; out.inversion[n] = P.inversion[n]; out.bass[n] = P.bass[n];
        return;
      }
      var m = /^([A-G][#b]?)(m?)$/.exec(n);
      if(!m){ out.root[n] = []; out.inversion[n] = []; return; }
      var r = ROOTS[m[1]], notes = MP.chords.triad(55 + (r + 5) % 12, m[2] ? "min" : "maj");
      out.root[n] = notes;
      out.bass[n] = 43 + (r + 5) % 12;
      var up = [notes, [notes[1] - 12, notes[2] - 12, notes[0]], [notes[2] - 12, notes[0], notes[1]]];
      var far = function(a){ return Math.abs((a[0] + a[1] + a[2]) / 3 - 60); };
      out.inversion[n] = up.sort(function(a, b){ return far(a) - far(b); })[0];
    });
    return out;
  }

  /* 漏換的 [前, 目標] 裡最常見的那一組 */
  function worst(list){
    var n = {}, top = null;
    list.forEach(function(p){
      if(!p[0] || p[0] === p[1]) return;
      var k = p[0] + "|" + p[1];
      n[k] = (n[k] || 0) + 1;
      if(!top || n[k] > top.n) top = { a: p[0], b: p[1], n: n[k] };
    });
    return top;
  }

  /* 換和弦頁有沒有這一對（順序不拘） */
  function pairKey(inst, a, b){
    return MP.drill.PAIRS[inst].filter(function(p){ return p === a + "-" + b || p === b + "-" + a; })[0] || null;
  }

  /* 有漏換時，在 box 裡放「回去練這一對」 */
  function retry(box, inst, list){
    var w = worst(list), key = w && pairKey(inst, w.a, w.b);
    if(!w) return;
    var p = document.createElement("p");
    p.textContent = "最常漏的是 " + w.a + " → " + w.b + "（" + w.n + " 次）。";
    box.appendChild(p);
    if(!key) return;
    var a = document.createElement("a");
    a.href = "switch.html?inst=" + inst + "&pair=" + encodeURIComponent(key);
    a.textContent = "回去練這一對";
    a.className = "retry";
    box.appendChild(a);
  }

  /* 曲目選單＋段落選單。onPick(song, section|null) */
  function picker(songSel, sectionSel, sectionRow, wanted, onPick){
    var songs = [BUILTIN];
    function option(sel, v, text){ var o = document.createElement("option"); o.value = v; o.textContent = text; sel.appendChild(o); }
    function current(){ return songs.filter(function(s){ return s.id === songSel.value; })[0] || BUILTIN; }
    function sections(){
      var s = current();
      sectionSel.textContent = "";
      option(sectionSel, "", "整首");
      s.sections.forEach(function(x, i){ option(sectionSel, i, x.label); });
      sectionRow.hidden = s.sections.length < 2;
    }
    function fire(){ var s = current(); onPick(s, sectionSel.value === "" ? null : s.sections[+sectionSel.value]); }
    function fill(){
      songSel.textContent = "";
      songs.forEach(function(s){ option(songSel, s.id, s.title); });
      songSel.value = wanted;
      if(songSel.selectedIndex < 0) songSel.selectedIndex = 0;
      sections(); fire();
    }
    songSel.addEventListener("change", function(){ sections(); fire(); });
    sectionSel.addEventListener("change", fire);
    fill();
    MP.store.get(MP.store.KEYS.songs).then(function(v){
      (Array.isArray(v) ? v : []).forEach(function(r){
        if(r && r.id && r.bars && r.bars.length) songs.push(resolve(r));
      });
      fill();
    }).catch(function(){});
  }

  MP.song = { BUILTIN: BUILTIN, resolve: resolve, practiceFor: practiceFor, worst: worst,
              pairKey: pairKey, retry: retry, picker: picker };
})(typeof window !== "undefined" ? window : globalThis);
