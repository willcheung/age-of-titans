import * as T from "three";
const V = T.Vector3,
  M = T.MathUtils;
const framing = [
  // Distance in heights, azimuth, inclination, vertical shift below the eyes.
  [0.668, -0.496, -0.057, 0.069],
  [0.798, -0.687, 0.018, 0.071],
  [0.801, -0.519, -0.051, 0.082],
  [0.877, -0.604, 0.049, 0.073],
  [2.087, -0.801, 0.136, 0.061],
  [2.683, -0.737, 0.147, -0.064],
  [0.914, -0.546, 0.062, 0.074],
  [0.86, -0.622, 0.05, 0.084],
];
const opposite = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Dolly relative to the lead shoulder. Follow the center of mass directly
// during fast travel and cushion the smaller recoil / head movements in
// local space. This also works on a paused frame or the first frame of a save.
export class CloseUp {
  constructor(id, before) {
    this.id = id;
    this.before = before;
    this.orbit = 0;
    this.tilt = 0;
    this.zoom = 1;
    this.offset = new V();
    this.clock = -1;
  }
  view(actor, i, h, time) {
    const [r, a, p, y] = framing[i] ?? [1.23, -0.77, 0.042, 0.099];
    const ref = actor.root.position;
    const yaw = actor.root.rotation.y;
    const head = actor.head.getWorldPosition(new V());
    const neck = actor.nape();
    const q = head
      .clone()
      .lerp(neck, i === 4 ? 0.31 : i === 5 ? 0.407 : 0.155)
      .sub(ref);
    // A short creature's center is below its nape while it runs on all fours.
    q.y -= y * h;
    const initial = this.actor !== actor || time < this.clock;
    const dt = time - this.clock;
    if (initial || dt > 0.25) {
      this.offset.copy(q);
      this.yaw = yaw;
    } else if (dt > 0) {
      this.offset.lerp(q, 1 - Math.exp(-dt * (i === 4 ? 10.5 : 6.7)));
      this.yaw += M.clamp(opposite(this.yaw, yaw) * (1 - Math.exp(-dt * 4.7)), -dt * 2.13, dt * 2.13);
    }
    this.actor = actor;
    this.clock = time;
    const center = ref.clone().add(this.offset);
    const dist = Math.max(6.713, r * h) * this.zoom;
    const tilt = M.clamp(
      this.tilt + p,
      Math.max(-0.48, Math.asin(M.clamp((0.798 - center.y) / dist, -1, 1))),
      1.377,
    );
    return { center, dist, angle: this.yaw + a + this.orbit, tilt };
  }
}

// Hide a wall only if it crosses the line between the eye and the focus.
// The gate belongs to its wall, including open leaves. This avoids cutting
// away a distant backdrop across the city when filming small Titans.
export function cutsWall(i, eye, focus) {
  const x = [0, -1, 0, 1][i],
    z = [-1, 0, 1, 0][i];
  const a = x * focus.x + z * focus.z;
  const b = x * eye.x + z * eye.z;
  if (Math.min(a, b) > 28.86 || Math.max(a, b) < 22.803) return false;
  const t = M.clamp((27 - a) / (b - a || 1e-8), 0, 1);
  const lateral = Math.abs(M.lerp(focus.x, eye.x, t) * z - M.lerp(focus.z, eye.z, t) * x);
  const top = lateral < 9.7 ? 17.435 : 12.365;
  return lateral < 31.4 && M.lerp(focus.y, eye.y, t) < top;
}
