const test = require("node:test");
const assert = require("node:assert");
globalThis.window = globalThis;
require("../shared/timing.js");
require("../shared/strum.js");
require("../shared/drill.js");
const { strum: S, timing, drill: D } = globalThis.MP;

test("刷法的時間點：60 BPM 一格半秒", () => {
  assert.deepStrictEqual(S.times("down", 60), [0, 1, 2, 3]);
  assert.deepStrictEqual(S.times("worship", 60), [0, 1, 1.5, 2.5, 3, 3.5]);
});

test("全刷準 100%，整體晚 200 毫秒一下都不算", () => {
  const run = late => {
    const sc = timing.createScore({ tol: S.TOL });
    sc.setPlan(S.times("worship", 60), 4);
    for (let b = 0; b < S.BARS; b++) S.times("worship", 60).forEach(t => sc.onset(b * 4 + t + late));
    sc.advance(S.BARS * 4);
    return sc.stats();
  };
  assert.deepStrictEqual(run(0.05), { expected: 48, hit: 48, rate: 100 });
  assert.strictEqual(run(0.2).rate, 0);
});

test("中位數；刷法紀錄經整理後保留、壞資料丟掉", () => {
  assert.strictEqual(S.median([3, 1, 2]), 2);
  assert.strictEqual(S.median([]), null);
  const good = { pattern: "down", bpm: 60, rate: 90, date: "2026-12-24" };
  const v = D.clean({ version: 1, guitar: { strumScores: [good, { rate: "x" }] } });
  assert.deepStrictEqual(v.guitar.strumScores, [good]);
});
