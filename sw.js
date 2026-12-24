/* sw.js — 離線快取
   目的：第一次連過網路之後，整包就能完全離線使用。
   琴房、教會這種網路差的地方照樣練。

   策略：**自家檔案網路優先，但等超過 NET_TIMEOUT 就改用快取。**

   為什麼不是快取優先：這個工具還在持續修改。快取優先的話，
   改完推上去，平板會一直開舊版，除非每次都記得改 VERSION——
   那是遲早會忘記的事，而且症狀（「我明明改了啊」）很難聯想到快取。
   網路優先只是多花零點幾秒，離線能力完全不變。

   為什麼要加逾時：純網路優先只在「完全連不上」時才會 fetch 失敗、退回快取。
   琴房那種訊號很弱、或連上了卻幾乎沒有頻寬的網路不會失敗，只會慢——
   fetch 可能卡三十秒才放棄，換頁就整整白畫面三十秒。那正好是最需要離線的場合。
   所以改成賽跑：網路先到就用網路，超過 NET_TIMEOUT 而快取有東西就先給快取。
   網路那邊仍然會跑完並更新快取，所以最多只會看到一次舊版，下次進來就是新的。

   字體之類的外部資源仍走快取優先，那些不會變。

   注意：Service Worker 只在 https:// 或 localhost 下運作，
   file:// 不會註冊——那是瀏覽器規則，不是設定問題。 */

var VERSION = "v22";
var CACHE = "music-practice-" + VERSION;

/* 等網路多久就改用快取（毫秒）。網路正常時根本碰不到這個值。 */
var NET_TIMEOUT = 2500;

/* 應用程式本體。少一個檔案會讓整批 addAll 失敗，所以清單要跟實際檔案一致。 */
var SHELL = [
  "./",
  "./index.html",
  "./zero.html",
  "./guitar-start.html",
  "./piano-start.html",
  "./fingering.html",
  "./demo.html",
  "./chord-trainer.html",
  "./progress.html",
  "./listen.html",
  "./playalong.html",
  "./falling.html",
  "./falling-guitar.html",
  "./songs.html",
  "./log.html",
  "./cards.html",
  "./switch.html",
  "./piano-fall.html",
  "./strum.html",
  "./song.html",
  "./mic-test.html",
  "./shared/tokens.css",
  "./shared/chart.css",
  "./shared/theory.js",
  "./shared/chords.js",
  "./shared/pitch.js",
  "./shared/audio.js",
  "./shared/clock.js",
  "./shared/timing.js",
  "./shared/store.js",
  "./shared/tour.js",
  "./shared/lesson.js",
  "./shared/lesson.css",
  "./shared/stages.js",
  "./shared/prefs.js",
  "./shared/log.js",
  "./shared/chroma.js",
  "./shared/drill.js",
  "./shared/falling-notes.js",
  "./shared/strum.js",
  "./shared/song.js",
  "./shared/course.js",
  "./shared/finger-show.js",
  "./shared/listen.js",
  "./shared/drill-page.js",
  "./shared/wake.js",
  "./shared/sw-register.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      /* 逐一加入而不用 addAll：任何一個檔案 404 都不該讓整包離線功能失效 */
      return Promise.all(SHELL.map(function(url){
        return c.add(url).catch(function(){ /* 這個檔案沒快取到，之後走網路 */ });
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k !== CACHE) return caches.delete(k);
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

/* 自家檔案：網路與「等 NET_TIMEOUT 後拿快取」賽跑。
   不論誰先回應，網路那邊都會跑完並更新快取。 */
function netFirst(req){
  return new Promise(function(resolve){
    var done = false;
    function finish(res){
      if(done || !res) return false;
      done = true; resolve(res); return true;
    }

    /* 慢：時間到了先給快取（沒快取就繼續等網路） */
    var timer = setTimeout(function(){
      if(done) return;
      caches.match(req).then(finish);
    }, NET_TIMEOUT);

    fetch(req).then(function(res){
      if(res && res.status === 200){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
      }
      clearTimeout(timer);
      finish(res);
    }).catch(function(){
      clearTimeout(timer);
      if(done) return;                       // 已經把快取給出去了
      caches.match(req).then(function(hit){
        if(finish(hit)) return;
        /* 離線且沒快取：導頁請求退回首頁，其他就讓它失敗 */
        if(req.mode === "navigate"){
          caches.match("./index.html").then(function(home){
            if(!finish(home)) finish(Response.error());
          });
        } else finish(Response.error());
      });
    });
  });
}

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;

  var url = new URL(req.url);
  var sameOrigin = url.origin === self.location.origin;

  if(sameOrigin){
    e.respondWith(netFirst(req));
    return;
  }

  /* 字體之類的外部資源：有快取先用，否則抓下來存著。
     完全拿不到也沒關係，字體會退回系統預設。 */
  e.respondWith(
    caches.match(req).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
        return res;
      }).catch(function(){ return hit; });
    })
  );
});
