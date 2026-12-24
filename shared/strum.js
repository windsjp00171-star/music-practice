/* shared/strum.js — 刷法與成績的純邏輯（node --test 可測） */
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};
  var TOL = 0.1, BARS = 8, PASS = 80;          // 容許 ±100 毫秒、8 小節、80%
  /* 八分音符 8 格：D 下刷、U 上刷、"-" 不碰弦（手照樣擺） */
  var PATTERNS = {
    down:    { name: "四下下刷", say: "下、下、下、下", slots: "D-D-D-D-" },
    worship: { name: "敬拜刷法", say: "下、下上、上下上", slots: "D-DU-UDU" }
  };
  /* 一小節裡要刷的時間點（秒） */
  function times(key, bpm){
    var eighth = 30 / bpm;
    return PATTERNS[key].slots.split("").map(function(s, i){ return s === "-" ? null : i * eighth; })
      .filter(function(t){ return t !== null; });
  }
  function median(list){
    if(!list.length) return null;
    var a = list.slice().sort(function(x, y){ return x - y; }), m = a.length >> 1;
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  MP.strum = { TOL: TOL, BARS: BARS, PASS: PASS, PATTERNS: PATTERNS, times: times, median: median };
})(typeof window !== "undefined" ? window : globalThis);
