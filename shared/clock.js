/* shared/clock.js — lookahead 排程器

   四個模組都要「提前一點把聲音排進 Web Audio 的時間軸」：
   chord-trainer、playalong、falling、falling-guitar。
   setTimeout 的精度不足以直接當節拍器，正確做法是用 setInterval 定期
   往前看一小段，把該響的東西用絕對時間排好，交給音訊執行緒去準時播。

   界線：共用的是「什麼時候」，不是「畫成什麼樣」。
   鋼琴的黑白鍵幾何與吉他的六弦道各自留在自己的檔案裡。
   時間→座標的換算（spb / leadSec / pps）刻意留在各自模組——
   那是三行算式，抽出來只會多一層轉手，不會比較好改。

   對外：window.MP.clock
     createBeatClock(ctx, opts)  → { start, stop, isRunning }
       start(firstBeatTime, getSpb, onBeat)   onBeat(index, time)
     roundRect(g, x, y, w, h, r)
     fitCanvas(cv, g, logicalW, logicalH, redraw)
*/
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};

  /* ---------- lookahead 排程器 ---------- */

  function createBeatClock(ctx, opts){
    opts = opts || {};
    var ahead      = opts.ahead      === undefined ? 0.1 : opts.ahead;
    var intervalMs = opts.intervalMs === undefined ? 25  : opts.intervalMs;

    var timer = null, index = 0, next = 0;
    var getSpb = null, onBeat = null;

    function pump(){
      /* 每次只往前排 ahead 秒。getSpb 每拍重新問一次，
         所以播放中改 BPM 會從下一拍生效，不必重新開始。 */
      while(next < ctx.currentTime + ahead){
        onBeat(index, next);
        index++;
        next += getSpb();
      }
    }

    return {
      start: function(firstBeatTime, spbFn, beatFn){
        this.stop();
        index = 0;
        next = firstBeatTime;
        getSpb = spbFn;
        onBeat = beatFn;
        pump();                       // 先排一次，不要等第一個 interval
        timer = setInterval(pump, intervalMs);
      },
      stop: function(){
        if(timer !== null){ clearInterval(timer); timer = null; }
      },
      isRunning: function(){ return timer !== null; }
    };
  }

  /* 圓角矩形。兩個掉落模組畫塊都要用，跟樂器無關。 */
  function roundRect(g, x, y, w, h, r){
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y,     x + w, y + h, r);
    g.arcTo(x + w, y + h, x,     y + h, r);
    g.arcTo(x,     y + h, x,     y,     r);
    g.arcTo(x,     y,     x + w, y,     r);
    g.closePath();
    g.fill();
  }

  /* ---------- 畫布解析度 ----------

     兩個掉落模組的 <canvas> 寫死 612 寬，CSS 卻是 width:100%。平板上實際
     顯示寬度約 850 CSS px、裝置像素是它的兩倍，等於把 612 px 的圖拉大近三倍
     ——掉落塊的邊緣、和弦名、手指編號全都是糊的。

     做法：把「畫布緩衝」放大到實際裝置像素，再用 setTransform 把座標系縮回
     原本的 612×392。各模組所有繪圖算式一行都不用改，畫出來的位置完全一樣，
     只是變清楚。跟樂器無關，所以放這裡（跟 roundRect 一樣）。

     redraw 會在尺寸真的變了之後被呼叫（含旋轉平板、視窗縮放）。 */
  function fitCanvas(cv, g, logicalW, logicalH, redraw){
    function fit(){
      var dpr   = Math.min(global.devicePixelRatio || 1, 3);   // 3 以上再加只是耗電
      var cssW  = cv.clientWidth || logicalW;
      var scale = cssW * dpr / logicalW;
      var w = Math.round(logicalW * scale), h = Math.round(logicalH * scale);
      var changed = (cv.width !== w || cv.height !== h);
      if(changed){ cv.width = w; cv.height = h; }
      /* 改 width/height 會重置 context 狀態，所以每次都要重設一次 */
      g.setTransform(scale, 0, 0, scale, 0, 0);
      return changed;
    }

    fit();

    var t = null;
    global.addEventListener("resize", function(){
      clearTimeout(t);
      t = setTimeout(function(){ if(fit() && redraw) redraw(); }, 120);
    });
  }

  MP.clock = {
    createBeatClock: createBeatClock,
    roundRect: roundRect,
    fitCanvas: fitCanvas
  };
})(window);
