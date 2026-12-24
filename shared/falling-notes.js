/* shared/falling-notes.js — 由和弦進行產生落下音符（純邏輯，node --test 可測）
   opts: { chords:["G",…], beats:每個和弦幾拍, hand:"R"|"L"|"both",
           voicing:"root"|"inversion", practice: MP.chords.PIANO_PRACTICE } */
(function(global){
  "use strict";
  var MP = global.MP = global.MP || {};
  var BLACK = [1, 3, 6, 8, 10];
  function isBlack(m){ return BLACK.indexOf(m % 12) >= 0; }

  function events(o){
    return o.chords.map(function(c, i){
      var notes = [];
      if(o.hand !== "R" && o.practice.bass[c] !== undefined) notes.push({ midi: o.practice.bass[c], hand: "L" });
      if(o.hand !== "L") o.practice[o.voicing][c].forEach(function(m){ notes.push({ midi: m, hand: "R" }); });
      return { beat: i * o.beats, dur: o.beats, chord: c, notes: notes };
    });
  }

  /* 只顯示用得到的音域：前後各多一個白鍵 */
  function range(list){
    var all = [];
    list.forEach(function(e){ e.notes.forEach(function(n){ all.push(n.midi); }); });
    var lo = Math.min.apply(null, all) - 1, hi = Math.max.apply(null, all) + 1;
    while(isBlack(lo)) lo--;
    while(isBlack(hi)) hi++;
    return { lo: lo, hi: hi };
  }

  MP.fallingNotes = { events: events, range: range, isBlack: isBlack };
})(typeof window !== "undefined" ? window : globalThis);
