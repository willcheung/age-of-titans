import assert from "node:assert/strict";
import { fresh, act, cancel, rates, tick } from "../src/sim.mjs";
import { direct } from "../src/village.mjs";
import { quote, market, goods, swap, lotSize, loadSize } from "../src/economy.mjs";
import { toggleGate } from "../src/routes.mjs";
const advance = (s, t) => {
  for (let i = 0; i < t * 30; i++) tick(s, 1 / 30);
};
const s = fresh(),
  stall = market(s);
const expectSame = (f) => {
  const before = JSON.stringify(s);
  assert.ok(f());
  assert.equal(JSON.stringify(s), before);
};
expectSame(() => swap(s, "gold", "gold"));
expectSame(() => swap(s, "science", "food"));
expectSame(() => swap(s, "food", "__proto__"));
s.wood = 36;
expectSame(() => swap(s, "wood", "food"));
s.broken[stall] = true;
expectSame(() => swap(s, "gold", "wood"));
delete s.broken[stall];
for (const era of [0, 1, 2]) {
  s.era = era;
  assert.equal(quote(s), 23 + 4 * era);
  toggleGate(s, 0);
  assert.equal(quote(s), 28 + 4 * era);
  toggleGate(s, 1);
  assert.equal(quote(s), 28 + 4 * era);
  for (const give of goods)
    for (const get of goods)
      if (get !== give) {
        s[give] = lotSize;
        const before = s[get],
          value = quote(s);
        assert.ok(value < lotSize);
        assert.equal(swap(s, give, get), undefined);
        assert.equal(s[get], value + before);
        assert.equal(s[give], 0);
      }
  toggleGate(s, 1);
  toggleGate(s, 0);
}
assert.equal(s.trades, 18);
s.end = "Victory";
expectSame(() => swap(s, "gold", "food"));
console.log("Market exchange, missing supplies, abuse cases, open gates and age prices passed.");
for (const map of [0, 1, 2]) {
  const s = fresh(map);
  assert.match(act(s, "Handcarts"), /academy/);
  s.plots["0,-1"] = "Academy";
  s.science = 45;
  const base = rates(s).food;
  assert.equal(act(s, "Handcarts"), undefined);
  assert.equal(act(s, "Irrigation"), undefined);
  assert.match(act(s, "Irrigation"), /queued/);
  advance(s, 10);
  assert.ok(s.projects.Handcarts);
  assert.equal(s.projects.Irrigation, undefined);
  assert.equal(rates(s).food, base);
  direct(s, [1], "-3,-1");
  advance(s, 8);
  assert.ok(s.projects.Irrigation);
  assert.equal(rates(s).food, base + 6);
  assert.equal(loadSize(s, "science", "0,-1"), 6);
  assert.equal(loadSize(s, "food", "-2,1"), 18);
  assert.equal(loadSize(s, "gold", "2,-2"), map === 2 ? 36 : 18);
  advance(s, 5);
  assert.equal(s.delivered.wood, map === 1 ? 26 : 18);
  for (const key of ["Handcarts", "Irrigation"]) assert.match(act(s, key), /researched/);
}
console.log("Research order, per-farm yield, real handcart deliveries and regional bonuses passed.");
