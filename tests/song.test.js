const test = require("node:test");
const assert = require("node:assert");
globalThis.window = globalThis;
["chords", "theory", "drill", "song", "falling-notes"].forEach(n => require("../shared/" + n + ".js"));
const { song: S, chords: C } = globalThis.MP;

test("級數曲目依調換成和弦名", () => {
  const s = S.resolve({ id: "s1", title: "x", mode: "degree", key: "G", bars: ["1", "5", "6", "4"], beats: 4 });
  assert.deepStrictEqual(s.bars, ["G", "D", "Em", "C"]);
});

test("鋼琴把位：四個基本和弦不變，其他自動配，認不得的留空", () => {
  const p = S.practiceFor(["G", "Am", "Dsus4"]);
  assert.deepStrictEqual(p.root.G, C.PIANO_PRACTICE.root.G);
  assert.deepStrictEqual(p.root.Am.map(m => m % 12), [9, 0, 4]);
  assert.strictEqual(p.bass.Am % 12, 9);
  assert.ok(p.inversion.Am.every(m => m >= 52 && m <= 69));
  assert.deepStrictEqual(p.inversion.Dsus4, []);
});

test("最常漏的一對，對得回換和弦頁", () => {
  const w = S.worst([[null, "G"], ["C", "Em"], ["G", "D"], ["C", "Em"]]);
  assert.deepStrictEqual(w, { a: "C", b: "Em", n: 2 });
  assert.strictEqual(S.pairKey("guitar", "C", "Em"), "Em-C");
  assert.strictEqual(S.pairKey("guitar", "Em", "D"), null);
});

test("認不得的和弦不產生任何音符（左手也是）", () => {
  const e = globalThis.MP.fallingNotes.events({ chords: ["Dsus4"], beats: 3, hand: "both", voicing: "root", practice: S.practiceFor(["Dsus4"]) });
  assert.deepStrictEqual(e[0].notes, []);
});
