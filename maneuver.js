import { MathUtils as M, Vector3 as V } from "three";
import { code } from "./squads.mjs";

// The command takes effect on input. Its visual contact and follow-through
// use the simulation clock, so a replay, a pause and a restored save agree.
export { counterTiming } from "./strikes.mjs";
export function flightPlan(s, q, enemy, form, index, timing, size = 0.84) {
  if (
    !timing ||
    q.target !== -1 ||
    index > 1 ||
    timing.since > 1.246 ||
    timing.age < 0 ||
    code(s, q) !== (s.tactic.actor || "A")
  )
    return;
  const { root, body, head, arms } = enemy;
  const side = index ? 1 : -1;
  const world = (o, x, y, z) => o.localToWorld(new V(x, y, z));
  // Each point lives in a moving bone's local space. A counter still works
  // on an accelerating charge or halfway through an airborne vault.
  let focus,
    section = side,
    rise = 0.88;
  switch (form) {
    case 0: // Peel away from the rising steam along the two shoulder lines.
      focus = world(body, side * 1.74, 3.739, -0.757);
      rise = 3.93;
      break;
    case 1: // A decoy crosses each side of the guard.
      focus = world(body, side * 2.63, 3.665, 0.31);
      break;
    case 2: // The upper collar is exposed when she leans back to call.
      focus = world(head, side * 0.521, -0.204, -0.39);
      break;
    case 3:
      focus = world(arms[index], side * 0.658, 0.43, -0.352);
      break;
    case 4:
      focus = world(head, side * 0.61, -0.1, -0.046);
      rise = 0.647;
      break;
    case 5:
      // Middle strap directly above the buckle on each side board.
      focus = world(body, side * 1.595, 1.926, -2.213);
      rise = 0.384;
      break;
    case 6:
      focus = world(arms[s.tactic.spent % 2], side * 0.297, -0.661, -0.184);
      section = s.tactic.spent % 2 ? 1 : -1;
      rise = 1.803;
      break;
    case 7:
      focus = enemy.tetherPoint(index ? 0.685 : 0.462);
      rise = 0.753;
      section = 1;
      break;
  }
  const yaw = root.rotation.y;
  const right = new V(Math.cos(yaw), 0, -Math.sin(yaw));
  const back = new V(-Math.sin(yaw), 0, -Math.cos(yaw));
  const peak = timing.dive + index * 0.081,
    after = 0.79 + index * 0.087;
  const offset = timing.age - peak;
  const separation = form === 7 ? 0.313 : form === 6 ? 0.798 : 0.617;
  // The lead shoulder passes within one arm and blade of its assigned
  // point. Keep high approaches to the steam vent and the thrower's arm,
  // but bring the scout down to the contact on the actual cutting frame.
  const near = right
    .clone()
    .multiplyScalar(side * separation)
    .addScaledVector(back, side * 0.412);
  near.y += Math.min(0.936, rise);
  if (form === 7) near.z -= 0.362;
  near.setLength(1.229 * size);
  const pass = (position, shift) => {
    const elapsed = offset + shift;
    const u = M.clamp(elapsed / (elapsed < 0 ? peak : after), -1, 1);
    const weight = 1 - M.smootherstep(Math.abs(u), 0, 1);
    if (!weight) return position;
    const p = focus.clone().add(near);
    p.addScaledVector(right, section * (form === 7 ? 1.123 : 2.38) * u * u);
    p.addScaledVector(back, -2.778 * u);
    p.y += u * side * 1.09 + u * u * (2.326 + rise);
    if (form === 7) {
      p.x += u * 3.358;
    }
    return position.lerp(p, weight);
  };
  return { focus, pass, offset };
}
