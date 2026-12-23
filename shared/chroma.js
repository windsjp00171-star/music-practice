/* shared/chroma.js — 和弦比對（吉他與鋼琴共用）

   做法：頻譜 → 每個半音的能量（C2..C7）→ 摺成 12 個音名（chroma）→ 跟樣板比相似度。
   系統永遠知道「現在應該是哪個和弦」，所以問的是「這一下像不像目標」。

   純邏輯，沒有 DOM 與音訊物件，node --test 可直接測。

   對外：window.MP.chroma
     semitones(db, sampleRate, noiseDb) → 半音能量陣列（LO..HI）
     chroma(semi)                       → 12 維、長度 1
     templateFromNotes(midis)           → 理論樣板
     average(list)                      → 個人樣板（多下平均）
     similarity(a, b)                   → -1..1
     judge(vec, templates, target, opts) → { accept, score, best, scores }
     evaluate(samples, templates, judgeFn?) → 各和弦正確率與誤判率
*/
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};

  var LO = 36, HI = 96;                     // C2 → C7
  var DEFAULTS = { minScore: 0.5, margin: 0 };
  var PASS = { correct: 0.85, falseAccept: 0.15 };

  function ftom(f){ return 12 * Math.log2(f / 440) + 69; }

  /* 只取頻譜的峰值：低音區一個半音只有幾 Hz，整段加總會糊到隔壁音。
     noiseDb 是安靜時量到的底噪，峰值要高過它才算數。 */
  function semitones(db, sampleRate, noiseDb){
    var out = new Array(HI - LO + 1).fill(0);
    var binHz = sampleRate / (db.length * 2);
    var from = Math.max(1, Math.floor(60 / binHz));
    var to = Math.min(db.length - 2, Math.ceil(2200 / binHz));
    var max = -Infinity, i;
    for(i = from; i <= to; i++) if(db[i] > max) max = db[i];
    for(i = from; i <= to; i++){
      var a = db[i - 1], b = db[i], c = db[i + 1];
      if(!(b > a && b >= c)) continue;
      if(b < max - 45 || b < -90) continue;                  // 太弱的當雜訊
      if(noiseDb && b < noiseDb[i] + 6) continue;
      var d = a - 2 * b + c;
      var shift = (d && isFinite(d)) ? 0.5 * (a - c) / d : 0;
      var midi = Math.round(ftom((i + shift) * binHz));
      if(midi < LO || midi > HI) continue;
      out[midi - LO] += Math.pow(10, b / 20);
    }
    return out;
  }

  function unit(v){
    var n = Math.sqrt(v.reduce(function(s, x){ return s + x * x; }, 0));
    return n ? v.map(function(x){ return x / n; }) : v.slice();
  }

  function chroma(semi){
    var out = new Array(12).fill(0);
    semi.forEach(function(e, i){
      var midi = i + LO;
      out[midi % 12] += midi > 76 ? e * 0.5 : e;             // 高音區多半是泛音
    });
    return unit(out);
  }

  /* 和弦至少有三個音名；少於三個多半是止弦聲、碰撞或人聲雜音。 */
  function hasChord(semi){
    return chroma(semi).filter(function(x){ return x > 0.1; }).length >= 3;
  }

  /* 每個音帶 6 個泛音，越高越弱。第 3、5 泛音會落在別的音名上，
     樣板要一起算進去，不然 G 跟 Em 這種會更容易混。 */
  function templateFromNotes(midis){
    var semi = new Array(HI - LO + 1).fill(0);
    midis.forEach(function(m){
      for(var h = 1; h <= 6; h++){
        var n = Math.round(m + 12 * Math.log2(h));
        if(n >= LO && n <= HI) semi[n - LO] += Math.pow(0.6, h - 1);
      }
    });
    return chroma(semi);
  }

  function average(list){
    var out = new Array(12).fill(0);
    list.forEach(function(v){ v.forEach(function(x, i){ out[i] += x; }); });
    return unit(out);
  }

  /* 扣掉平均再算 cosine：只看「哪幾個音名特別突出」，不受整體雜訊墊高影響 */
  function similarity(a, b){
    function center(v){
      var m = v.reduce(function(s, x){ return s + x; }, 0) / v.length;
      return v.map(function(x){ return x - m; });
    }
    var x = unit(center(a)), y = unit(center(b));
    return x.reduce(function(s, v, i){ return s + v * y[i]; }, 0);
  }

  function judge(vec, templates, target, opts){
    var o = Object.assign({}, DEFAULTS, opts || {});
    var scores = {}, best = null;
    Object.keys(templates).forEach(function(k){
      scores[k] = similarity(vec, templates[k]);
      if(best === null || scores[k] > scores[best]) best = k;
    });
    var s = scores[target];
    return {
      accept: s >= o.minScore && s >= scores[best] - o.margin,
      score: s, best: best, scores: scores
    };
  }

  /* samples = { 和弦名: [每一下的資料] }，judgeFn(資料, 目標) → {accept, best}
     正確率：彈 X 時，系統認定「是 X」的比例。
     誤判率：彈別的和弦時，系統卻認定「是 X」的比例。 */
  function evaluate(samples, names, judgeFn){
    var chords = {}, confusion = {};
    var hit = 0, total = 0, wrong = 0, wrongTotal = 0;
    names.forEach(function(t){
      var own = samples[t] || [], ok = 0, fa = 0, others = 0;
      confusion[t] = {};
      own.forEach(function(s){
        var r = judgeFn(s, t);
        if(r.accept) ok++;
        confusion[t][r.best] = (confusion[t][r.best] || 0) + 1;
      });
      names.forEach(function(p){
        if(p === t) return;
        (samples[p] || []).forEach(function(s){
          others++;
          if(judgeFn(s, t).accept) fa++;
        });
      });
      chords[t] = {
        n: own.length, correct: own.length ? ok / own.length : null,
        others: others, falseAccept: others ? fa / others : null
      };
      hit += ok; total += own.length; wrong += fa; wrongTotal += others;
    });
    return {
      chords: chords, confusion: confusion,
      correct: total ? hit / total : null,
      falseAccept: wrongTotal ? wrong / wrongTotal : null
    };
  }

  /* 每個和弦都要各自達標，平均過關不算 */
  function passes(result, names, need){
    return names.every(function(t){
      var c = result.chords[t];
      return c.n >= (need || 20) && c.correct >= PASS.correct && c.falseAccept < PASS.falseAccept;
    });
  }

  MP.chroma = {
    LO: LO, HI: HI, PASS: PASS, DEFAULTS: DEFAULTS,
    semitones: semitones, chroma: chroma, hasChord: hasChord,
    templateFromNotes: templateFromNotes, average: average,
    similarity: similarity, judge: judge,
    evaluate: evaluate, passes: passes
  };
})(typeof window !== "undefined" ? window : globalThis);
