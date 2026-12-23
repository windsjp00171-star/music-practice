/* 執行：node --test tests/ */
const test = require("node:test");
const assert = require("node:assert");
globalThis.window = globalThis;               // 共用檔掛在 window 上
require("../shared/chords.js");
require("../shared/chroma.js");
const { chroma: C, chords } = globalThis.MP;
const NAMES = ["G", "C", "D", "Em"];

const notes = n => chords.GUITAR_SHAPES[n].frets
  .map((f, i) => f === null ? null : chords.GUITAR_TUNING[i] + f).filter(x => x !== null);
const templates = f => Object.fromEntries(NAMES.map(n => [n, C.templateFromNotes(f(n))]));

/* 合成「分析器看到的頻譜」：每個音 4 個泛音，各是一個尖峰 */
function spectrum(midis, sr = 48000, size = 16384) {
  const db = new Float32Array(size / 2).fill(-120);
  const binHz = sr / size;
  midis.forEach(m => {
    const f = 440 * Math.pow(2, (m - 69) / 12);
    for (let h = 1; h <= 4; h++) {
      const x = f * h / binHz, i = Math.round(x), peak = -20 - 7 * (h - 1);
      for (let k = -2; k <= 2; k++) db[i + k] = Math.max(db[i + k], peak - 6 * (i + k - x) ** 2);
    }
  });
  return db;
}

test("頻譜峰值落在正確的半音", () => {
  const semi = C.semitones(spectrum([57]), 48000);
  assert.strictEqual(semi.indexOf(Math.max(...semi)) + C.LO, 57);
});

test("安靜的頻譜不會生出能量", () => {
  assert.ok(C.semitones(new Float32Array(8192).fill(-120), 48000).every(x => x === 0));
});

test("低於底噪的峰值會被忽略", () => {
  const s = spectrum([57]);
  assert.ok(C.semitones(s, 48000, s).every(x => x === 0));
});

for (const [label, f] of [
  ["吉他指型", notes],
  ["鋼琴原位", n => chords.PIANO_PRACTICE.root[n]],
  ["鋼琴轉位", n => chords.PIANO_PRACTICE.inversion[n]]
]) {
  test(`合成聲音：${label}四個和弦只認目標`, () => {
    const t = templates(f);
    for (const played of NAMES) {
      const vec = C.chroma(C.semitones(spectrum(f(played)), 48000));
      for (const target of NAMES)
        assert.strictEqual(C.judge(vec, t, target).accept, played === target, `彈 ${played} 目標 ${target}`);
    }
  });
}

test("轉位的音名與原位相同", () => {
  const pcs = a => a.map(m => m % 12).sort((x, y) => x - y).join();
  for (const n of NAMES)
    assert.strictEqual(pcs(chords.PIANO_PRACTICE.inversion[n]), pcs(chords.PIANO_PRACTICE.root[n]));
});

test("正確率與誤判率的算法", () => {
  const samples = { A: ["A", "A", "A", "B"], B: ["B", "B", "B", "B"] };
  const r = C.evaluate(samples, ["A", "B"], (s, t) => ({ accept: s === t, best: s }));
  assert.strictEqual(r.chords.A.correct, 0.75);
  assert.strictEqual(r.chords.A.falseAccept, 0);
  assert.strictEqual(r.chords.B.falseAccept, 0.25);
  assert.strictEqual(r.correct, 0.875);
});

test("過關要每個和弦各自達標且彈滿", () => {
  const mk = (correct, falseAccept, n) => ({ chords: { A: { correct, falseAccept, n } } });
  assert.ok(C.passes(mk(0.85, 0.1, 20), ["A"], 20));
  assert.ok(!C.passes(mk(0.8, 0.1, 20), ["A"], 20));
  assert.ok(!C.passes(mk(0.9, 0.15, 20), ["A"], 20));
  assert.ok(!C.passes(mk(1, 0, 19), ["A"], 20));
});

test("只有一個音名的雜音不算一下，和弦才算", () => {
  const C = globalThis.MP.chroma;
  const semi = midis => Array.from({ length: C.HI - C.LO + 1 }, (_, i) => midis.includes(i + C.LO) ? 0.01 : 0);
  assert.strictEqual(C.hasChord(semi([])), false);
  assert.strictEqual(C.hasChord(semi([45])), false);
  assert.strictEqual(C.hasChord(semi([43, 47, 50])), true);
});
