/* shared/course.js — 課程地圖（SPEC 第 4 節）。過關條件集中在這裡，要調整就改這個檔。
   需要 drill.js。前半是純函式，最後的 pass 會寫入 learning-v1。

   auto(side)：由已存的紀錄判定。
   run：合體／落下音符這類「跑一次」的關卡，設定要和這裡一致、而且沒有漏換才算。
   兩者都沒有的關卡只能自己按「標記過關」。任何一關都可以手動標記或跳過。 */
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};
  var D = MP.drill;
  var SWITCH_GOAL = 30, STREAK = 3, STRUM_RATE = 80, STRUM_BPM = 60;

  function cards(key){
    return function(side){
      return D.CHORDS.every(function(c){ return side[key] && side[key][c] && side[key][c].streak >= STREAK; });
    };
  }
  function switches(pairs){
    return function(side){
      return pairs.every(function(p){
        return D.best(side.switchScores.filter(function(x){ return x.pair === p; })) >= SWITCH_GOAL;
      });
    };
  }
  function strum(pattern){
    return function(side){
      return (side.strumScores || []).some(function(x){
        return x.pattern === pattern && x.bpm >= STRUM_BPM && x.rate >= STRUM_RATE;
      });
    };
  }
  function L(hand, title, rule, href, extra){
    var o = { hand:hand, title:title, rule:rule, href:href };
    for(var k in extra) o[k] = extra[k];
    return o;
  }
  function sw(pair, inst){ return "switch.html?inst=" + inst + "&pair=" + pair; }
  function song(beats, bpm, pattern){ return { run:{ own:false, beats:beats, bpm:bpm, pattern:pattern } }; }
  function fall(mode, hand, voicing, rhythm, beats, bpm){
    var r = { own:false, mode:mode, hand:hand, rhythm:rhythm, beats:beats };
    if(voicing) r.voicing = voicing;
    if(bpm) r.bpm = bpm;
    return { run:r };
  }
  var OWN = { run:{ own:true, pct:"100", whole:true } };
  var ENOUGH = "一分鐘 " + SWITCH_GOAL + " 次", CLEAN = "連續 4 輪沒有漏換";

  var LEVELS = {
    guitar: [
      L("左","閃卡：G、C、D、Em","四個和弦都連續 3 次答對","cards.html?inst=guitar",{ auto:cards("cards") }),
      L("右","悶弦，四下下刷","60 BPM，8 小節 80% 在拍點上","strum.html",{ auto:strum("down") }),
      L("左","換和弦：Em ↔ C",ENOUGH,sw("Em-C","guitar"),{ auto:switches(["Em-C"]) }),
      L("左","換和弦：G ↔ Em",ENOUGH,sw("G-Em","guitar"),{ auto:switches(["G-Em"]) }),
      L("左","換和弦：G ↔ D",ENOUGH,sw("G-D","guitar"),{ auto:switches(["G-D"]) }),
      L("左","換和弦：C ↔ D",ENOUGH,sw("C-D","guitar"),{ auto:switches(["C-D"]) }),
      L("左","換和弦：G ↔ C",ENOUGH,sw("G-C","guitar"),{ auto:switches(["G-C"]) }),
      L("合","G–D–Em–C，每 4 拍換，四下下刷","60 BPM，" + CLEAN,"song.html",song("4","60","down")),
      L("右","悶弦，敬拜刷法","60 BPM，8 小節 80% 在拍點上","strum.html",{ auto:strum("worship") }),
      L("合","G–D–Em–C 加敬拜刷法","80 BPM，" + CLEAN,"song.html",song("4","80","worship")),
      L("合","每 2 拍換一次，四下下刷","60 BPM，" + CLEAN,"song.html",song("2","60","down")),
      L("歌","自選一首歌","從 60% 練到 100% 速度整首刷完","song.html",OWN)
    ],
    piano: [
      L("右","閃卡：G、C、D、Em（原位）","四個和弦都連續 3 次答對","cards.html?inst=piano&v=root",{ auto:cards("rootCards") }),
      L("右","落下音符，等我按對","連續 4 輪沒有按錯","piano-fall.html",fall("wait","R","root","bar","4")),
      L("左","落下音符，只彈根音","60 BPM，連續 4 輪沒有漏","piano-fall.html",fall("tempo","L",null,"bar","4","60")),
      L("合","左手根音加右手和弦","等我按對，連續 4 輪沒有按錯","piano-fall.html",fall("wait","both","root","bar","4")),
      L("合","左手根音加右手和弦，跟拍","60 BPM，" + CLEAN,"piano-fall.html",fall("tempo","both","root","bar","4","60")),
      L("右","閃卡：轉位","四個和弦都連續 3 次答對","cards.html?inst=piano",{ auto:cards("cards") }),
      L("右","用轉位一分鐘換和弦","每一對都要" + ENOUGH,"switch.html?inst=piano",{ auto:switches(D.PAIRS.piano) }),
      L("合","左手根音加右手轉位","60 BPM，" + CLEAN,"piano-fall.html",fall("tempo","both","inversion","bar","4","60")),
      L("合","右手每拍彈和弦，左手每小節根音","80 BPM，" + CLEAN,"piano-fall.html",fall("tempo","both","inversion","beat","4","80")),
      L("合","右手每拍，左手第 1、3 拍","80 BPM，" + CLEAN,"piano-fall.html",fall("tempo","both","inversion","beat13","4","80")),
      L("合","每 2 拍換一次和弦","60 BPM，" + CLEAN,"piano-fall.html",fall("tempo","both","inversion","bar","2","60")),
      L("歌","自選一首歌","從 60% 練到 100% 速度整首彈完","piano-fall.html",OWN)
    ]
  };

  function level(inst, n){ return LEVELS[inst] && LEVELS[inst][n - 1] || null; }
  function href(inst, n){
    var h = level(inst, n).href;
    return h + (h.indexOf("?") < 0 ? "?" : "&") + "level=" + n;
  }

  /* 一次練習的設定符合哪些關卡；速度比要求快也算 */
  function matching(inst, s){
    return LEVELS[inst].map(function(l, i){
      var r = l.run;
      var ok = r && Object.keys(r).every(function(k){
        return k === "bpm" ? +s.bpm >= +r.bpm : String(s[k]) === String(r[k]);
      });
      return ok ? i + 1 : 0;
    }).filter(Boolean);
  }

  /* 把紀錄上已達標的關卡記下來；有新的就回傳 true */
  function sync(data, today){
    var changed = false;
    ["guitar", "piano"].forEach(function(inst){
      LEVELS[inst].forEach(function(l, i){
        if(l.auto && !data[inst].levels[i + 1] && l.auto(data[inst])){
          data[inst].levels[i + 1] = { passedAt: today };
          changed = true;
        }
      });
    });
    return changed;
  }
  /* 目前的關卡＝第一個還沒過的；全過回傳 null */
  function current(data, inst){
    for(var n = 1; n <= 12; n++) if(!data[inst].levels[n]) return n;
    return null;
  }

  /* 今天的練習：到期的閃卡 → 最慢的一對換和弦 → 目前的關卡 */
  function plan(data, inst, today){
    var side = data[inst], n = current(data, inst), steps = [];
    var root = inst === "piano" && n !== null && n <= 5;
    var deck = (root ? side.rootCards : side.cards) || {};
    var due = D.due(deck, today).length;
    if(due) steps.push({ text:"閃卡：今天到期 " + due + " 張", href:"cards.html?inst=" + inst + (root ? "&v=root" : "") });
    if(n === null || n >= (inst === "piano" ? 7 : 3)){
      var rows = D.PAIRS[inst].map(function(p){
        var list = side.switchScores.filter(function(x){ return x.pair === p; });
        return { pair:p, best:D.best(list), today:list.some(function(x){ return x.date === today; }) };
      });
      var slow = rows.slice().sort(function(a, b){ return a.best - b.best; })[0];
      if(!rows.some(function(r){ return r.today; }))
        steps.push({ text:"最慢的一對：" + slow.pair.replace("-", " ↔ ") + (slow.best ? "（最好 " + slow.best + " 次）" : ""), href:sw(slow.pair, inst) });
    }
    if(n !== null && !steps.some(function(s){ return s.href.split("&level")[0] === level(inst, n).href; }))
      steps.push({ text:"第 " + n + " 關：" + level(inst, n).title, href:href(inst, n), level:n });
    return steps;
  }

  /* 記錄過關（合體／落下音符跑完時呼叫）。回傳 Promise<新過的關卡編號[]> */
  function pass(inst, ns){
    return D.load().then(function(data){
      var fresh = ns.filter(function(n){ return !data[inst].levels[n]; });
      fresh.forEach(function(n){ data[inst].levels[n] = { passedAt: MP.store.today() }; });
      return fresh.length ? D.save(data).then(function(){ return fresh; }) : fresh;
    });
  }

  MP.course = { LEVELS:LEVELS, level:level, href:href, matching:matching, sync:sync,
                current:current, plan:plan, pass:pass };
})(typeof window !== "undefined" ? window : globalThis);
