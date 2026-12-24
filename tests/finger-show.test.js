const test = require("node:test");
const assert = require("node:assert");
globalThis.window = globalThis;
["chords", "drill", "song", "finger-show"].forEach(n => require("../shared/" + n + ".js"));
const { fingerShow: F } = globalThis.MP;

test("吉他：哪根手指、第幾弦、第幾格", () => {
  const p = F.plan("guitar", "Em");
  assert.deepStrictEqual(p.dots.map(d => [d.finger, d.string, d.fret]), [[2, 5, 2], [3, 4, 2]]);
  assert.strictEqual(F.plan("guitar", "Dsus4"), null);
  assert.strictEqual(F.plan("guitar", "F").dots[0].to, 1);
  assert.ok(p.dots.every(d => d.to === 0));
});

test("鋼琴：右手指法與左手根音", () => {
  assert.deepStrictEqual(F.plan("piano", "Em").dots.map(d => d.finger), [1, 2, 5]);
  assert.deepStrictEqual(F.plan("piano", "C").dots.map(d => d.finger), [1, 3, 5]);
  const both = F.plan("piano", "G", { hand: "both" });
  assert.deepStrictEqual(both.dots.map(d => d.id), ["L5", "R1", "R3", "R5"]);
  assert.ok(F.plan("piano", "Am").dots.length === 3);
  assert.strictEqual(F.plan("piano", "Dsus4", { hand: "both" }), null);
});
