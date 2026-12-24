/* shared/wake.js — 練習中不讓螢幕睡著

   解決的問題：平板架在譜架上，節拍器在響、掉落塊在掉，但手在琴上沒碰螢幕，
   幾十秒後螢幕就變暗、鎖住。要伸手去戳一下才會亮，等於每一輪練習都要中斷一次。

   Screen Wake Lock API 只在 https:// 或 localhost 有，Safari 較舊版本沒有。
   拿不到就靜靜跳過——螢幕會照系統設定睡，其餘功能完全不受影響。
   刻意不用「播一段無聲影片」那種偏方：那會佔住解碼器又耗電。

   注意：切到別的分頁或鎖屏時瀏覽器會自動釋放 wake lock，回來時不會自動補。
   所以這裡監聽 visibilitychange，回到前景而且還在練習中就重新要一次。

   對外：window.MP.wake
     on()  → 開始練習時呼叫
     off() → 停止練習時呼叫
     supported()
*/
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};

  var lock = null;      // 目前握著的 WakeLockSentinel
  var want = false;     // 使用者現在是不是在練習中

  function supported(){
    return !!(global.navigator && global.navigator.wakeLock &&
              typeof global.navigator.wakeLock.request === "function");
  }

  function acquire(){
    if(!supported() || !want || lock) return;
    if(global.document.visibilityState !== "visible") return;   // 背景要不到，等回前景
    global.navigator.wakeLock.request("screen").then(function(s){
      if(!want){ s.release().catch(function(){}); return; }     // 要到的時候已經停了
      lock = s;
      s.addEventListener("release", function(){ if(lock === s) lock = null; });
    }).catch(function(){
      /* 電量太低、使用者拒絕、或瀏覽器不給——螢幕照系統設定睡，不是錯誤 */
    });
  }

  function on(){
    want = true;
    acquire();
  }

  function off(){
    want = false;
    if(lock){
      var s = lock; lock = null;
      s.release().catch(function(){});
    }
  }

  if(supported()){
    global.document.addEventListener("visibilitychange", function(){
      if(global.document.visibilityState === "visible") acquire();
    });
  }

  MP.wake = { on: on, off: off, supported: supported };
})(window);
