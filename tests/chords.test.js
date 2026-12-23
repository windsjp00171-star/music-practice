const test = require("node:test");
const assert = require("node:assert");
globalThis.window = globalThis;
require("../shared/chords.js");
const { chords: C } = globalThis.MP;
const lines = n => C.describe(C.GUITAR_SHAPES[n]).press
  .map(f => f.barre ? `${f.name}橫${f.string}-${f.toString}弦${f.fret}格` : `${f.name}${f.string}弦${f.fret}格`);

test("G C D Em 的文字按法", () => {
  assert.deepStrictEqual(lines("G"), ["食指5弦2格", "中指6弦3格", "無名指1弦3格"]);
  assert.deepStrictEqual(lines("C"), ["食指2弦1格", "中指4弦2格", "無名指5弦3格"]);
  assert.deepStrictEqual(lines("D"), ["食指3弦2格", "中指1弦2格", "無名指2弦3格"]);
  assert.deepStrictEqual(lines("Em"), ["中指5弦2格", "無名指4弦2格"]);
});

test("空弦與不要刷的弦", () => {
  const d = C.describe(C.GUITAR_SHAPES.D);
  assert.deepStrictEqual(d.mute, [6, 5]);
  assert.deepStrictEqual(d.open, [4]);
});

test("封閉和弦寫成橫壓", () => {
  assert.strictEqual(lines("F")[0], "食指橫2-1弦1格");
  assert.strictEqual(lines("B").length, 4);
});
