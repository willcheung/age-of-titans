import * as T from "three";
import { Sculpture } from "./sculpt.js";
import { group, rounded as orb, box, V } from "./world.js";
import { head as humanHead, insignia } from "./uniform.js";

// Bake the uniform and all of its articulated pieces into one skinned draw.
// Small brass studs and eye details never need the same tessellation as
// shoulders and boots. Store the bone id with every vertex.
const round = [
  new T.SphereGeometry(1, 7, 4),
  new T.SphereGeometry(1, 10, 7),
  new T.SphereGeometry(1, 16, 10),
];
const down = new V(0, -1, 0);
function bind(g, bones) {
  const which = new Map(bones.map((o, j) => [o, j]));
  const index = [],
    positions = [],
    normals = [],
    colors = [],
    weights = [],
    joints = [];
  const normalMatrix = new T.Matrix3(),
    p = new V(),
    n = new V();
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    m = new T.Matrix4();
  const old = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    let b = o.parent;
    while (b && !which.has(b)) b = b.parent;
    const bone = which.get(b);
    const size = Math.max(o.scale.x, o.scale.y, o.scale.z);
    const geometry =
      o.geometry.type === "SphereGeometry" ? round[size < 0.064 ? 0 : size < 0.183 ? 1 : 2] : o.geometry;
    const attrs = geometry.attributes;
    const start = positions.length / 3;
    const color = o.material.color;
    m.multiplyMatrices(inv, o.matrixWorld);
    normalMatrix.getNormalMatrix(m);
    for (let j = 0; j < attrs.position.count; j++) {
      p.fromBufferAttribute(attrs.position, j).applyMatrix4(m);
      n.fromBufferAttribute(attrs.normal, j).applyNormalMatrix(normalMatrix);
      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      if (attrs.color)
        colors.push(
          color.r * attrs.color.getX(j),
          color.g * attrs.color.getY(j),
          color.b * attrs.color.getZ(j),
        );
      else colors.push(color.r, color.g, color.b);
      joints.push(bone, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
    for (const j of geometry.index.array) index.push(j + start);
    old.push(o);
  });
  for (const o of old) o.removeFromParent();
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(joints, 4));
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  geo.setIndex(index);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.711 });
  const model = new T.SkinnedMesh(geo, mat);
  g.add(model);
  model.bind(new T.Skeleton(bones));
  model.userData.unique = model.castShadow = model.receiveShadow = true;
  model.frustumCulled = false;
}
const ink = 0x251c19,
  leather = 0x493022,
  brass = 0xc59c56,
  linen = 0xddd4ba,
  steel = 0x566171,
  glove = 0x392720;
// Keep the outline of the same haircut from the ground to a close pass.
// Short locks layer over the crown and tuck behind the ears. All are baked
// with the head into the uniform mesh, including their root-to-tip shading.
function cropped(head) {
  const s = new Sculpture(head, 3241),
    tones = [0x36231a, 0x57392a, 0x31201a, 0x38261e, 0x483227, 0x34221c];
  const tint = () => tones[Math.floor(s.random() * tones.length)];
  for (let i = -15; i <= 15; i++) {
    const a = i * 0.154 + (s.random() - 0.5) * 0.073,
      x = Math.sin(a),
      z = -Math.cos(a),
      shape = Math.max(0, z);
    const lift = 0.092 * shape + 0.036 * Math.abs(x);
    s.lock(
      tint(),
      [x * 0.074, 0.155, 0.081 * z - 0.009],
      [x * 0.228, 0.204 + 0.023 * s.random(), 0.228 * z - 0.013],
      [0.159 * x - 0.038 * z, -0.088 + 0.041 * s.random() + lift, 0.151 * z - 0.041],
      0.029 + s.random() * 0.016,
      0.815,
      4,
      [0.185 * x - 0.021 * z, 0.039 + lift, 0.181 * z - 0.017],
    );
  }
  for (let j = -7; j <= 7; j++) {
    const u = j / 7;
    s.lock(
      tint(),
      [u * 0.088, 0.134, 0.108],
      [u * 0.137, 0.246, -0.009],
      [u * 0.119 - 0.023, 0.091, -0.172 + 0.05 * u * u],
      0.033,
      0.66,
      4,
      [u * 0.138 - 0.019, 0.236, -0.127],
    );
  }
  for (let j = -8; j <= 8; j++) {
    const u = j / 8,
      fall = 0.029 * s.random() + 0.066 - 0.064 * Math.pow(Math.abs(u), 3);
    s.lock(
      tint(),
      [0.025 + u * 0.062, 0.159, 0.031],
      [0.028 + 0.117 * u, 0.228, 0.144 - 0.035 * u * u],
      [u * 0.149 - 0.021, fall, 0.178 - 0.068 * u * u],
      0.019 + 0.014 * s.random(),
      0.852,
      4,
      [u * 0.146 - 0.008, 0.176, 0.206 - 0.075 * u * u],
    );
  }
  return s.finish();
}
export function airborne(g) {
  const torso = group(g);
  const head = humanHead(torso, 0.47, 0.943, false, true),
    trim = cropped(head);
  const limbs = [],
    bones = [torso, head];
  orb(torso, 0x694637, 0, 0.042, 0, 0.269, 0.359, 0.175);
  box(torso, linen, 0, 0.094, 0.159, 0.141, 0.361, 0.024);
  orb(torso, 0x31513a, 0, 0.285, -0.029, 0.333, 0.129, 0.248);
  orb(torso, 0x1d3929, 0, 0.302, -0.029, 0.34, 0.081, 0.236);
  box(torso, ink, 0, -0.158, 0, 0.462, 0.097, 0.348);
  box(torso, brass, 0, -0.151, 0.185, 0.119, 0.077, 0.028);
  box(torso, leather, 0, -0.152, 0.206, 0.079, 0.052, 0.024);
  insignia(torso, 0.17, 0.104, 0.156, 0.731);
  for (let j = -1; j <= 1; j++) orb(torso, brass, 0, 0.045 + 0.084 * j, 0.182, 0.014, 0.014, 0.011);
  for (const d of [-1, 1]) {
    const leg = group(torso, 0.129 * d, -0.174, 0);
    const knee = group(leg, 0, -0.427, 0);
    const ankle = group(knee, 0, -0.407, 0);
    const arm = group(torso, d * 0.266, 0.233, 0);
    const elbow = group(arm, 0, -0.356, 0);
    const wrist = group(elbow, 0, -0.346, 0);
    bones.push(leg, knee, ankle, arm, elbow, wrist);
    limbs.push({ d, leg, knee, ankle, arm, elbow, wrist });
    orb(leg, linen, 0, -0.221, 0, 0.109, 0.294, 0.103);
    orb(knee, 0xc3b393, 0, 0.008, 0.01, 0.092, 0.116, 0.112);
    for (const h of [0.178, 0.291]) {
      box(leg, leather, 0, -h, 0, 0.218, 0.037, 0.219);
      box(leg, brass, d * 0.068, -h, 0.111, 0.046, 0.034, 0.011);
    }
    for (const k of [-1, 1])
      box(leg, leather, d * 0.091, -0.211, k * 0.082, 0.046, 0.362, 0.022, d * 0.081);
    orb(knee, leather, 0, -0.229, -0.023, 0.093, 0.242, 0.108);
    box(knee, ink, 0, -0.094, -0.007, 0.185, 0.062, 0.186);
    orb(ankle, ink, 0, -0.03, 0.038, 0.091, 0.068, 0.172);
    box(ankle, 0x201e19, 0, -0.08, 0.037, 0.161, 0.032, 0.294);
    orb(torso, brass, d * 0.189, 0.276, 0.164, 0.031, 0.031, 0.026);
    orb(torso, 0x725336, d * 0.189, 0.276, 0.184, 0.018, 0.018, 0.014);
    orb(arm, 0x77503a, 0, -0.145, 0, 0.104, 0.231, 0.119);
    box(arm, 0x533526, 0, -0.272, 0, 0.171, 0.064, 0.19);
    orb(elbow, leather, 0, -0.119, 0, 0.091, 0.229, 0.1);
    box(elbow, 0x765239, 0, -0.231, 0, 0.153, 0.071, 0.158);
    orb(wrist, glove, 0, -0.003, 0.032, 0.088, 0.103, 0.094);
    // Broad reflective leading edge catches the light on a return cut.
    box(wrist, 0x2c3335, 0, -0.031, 0.048, 0.062, 0.319, 0.072);
    box(wrist, 0x986f3b, 0, -0.116, 0.04, 0.113, 0.063, 0.112);
    box(wrist, 0xbacfd2, 0, -0.53, 0.039, 0.031, 0.823, 0.081);
    box(wrist, 0xf0faff, 0, -0.539, 0.087, 0.02, 0.861, 0.019);
    for (let k = 0; k < 5; k++)
      box(wrist, 0x667b7c, 0, -0.241 - k * 0.139, 0.041, 0.034, 0.006, 0.071).rotation.x = -0.314;
    // Harness reels, three spare sheaths, brass latches and stitched braces.
    box(torso, leather, 0.117 * d, 0.035, 0.168, 0.049, 0.417, 0.031, 0.426 * d);
    box(torso, 0x9f7952, 0.128 * d, 0.043, 0.187, 0.008, 0.421, 0.012, 0.426 * d);
    box(torso, brass, 0.171 * d, -0.024, 0.185, 0.074, 0.052, 0.015, 0.426 * d);
    box(torso, steel, 0.341 * d, -0.217, -0.027, 0.188, 0.227, 0.665);
    for (let k = -1; k <= 1; k++)
      box(torso, 0xd7e2da, d * 0.439, -0.214 + 0.067 * k, -0.016, 0.018, 0.024, 0.586);
    for (const k of [-1, 1]) {
      box(torso, ink, d * 0.333, -0.215, 0.196 * k, 0.217, 0.244, 0.042);
      orb(torso, brass, d * 0.443, -0.213, 0.197 * k, 0.022, 0.02, 0.023);
    }
    orb(torso, 0x293039, d * 0.328, -0.187, 0.304, 0.087, 0.085, 0.072);
    orb(torso, 0xa58b59, d * 0.328, -0.187, 0.351, 0.062, 0.063, 0.031);
    orb(torso, 0x2a2a26, d * 0.328, -0.187, 0.37, 0.033, 0.032, 0.021);
    orb(torso, 0x4b504e, d * 0.234, -0.054, -0.178, 0.107, 0.11, 0.232);
  }
  bind(g, bones);
  trim.geometry.dispose();
  trim.material.dispose();
  const relative = new V(),
    pole = new V(),
    ray = new V(),
    point = new V(),
    sweep = new V();
  const wished = new T.Quaternion(),
    inv = new T.Quaternion();
  function align(joint, vec, amount) {
    wished.setFromUnitVectors(down, vec.normalize());
    joint.quaternion.slerp(wished, amount);
  }
  const near = (x, span) => 1 - T.MathUtils.smootherstep(Math.abs(x), 0.012, span);
  // Solve the arm in the scout's local frame. The elbow stays clear of the
  // torso as the wrist turns through the target and continues past it.
  function cut(limb, dt, amt) {
    const { d, arm, elbow, wrist } = limb;
    const f = T.MathUtils.clamp(dt / 0.159, -1, 1);
    sweep.copy(relative).sub(arm.position);
    sweep.y -= f * 1.258;
    sweep.z += f * 0.673;
    ray.copy(sweep).normalize();
    pole.set(0.834 * d, -0.55, -0.66);
    pole.addScaledVector(ray, -pole.dot(ray)).normalize();
    const length = T.MathUtils.clamp(sweep.length() - 0.791, 0.252, 0.697);
    const along = (length * length + 0.356 ** 2 - 0.346 ** 2) / (2 * length);
    const bend = Math.sqrt(Math.max(0, 0.356 ** 2 - along ** 2));
    point.copy(ray).multiplyScalar(along).addScaledVector(pole, bend);
    align(arm, point, amt);
    inv.copy(arm.quaternion).invert();
    point
      .copy(ray)
      .multiplyScalar(length - along)
      .addScaledVector(pole, -bend)
      .applyQuaternion(inv);
    align(elbow, point, amt);
    inv.premultiply(wished.copy(elbow.quaternion).invert());
    align(wrist, ray.applyQuaternion(inv), amt);
    wrist.rotateX(amt * Math.asin(Math.min(0.94, 0.087 / Math.max(0.108, sweep.length() - length))));
  }
  return {
    limbs,
    pose(t, dive, phase, evade, air, action) {
      const delta = action?.offset ?? 10,
        recoil = action?.recoil || 0;
      const hit = dive ? near(delta, 0.218) : 0;
      const bank = air * Math.sin(phase);
      head.rotation.set(-0.067 - 0.74 * air + 0.119 * bank, -0.071 * Math.cos(t * 1.07), 0.185 * bank);
      if (hit) g.worldToLocal(relative.copy(action.point));
      for (const limb of limbs) {
        const { d, leg, knee, ankle, arm, elbow, wrist } = limb;
        const forward = (1 + d * Math.sin(phase + 0.34)) * 0.5;
        const active = hit && action.side === d;
        leg.rotation.set(
          -air * (0.136 + 0.751 * forward + 0.18 * hit) + recoil * 0.321,
          0.038 * d,
          d * (0.039 + air * (0.121 + 0.142 * forward) + evade * 0.336),
        );
        knee.rotation.x = 0.046 + air * (0.211 + 0.851 * forward + 0.362 * evade);
        ankle.rotation.x = air * (0.217 + 0.186 * (1 - forward));
        ankle.rotation.y = d * (0.15 + 0.071 * air);
        arm.rotation.set(
          -0.141 - air * (0.167 + 0.815 * forward) + recoil * 0.471,
          d * (0.134 + 0.278 * bank),
          d * (0.152 + air * (0.58 + 0.26 * forward) + evade * 0.478 + recoil * 0.336),
          "ZXY",
        );
        elbow.rotation.x = -0.387 - air * (0.151 + 0.626 * (1 - forward));
        wrist.rotation.set(0.861 + 0.227 * air, d * 0.055, d * (0.247 + 0.138 * air));
        if (active) cut(limb, delta, hit);
      }
    },
  };
}
