/* shared/log.js — 練習日誌與個人最佳

   HANDOFF 一直把「練習日誌」列在「已知未做」，理由是不想做日曆與連續天數。
   後來使用者決定放行，但只放行紀錄，**沒有放行連續天數**：
   這裡不算 streak、不算連勝、漏一天不會有任何反應。
   它回答的是「我這個月其實有練」，不是「你斷了」。

   ---- 記什麼 ----

   日誌照「日期 → 模組 → 秒數」累加，不存每一次的細節：
     { "2026-08-10": { "chord-trainer": 420, "falling": 300 } }
   熱區要的就是每天總秒數，明細要的就是模組分佈，這個形狀兩個都給得出來，
   而且一年份也只有幾 KB。

   個人最佳照「練習 → 最高的乾淨速度」：
     { "falling:aScale": { bpm: 62, rate: 93, on: "2026-08-10" } }
   刻意不是「最高分」。對初學者有意義的是**能彈乾淨的速度**——
   BPM 30 拿 100% 跟 BPM 70 拿 92%，後者才是進步。
   所以只有命中率達 MIN_RATE 才會更新，而且比的是 bpm 不是 rate。

   ---- 為什麼寫入是安全的 ----

   MP.store.set() 回 Promise，但 localStorage 那條路徑內部是同步寫完才 resolve 的，
   所以在 pagehide 裡呼叫仍然寫得進去。只有沙箱的 window.storage 是真非同步，
   那不是實際會拿來練習的環境。

   對外：window.MP.log
     begin(moduleKey) / end()          一次練習的起訖，end 會累加時間
     readLog()  → Promise<物件>
     readBest() → Promise<物件>
     noteBest(exKey, bpm, rate) → Promise    命中率夠高才會寫
     MIN_RUN, MIN_RATE, MODULE_LABEL
*/
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};

  /* 太短的不算：點一下開始又馬上停掉，不該變成一筆練習紀錄 */
  var MIN_RUN = 20;          // 秒
  /* 太長的多半是開著就走開了，截斷免得一天變成十小時 */
  var MAX_RUN = 90 * 60;     // 秒
  /* 命中率要到這個數，那個速度才算「彈得乾淨」 */
  var MIN_RATE = 90;         // %

  var MODULE_LABEL = {
    "chord-trainer":  "和弦轉換練習",
    "falling":        "掉落練習 · 鋼琴",
    "falling-guitar": "掉落練習 · 吉他",
    "playalong":      "跟著彈",
    "listen":         "聽我彈",
    "switch":         "一分鐘換和弦",
    "piano-fall":     "鋼琴落下音符",
    "strum":          "吉他刷弦",
    "song":           "吉他合體與歌曲"
  };

  function store(){ return MP.store; }

  function readLog(){
    if(!store()) return Promise.resolve({});
    return store().get(store().KEYS.log).then(function(v){
      return (v && typeof v === "object") ? v : {};
    }).catch(function(){ return {}; });
  }

  function readBest(){
    if(!store()) return Promise.resolve({});
    return store().get(store().KEYS.best).then(function(v){
      return (v && typeof v === "object") ? v : {};
    }).catch(function(){ return {}; });
  }

  /* ---------- 一次練習 ---------- */

  var current = null;        // { mod, t0 }

  function begin(moduleKey){
    if(current) end();       // 沒收乾淨就先結掉，不要疊
    current = { mod: moduleKey, t0: Date.now() };
  }

  function end(){
    if(!current) return Promise.resolve();
    var mod = current.mod;
    var sec = Math.round((Date.now() - current.t0) / 1000);
    current = null;

    if(sec < MIN_RUN) return Promise.resolve();
    if(sec > MAX_RUN) sec = MAX_RUN;
    if(!store() || !store().available()) return Promise.resolve();

    var day = store().today();
    return readLog().then(function(log){
      var d = log[day] || (log[day] = {});
      d[mod] = (d[mod] || 0) + sec;
      return store().set(store().KEYS.log, log);
    }).catch(function(){ /* 記不起來就算了，不能因此中斷練習 */ });
  }

  /* 練習中途離開頁面（按返回、切走）也要記到，否則最常見的情況反而記不到 */
  global.addEventListener("pagehide", function(){ end(); });
  global.document.addEventListener("visibilitychange", function(){
    if(global.document.visibilityState === "hidden" && current){
      /* 切走就先結算，回來時再由模組自己重新 begin（rAF 本來就停了） */
      end();
    }
  });

  /* ---------- 個人最佳 ---------- */

  function noteBest(exKey, bpm, rate, name){
    if(rate < MIN_RATE) return Promise.resolve(false);
    if(!store() || !store().available()) return Promise.resolve(false);

    return readBest().then(function(best){
      var cur = best[exKey];
      /* 比速度，不比分數。同速度才看命中率有沒有更好。 */
      if(cur && (cur.bpm > bpm || (cur.bpm === bpm && cur.rate >= rate))) return false;
      best[exKey] = { bpm: bpm, rate: rate, on: store().today(), name: name || exKey };
      return store().set(store().KEYS.best, best).then(function(){ return true; });
    }).catch(function(){ return false; });
  }

  MP.log = {
    begin: begin,
    end: end,
    readLog: readLog,
    readBest: readBest,
    noteBest: noteBest,
    MIN_RUN: MIN_RUN,
    MIN_RATE: MIN_RATE,
    MODULE_LABEL: MODULE_LABEL
  };
})(window);
