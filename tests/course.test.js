const test = require("node:test");
const assert = require("node:assert");
globalThis.window = globalThis;
["chords", "drill", "course", "falling-notes"].forEach(n => require("../shared/" + n + ".js"));
const { course: C, drill: D, fallingNotes: F, chords } = globalThis.MP;
const today = "2026-12-24";

test("兩條路線各十二關", () => {
  assert.strictEqual(C.LEVELS.guitar.length, 12);
  assert.strictEqual(C.LEVELS.piano.length, 12);
});

test("紀錄達標自動過關，29 次不算", () => {
  const d = D.empty();
  d.guitar.switchScores = [{ pair: "Em-C", count: 30, date: today, mode: "manual" }, { pair: "G-Em", count: 29, date: today, mode: "mic" }];
  d.guitar.strumScores = [{ pattern: "down", bpm: 60, rate: 80, date: today }];
  assert.strictEqual(C.sync(d, today), true);
  assert.deepStrictEqual(Object.keys(d.guitar.levels), ["2", "3"]);
  assert.strictEqual(C.current(d, "guitar"), 1);
  assert.strictEqual(C.sync(d, today), false);
});

test("跑一次的關卡：設定要一致，速度快一點也算", () => {
  const s = { own: false, mode: "tempo", hand: "both", voicing: "inversion", rhythm: "bar", beats: "4", bpm: 70 };
  assert.deepStrictEqual(C.matching("piano", s), [8]);
  assert.deepStrictEqual(C.matching("piano", { ...s, bpm: 55 }), []);
  assert.deepStrictEqual(C.matching("guitar", { own: false, beats: "4", bpm: 80, pattern: "worship" }), [10]);
  assert.deepStrictEqual(C.matching("guitar", { own: true, pct: "100", whole: true }), [12]);
});

test("今天的練習：新手只有閃卡；第三關起加上最慢的一對", () => {
  const d = D.empty();
  assert.deepStrictEqual(C.plan(d, "guitar", today).map(s => s.href), ["cards.html?inst=guitar"]);
  d.guitar.levels = { 1: {}, 2: {} };
  d.guitar.switchScores = [{ pair: "Em-C", count: 10, date: "2026-12-01", mode: "manual" }];
  const p = C.plan(d, "guitar", today);
  assert.ok(p[1].href.includes("pair=G-Em"));
  assert.strictEqual(p[2].level, 3);
});

test("紀錄整理後保留關卡與原位閃卡", () => {
  const v = D.clean({ version: 1, piano: { levels: { 1: { passedAt: today }, 13: { passedAt: today }, 2: {} }, rootCards: { G: { box: 2, dueAt: today, streak: 1 } } } });
  assert.deepStrictEqual(v.piano.levels, { 1: { passedAt: today } });
  assert.strictEqual(v.piano.rootCards.G.box, 2);
});

test("右手每拍、左手第 1、3 拍", () => {
  const e = F.events({ chords: ["G"], beats: 4, hand: "both", voicing: "root", rhythm: "beat13", practice: chords.PIANO_PRACTICE });
  assert.deepStrictEqual(e.map(x => [x.beat, x.dur, x.notes.filter(n => n.hand === "L").length]), [[0,1,1],[1,1,0],[2,1,1],[3,1,0]]);
});
