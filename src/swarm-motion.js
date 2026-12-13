import { MathUtils as M } from "three";
import { nativeHeight } from "./swarm.mjs";
const { sin, cos, PI, atan2, hypot, acos, min, max } = Math;
// Pitch, lean, roll of head, eye elevation, recoil of the rib cage, lateral shift.
// The distance clock controls both feet. A separate breathing clock keeps the pack asynchronous.
const character = [
  [0.241, 0.158, 0.166, 0.014, 0.167, 0.164],
  [0.064, 0.182, 0.265, -0.064, 0.131, 0.153],
  [0.372, 0.059, -0.04, 0.049, 0.181, 0.074],
  [-0.062, 0.127, 0.115, -0.439, 0.117, 0.158],
  [0.093, 0.047, 0.029, 0.008, 0.083, 0.147],
  [0.158, 0.144, -0.045, -0.059, 0.173, 0.124],
  [0.347, 0.127, -0.18, -0.083, 0.294, 0.137],
  [0.192, 0.231, 0.152, -0.316, 0.227, 0.113],
  [0.158, 0.111, -0.131, 0.11, 0.159, 0.118],
];
// Swing angles are in shoulder space. Most of the index shapes come from the elbow
// opening and the wrist trailing, rather than rigidly moving an entire arm.
function gesture(i, d, a, b, fore) {
  const counter = -d * fore,
    beat = d * sin(a),
    left = d < 0;
  switch (i) {
    case 0:
      return [
        -0.31 + counter * 0.45,
        d * (0.572 + 0.264 * beat),
        -0.23 - 0.364 * (1 - counter),
        0.35,
        -d * 0.17,
      ];
    case 1:
      return [
        -0.193 + counter * 0.316,
        d * (1.17 + 0.275 * beat),
        -0.188 + 0.276 * counter,
        0.373,
        -d * 0.417,
      ];
    case 2:
      return [
        0.119 + counter * 1.093,
        d * (0.273 + 0.111 * counter),
        -1.13 + 0.36 * counter,
        0.1,
        d * 0.09,
      ];
    case 3:
      return [
        -0.184 + counter * 0.292,
        d * (0.821 + 0.196 * beat),
        -0.348 - 0.158 * cos(b),
        0.163,
        d * (0.511 + 0.21 * beat),
      ];
    case 4:
      return [0.015 + counter * 0.302, d * (0.219 + 0.031 * sin(b)), -0.151, 0.047, -0.06 * d];
    case 5:
      return [
        left ? -0.316 + counter * 0.681 : -1.221 + counter * 0.489,
        d * (0.64 + 0.217 * beat),
        left ? -0.391 : -1.016,
        0.047,
        d * (left ? -0.304 : 0.412),
      ];
    case 6:
      return [
        0.679 + counter * 0.933,
        d * (0.626 + 0.313 * beat),
        -0.505 + 0.389 * counter,
        0.636,
        d * (-0.747 + 0.281 * counter),
      ];
    case 7:
      return [
        -0.773 + counter * 0.722,
        d * (1.257 + 0.553 * sin(b * 2.211 + d)),
        -0.392 - 0.417 * cos(b * 2.441 + d),
        -0.434,
        d * (0.278 + 0.267 * cos(b * 2.85 + d)),
      ];
    default:
      return [
        -0.399 + counter * 0.414,
        d * (0.423 + 0.224 * sin(b + d)),
        -0.541 - 0.326 * sin(b - d),
        0.236,
        d * 0.162,
      ];
  }
}
export function gaitPose(rig, p, t, state) {
  const { hips, trunk, head, limbs, t: type } = rig;
  const { kind: i, leg, stride, lift } = type;
  const { climb, crouch, slope, impact, glide, grab, tuck, pace } = state;
  const [pitch, sway, tilt, up, twist, shift] = character[i];
  const breath = t * (1.374 + 0.139 * (i % 4)) + p.id * 2.593;
  const w = pace;
  const phase = ((p.walk || 0) * nativeHeight(type)) / (p.h * stride) + ((p.id * 0.38197) % 1);
  const a = phase * PI * 2,
    load = cos(2 * a);
  const left = sin(a),
    fore = cos(a);
  const bounce = i === 3 || i === 5 ? 0.129 : i === 2 || i === 6 ? 0.103 : 0.059;
  const attack = p.dueling ? 0 : max(0, 1 - Math.abs(p.attack - 0.183) * 2);
  const reach = p.press ? 0.72 + 0.266 * sin(t * 2.41 + p.id) : 0;
  const acting = max(attack, grab, reach, glide, climb);
  const pulse = sin(breath * 1.73);
  const lean = pitch + 0.037 * pulse + 0.071 * load * w + attack * 0.27 + 0.25 * reach;
  hips.position.y =
    leg * (3.088 - 0.126 - w * (0.042 + bounce * load)) + 0.215 - climb * 0.539 - crouch * 0.867;
  hips.position.x = shift * left * w * (1 - 0.62 * glide);
  trunk.rotation.set(
    lean + 0.651 * climb + 0.653 * crouch + 0.24 * glide,
    twist * (w * fore + 0.192 * cos(breath)) + 0.259 * attack,
    -sway * left * w + 0.036 * sin(breath) + 0.047 * reach,
  );
  trunk.scale.set(1 + 0.008 * pulse, 0.999 + 0.007 * sin(breath), 1 + 0.021 * sin(breath));
  head.rotation.y = -trunk.rotation.y * 0.812 + (0.061 + 0.035 * (i % 3)) * sin(breath * 0.797);
  head.rotation.z = tilt * (1 - 0.73 * acting) + 0.077 * cos(breath) - trunk.rotation.z * 0.44;
  head.rotation.x =
    -trunk.rotation.x * 0.839 +
    up * (1 - 0.742 * acting) +
    0.061 * sin(breath * 1.86) +
    grab * 0.42 +
    0.047 * w * cos(2 * a - 0.42);
  if (p.inspect) {
    head.rotation.set(
      -trunk.rotation.x + 0.028 * sin(breath),
      -trunk.rotation.y + 0.04 * cos(breath),
      -trunk.rotation.z + 0.048 * sin(breath),
    );
  }
  rig.express(
    0.31 + 0.256 * sin(breath * 2.12) + 0.21 * load * w + 0.49 * attack,
    0.37 + 0.431 * cos(breath * 1.56),
    0.562 * w * sin(a - 0.81) + 0.28 * pulse,
    0.85 * w + 0.142 * cos(breath) + 0.34 * attack,
  );
  for (const { d, a: arm, l, k, elbow, ankle, hand } of limbs) {
    // Flat support translates backwards at precisely the forward speed of the root.
    // The swing arc has the same velocity at toe-off and contact, with a smooth knee lift.
    const cycle = (phase + (d > 0 ? 0.5 : 0)) % 1,
      u = max(0, cycle * 2 - 1);
    const carry = u - sin(2 * PI * u) / (2 * PI);
    const moving = w * stride * (0.25 - cycle + carry);
    const liftNow = sin(PI * u) ** 2 * w;
    const delta = liftNow * lift * leg;
    const side = d * (i === 3 ? 0.085 : i === 6 ? 0.212 : 0.051) * liftNow;
    const lateral = side - hips.position.x;
    const floor = hips.position.y - 0.218 - delta - 0.24 * climb * liftNow - sin(slope) * moving;
    const offset = moving * cos(slope) - 0.159 * delta;
    const shin = 1.538 * leg,
      thigh = 1.55 * leg;
    const length = hypot(floor, lateral);
    const bend = acos(
      M.clamp(
        (offset * offset + length * length - thigh * thigh - shin * shin) / (2 * thigh * shin),
        -1,
        1,
      ),
    );
    const knee = atan2(shin * sin(bend), thigh + shin * cos(bend));
    const roll = atan2(lateral, floor);
    l.rotation.set(-atan2(offset, length) - knee - glide * (0.501 + d * 0.628), 0, roll, "ZXY");
    k.rotation.x = bend + glide * (1.003 - d * 0.218);
    ankle.rotation.set(
      -l.rotation.x - k.rotation.x + liftNow * (0.197 + 0.274 * (1 - u)) - 0.91 * slope + 0.568 * glide,
      0.055 * d,
      -roll,
      "XZY",
    );
    const [x, z, c, wx, wz] = gesture(i, d, a, breath, fore * w);
    const relaxed = 0.37 + 0.63 * w,
      blend = max(acting, 0.52 * crouch);
    const reachX =
      -0.34 - 0.426 * fore * d * w - 1.42 * attack - reach * (1.14 + 0.328 * d * sin(t * 2.5));
    arm.rotation.set(
      M.lerp(x * relaxed + 0.056 * sin(breath + d), reachX, blend),
      d * (i === 3 ? 0.123 : i === 2 ? 0.275 : 0.035) * w * (1 - blend),
      M.lerp(d * 0.182 + (z - d * 0.182) * relaxed, d * (0.187 + 0.186 * attack), blend),
      "ZXY",
    );
    elbow.rotation.set(
      M.lerp(c, -0.14 - 0.236 * reach - 0.131 * Math.abs(left * w), blend),
      0,
      i === 3 ? d * (1.611 + 0.183 * cos(a * 1.23 + d)) * w * (1 - blend) : 0,
      "ZXY",
    );
    hand.rotation.set(
      wx * relaxed - 0.116 * left * w,
      d * (i === 3 ? 0.33 : 0.212),
      wz * relaxed * (1 - 0.76 * blend),
    );
    arm.rotation.x += climb * (-0.98 + left * d * 0.515) - glide * (0.43 + d * 0.57) - crouch * 0.683;
    elbow.rotation.x -= climb * (0.234 + 0.131 * left * d);
    arm.rotation.z += d * (0.98 * glide + 0.377 * impact);
    // Tuck both hands ahead of the chest while negotiating the arch.
    if (tuck) {
      arm.rotation.z = M.lerp(arm.rotation.z, 0.031 * d, tuck);
      arm.rotation.x = M.lerp(arm.rotation.x, -0.361 - fore * d * w * 0.447, tuck);
      elbow.rotation.z *= 1 - tuck;
      elbow.rotation.x = M.lerp(elbow.rotation.x, -0.807, tuck);
      hand.rotation.z *= 1 - tuck;
    }
    if (d < 0 && grab) {
      arm.rotation.x = M.lerp(arm.rotation.x, -1.66, grab);
      elbow.rotation.x = M.lerp(elbow.rotation.x, -1.95, grab);
      arm.rotation.z = -0.08 + grab * 0.22;
      arm.rotation.y = grab * 0.48;
    }
  }
}
