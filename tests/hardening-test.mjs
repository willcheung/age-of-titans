import assert from "node:assert/strict";
import { practice } from "../src/drill.mjs";
import { fresh, tick, tactic, startWave, damage, command, act } from "../src/sim.mjs";
import { stockVillage } from "../src/village.mjs";
import {
  castIndex,
  onSpan,
  boundTower,
  planConstruct,
  launchPoint,
  bridgeMotion,
  bridgeSpan,
} from "../src/hardening.mjs";
import { outer } from "../src/frontier.mjs";
import { mount, riderOrder } from "../src/expedition.mjs";

const advance = (s, t) => {
  for (let j = 0; j < Math.round(t * 30); j++) tick(s, 1 / 30);
};
const reload = (s) => stockVillage(JSON.parse(JSON.stringify(s)));
for (let i = 0; i < 6; i++) {
  const s = practice(7, 0, i);
  advance(s, 16);
  assert.equal(castIndex(s), i);
  assert.equal(castIndex(reload(s)), i);
  assert.equal(tactic(s), undefined);
  advance(s, 3.5);
  assert.equal(s.wall, 100);
  assert.equal(s.strikes, 1);
  assert.ok(!s.bridge && !s.bramble && !s.stun && !s.tactic.snare && !s.tactic.shield);
}
assert.throws(() => practice(7, 0, 6));
// Use the real practice scenario with default movement and only one input, a mid-span reload.
let s = practice(7, 0, 4);
advance(s, 26);
assert.ok(s.bridge);
assert.equal(s.gates.some(Boolean), false);
const crossing = s.pures.find((p) => p.crossing > 0);
assert.ok(crossing.y > 11);
assert.deepEqual({ x: crossing.x, y: crossing.y, z: crossing.z }, onSpan(crossing.crossing));
assert.ok(s.pures.some((p) => outer(p)));
s = reload(s);
advance(s, 6.3);
assert.ok(!s.bridge);
assert.ok(s.breaches > 0);
assert.ok(s.pures.some((p) => !outer(p)));
assert.ok(!s.pures.some((p) => p.crossing != null || p.y));
assert.equal(s.gates.some(Boolean), false);
const bound = practice(7, 0, 5);
advance(bound, 20);
assert.ok(boundTower(bound, "3,-7"));
const twin = reload(bound);
delete twin.bramble;
advance(bound, 1);
advance(twin, 1);
assert.ok(Math.abs(twin.hp - bound.hp + 5) < 1e-6);
advance(bound, 11);
assert.ok(!boundTower(bound, "3,-7"));
assert.ok(!bound.broken["3,-7"]);

// A live campaign locks the warning at the end of the preceding strike.
function finalSiege() {
  const s = fresh(0);
  s.plots["-7,-6"] = s.plots["6,0"] = s.plots["0,6"] = "Outpost";
  s.wave = 7;
  s.hp = s.max = 20000;
  startWave(s);
  s.pures = s.pures.slice(0, 1);
  Object.assign(s.pures[0], { x: 21, z: -37 });
  s.until = -4.84;
  return s;
}
const live = finalSiege();
live.plots["3,-7"] = "Tower";
advance(live, 0.3);
assert.equal(castIndex(live), 4);
live.pures = [];
assert.equal(castIndex(live), 4);
assert.equal(damage(live), 0);
advance(live, 5);
assert.ok(live.bridge);
assert.equal(castIndex(live), 5);
assert.equal(live.tactic.plan.key, "3,-7");
advance(live, 5);
assert.ok(boundTower(live, "3,-7"));
const sealed = finalSiege();
sealed.plots["3,-7"] = "Wall";
advance(sealed, 0.3);
assert.equal(castIndex(sealed), 1);
const noPacks = finalSiege();
noPacks.pures = [];
advance(noPacks, 0.3);
assert.equal(castIndex(noPacks), 1);
advance(noPacks, 5);
assert.equal(castIndex(noPacks), 2);

// The cast commits to a flank, including across a save and a change in pack density.
const west = finalSiege();
west.pures[0].x = -21;
advance(west, 0.3);
assert.equal(west.tactic.plan.side, -1);
const locked = reload(west);
advance(locked, 5);
assert.equal(locked.bridge.side, -1);
advance(locked, 4.3);
const climber = locked.pures[0];
assert.ok(climber.x < 0 && climber.crossing > 0 && climber.y > 11);
const resumed = reload(locked);
advance(resumed, 5);
assert.equal(resumed.breaches, 1);
assert.ok(resumed.pures[0].x < 0 && !outer(resumed.pures[0]));
const westWall = finalSiege();
westWall.pures[0].x = -21;
westWall.plots["-3,-6"] = "Wall";
advance(westWall, 0.3);
assert.equal(castIndex(westWall), 1);
const split = finalSiege();
split.pures.push({ ...split.pures[0], id: 52, x: -18 }, { ...split.pures[0], id: 53, x: -25 });
advance(split, 0.3);
assert.equal(split.tactic.plan.side, -1);
split.pures.splice(1);
advance(split, 5);
assert.equal(split.bridge.side, -1);
const street = finalSiege();
street.plots["3,-3"] = "Homes";
advance(street, 5.4);
assert.ok(street.bridge.landing < -22.5);

// A forward builder can beat the warning even after a three-second stun.
// One sent from headquarters arrives after the first Titan starts climbing.
for (const side of [1, -1]) {
  const lot = side * 3 + ",-3";
  const early = finalSiege();
  early.pures[0].x = side * 21;
  Object.assign(early.people[0], { x: 15 * side, z: -18 });
  advance(early, 0.3);
  assert.equal(castIndex(early), 4);
  assert.equal(act(early, "Wall", lot, lot, [1]), undefined);
  advance(early, 5.1);
  assert.equal(early.plots[lot], "Wall");
  assert.ok(!early.bridge);
  assert.equal(early.breaches, 0);

  const late = finalSiege();
  late.pures[0].x = side * 21;
  advance(late, 0.3);
  assert.equal(act(late, "Wall", lot), undefined);
  advance(late, 8);
  assert.equal(late.plots[lot], "Wall");
  assert.ok(late.bridge && late.bridge.end <= late.time);
  assert.ok(late.pures[0].crossing > 0);
  late.pures.push({ ...early.pures[0], id: 55, x: 18 * side, z: -39 });
  const again = reload(late);
  advance(again, 2);
  assert.ok(again.pures[0].touchdown < -22.5);
  advance(again, 3);
  assert.equal(again.bridge, null);
  assert.equal(again.breaches, 1);
  assert.equal(again.pures[0].touchdown, undefined);
  assert.ok(outer(again.pures[1]));
}
console.log(
  "East and west bridge targeting, pre-positioned builders, late wall cutoffs and street landings passed.",
);
const distracted = finalSiege();
distracted.pures[0].x = 27;
advance(distracted, 0.3);
assert.equal(castIndex(distracted), 4);
advance(distracted, 5);
distracted.plots["-1,0"] = "Stable";
mount(distracted, "-1,0");
Object.assign(distracted.rider, { x: 32, z: -35, mode: "hold" });
assert.equal(riderOrder(distracted, "lure"), undefined);
advance(distracted, 7);
assert.equal(distracted.pures[0].lured, true);
assert.ok(outer(distracted.pures[0]));
assert.ok(!distracted.pures[0].crossing);
console.log(
  "Six practiced openers, interrupted casts, situational planning, live crossing, in-flight reload, tower recovery, lure and wall denial passed.",
);

// A tightly bunched pack used to push every member away from the exact
// bridge entrance. Exercise both navigation and separation in a full siege.
for (const map of [0, 1, 2]) {
  for (const count of [2, 3, 4, 7]) {
    let pack = fresh(map);
    pack.sequence = [7, 0, 1, 2, 3, 4, 5, 6];
    pack.pures = pack.pures.slice(0, count);
    pack.pures.forEach((p, j) => Object.assign(p, { x: 18 + 3 * j, z: -41 - j * 2 }));
    pack.hp = pack.max = 540;
    startWave(pack);
    pack.strikes = 1;
    pack.until = -8.61;
    planConstruct(pack);
    assert.equal(castIndex(pack), 4);
    command(pack, "boss");
    Object.assign(pack.squad, { x: 11, z: -34 });
    let previous = -1;
    const entries = new Map();
    for (let j = 0; j < 510; j++) {
      tick(pack, 1 / 30);
      if (j === 64 || j === 143) pack = reload(pack);
      for (const p of pack.pures) {
        if (p.crossing == null || entries.has(p.id)) continue;
        assert.ok(previous === -1 || j - previous >= 27, "Only one Titan may enter the arch at a time");
        entries.set(p.id, j);
        previous = j;
      }
    }
    assert.equal(entries.size, count, "A pack stalled outside on map " + map);
    assert.equal(pack.breaches, count);
    assert.deepEqual(pack.gates, [false, false, false, false]);
    assert.equal(pack.bridge, null);
  }
}
console.log(
  "Tightly grouped packs of 2, 3, 4 and 7 crossed the bridge on all three maps through two reloads.",
);

// A sealed gate is below the leap. The feet clear the deck all the way down.
const step = 0.01;
assert.deepEqual(bridgeMotion(launchPoint), onSpan(launchPoint));
let y0 = bridgeMotion(launchPoint).y;
let y1 = bridgeMotion(launchPoint + step).y;
let peak = y1;
for (let c = launchPoint + step * 2; c <= 1; c += step) {
  const pt = bridgeMotion(c);
  peak = Math.max(peak, pt.y);
  assert.ok(pt.y > onSpan(c).y && pt.z > -27);
  assert.ok(Math.abs((pt.y - 2 * y1 + y0) / (step * bridgeSpan) ** 2 + 9.81) < 1e-8);
  y0 = y1;
  y1 = pt.y;
}
assert.ok(peak > onSpan(0.5).y);
assert.equal(bridgeMotion(1).y, 0);
assert.ok(bridgeMotion(1).z > -21);
console.log("Bridge leap clears the rampart and follows a continuous arc into the city.");
