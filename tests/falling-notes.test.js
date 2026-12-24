const test = require("node:test");
const assert = require("node:assert");
globalThis.window = globalThis;
require("../shared/chords.js");
require("../shared/falling-notes.js");
const { chords, fallingNotes: F } = globalThis.MP;
const base = { chords: ["G", "D"], beats: 4, hand: "both", voicing: "inversion", practice: chords.PIANO_PRACTICE };

test("每個和弦一組，拍點依序排", () => {
  const e = F.events(base);
  assert.deepStrictEqual(e.map(x => [x.chord, x.beat, x.dur]), [["G", 0, 4], ["D", 4, 4]]);
  assert.deepStrictEqual(e[0].notes.map(n => n.hand + n.midi), ["L43", "R55", "R59", "R62"]);
});

test("只練一手只出那一手的音", () => {
  assert.deepStrictEqual(F.events({ ...base, hand: "L" })[1].notes, [{ midi: 50, hand: "L" }]);
  assert.ok(F.events({ ...base, hand: "R" })[0].notes.every(n => n.hand === "R"));
});

test("音域只包住用得到的鍵，兩端是白鍵", () => {
  const r = F.range(F.events(base));
  assert.ok(r.lo < 43 && r.hi > 66);
  assert.ok(!F.isBlack(r.lo) && !F.isBlack(r.hi));
});
