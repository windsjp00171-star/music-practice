/* shared/timing.js — 彈奏時機的偵測與統計

   playalong、falling、falling-guitar 都在做同一件事：
   聽到一個音頭（onset）→ 算它離最近的拍點差幾毫秒 → 統計平均與離散。

   共用的是「怎麼算」與「怎麼呈現數字」。
   **不共用建議文案** —— 鋼琴慢了是「找鍵找太久」，吉他慢了是「換和弦來不及」，
   那是兩件不同的事，混成一句通用的話反而幫不上忙。各模組自己傳 advice 進來。

   對外：window.MP.timing
     createOnsetDetector(opts) → { feed(rms, now) → bool, reset() }
     createOffsets(opts)       → { push(ms), stats(), reset(), count() }
     createScore(opts)         → { setPlan(times, loopSec), advance(t), onset(t), stats(), reset() }
     nearestOffset(loopTime, eventTimes, loopSec) → 秒差（可為負）
     rowsHtml(stats, extraHtml, advice)
     idleHtml(text)
*/
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};

  /* ---------- 音頭偵測 ----------
     判準：音量夠大、而且比最近的平均明顯突升，再加一段保護時間避免同一下算兩次。 */
  function createOnsetDetector(opts){
    opts = opts || {};
    var minRms = opts.minRms === undefined ? 0.02 : opts.minRms;
    var rise   = opts.rise   === undefined ? 1.7  : opts.rise;
    var guard  = opts.guard  === undefined ? 0.1  : opts.guard;   // 秒

    var prevRms = 0, lastOn = -1;

    return {
      feed: function(rms, now){
        var hit = rms > minRms && rms > prevRms * rise && now - lastOn > guard;
        if(hit) lastOn = now;
        prevRms = prevRms * 0.6 + rms * 0.4;
        return hit;
      },
      reset: function(){ prevRms = 0; lastOn = -1; }
    };
  }

  /* ---------- 時間差統計 ----------
     門檻各模組略有不同（跟著彈比掉落練習嚴一點），所以開放調整。 */
  function createOffsets(opts){
    opts = opts || {};
    var limit  = opts.limit  === undefined ? 16 : opts.limit;
    var okAvg  = opts.okAvg  === undefined ? 30 : opts.okAvg;
    var offAvg = opts.offAvg === undefined ? 70 : opts.offAvg;
    var okSd   = opts.okSd   === undefined ? 35 : opts.okSd;
    var offSd  = opts.offSd  === undefined ? 70 : opts.offSd;

    var list = [];

    function cls(v, ok, off){ return v < ok ? "ok" : (v < off ? "off" : "bad"); }

    return {
      push: function(ms){
        list.push(ms);
        if(list.length > limit) list.shift();
      },
      count: function(){ return list.length; },
      reset: function(){ list.length = 0; },
      stats: function(){
        if(!list.length) return null;
        var n = list.length;
        var avg = list.reduce(function(a, b){ return a + b; }, 0) / n;
        var sd = Math.sqrt(
          list.reduce(function(a, b){ return a + (b - avg) * (b - avg); }, 0) / n
        );
        return {
          n: n,
          avg: avg,
          sd: sd,
          avgClass: cls(Math.abs(avg), okAvg, offAvg),
          sdClass:  cls(sd, okSd, offSd),
          onTime:   Math.abs(avg) < okAvg,
          late:     avg > 0
        };
      }
    };
  }

  /* ---------- 命中率 ----------

     createOffsets 回答的是「你彈的音，準不準」。它答不出「你有沒有把每個音都彈到」——
     只彈三個音、三個都準，平均時間差一樣漂亮。這裡補的是後者。

     做法：把每個音符實例（第幾輪循環的第幾個音）當成一個待結算的格子。
       advance(t) 畫面推進到 t：容許窗已經過去的格子結算掉，沒被配到就是漏掉
       onset(t)   聽到一個音頭：配給最近、還沒結算也還沒被配走的那個格子
     一個音頭只能配一個格子，所以亂刷不會刷出高命中率。

     刻意不發明計分公式（完美 100 分、接近 50 分那種）。那是憑空生出來的數字，
     不會讓你知道要改什麼。這裡只回「彈到幾個 / 總共幾個」與百分比，都是真的。 */
  function createScore(opts){
    opts = opts || {};
    var tol = opts.tol === undefined ? 0.14 : opts.tol;   // 容許窗（秒）

    var times = [], loopSec = 1;
    var marked = {}, settled = 0, expected = 0, hit = 0;

    function reset(){ marked = {}; settled = 0; expected = 0; hit = 0; }

    return {
      /* times = 這個練習每個音符在循環裡的秒數；換練習或換速度就要重設 */
      setPlan: function(eventTimes, loop){
        times = (eventTimes || []).slice().sort(function(a,b){ return a-b; });
        loopSec = loop > 0 ? loop : 1;
        reset();
      },
      reset: reset,

      /* 跳過已經過去的音符，但**不計分**。
         練到一半才開麥克風時要用：那時 startT 是很久以前，直接 advance
         會把前面沒在聽的整段一次結算成「全部漏掉」。 */
      skipTo: function(elapsed){
        if(!times.length) return;
        var guard = 0;
        while(guard++ < 4096){
          var pass = Math.floor(settled / times.length);
          var i = settled % times.length;
          if(times[i] + pass * loopSec + tol > elapsed) break;
          delete marked[settled];
          settled++;
        }
      },

      advance: function(elapsed){
        if(!times.length) return;
        /* 一次可能要結算很多格（例如切到背景很久才回來），但別無上限地跑 */
        var guard = 0;
        while(guard++ < 4096){
          var pass = Math.floor(settled / times.length);
          var i = settled % times.length;
          if(times[i] + pass * loopSec + tol > elapsed) break;
          expected++;
          if(marked[settled]){ hit++; delete marked[settled]; }
          settled++;
        }
      },

      onset: function(elapsed){
        if(!times.length) return false;
        var best = -1, bestDt = Infinity;
        /* 容許窗遠小於一輪循環，所以只要看 elapsed 前後各一輪就夠 */
        var base = Math.floor(elapsed / loopSec);
        for(var p = Math.max(0, base - 1); p <= base + 1; p++){
          for(var i = 0; i < times.length; i++){
            var id = p * times.length + i;
            if(id < settled || marked[id]) continue;      // 已結算或已被配走
            var dt = Math.abs(elapsed - (times[i] + p * loopSec));
            if(dt < bestDt){ bestDt = dt; best = id; }
          }
        }
        if(best >= 0 && bestDt <= tol){ marked[best] = true; return true; }
        return false;
      },

      stats: function(){
        if(!expected) return null;
        return { expected: expected, hit: hit,
                 rate: Math.round(hit / expected * 100) };
      }
    };
  }

  /* 循環樂句裡，某個時刻離最近事件差多少秒。跨循環邊界要繞回來。 */
  function nearestOffset(loopTime, eventTimes, loopSec){
    var best = Infinity;
    eventTimes.forEach(function(et){
      var dt = loopTime - et;
      if(dt >  loopSec / 2) dt -= loopSec;
      if(dt < -loopSec / 2) dt += loopSec;
      if(Math.abs(dt) < Math.abs(best)) best = dt;
    });
    return best === Infinity ? null : best;
  }

  /* ---------- 呈現 ---------- */

  function row(label, value, cls, style){
    return '<div class="fbrow"><span class="fblab">' + label + '</span>' +
           '<span class="fbval ' + (cls || "") + '"' +
           (style ? ' style="' + style + '"' : '') + '>' + value + '</span></div>';
  }

  function rowsHtml(stats, extraHtml, advice){
    return row("平均時間差",
               (stats.avg > 0 ? "+" : "") + Math.round(stats.avg) + " ms",
               stats.avgClass) +
           row("穩定度（越小越穩）",
               "±" + Math.round(stats.sd) + " ms",
               stats.sdClass) +
           (extraHtml || "") +
           '<p class="fbnote">' + advice + '</p>';
  }

  function idleHtml(text){
    return '<p class="fbnote" style="margin:0;padding:0;border:0">' + text + '</p>';
  }

  MP.timing = {
    createOnsetDetector: createOnsetDetector,
    createOffsets: createOffsets,
    createScore: createScore,
    nearestOffset: nearestOffset,
    row: row,
    rowsHtml: rowsHtml,
    idleHtml: idleHtml
  };
})(window);
