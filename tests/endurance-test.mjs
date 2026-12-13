import assert from "node:assert/strict";
import { fresh, tick, command, act, nextHit, evade, rush, tactic } from "../src/sim.mjs";
import { direct, stockVillage } from "../src/village.mjs";
import { maps, territory } from "../src/frontier.mjs";
import { formFor, options, promote, allowTactic } from "../src/campaign.mjs";
import { riderOrder } from "../src/expedition.mjs";

// Run ordinary orders from a new campaign. No fixtures, timer overrides, stockpile
// edits or direct changes to any actor. The only input to the scenario is the seed.
function play(map, tour) {
  let seed = 245 * map + tour * 391 + 1234;
  Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  let game = fresh(map, tour);
  for (const [ids, key] of [
    [[1, 2], "-3,-1"],
    [[3, 4], "-2,1"],
    [[5], "2,-2"],
  ]) {
    assert.equal(direct(game, ids, key), undefined);
  }
  assert.equal(act(game, "Academy", "0,-1"), undefined);
  const records = [];
  let reloads = 0,
    nav = 0;
  for (let n = 0; n < 17500 && !game.end; n++) {
    const s = game,
      q = s.squad,
      i = formFor(s);
    if (n % 50 === 0) {
      const choices = options(s);
      if (choices) assert.equal(promote(s, choices[1]), undefined);
      if (s.wall <= 79) act(s, "Repair");
      for (const key in s.broken) act(s, "Restore", key);
      if (s.scouts < 8 && !s.tasks.some((t) => t.type === "Recruit")) act(s, "Recruit");
      const w = s.people.find((w) => w.id === 6);
      if (s.plots["0,-1"] && w?.state === "idle") direct(s, [w.id], "0,-1");
      for (const key of ["-8,-7", "8,-7", "-1,-8"]) {
        if (!s.plots[key]) act(s, "Outpost", key);
      }
      if (s.era < 2) act(s, "Advance");
      if (s.tier < 3) act(s, "Research");
      for (const plan of ["Masonry", "Handcarts", "Logistics", "Irrigation"]) {
        if (!s.projects[plan]) act(s, plan);
      }
      if (!s.plots["-1,2"]) act(s, "Stable", "-1,2");
      if (!s.rider) act(s, "Rider");
      if (!s.plots["-2,-1"]) act(s, "Mill", "-2,-1");
      if (s.rider?.mode === "hold") riderOrder(s, "escort");
      if (s.peace) {
        if ((q.gas < 40 || q.wounds > 23) && q.mode !== "guard") command(s, "guard");
        else if (s.pures.length && q.gas >= 81 && q.mode !== "focus") {
          const nearest = s.pures.toSorted(
            (a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z),
          )[0];
          if (!command(s, "focus", nearest.id)) nav++;
        } else if (!s.pures.length && q.mode !== "guard") command(s, "guard");
      }
    }
    if (n % 5 === 0) {
      if (!s.peace && q.mode !== "boss") command(s, "boss");
      if (!s.peace && !allowTactic(s, nextHit(s))) tactic(s);
      if (q.target === -1 && q.counter <= 1.15 && !q.dodgeCD) evade(s);
      if (q.target && !s.cooldown) rush(s);
    }
    if (!s.peace) {
      records[s.wave] ??= { i, secs: 0, hits: 0, actions: 0 };
      const r = records[s.wave];
      r.secs++;
      r.hits = s.strikes;
      if (s.tactic.exposed > 0) r.actions++;
    }
    tick(s, 0.1);
    if (n % 897 === 0) {
      game = stockVillage(JSON.parse(JSON.stringify(s)));
      reloads++;
    }
  }
  console.log(
    maps[map].name,
    "tour",
    tour + 1,
    game.end,
    "time",
    Math.round(game.time),
    "defeats",
    game.kills,
    "lost",
    game.squad.lost,
    "orders",
    nav,
    "reloads",
    reloads,
    "sieges",
    records
      .map((r) => [r.i, Math.ceil(r.secs / 10), r.hits, r.actions > 0 ? "Q" : "–"].join("/"))
      .join(" "),
  );
  assert.equal(game.end, "Victory");
  assert.equal(territory(game), 3);
  assert.equal(game.era, 2);
  assert.equal(game.tier, 3);
  assert.ok(game.rider);
  assert.ok(
    game.delivered.wood > 0 &&
      game.delivered.gold > 0 &&
      game.delivered.food > 0 &&
      game.delivered.science > 0,
  );
  assert.deepEqual(
    records.map((r) => r.i),
    game.sequence,
  );
  assert.ok(game.perks.length === 3);
  // Upgrades should pay off without skipping every signature attack.
  assert.ok(records.filter((r) => r.hits > 0).length >= 5);
  assert.ok(records.filter((r) => r.actions > 0).length >= 6);
  if (!map && !tour)
    assert.ok(records.at(-1).hits >= 4, "War Hammer needs time for all four constructs");
}
const original = Math.random;
try {
  for (let map = 0; map < 3; map++) play(map, 0);
  play(0, 1);
} finally {
  Math.random = original;
}
