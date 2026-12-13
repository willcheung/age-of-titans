import assert from "node:assert/strict";
import { fresh, command, evade, startWave, tick } from "../src/sim.mjs";
import { boss } from "../src/frontier.mjs";
import { cycle, period, sortie, parry, counterTiming } from "../src/strikes.mjs";
import { stockVillage } from "../src/village.mjs";

function duel() {
  const s = fresh();
  s.pures = [];
  s.hp = s.max = 2000;
  s.sequence[0] = 1;
  startWave(s);
  s.until = -0.128;
  command(s, "boss");
  Object.assign(s.squad, boss(s), { counter: 50 });
  return s;
}
function advance(s, t, hz = 60) {
  const end = s.time + t;
  while (s.time < end - 1e-10) tick(s, Math.min(1 / hz, end - s.time));
}
let s = duel();
advance(s, 0.42);
const q = s.squad,
  at = q.run.slots[0].next;
assert.equal(s.hp, s.max);
advance(s, at - s.time - 0.001);
assert.equal(s.hp, s.max);
assert.ok(cycle(s, q, 0, 15).phase < 0);
const restored = stockVillage(JSON.parse(JSON.stringify(s)));
for (const v of [s, restored]) {
  tick(v, 0.001);
  const timing = cycle(v, v.squad, 0, 15);
  assert.ok(Math.abs(timing.since) < 1e-9);
  assert.equal(v.squad.impact.index, 0);
  assert.ok(v.hp < v.max);
  const health = v.hp;
  tick(v, 0);
  advance(v, 0.14, 30);
  assert.equal(v.hp, health, "no damage between cuts");
}
assert.deepEqual(restored.squad.run, q.run);
assert.equal(restored.hp, s.hp);
const hits = [];
for (const hz of [30, 60, 144]) {
  const v = duel();
  advance(v, 4.34, hz);
  hits.push(v.hp);
}
assert.ok(
  hits.every((h) => Math.abs(h - hits[0]) < 1e-7),
  "frame-dependent hits",
);
s = duel();
advance(s, 0.3);
evade(s);
advance(s, 0.942);
assert.equal(s.hp, s.max);
s = duel();
s.squad.counter = 0.313;
advance(s, 0.05);
evade(s);
advance(s, 0.37);
assert.equal(s.squad.result, "Dodged");
assert.ok(s.squad.riposte);
const a = s.squad;
advance(s, 1.338);
const copy = structuredClone(s);
delete copy.squad.riposte;
advance(s, 1.794);
advance(copy, 1.794);
assert.ok(Math.abs((s.max - s.hp) / (copy.max - copy.hp) - 1.5) < 1e-7, "return cuts");
const hp = s.hp;
command(s, "move", -38, -1);
advance(s, 0.01);
assert.equal(s.squad.run, undefined);
assert.equal(s.hp, hp);
s = duel();
s.squad.counter = 0.671;
evade(s);
advance(s, 0.78);
assert.ok(!s.squad.riposte);
assert.equal(s.squad.result, "Dodged");
assert.equal(parry(s, s.squad), false);
for (const height of [4, 5, 8, 14, 15, 17, 60]) {
  const w = duel(),
    team = w.squad;
  team.target = -1;
  w.scouts = 8;
  const f = 1 / 60;
  let sum = 0;
  for (let k = 1; k < 900; k++) {
    w.time = k * f;
    let power = sortie(w, team, height, f, 1);
    if (power > 0)
      assert.ok(team.run.slots.some((slot, index) => cycle(w, team, index, height).since < f + 0.00001));
    sum += power;
  }
  assert.ok(Math.abs(sum / period(height) - Math.round(sum / period(height))) < 1e-6);
  const now = w.time;
  Object.assign(w.tactic, { flash: now, untilHit: now + 0.65, actor: "A" });
  assert.ok(Math.abs(counterTiming(w).dive - 0.455) < 1e-7);
  w.time += f;
  sortie(w, team, height, f, 1);
  for (let j = 0; j < 2; j++) assert.ok(team.run.slots[j].next > now + 1.31);
}
console.log(
  "Staggered contacts at 30/60/144 Hz, pause, save, evasion, riposte, withdrawal and counter diversion passed.",
);

// A counter diversion changes the scheduled contact, never the scout's
// immediate position. Check the angle through the 2π wrap, including reload.
{
  const s = duel(),
    q = s.squad;
  advance(s, 0.211);
  const before = cycle(s, q, 0, 15);
  const old = q.run.slots[0].next;
  s.tactic = { flash: s.time, untilHit: s.time + 0.58, actor: "A" };
  sortie(s, q, 15, 0, 1);
  const after = cycle(s, q, 0, 15);
  assert.ok(q.run.slots[0].next > old);
  assert.ok(Math.abs(Math.sin(after.phase) - Math.sin(before.phase)) < 1e-8);
  assert.ok(Math.abs(Math.cos(after.phase) - Math.cos(before.phase)) < 1e-8);
  const checkpoint = JSON.parse(JSON.stringify(s));
  advance(s, 0.122);
  advance(checkpoint, 0.122);
  assert.deepEqual(cycle(s, q, 0, 15), cycle(checkpoint, checkpoint.squad, 0, 15));
}
{
  const s = duel();
  // A volley against the squad winds up just before a scheduled punch.
  s.until = -3.115;
  s.squad.counter = 0.795;
  advance(s, 0.04);
  const hand = s.squad.counterHand;
  assert.equal(hand, 1);
  advance(s, 0.511);
  assert.equal(s.strikes, 1);
  assert.equal(s.squad.counterHand, hand);
  advance(s, 0.295);
  assert.equal(s.squad.swat.hand, hand);
}
console.log(
  "Diversions ease into their new orbit and a counter keeps the same hand across a wall strike.",
);
