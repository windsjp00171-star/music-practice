/* shared/drill.js — 閃卡與換和弦的紀錄（吉他、鋼琴共用）
   前半是純函式，node --test 可直接測；最後兩個讀寫 store。
   資料放在單一 key（learning-v1），格式見 SPEC 第 7 節。 */
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};

  var KEY = "learning-v1";
  var INTERVALS = [0, 1, 3, 7, 14];          // 第 1～5 盒隔幾天
  var CHORDS = ["G", "C", "D", "Em"];
  var PAIRS = {
    guitar: ["Em-C", "G-Em", "G-D", "C-D", "G-C"],
    piano:  ["G-C", "G-D", "G-Em", "C-D"]
  };

  function addDays(day, n){
    var p = day.split("-"), d = new Date(Date.UTC(+p[0], p[1] - 1, +p[2] + n));
    return d.toISOString().slice(0, 10);
  }

  function empty(){
    return { version: 1, lastInstrument: "guitar",
             guitar: { cards: {}, switchScores: [], strumScores: [], levels: {} },
             piano:  { cards: {}, rootCards: {}, switchScores: [], levels: {} } };
  }

  /* 存下來的資料一律整理過才用；缺的補空的 */
  function clean(v){
    var out = empty();
    if(!v || v.version !== 1) return out;
    if(v.lastInstrument === "piano") out.lastInstrument = "piano";
    ["guitar", "piano"].forEach(function(i){
      var s = v[i] || {};
      Object.keys(out[i]).filter(function(key){ return key === "cards" || key === "rootCards"; }).forEach(function(key){
        CHORDS.forEach(function(c){
          var k = s[key] && s[key][c];
          if(k && k.box >= 1 && k.box <= 5 && /^\d{4}-\d\d-\d\d$/.test(k.dueAt))
            out[i][key][c] = { box: Math.floor(k.box), dueAt: k.dueAt, streak: k.streak > 0 ? Math.floor(k.streak) : 0 };
        });
      });
      for(var n = 1; n <= 12; n++){
        var p = s.levels && s.levels[n];
        if(p && /^\d{4}-\d\d-\d\d$/.test(p.passedAt)) out[i].levels[n] = { passedAt: p.passedAt };
      }
      if(s.tries && s.tries.n >= 1 && Array.isArray(s.tries.days)) out[i].tries = { n: s.tries.n, days: s.tries.days.slice(-5) };
      out[i].switchScores = (Array.isArray(s.switchScores) ? s.switchScores : []).filter(validScore);
      if(i === "guitar") out[i].strumScores = (Array.isArray(s.strumScores) ? s.strumScores : []).filter(function(x){
        return !!x && typeof x.pattern === "string" && x.bpm > 0 && x.rate >= 0 && x.rate <= 100 &&
               /^\d{4}-\d\d-\d\d$/.test(x.date);
      });
    });
    return out;
  }

  function validScore(x){
    return !!x && typeof x.pair === "string" && x.count >= 0 && x.count <= 300 &&
           /^\d{4}-\d\d-\d\d$/.test(x.date) && (x.mode === "mic" || x.mode === "manual");
  }

  /* 答對往上一盒，答錯回第 1 盒 */
  function answer(card, ok, today){
    var box = ok ? Math.min(5, (card ? card.box : 0) + 1) : 1;
    return { box: box, dueAt: addDays(today, INTERVALS[box - 1]), streak: ok ? (card ? card.streak : 0) + 1 : 0 };
  }

  function due(cards, today){
    return CHORDS.filter(function(c){ return !cards[c] || cards[c].dueAt <= today; });
  }

  /* 麥克風和手動的分數分開比較 */
  function scoresFor(list, pair, mode){
    return list.filter(function(x){ return x.pair === pair && x.mode === mode; })
               .sort(function(a, b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }
  function best(list){ return list.reduce(function(m, x){ return Math.max(m, x.count); }, 0); }

  function load(){
    return MP.store.get(KEY).then(clean, function(){ return empty(); });
  }
  function save(data){ return MP.store.set(KEY, data); }

  MP.drill = { KEY: KEY, CHORDS: CHORDS, PAIRS: PAIRS, INTERVALS: INTERVALS,
               empty: empty, clean: clean, validScore: validScore, answer: answer, due: due,
               addDays: addDays, scoresFor: scoresFor, best: best, load: load, save: save };
})(typeof window !== "undefined" ? window : globalThis);
