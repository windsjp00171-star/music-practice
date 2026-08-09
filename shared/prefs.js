/* shared/prefs.js — 記住上次的練習設定

   解決的問題：每次開和弦轉換練習都要重設速度、拍號、幾小節換一次、和弦池；
   每次開掉落練習都要重選練習與速度。一天練一次就要重設一次，是最日常的摩擦。

   為什麼不用 shared/store.js：那邊的 get/set 是 Promise（window.storage 是
   非同步的沙箱 API）。設定必須在畫面第一次繪製之前就讀到，否則會先閃一下
   預設值再跳成上次的值，四個模組的初始化都要改成非同步。
   這裡的東西只是 UI 狀態——讀不到就用預設值，沒有任何功能會壞掉——
   所以只用同步的 localStorage，拿不到就整個靜靜停用。

   跟 store.js 一樣綁 origin：file://、localhost、GitHub Pages 各記各的。

   刻意不記的東西：
     - 麥克風開關。記住「開」的話，一進頁面就會跳權限視窗，很擾人
     - 播放中與否（running）
   要記什麼由呼叫端一個一個列出來，不是整包 state 倒進去。

   對外：window.MP.prefs
     load(ns, defaults) → 物件（同步，已與 defaults 合併）
     save(ns, values)   → 無回傳，300ms 防抖
*/
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};

  var PREFIX = "mp:prefs:";

  var ok = null;
  function usable(){
    if(ok !== null) return ok;
    try{
      var k = PREFIX + "__probe";
      global.localStorage.setItem(k, "1");
      ok = global.localStorage.getItem(k) === "1";
      global.localStorage.removeItem(k);
    }catch(e){ ok = false; }          // 無痕模式或被政策擋掉
    return ok;
  }

  function sameShape(a, b){
    if(Array.isArray(a) !== Array.isArray(b)) return false;
    return typeof a === typeof b;
  }

  /* 只收 defaults 裡列出、而且型別相同的鍵。
     舊版存下來的多餘欄位、或被改壞的值，一律當作沒有。 */
  function load(ns, defaults){
    var out = {}, k;
    for(k in defaults) if(Object.prototype.hasOwnProperty.call(defaults, k)) out[k] = defaults[k];
    if(!usable()) return out;

    var saved;
    try{ saved = JSON.parse(global.localStorage.getItem(PREFIX + ns)); }
    catch(e){ return out; }
    if(!saved || typeof saved !== "object") return out;

    for(k in out){
      if(!Object.prototype.hasOwnProperty.call(saved, k)) continue;
      if(sameShape(out[k], saved[k])) out[k] = saved[k];
    }
    return out;
  }

  /* 防抖是為了「速度 +2 連按十下」不要寫十次。
     但最後一次寫入常常就發生在離開頁面之前——調完速度直接按返回——
     所以離開前一定要把還沒寫的補上，否則剛改的設定反而是最容易掉的那個。 */
  var pending = {}, timer = null;

  function flush(){
    clearTimeout(timer); timer = null;
    for(var ns in pending){
      if(!Object.prototype.hasOwnProperty.call(pending, ns)) continue;
      try{ global.localStorage.setItem(PREFIX + ns, JSON.stringify(pending[ns])); }
      catch(e){ /* 容量爆掉就算了，設定不值得中斷練習 */ }
    }
    pending = {};
  }

  function save(ns, values){
    if(!usable()) return;
    pending[ns] = values;
    clearTimeout(timer);
    timer = setTimeout(flush, 300);
  }

  /* pagehide 涵蓋一般換頁與 iOS 的 bfcache；
     visibilitychange 涵蓋「切到別的 app 之後就沒再回來」。 */
  global.addEventListener("pagehide", flush);
  global.document.addEventListener("visibilitychange", function(){
    if(global.document.visibilityState === "hidden") flush();
  });

  MP.prefs = { load: load, save: save, flush: flush, usable: usable };
})(window);
