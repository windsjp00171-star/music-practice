const test = require("node:test");
const assert = require("node:assert");
require("../shared/drill.js");
const D = globalThis.MP.drill;

test("答對往上一盒，間隔 0、1、3、7、14 天", () => {
  let c, day = "2026-12-24";
  const due = [];
  for (let i = 0; i < 6; i++) { c = D.answer(c, true, day); due.push(c.dueAt); }
  assert.deepStrictEqual(due, ["2026-12-24", "2026-12-25", "2026-12-27", "2026-12-31", "2027-01-07", "2027-01-07"]);
  assert.strictEqual(c.box, 5);
});

test("答錯回第 1 盒，當天再出現", () => {
  const c = D.answer({ box: 4, dueAt: "2026-12-24", streak: 3 }, false, "2026-12-24");
  assert.deepStrictEqual(c, { box: 1, dueAt: "2026-12-24", streak: 0 });
});

test("到期清單含沒練過的，不含還沒到期的", () => {
  assert.deepStrictEqual(D.due({ G: { dueAt: "2026-12-30" }, C: { dueAt: "2026-12-01" } }, "2026-12-24"), ["C", "D", "Em"]);
});

test("麥克風與手動分數分開", () => {
  const l = [{ pair: "G-D", count: 9, date: "2026-12-02", mode: "mic" }, { pair: "G-D", count: 20, date: "2026-12-01", mode: "manual" }];
  assert.strictEqual(D.best(D.scoresFor(l, "G-D", "mic")), 9);
});

test("壞掉的資料退回空白，壞掉的分數丟掉", () => {
  assert.deepStrictEqual(D.clean("x"), D.empty());
  const v = D.clean({ version: 1, guitar: { switchScores: [{ pair: "G-D", count: -1, date: "x", mode: "mic" }], cards: { G: { box: 9 } } } });
  assert.deepStrictEqual(v.guitar, { cards: {}, switchScores: [], strumScores: [], levels: {} });
});
