import assert from "node:assert/strict";
import { fresh, startWave, tick, tactic, evade, command, nextHit, rush, act, damage } from "../src/sim.mjs";
import {
  promote,
  trained,
  options,
  formFor,
  opportunity,
  constructs,
  constructFor,
  strength,
  vulnerability,
  campaigns,
} from "../src/campaign.mjs";
import { stockVillage } from "../src/village.mjs";
import { boss, giants, hub, valleys } from "../src/frontier.mjs";

function advance(s, seconds) {
  for (let n = 0; n < seconds - 1e-8; n += 1 / 30) tick(s, Math.min(seconds - n, 1 / 30));
}
function siege(i, strike = 0, left = 1.95) {
  const s = fresh();
  s.nextPack = 1e5;
  s.wave = i;
  s.hp = s.max = 50000;
  for (const v of valleys) s.plots[hub(v)] = "Outpost";
  startWave(s);
  s.pures = [];
  s.strikes = strike;
  s.until += left - nextHit(s);
  if (i === 2 && strike === 0) s.until = left;
  tick(s, 0);
  command(s, "boss");
  const loc = boss(s);
  Object.assign(s.squad, { x: loc.x, z: loc.z, counter: 40 });
  advance(s, 0.05);
  assert.equal(s.squad.target, -1);
  return s;
}
for (let m = 0; m < 3; m++) {
  const initial = fresh(m);
  assert.deepEqual(initial.sequence, campaigns[m].order);
  assert.deepEqual(initial.sequence.slice().sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  const next = fresh(m, 1);
  assert.equal(next.hp, 244);
  assert.equal(formFor(next), formFor(initial, 1));
  assert.equal(next.until, giants[formFor(next)].walk);
  next.wave = 5;
  assert.deepEqual(options(next), ["Harvest", "Rescue"]);
  assert.ok(promote(next, "Stone"));
  for (const key of ["Rescue", "Relay", "Stone"]) assert.equal(promote(next, key), undefined);
  assert.equal(options(next), null);
  assert.ok(promote(next, "Harvest"));
  const resumed = stockVillage(JSON.parse(JSON.stringify(next)));
  assert.deepEqual(resumed.perks, ["Rescue", "Relay", "Stone"]);
  assert.ok(trained(resumed, "Relay"));
  assert.equal(resumed.tour, 1);
  resumed.wall = 33;
  assert.equal(act(resumed, "Repair"), undefined);
  advance(resumed, 13);
  assert.equal(resumed.wall, 78);
  const old = fresh(m);
  delete old.perks;
  delete old.sequence;
  delete old.tactic;
  delete old.tour;
  old.wave = 4;
  stockVillage(old);
  assert.equal(formFor(old), 4);
  assert.equal(old.tour, 0);
  assert.deepEqual(old.perks, []);
}
assert.equal(new Set(campaigns.map((m) => m.order[0])).size, 3);
assert.equal(strength(fresh(1, 2), 7), 3931);
console.log("Unique campaign orders, legacy saves, promotion gates and harder tours passed");
// A Pure Titan bounty counts toward the hunt record. Only a siege victory
// advances the campaign and pays Knowledge, even with Hunt Rewards equipped.
for (let map = 0; map < campaigns.length; map++) {
  const s = fresh(map);
  const totals = () => [s.gold, s.wood, s.science, s.kills, s.wave];
  function reward(target) {
    const before = totals();
    target.hp = 0;
    tick(s, 1 / 30);
    return totals().map((value, i) => value - before[i]);
  }
  assert.deepEqual(reward(s.pures[0]), [15, 8, 0, 1, 0]);
  s.perks.push("Bounty");
  assert.deepEqual(reward(s.pures[0]), [30, 8, 0, 1, 0]);
  startWave(s);
  assert.deepEqual(reward(s), [105, 45, 10, 0, 1]);
  const paid = totals();
  tick(s, 1 / 30);
  assert.deepEqual(totals(), paid);
}
console.log("Pure Titan bounties, Hunt Rewards, siege Knowledge and progression passed");
for (let i = 0; i < 8; i++) {
  const s = siege(i, i === 0 ? 1 : 0);
  assert.ok(opportunity(s, nextHit(s)), "no opening for " + i);
  s.squad.gas = 7;
  assert.equal(tactic(s), "Need 8 gas");
  s.squad.gas = 100;
  s.squad.target = 0;
  assert.match(tactic(s), /intercept/);
  s.squad.target = -1;
  assert.equal(tactic(s), undefined, "tactic " + i);
  assert.equal(s.squad.gas, 92);
  assert.match(tactic(s), /opening/);
  assert.ok(vulnerability(s) > 1);
  const restored = stockVillage(JSON.parse(JSON.stringify(s)));
  advance(restored, 2.01);
  assert.equal(restored.stun, 0);
  assert.equal(restored.steam, 0);
  assert.deepEqual(restored.broken, {});
  assert.equal(restored.pures.length, 0);
  assert.equal(restored.raids, 0);
  if (i === 0) assert.equal(restored.wall, 97);
  if (i === 1) {
    advance(restored, 1.1);
    assert.equal(restored.strikes, 2);
    assert.equal(restored.wall, 96);
  }
  if (i === 2) assert.equal(restored.called, true);
  if (i === 3) {
    assert.ok(restored.tactic.cracked);
    assert.equal(restored.wall, 94);
  }
  if (i === 5) assert.equal(restored.food, 220);
  if (i >= 4) assert.equal(restored.wall, 100);
}
const late = siege(6, 0, 0.87);
assert.equal(opportunity(late, nextHit(late)), null);
advance(late, 1);
assert.equal(late.wall, 81);
const raid = siege(2, 1);
assert.equal(opportunity(raid, nextHit(raid)).label, "Foil raid");
assert.equal(tactic(raid), undefined);
advance(raid, 2.01);
assert.equal(raid.raids, 0);
assert.deepEqual(raid.broken, {});
assert.equal(opportunity(siege(0), 1), null);
assert.equal(opportunity(siege(1, 1), 0.74), null);
console.log(
  "All eight counter windows, paired blows, raid protection, gas, throw release and cooldown passed",
);
for (let i = 0; i < 4; i++) {
  const s = siege(7, i);
  assert.equal(damage(s), constructFor(i).wall);
  advance(s, 2);
  assert.equal(s.wall, 100 - constructs[i].wall);
  assert.equal(Object.keys(s.broken).length, i % 2);
  if (i === 1) {
    assert.ok(s.tactic.snare > 0);
    const hp = s.hp;
    advance(s, 1.4);
    assert.equal(s.hp, hp);
    assert.match(evade(s), /crystal/);
    advance(s, 0.88);
    assert.ok(s.hp < hp);
  }
  if (i === 2) {
    assert.ok(s.tactic.shield);
    assert.equal(vulnerability(s), 0.5);
  }
  const interrupted = siege(7, i);
  assert.equal(tactic(interrupted), undefined);
  advance(interrupted, 2.1);
  assert.equal(interrupted.wall, 100);
  assert.deepEqual(interrupted.broken, {});
  assert.ok(!interrupted.tactic.shield && !interrupted.tactic.snare && !interrupted.stun);
}
const esc = siege(7, 1, 0.9);
assert.equal(evade(esc), undefined);
advance(esc, 1);
assert.equal(esc.tactic.snare, 0);
assert.equal(esc.squad.result, "Escaped");
const veteran = siege(5);
veteran.perks = ["Harvest", "Relay", "Resolve"];
rush(veteran);
assert.equal(veteran.cooldown, 13);
console.log("War Hammer spires, snare, shield, forge crash, dodge and severing passed");
