// Test utilities for rig-check.cjs. These checks sample meshes and world
// transforms; the game bundle never imports this file.
import * as T from "three";
import { flightPlan } from "./maneuver.js";
import { sweepPath, faceFlight } from "./sortie.js";
import { retaliation } from "./retaliation.js";
import { giants } from "./frontier.mjs";
import { pureTitan } from "./actors.js";
import { remove } from "./world.js";
const V = T.Vector3;

export function surgicalPasses(a, i, soldier) {
  const samples = [];
  for (const team of ["A", "B"])
    for (let n = 0; n <= 1; n++)
      for (let tier = 0; tier < 4; tier++) {
        const size = 0.84 + tier * 0.052;
        const q = { target: -1, evade: 0, recoil: 0, air: 1 };
        const s = {
          squad: team === "A" ? q : {},
          wing: team === "B" ? q : null,
          tactic: { spent: tier % 2, actor: team },
        };
        const phase = 0.14 + 1.243 * tier;
        const offset = 0.592 + 0.081 * n;
        const side = team === "A" ? (n ? 1 : -1) : n ? -1 : 1;
        const clock = { phase, w: 3.2, since: 0.29, next: 1.09 };
        const timing = { since: offset - 0.592, dive: 0.592, age: offset };
        const { root } = a;
        root.position.set(-17, 0, 45);
        root.rotation.y = 0.271 + tier * 0.849;
        if (i === 7)
          a.cast({ t: 3, index: 0, phase: 0, previous: 0, wind: 0.823, elapsed: 0, casting: true });
        a.animate(5.1 + tier, 0, 1, 34, i === 4 ? 0.011 : 0, 0.26, -1.217);
        if (i === 6) a.pitch(1.37, tier % 2);
        const plan = flightPlan(s, q, a, i, n, timing, size);
        const { pass, action } = sweepPath(a, a.nape(), giants[i].height, n, side, clock, q, size, plan);
        const { g, limbs } = soldier;
        g.position.copy(pass(phase));
        g.scale.setScalar(size);
        faceFlight(g, q, true, pass(phase + 0.082), phase, side, 0, 1);
        soldier.flutter(4, true, phase, 0, 1, action);
        const wrist = limbs.find((l) => l.d === action.side).wrist;
        const start = wrist.localToWorld(new V(0, -0.129, 0.087));
        const end = wrist.localToWorld(new V(0, -0.958, 0.087));
        const point = new T.Line3(start, end).closestPointToPoint(action.point, true, new V());
        samples.push([
          point.distanceTo(action.point),
          g.position.distanceTo(action.point),
          team,
          n,
          tier,
          i,
        ]);
        root.position.set(0, 0, 0);
        root.rotation.y = 0;
      }
  return samples;
}

export function swipes(actor, i) {
  const pure =
    i < 0 ? { h: 6, x: 0, z: 0, walk: 0.128, id: 1, dir: 0.316, dueling: true, duelTeam: "A" } : null;
  const a = pure ? pureTitan(pure) : actor;
  const q = { target: pure ? 1 : -1, counterHand: 1 };
  const s = { until: -5.5, strikes: 2, squad: q };
  const at = 32;
  const animate = (dt) => {
    s.time = at + dt;
    if (pure) {
      pure.attack = -dt;
      a.animate(s.time, pure);
    } else a.animate(s.time, 0, 0, 34, i === 4 ? 1 : 0, 0, s.until);
    q.counter = dt < 0 ? -dt : 4 - dt;
    q.swat = dt < 0 ? null : { attacker: q.target, at, hand: 1 };
    retaliation(s, a, i, pure);
    return a.danger;
  };
  const before = animate(-0.945);
  const posed = a.arms[1].quaternion.clone();
  let greatest = 0,
    minGap = Infinity,
    skipped = 0,
    reach = 0,
    n = 0;
  let last;
  for (let k = -54; k <= 47; k++) {
    const hit = animate(k / 60);
    if (!hit || hit.q !== q || hit.side !== 1) {
      skipped++;
      continue;
    }
    n++;
    if (last) greatest = Math.max(greatest, last.distanceTo(hit.point));
    last = hit.point;
    if (k === 0) {
      reach = hit.point.distanceTo(a.nape());
      const tip =
        i === 7
          ? a.ward.localToWorld(new V(0, 0.82, -1.306))
          : pure
            ? a.elbows[1].localToWorld(new V(0, -1.195, 0.086))
            : a.hands[1].getWorldPosition(new V());
      minGap = hit.point.distanceTo(tip);
    }
  }
  const after = animate(0.814);
  const result = {
    n,
    greatest,
    minGap,
    skipped,
    reach,
    before: !!before,
    after: !!after,
    recovered: pure ? 0 : posed.angleTo(a.arms[1].quaternion),
  };
  if (pure) remove(a.root);
  return result;
}
