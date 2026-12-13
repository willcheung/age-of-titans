import * as T from "three";
import { scene, group, box, rounded as orb, batch, horseHead, V } from "./world.js";
import { head, insignia } from "./uniform.js";

export function mountedScout() {
  const root = group(scene),
    trunk = group(root, 0, 1.153, 0),
    body = group(trunk);
  const coat = 0x924528,
    dark = 0x3c261f,
    hair = 0x2b1b16,
    metal = 0xc99856,
    saddle = 0x653823;
  const cream = 0xe5ceab;
  function link(parent, c, a, b, w, d = w) {
    const v = new V(...a),
      end = new V(...b),
      center = v.clone().lerp(end, 0.5);
    const o = orb(parent, c, center.x, center.y, center.z, w, 0.5 * v.distanceTo(end) + w * 0.54, d);
    o.quaternion.setFromUnitVectors(new V(0, 1, 0), end.sub(v).normalize());
    return o;
  }
  orb(body, coat, 0, 0.01, 0, 0.347, 0.367, 0.846);
  orb(body, 0x883a20, 0, 0.024, -0.57, 0.359, 0.376, 0.393);
  orb(body, coat, 0, 0.003, 0.526, 0.328, 0.365, 0.396);
  for (let d of [-1, 1]) {
    orb(body, 0xa65231, d * 0.18, 0.01, 0.497, 0.163, 0.31, 0.346);
    orb(body, 0x73361f, d * 0.131, -0.018, -0.602, 0.244, 0.316, 0.337);
    // Saddle blankets, straps and provisions.
    orb(body, 0x2f5345, d * 0.241, 0.18, -0.145, 0.15, 0.295, 0.429);
    orb(body, saddle, d * 0.265, 0.233, -0.375, 0.144, 0.207, 0.177);
    box(body, 0x54321e, d * 0.395, 0.257, -0.383, 0.04, 0.226, 0.056);
    box(body, metal, d * 0.413, 0.23, -0.383, 0.017, 0.066, 0.071);
    link(body, dark, [d * 0.352, 0.126, 0.138], [d * 0.244, -0.328, 0.138], 0.035, 0.058);
  }
  orb(body, saddle, 0, 0.355, -0.185, 0.281, 0.097, 0.374);
  orb(body, dark, 0, 0.418, -0.384, 0.282, 0.08, 0.09);
  orb(body, saddle, 0, 0.434, 0.131, 0.249, 0.077, 0.092);
  batch(body);
  const neck = group(trunk, 0, 0.168, 0.489);
  link(neck, coat, [0, -0.069, 0.013], [0, 0.676, 0.418], 0.196, 0.249);
  link(neck, coat, [0, 0.023, 0.171], [0, 0.591, 0.462], 0.198, 0.206);
  for (let n = 0; n < 19; n++) {
    const f = n / 18;
    orb(
      neck,
      n % 2 ? hair : 0x46271c,
      0.054,
      0.259 + f * 0.486,
      -0.077 + f * 0.389,
      0.101,
      0.153,
      0.077,
      0.36,
    ).rotation.x = -0.19;
  }
  horseHead(group(neck, 0, 0.62, 0.424), coat);
  for (const d of [-1, 1]) {
    link(neck, dark, [d * 0.133, 0.33, 0.838], [d * 0.185, 0.217, -0.083], 0.014);
    link(neck, dark, [d * 0.133, 0.33, 0.838], [d * 0.13, 0.586, 0.489], 0.013);
    link(neck, dark, [d * 0.142, 0.64, 0.548], [d * 0.176, 0.2, 0.311], 0.015);
  }
  batch(neck);
  const tail = group(trunk, 0, 0.18, -0.846);
  for (let j = -5; j <= 5; j++) {
    const f = 0.066 * Math.sin(j * 7);
    link(
      tail,
      j % 2 ? hair : 0x412820,
      [j * 0.011, 0.117, -0.019],
      [j * 0.021, -0.515 + f, -0.234],
      0.055,
      0.047,
    );
    link(tail, hair, [j * 0.021, -0.479 + f, -0.218], [j * 0.023, -1.084 + f, -0.202 + f], 0.039, 0.04);
  }
  batch(tail);
  const person = group(trunk, 0, 0.491, -0.112),
    unit = group(person);
  head(unit, 0.693, 0.89);
  orb(unit, 0x724332, 0, 0.272, 0, 0.23, 0.325, 0.154);
  box(unit, 0x31201a, 0, 0.129, 0, 0.421, 0.08, 0.305);
  orb(unit, 0x234838, 0, 0.503, -0.03, 0.317, 0.115, 0.237);
  orb(unit, 0x316245, 0, 0.502, -0.047, 0.283, 0.064, 0.228);
  orb(unit, metal, 0, 0.469, 0.171, 0.04, 0.041, 0.02);
  insignia(unit, 0.142, 0.323, 0.122, 0.693);
  for (let d of [-1, 1]) {
    box(unit, dark, d * 0.101, 0.245, 0.131, 0.052, 0.351, 0.048, d * 0.448);
    link(unit, 0x724231, [d * 0.221, 0.425, 0], [d * 0.289, 0.169, 0.124], 0.091);
    link(unit, 0x523124, [d * 0.286, 0.163, 0.11], [d * 0.161, 0.223, 0.441], 0.069);
    orb(unit, 0x32201a, d * 0.156, 0.219, 0.44, 0.087, 0.063, 0.082);
    link(unit, cream, [d * 0.149, 0.03, 0], [d * 0.41, -0.29, 0.314], 0.11);
    link(unit, dark, [d * 0.402, -0.259, 0.314], [d * 0.421, -0.656, 0.182], 0.086);
    orb(unit, hair, d * 0.424, -0.65, 0.234, 0.079, 0.072, 0.163);
    link(unit, saddle, [d * 0.468, -0.273, 0.304], [d * 0.476, -0.677, 0.248], 0.023);
    box(unit, metal, d * 0.426, -0.704, 0.262, 0.166, 0.033, 0.099);
  }

  batch(unit);
  const cloak = group(person, 0, 0.477, -0.144);
  for (let j = -5; j <= 5; j++) {
    let u = j / 5;
    link(
      cloak,
      j % 3 === 0 ? 0x24503e : 0x2b5944,
      [0.212 * u, 0, 0],
      [0.394 * u, -0.298 - 0.064 * Math.cos(j), -0.597 + 0.136 * u * u],
      0.081,
      0.051,
    );
  }
  batch(cloak);
  // Each upper leg, cannon and hoof form a chain. Opposite diagonal pairs
  // rise together, and each planted hoof moves back by the distance ridden.
  const legs = [];
  for (const d of [-1, 1])
    for (const f of [-1, 1]) {
      const upper = group(trunk, d * 0.217, -0.024, f * 0.588),
        meat = group(upper);
      const a = 0.53,
        b = 0.532;
      link(meat, coat, [0, 0.166, 0], [0, -0.419, 0.031], 0.134, f > 0 ? 0.153 : 0.194);
      link(meat, coat, [0, -0.251, 0.036], [0, -a, 0], 0.096);
      orb(meat, 0x623220, 0, -a, 0, 0.079, 0.107, 0.098);
      batch(meat);
      const lower = group(upper, 0, -a, 0),
        bone = group(lower);
      link(bone, 0x593322, [0, 0.031, 0], [0, -0.382, 0], 0.062);
      link(bone, d === 1 || f === 1 ? cream : dark, [0, -0.32, 0], [0, -b, 0.012], 0.063);
      batch(bone);
      const hoof = group(lower, 0, -b, 0);
      orb(hoof, 0x241d1a, 0, -0.014, 0.035, 0.083, 0.065, 0.109);
      box(hoof, 0x352f28, 0, -0.047, 0.046, 0.137, 0.033, 0.152);
      batch(hoof);
      legs.push({ d, f, upper, lower, hoof, a, b });
    }
  return {
    root,
    run(t, distance, moving) {
      const stride = 3.34,
        phase = distance / stride,
        step = phase * 2 * Math.PI;
      const rhythm = moving ? 1 : 0;
      trunk.position.y =
        1.114 + 0.033 * Math.cos(2 * step) * rhythm + 0.007 * Math.sin(2 * t) * (1 - rhythm);
      neck.rotation.x = 0.023 * Math.cos(t * 2.5) + rhythm * 0.086 * Math.sin(step * 2);
      person.rotation.x = 0.09 + rhythm * (0.177 + 0.064 * Math.cos(step * 2));
      person.position.y = 0.491 - 0.027 * Math.cos(step * 2) * rhythm;
      cloak.rotation.x = 0.208 + 0.524 * rhythm + 0.081 * Math.sin(t * 8);
      tail.rotation.x = 0.083 + rhythm * 0.676;
      tail.rotation.z = 0.136 * Math.sin(step + t * 3);
      for (let { d, f, upper, lower, hoof, a, b } of legs) {
        const u = (phase + (d === f ? 0.5 : 0)) % 1,
          contact = 0.338;
        const lift = u < contact ? 0 : Math.sin(((u - contact) / (1 - contact)) * Math.PI);
        const dz =
          rhythm *
            stride *
            (u < contact
              ? contact * 0.5 - u
              : contact * (T.MathUtils.smootherstep(u, contact, 1) - 0.5)) -
          0.08 * f;
        const dy = trunk.position.y - 0.104 - 0.347 * lift * rhythm;
        const reach = Math.hypot(dz, dy);
        const bend =
          f * Math.acos(T.MathUtils.clamp((reach * reach - a * a - b * b) / (2 * a * b), -1, 1));
        upper.rotation.x = -Math.atan2(dz, dy) - Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend));
        lower.rotation.x = bend;
        hoof.rotation.x = -upper.rotation.x - bend + lift * rhythm * 0.51;
      }
    },
  };
}
