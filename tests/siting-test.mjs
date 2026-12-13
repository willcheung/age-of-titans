import assert from "node:assert/strict";
import { fresh, act, tick, rates } from "../src/sim.mjs";
import { forecast, gain, favored } from "../src/siting.mjs";
import { blocked } from "../src/frontier.mjs";

for (const map of [0, 1, 2]) {
  const s = fresh(map);
  assert.equal(forecast(s, "-1,1", "Farm"), "+12 Food / day");
  assert.equal(forecast(s, "1,0", "Farm"), "+4 Food / day");
  assert.ok(favored(s, "-1,1", "Farm"));
  assert.ok(!favored(s, "1,0", "Farm"));
  assert.deepEqual(gain(s, "2,0", "Homes"), { cap: 2, gold: map === 2 ? 12 : 6 });
  assert.ok(favored(s, "2,0", "Homes"));
  assert.deepEqual(gain(s, "-2,-1", "Mill"), { wood: map === 1 ? 15 : 10 });
  assert.ok(!favored(s, "-2,-1", "Tower"));
  assert.equal(forecast(s, "-2,-1", "Tower"), "Pure Titans 20 m · Siege 40 m");
  s.projects.Irrigation = true;
  for (const [k, t] of [
    ["-2,-1", "Mill"],
    ["2,0", "Homes"],
    ["-1,1", "Farm"],
    ["-1,0", "Academy"],
  ]) {
    const trial = structuredClone(s);
    const before = rates(trial),
      expected = gain(trial, k, t);
    assert.deepEqual(s, trial);
    assert.equal(blocked(trial, k, t), "");
    assert.equal(act(trial, t, k), undefined);
    for (let i = 0; i < 600; i++) tick(trial, 1 / 30);
    assert.equal(trial.plots[k], t);
    for (const [resource, total] of Object.entries(rates(trial)))
      assert.equal(total - before[resource], expected[resource] || 0);
  }
  s.plots["0,-7"] = "Farm";
  assert.equal(
    forecast(s, "1,-7", "Outpost"),
    "North · New beacon · 21 m · +" + (map === 2 ? 20 : 10) + " Gold +6 Food / day",
  );
  s.plots["2,-6"] = "Outpost";
  assert.equal(
    forecast(s, "1,-7", "Outpost"),
    "North · Held · 21 m · +" + (map === 2 ? 20 : 10) + " Gold / day",
  );
  s.gates[2] = true;
  assert.equal(gain(s, "1,-7", "Outpost").gold, map === 2 ? 36 : 18);
  s.broken["2,-6"] = true;
  assert.ok(favored(s, "1,-7", "Outpost"));
  assert.equal(gain(s, "1,-7", "Outpost").food, 6);
}
console.log(
  "Plot forecasts predict real completions, adjacency, map bonuses, gates and non-stacking outpost influence.",
);
