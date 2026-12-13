import assert from "node:assert/strict";
import { fresh, tick, command, rush, evade } from "../src/sim.mjs";
import { swarmPractice, drillStars, drillHint } from "../src/drill.mjs";
import { strain, strains, drillSize, drillPacks, swarmLimit } from "../src/swarm.mjs";
import { toggleGate } from "../src/routes.mjs";
import { maps, outer } from "../src/frontier.mjs";

const dt = 1 / 30,
  copy = (s) => JSON.parse(JSON.stringify(s));
const step = (s, seconds) => {
  for (let i = 0; i < seconds * 30 && !s.end; i++) tick(s, dt);
};
const unique = (list, f) => new Set(list.map(f)).size;
assert.equal(strains.length, 9);
for (const k of ["name", "h", "gait", "speed"])
  assert.equal(
    unique(strains, (p) => p[k]),
    9,
    k,
  );
assert.equal(strains[3].gait, "Prance");
assert.equal(strains[3].name, "Heavy Titan");

// A grapple directly over a Titan has no compass heading. The old code
// could spin one around 180° as a tiny separation offset changed sign.
for (const dir of [0.83, -2.91]) {
  const locked = swarmPractice(0);
  toggleGate(locked, 0);
  const p = locked.pures[0];
  locked.pures = [p];
  Object.assign(p, { x: 0, z: -30, dir });
  Object.assign(locked.squad, { x: 0, z: -30 });
  command(locked, "focus", p.id);
  for (let i = 0; i < 18; i++) {
    tick(locked, dt);
    assert.equal(locked.squad.target, p.id);
    assert.equal(p.dir, dir);
  }
}
for (const [map, { name }] of maps.entries()) {
  const s = fresh(map);
  assert.equal(s.pures.length, [9, 12, 15][map]);
  assert.equal(
    unique(s.pures, (p) => strain(p)),
    9,
  );
  assert.ok(s.pures.every((p) => p.h === strain(p).h));
  assert.ok(s.nextPack >= 65 && s.nextPack <= 90);
  step(s, 60);
  assert.ok(s.pures.every((p) => outer(p) && p.press));
  assert.equal(s.wall, 100);
  const old = copy(s);
  delete old.nextKind;
  for (const p of old.pures) {
    delete p.kind;
    p.h = 5 + (p.id % 4);
  }
  const before = old.pures.map((p) => [p.h, p.hp, strain(p).name]);
  old.nextPack = old.time;
  tick(old, dt);
  assert.deepEqual(
    old.pures.slice(0, before.length).map((p) => [p.h, p.hp, strain(p).name]),
    before,
  );
  const freshPack = old.pures.slice(before.length);
  assert.equal(freshPack.length, [6, 7, 7][map]);
  assert.equal(
    unique(freshPack, (p) => p.zone),
    1,
  );
  assert.equal(
    unique(freshPack, (p) => p.kind),
    freshPack.length,
  );
  assert.ok(old.nextPack - old.time >= 95 && old.nextPack - old.time <= 137);
  assert.equal(
    unique(old.pures, (p) => p.id),
    old.pures.length,
  );
  assert.ok(copy(old).pures.every((p) => Number.isFinite(strain(p).h)));

  const sealed = swarmPractice(map);
  const initial = sealed.pures.map((p) => p.kind);
  assert.equal(initial.length, drillSize);
  assert.equal(new Set(initial).size, drillSize);
  assert.equal(initial[0], 3);
  assert.equal(drillHint(sealed), "Seal north gate");
  toggleGate(sealed, 0);
  step(sealed, 39);
  assert.ok(
    sealed.pures.every(
      (p) => p.press && Math.abs(p.z + 30) < 0.24 && Math.abs(p.x - p.slot) < 0.29,
    ),
  );
  const queue = sealed.pures.toSorted((a, b) => a.x - b.x);
  for (const [j, p] of queue.entries())
    if (j) assert.ok(p.x - queue[j - 1].x > 2.82, "Shoulders overlap");
  step(sealed, swarmLimit);
  assert.equal(sealed.breaches, 0);
  assert.equal(sealed.wall, 100);
  assert.equal(sealed.civilians, 48);
  assert.equal(sealed.end, "Time ran out");
  assert.equal(drillStars(sealed), 0);

  const open = swarmPractice(map);
  command(open, "move", 0, 13);
  step(open, 30);
  assert.equal(open.breaches, drillSize);
  assert.ok(open.civilians < 48);
  assert.ok(Object.keys(open.broken).length > 0);
  assert.equal(open.wall, 100);
  assert.equal(open.drill.wave, 1);

  // Play only the commands the drill suggests, at human intervals.
  const win = swarmPractice(map);
  let firstCleared = 0,
    secondStarted = 0;
  const ids = new Set(win.pures.map((p) => p.id));
  let led = 0,
    hit = 0;
  for (let n = 0; n < swarmLimit * 30 + 1 && !win.end; n++) {
    tick(win, dt);
    if (win.squad.swat?.attacker > 0) hit++;
    if (win.drill.due && !firstCleared) firstCleared = win.time;
    if (win.drill.wave === 2 && !secondStarted) {
      secondStarted = win.time;
      led = win.pures[0].kind;
      assert.equal(
        unique(win.pures, (p) => p.kind),
        drillSize,
      );
      assert.ok(win.pures.every((p) => !ids.has(p.id)));
    }
    if (n % 15 !== 0 || win.end) continue;
    const q = win.squad,
      tip = drillHint(win);
    if (tip.startsWith("Seal")) toggleGate(win, 0);
    if (tip.startsWith("Hunt")) {
      const distance = (p) => Math.hypot(p.x - q.x, p.z - q.z);
      const target = win.pures.toSorted((a, b) => distance(a) - distance(b))[0];
      command(win, "focus", target.id);
    }
    if (tip.startsWith("Dodge")) evade(win);
    if (tip.startsWith("Regroup")) command(win, "guard");
    if (tip.startsWith("ODM")) rush(win);
  }
  assert.ok(
    firstCleared > 0 && secondStarted - firstCleared > 6.99 && secondStarted - firstCleared < 7.09,
  );
  assert.notEqual(led, initial[0]);
  assert.ok(hit > 0 && win.drill.dodges > 0);
  assert.equal(win.end, "Drill cleared");
  assert.equal(drillHint(win), win.end);
  assert.equal(win.kills, drillSize * drillPacks);
  assert.equal(win.breaches, 0);
  assert.equal(drillStars(win), 3);
  assert.equal(drillStars({ ...win, breaches: 1 }), 2);
  assert.equal(drillStars({ ...win, time: 71 }), 2);
  assert.equal(drillStars({ ...win, time: 71, breaches: 1 }), 1);
  console.log(
    name,
    "Two swarms",
    win.kills,
    "down in",
    win.time.toFixed(1),
    "seconds.",
    win.drill.dodges,
    "dodges.",
    win.squad.lost,
    "scouts lost.",
  );
}
console.log(
  "Mixed reinforcements, old saves, closed and open gates, attacks on scouts, two-wave scoring and timeout passed.",
);
