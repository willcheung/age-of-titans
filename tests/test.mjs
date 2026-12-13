import assert from "node:assert/strict";
import { fresh, tick, act, command, rates, cancel, startWave, rush, nextHit } from "../src/sim.mjs";
import { valleys, hub, pack, maps, idle, giants, territory, blocked } from "../src/frontier.mjs";
import { direct, beaconOrder, stockVillage } from "../src/village.mjs";
import { squadHP, evade, tactic } from "../src/sim.mjs";
let s = fresh();
function run(seconds) {
  for (let i = 0; i < Math.round(seconds * 30); i++) tick(s, 1 / 30);
}
function build(t, k) {
  assert.equal(act(s, t, k), undefined, t + " " + k);
}
let wood = s.wood;
assert.ok(act(s, "Outpost", "-2,-1"));
assert.ok(act(s, "Homes", "7,-1"));
assert.ok(act(s, "Tower", "0,0"));
assert.equal(s.wood, wood);
assert.equal(rates(s).wood, 0);
build("Mill", "-2,-1");
assert.equal(idle(s), 5);
assert.ok(act(s, "Mill", "-2,-1"));
run(4);
assert.equal(rates(s).wood, 0);
run(1.2);
assert.equal(rates(s).wood, 10);
assert.equal(direct(s, [1], "-2,-1"), undefined);
assert.equal(idle(s), 5);
build("Recruit");
build("Worker");
build("Recruit");
run(5.2);
assert.equal(s.scouts, 5);
assert.equal(s.workers, 7);
run(5.2);
assert.equal(s.scouts, 6);
s.wall = 52;
let stock = s.wood;
build("Repair");
assert.equal(s.wood, stock - 25);
assert.ok(act(s, "Repair"));
run(5);
assert.equal(s.wall, 52);
cancel(s, s.tasks[0].id);
assert.ok(s.wood >= stock + rates(s).wood);
build("Repair");
run(12.1);
assert.equal(s.wall, 82);
s.broken["-2,-1"] = true;
assert.equal(rates(s).wood, 0);
build("Restore", "-2,-1");
run(6.1);
assert.equal(rates(s).wood, 10);
console.log("Timed construction, production, crew reservations, repair and queues passed");
s = fresh();
run(25);
assert.ok(s.peace);
assert.equal(s.wall, 100);
assert.equal(s.wave, 0);
assert.ok(command(s, "move", 999, 10));
command(s, "move", -12, -3);
command(s, "move", 6, 8, true);
assert.equal(s.squad.queue.length, 1);
run(6);
assert.equal(s.squad.mode, "hold");
assert.ok(Math.abs(s.squad.x - 6) < 0.1);
assert.ok(Math.abs(s.squad.z - 8) < 0.1);
command(s, "guard");
run(4);
assert.equal(s.squad.z, -19);
startWave(s);
run(30);
assert.equal(s.wall, 86);
run(25);
assert.equal(s.wave, 1);
assert.equal(s.peace, true);
s = fresh();
command(s, "move", 0, 65);
startWave(s);
run(100);
assert.equal(s.end, "The wall fell");
console.log("Peace, movement, waypoints, defense and loss passed");
for (let i = 0; i < 8; i++) {
  s = fresh();
  s.wave = i;
  s.hp = s.max = 20000;
  if (i === 7) for (let v of valleys) s.plots[hub(v)] = "Outpost";
  startWave(s);
  s.until = 0;
  const count = s.pures.length,
    delay = nextHit(s);
  run(delay + 0.1);
  assert.equal(s.strikes, 1);
  assert.equal(s.wall, 100 - [14, 10, 0, 25, 0, 0, 19, 22][i]);
  if (i === 2 || i === 5) assert.ok(s.pures.length > count);
  if (giants[i].climb) assert.equal(Object.keys(s.broken).length, 1);
  if (i === 6 || i === 7) assert.ok(s.stun);
  if (i === 0) {
    run(6);
    assert.ok(s.steam);
  }
  if (i === 1) {
    run(1);
    assert.equal(s.strikes, 2);
  }
}
s = fresh();
s.wave = 7;
assert.ok(startWave(s));
assert.ok(s.peace);
console.log("Special attacks, reinforcements and final objective passed");
import { toggleGate } from "../src/routes.mjs";
import { outer, position } from "../src/frontier.mjs";
for (let gate = 0; gate < 4; gate++) {
  s = fresh();
  s.nextPack = 1000;
  command(s, "move", 65, 60);
  run(30);
  assert.equal(s.breaches, 0);
  assert.ok(s.pures.every((p) => outer(p) && Math.max(Math.abs(p.x), Math.abs(p.z)) <= 31.5));
  const gold = rates(s).gold;
  toggleGate(s, gate);
  assert.ok(rates(s).gold > gold);
  run(40);
  assert.ok(s.breaches >= 1, "gate " + gate);
  assert.ok(s.civilians < 48);
  assert.ok(Object.keys(s.broken).length);
  toggleGate(s, gate);
  const count = s.breaches;
  run(12);
  assert.equal(s.breaches, count);
  assert.equal(s.wall, 100);
}
s = fresh();
const due = s.nextSiege;
assert.ok(due >= 120 && due < 180);
run(due - 0.1);
assert.ok(s.peace);
run(0.25);
assert.ok(!s.peace);
s = fresh();
s.pures = [];
build("Farm", "-7,-6");
const mason = s.people.find((p) => p.state === "build"),
  origin = { x: mason.x, z: mason.z };
run(4.2);
assert.ok(s.tasks[0].travel);
assert.ok(!s.plots["-7,-6"]);
assert.ok(Math.hypot(mason.x - origin.x, mason.z - origin.z) > 8);
run(12);
assert.equal(s.plots["-7,-6"], "Farm");
let before = s.wood;
assert.equal(act(s, "Wall", "7,-4", "7,4"), undefined);
assert.equal(s.wood, before - 90);
assert.ok(act(s, "Homes", "7,0"));
cancel(s, s.tasks[0].id);
assert.equal(s.wood, before);
assert.equal(act(s, "Wall", "7,-4", "7,4"), undefined);
run(19);
assert.equal(s.plots["7,0"], "Wall");
assert.equal(Object.values(s.plots).filter((t) => t === "Wall").length, 9);
const enemy = fresh().pures[0];
Object.assign(enemy, { x: 57, z: 0 });
s.pures = [enemy];
toggleGate(s, 3);
for (let j = 0; j < 400; j++) {
  run(0.1);
  if (Math.abs(enemy.z) < 27) assert.ok(Math.abs(enemy.x - 42) > 3);
}
assert.equal(s.breaches, 1);
console.log("Gates, resident casualties, surprise attacks, direct expansion and wall routing passed");
for (let map = 0; map < 3; map++) {
  s = fresh(map);
  s.nextSiege = s.nextPack = 1e6;
  assert.ok(blocked(s, maps[map].blocks[0], "Farm"));
  direct(s, [1, 2], "-3,-1");
  direct(s, [3], "2,-2");
  direct(s, [4], "-2,1");
  build("Mill", "-2,-1");
  build("Academy", "0,-1");
  build("Recruit");
  run(10);
  for (let i = 0; i < 3; i++) {
    assert.equal(command(s, "hunt", i), undefined);
    for (let j = 0; j < 130 && pack(s, i).length; j++) {
      if (s.squad.mode === "guard" && !s.squad.rest) command(s, "hunt", i);
      if (s.squad.target && !s.cooldown) rush(s);
      run(1);
    }
    assert.equal(pack(s, i).length, 0);
    assert.equal(s.wall, 100);
    build("Outpost", hub(valleys[i]));
    run(8.2);
    command(s, "guard");
    run(13);
  }
  assert.equal(territory(s), 3);
  assert.equal(
    s.kills,
    maps[map].packs.reduce((a, b) => a + b),
  );
  for (let t of ["Advance", "Research", "Masonry", "Logistics", "Advance", "Research", "Research"]) {
    run(50);
    build(t);
    run(11);
  }
  assert.equal(s.era, 2);
  build("Recruit");
  build("Recruit");
  build("Recruit");
  run(17);
  for (let i = 0; i < 8; i++) {
    // Recover and replace casualties during peacetime. Keep the original
    // no-intercept defense, but train new scouts as the campaign gets harder.
    command(s, "guard");
    for (let sec = 0; sec < 45; sec++) {
      if (s.scouts < 8 && !s.tasks.some((j) => j.type === "Recruit")) act(s, "Recruit");
      if (s.wall < 85) act(s, "Repair");
      if (s.scouts === 8 && s.wall >= 85 && !s.squad.rest && !s.squad.wounds && s.squad.gas >= 99) break;
      run(1);
    }
    // A raided outpost must be retaken to unlock the last siege.
    if (i === 7)
      for (const k of Object.keys(s.broken)) {
        if (s.plots[k] !== "Outpost") continue;
        for (const enemy of s.pures.filter(
          (p) => Math.hypot(p.x - position(k).x, p.z - position(k).z) < 24,
        )) {
          if (!s.pures.includes(enemy)) continue;
          command(s, "focus", enemy.id);
          run(12);
        }
        build("Restore", k);
        for (let seconds = 0; s.tasks.some((j) => j.key === k) && seconds < 40; seconds++) run(1);
        assert.equal(s.broken[k], undefined, "Restore failed at " + k);
      }
    assert.equal(startWave(s), undefined);
    command(s, "guard");
    for (let j = 0; j < 120 && !s.peace && !s.end; j++) {
      if (s.wall <= 75) act(s, "Repair");
      if (s.squad.target) rush(s);
      if (s.squad.target === -1) {
        tactic(s);
        if (s.squad.counter <= 1.2) evade(s);
      }
      run(1);
    }
    assert.equal(s.wave, i + 1);
    s.nextSiege = 1e6;
  }
  assert.equal(s.end, "Victory");
  console.log(maps[map].name, "full campaign victory", s.wall);
}

s = fresh();
run(5.5);
assert.equal(act(s, "Wall", "6,-3", "8,-3"), undefined);
run(5);
assert.ok(s.tasks[0].contested);
assert.ok(!s.plots["6,-3"]);
command(s, "focus", 2);
run(20);
assert.equal(s.workers, 6);
assert.equal(s.plots["6,-3"], "Wall");
assert.equal(s.kills, 2);
console.log("Scout rescue of contested worksite passed");

s = fresh();
command(s, "move", 65, 60);
toggleGate(s, 3);
run(118);
assert.equal(s.civilians, 0);
assert.equal(s.end, "The city was devoured");
console.log("City overrun through an unguarded gate passed");

// Deliveries are credited on arrival, survive a save and preserve partial loads on reassignment.
s = fresh();
s.pures = [];
for (const [n, key] of ["2,-2", "-3,-1", "-2,1"].entries())
  assert.equal(direct(s, [n + 1], key), undefined);
run(9);
assert.equal(s.delivered.wood, 0);
assert.ok(s.people.some((w) => w.load));
s = stockVillage(JSON.parse(JSON.stringify(s)));
run(12);
for (const k of ["wood", "food", "gold"]) assert.ok(s.delivered[k] > 0);
s.rally = "-3,-1";
build("Worker");
run(4.2);
assert.equal(s.people.at(-1).site, s.rally);
assert.equal(direct(s, [4, 5], { x: 3, z: 15 }), undefined);
run(4);
assert.equal(s.people[3].state, "idle");
assert.equal(act(s, "Farm", "0,2", undefined, [1]), undefined);
assert.equal(s.people[0].state, "build");
run(5);
assert.equal(s.people[0].site, "2,-2");
s.veins["2,-2"] = 1;
run(22);
assert.ok(!s.plots["2,-2"]);
assert.equal(s.people[0].state, "idle");
s = fresh();
direct(s, [1, 2, 3, 4, 5, 6], "2,-2");
build("Mill", "-2,-1");
assert.equal(s.people[0].state, "build");
run(6);
assert.equal(s.people[0].site, "2,-2");
s = fresh();
s.pures = [Object.assign(s.pures[0], { x: 48, z: 0 })];
Object.assign(s.people[0], { x: 42, z: 0, state: "return", load: 12, kind: "gold", site: "9,4" });
run(0.2);
assert.equal(s.people[0].state, "flee");
run(10);
assert.equal(s.people[0].state, "idle");
assert.equal(s.delivered.gold, 12);
s = fresh();
s.jobs = [1, 1, 0, 0];
delete s.people;
stockVillage(s);
assert.equal(s.people.length, s.workers);
console.log("Delivery, rally, worker recovery, depletion and legacy migration passed");
s = fresh();
let victim = s.pures[0];
Object.assign(victim, { x: 38, z: 5, hp: 500, max: 500 });
s.pures = [victim];
command(s, "focus", victim.id);
run(6.2);
assert.ok(squadHP(s) < 144 && s.squad.gas < 100);
run(12);
assert.ok(s.scouts < 4);
s = fresh();
s.pures = [];
startWave(s);
s.until = 0;
s.hp = 1000;
run(3);
assert.ok(s.squad.target === -1);
assert.equal(evade(s), undefined);
run(1);
assert.equal(squadHP(s), 144);
assert.equal(s.squad.result, "Dodged");
run(6);
assert.ok(squadHP(s) < 144);
console.log("Pure swipes, squad losses, evasion and special Titan counterattacks passed");
s = fresh();
s.pures = [];
s.wave = 2;
s.era = 1;
s.nextSiege = 500;
for (const k of ["8,0", "-8,0", "0,8"]) s.plots[k] = "Outpost";
assert.equal(beaconOrder(s), undefined);
s.broken["0,8"] = true;
run(0.1);
assert.equal(s.beacons, null);
delete s.broken["0,8"];
beaconOrder(s);
s.nextPack = 1e4;
run(121);
assert.equal(s.end, "Beacon victory");
console.log("Beacon interruption and victory passed");
s = fresh();
s.pures = [];
Object.assign(s.people[0], { load: 12, kind: "food", state: "return" });
direct(s, [1], { x: 3, z: 15 });
run(6);
assert.equal(s.delivered.food, 12);
assert.ok(Math.hypot(s.people[0].x - 3, s.people[0].z - 15) < 0.5);
for (let i = 0; i < 8; i++) {
  s = fresh();
  s.wave = i;
  s.hp = 9999;
  s.pures = [];
  for (const k of ["8,0", "-8,0", "0,8"]) s.plots[k] = "Outpost";
  s.broken["0,8"] = true;
  assert.equal(territory(s), 2);
  if (i === 7) assert.ok(startWave(s));
  delete s.broken["0,8"];
  startWave(s);
  s.until = 0;
  run(7);
  assert.ok(squadHP(s) < 144, "No scout damage from form " + i);
}
console.log("Movement after unloading, damaged outposts and all eight scout counters passed");

// Play from the map picker starting state. No changes to stockpiles or siege timers.
const originalRandom = Math.random;
try {
  for (let map = 0; map < 3; map++) {
    let seed = map + 1;
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    s = fresh(map);
    direct(s, [1, 2], "-3,-1");
    direct(s, [3, 4], "-2,1");
    direct(s, [5], "2,-2");
    build("Academy", "0,-1");
    for (let t = 0; t < 580 && !s.end; t++) {
      if (t === 10) direct(s, [6], "0,-1");
      if (t % 5 === 0) {
        if (s.scouts < 8) act(s, "Recruit");
        if (s.wall <= 79) act(s, "Repair");
        for (const k of ["-8,-7", "8,-7", "-1,-8"]) {
          if (!s.plots[k]) act(s, "Outpost", k);
          if (s.broken[k]) act(s, "Restore", k);
        }
        if (!s.era) act(s, "Advance");
        if (s.tier < 2) act(s, "Research");
        if (!s.projects.Masonry) act(s, "Masonry");
        if (s.wave >= 2 && s.beacons === null) beaconOrder(s);
      }
      if (s.squad.target && !s.cooldown) rush(s);
      if (s.squad.target === -1 && s.squad.counter < 1.2) evade(s);
      run(1);
    }
    assert.equal(s.end, "Beacon victory", maps[map].name);
    console.log(maps[map].name, "beacon victory after", Math.round(s.time), "seconds");
  }
} finally {
  Math.random = originalRandom;
}
