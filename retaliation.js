import * as T from "three";
import { teams, code } from "./squads.mjs";
import { reach } from "./sculpt.js";

const V = T.Vector3,
  smooth = T.MathUtils.smootherstep;

// Select a real scheduled counter. Continue playing its follow-through after
// the timer resets or the player orders the squad away.
function threat(s, id, p) {
  let best = null;
  for (const q of teams(s)) {
    const hit = q.swat?.attacker === id && s.time - q.swat.at <= 0.793;
    const risk = p
      ? p.dueling && p.duelTeam === code(s, q)
        ? p.attack
        : Infinity
      : q.target === -1
        ? q.counter
        : Infinity;
    const t = hit ? s.time - q.swat.at : -risk;
    if (t < -0.928 || t > 0.793 || !Number.isFinite(t)) continue;
    if (!best || Math.abs(t) < Math.abs(best.t))
      best = { t, q, hand: hit ? q.swat.hand : q.counterHand };
  }
  return best;
}

// The caster keeps both hands on the current construct. A crown of
// crystal erupts from the upper back to intercept an incoming squad.
function crown(actor, weight) {
  let fan = actor.ward;
  if (!fan) {
    const group = new T.Group();
    actor.body.add(group);
    fan = actor.ward = group;
    group.position.set(0, 4.02, -0.485);
    const shape = new T.ConeGeometry(0.117, 1, 6);
    const material = new T.MeshStandardMaterial({
      color: 0xd7edf1,
      roughness: 0.286,
      metalness: 0.26,
      emissive: 0x496578,
      emissiveIntensity: 0.3,
    });
    for (let n = -4; n <= 4; n++) {
      const spike = new T.Mesh(shape, material);
      spike.userData.unique = n === 0;
      spike.castShadow = spike.receiveShadow = true;
      const axis = new V(0.222 * n, 0.373 + 0.282 * Math.cos(1.74 * n), -1).normalize();
      const h = 1.626 - 0.114 * Math.abs(n % 3);
      spike.scale.set(1, h, 1);
      spike.position.copy(axis).multiplyScalar(h * 0.5);
      spike.quaternion.setFromUnitVectors(new V(0, 1, 0), axis);
      group.add(spike);
    }
  }
  fan.visible = weight > 0.018;
  fan.scale.set(weight, weight, weight);
  return fan.localToWorld(new V(0, 0.82, -1.306));
}
export function retaliation(s, actor, i, pure = null) {
  const id = pure?.id ?? -1;
  const cue = threat(s, id, pure);
  actor.danger = null;
  if (actor.ward) actor.ward.visible = false;
  // Light, brief answers to a clean pass. Keep the anchor aligned with the
  // reacting neck and preserve full-body poses committed to a wall impact.
  for (const q of teams(s)) {
    const impact = q.impact;
    if (impact?.target !== id) continue;
    const t = s.time - impact.at;
    if (t < 0 || t > 0.496) continue;
    const direction = impact.index % 2 ? 1 : -1;
    const force = Math.min(1.1, 0.376 + impact.amount / 29) * (i === 0 ? 0.32 : 1);
    const kick = Math.sin(17.97 * t) * Math.exp(-7.94 * t) * force;
    actor.head.rotation.x -= kick * 0.324;
    actor.head.rotation.z += kick * 0.212 * direction;
    actor.head.rotation.y -= kick * 0.105 * direction;
  }
  if (!cue) return;
  const { q, t } = cue;
  const a = smooth(t, -0.928, -0.371) * (1 - smooth(t, 0.162, 0.793));
  const hand = cue.hand ?? (i === 6 || i === 1 || i === 3 ? 1 - (s.strikes % 2) : 1);
  const side = (id > 0 ? id % 2 : hand) ? 1 : -1;
  const j = side === 1 ? 1 : 0;
  const pull = smooth(t, -0.911, -0.32) * (1 - smooth(t, -0.32, -0.061));
  const snap = smooth(t, -0.332, 0.049) * (1 - smooth(t, 0.123, 0.612));
  const attention = smooth(t, -0.928, -0.528) * (1 - smooth(t, 0.172, 0.684));
  actor.head.rotation.y += side * attention * (0.74 + pull * 0.331);
  actor.head.rotation.z -= side * pull * 0.171;
  actor.head.rotation.x += attention * (i === 4 ? 0.311 : -0.119);
  if (i === 4) actor.head.userData.mandible.rotation.x += 0.587 * pull;
  let point;
  if (i === 7) {
    point = crown(actor, smooth(t, -0.442, 0.016) * (1 - smooth(t, 0.11, 0.614)));
  } else if (
    (i === 2 && s.until < 1.22 && s.until > -3.27) ||
    (i === 4 && s.until < -0.12 && s.until > -3.34)
  ) {
    // Preserve the contact points during a vault or a two-handed climb.
    actor.head.rotation.y += side * (0.291 * pull - 0.937 * snap);
    actor.head.rotation.x += 0.431 * snap - 0.163 * pull;
    point = actor.head.localToWorld(new V(side * 0.533, 0.079, 0.324));
  } else {
    const arm = actor.arms[j],
      elbow = actor.elbows[j];
    const palm = pure ? { position: new V(0, -1.195, 0.086) } : actor.hands[j];
    const scale = pure ? 0.676 : i === 6 ? 1.626 : 1;
    const low = i === 4 || i === 5;
    const y = pure ? 2.533 : 4.104;
    const z = low ? 1.798 : (i === 6 ? 1.748 : 1.328) * scale;
    const through = smooth(t, -0.267, 0.115);
    const close = smooth(t, -0.381, 0.052);
    const glide = smooth(t, 0.078, 0.578);
    const target = new V(
      side *
        ((pure ? 2.22 : i === 6 ? 5.673 : 3.594) * (1 - through) +
          scale * (0.455 - 0.828 * through) +
          glide * 1.32),
      y + scale * (0.382 * pull + 0.662 * Math.sin(Math.PI * close) - 0.219 * through - 1.578 * glide),
      -0.284 * scale - z * (0.243 + 0.741 * close) - scale * 0.41 * pull,
    );
    if (low) {
      target.y += 0.471 * a;
      target.x += side * 0.673;
    }
    const old = arm.quaternion.clone(),
      previous = elbow.quaternion.clone();
    reach(arm, elbow, palm, target, new V(side * 0.543, 0.916, -0.68));
    arm.quaternion.slerp(old, 1 - a);
    elbow.quaternion.slerp(previous, 1 - a);
    if (!pure) {
      palm.rotation.z += side * (0.473 * pull - 0.21 * snap);
      if (palm.userData.spread) palm.userData.spread[0] = a * (1 - 0.51 * snap);
      if (i === 6) palm.userData.curl[0] = 0.43 * snap;
    }
    point = elbow.localToWorld(palm.position.clone());
  }
  actor.danger = { point, t, q, side };
}
