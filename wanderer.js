import * as T from "three";
import { group, rounded as oval, batch } from "./world.js";
import { Bend } from "./flex.js";
import { Sculpture } from "./sculpt.js";
import { strain, nativeHeight } from "./swarm.mjs";
import { portrait } from "./swarm-head.js";
import { hide, surface, section, bell, smooth, skinTones, coat } from "./swarm-skin.js";
const shapes = new Map();
const distantFoot = new T.SphereGeometry(1, 6, 5);
const { sin, cos, abs, max } = Math;
const belly = [-0.024, -0.055, 0.0, 0.394, 0.158, 0.163, -0.066, -0.028, 0.219];
const muscles = [0.47, 0.47, 1.28, 0.32, 0.54, 0.76, 0.79, 0.66, 0.42];

// Layered tendons at the hips form a smooth, opaque pelvic shell. Each striation
// follows the bent leg instead of behaving like the old rigid skirt.
function shell(t, c, y, x, z, a) {
  const edge = y - (0.11 + 0.17 * x * x + 0.021 * sin(11 * a));
  const rib = sin(edge * 19 + 3 * cos(4 * a)) * 0.045;
  const w = 1 - smooth(edge, -0.124, 0.16);
  const values = t.kind === 3 ? [0.396, 0.151, 0.123] : [0.57, 0.328, 0.261];
  return c.map((v, i) => v * (1 + (values[i] + rib - 1) * w));
}
function torso(t, cheap) {
  const { span: w, waist: b, hip: h, kind: i } = t;
  const r = t.thick,
    gain = belly[i],
    force = muscles[i];
  const neck = 0.27 * r + 0.042 * t.head;
  const rings = [
    [3.12, 0.12, 0.13, 0.014],
    [2.9, neck * 0.95, neck, 0.041],
    [2.66, neck, neck * 1.09, 0.01],
    [2.48, neck + 0.113, 0.335 * r, 0],
    [2.346, 0.833 * w, 0.421 * r, -0.014],
    [2.165, w, 0.514 * r, 0.0],
    [1.885, 0.981 * w, 0.561 * r, 0.038],
    [1.622, 0.87 * w, 0.528 * r, 0.029],
    [1.34, 0.557 * b + 0.362 * w, 0.535 * r + gain * 0.484, 0.029 + gain * 0.397],
    [1.062, b, 0.493 * r + gain * 0.881, 0.032 + gain * 0.679],
    [0.803, b * 1.026, 0.485 * r + gain, 0.042 + gain * 0.758],
    [0.491, b + 0.036, 0.497 * r + gain * 0.786, 0.038 + gain * 0.626],
    [0.286, h * 0.972, 0.521 * r + gain * 0.391, 0.019 + gain * 0.357],
    [0.048, h, 0.543 * r, 0.019],
    [-0.256, h * 0.809, 0.46 * r, 0.022],
    [-0.393, h * 0.444, 0.323 * r, 0.056],
    [-0.462, 0.061, 0.072, 0.031],
  ];
  const tone = new T.Color(skinTones[i]);
  const g = surface(cheap ? 18 : 48, cheap ? 18 : 52, (u, x, z, a) => {
    const [y, rx, rz, cz] = section(rings, u),
      k = abs(x),
      f = max(0, z),
      back = max(0, -z);
    const chest = bell(k, y, 0.437, 1.964, 0.328, 0.253),
      cut = bell(k, y, 0.366, 1.699 - 0.072 * k + 0.089 * k * k, 0.412, 0.057);
    const collar = bell(k, y, 0.354, 2.236 + 0.081 * k, 0.396, 0.039),
      spine = bell(k, y, 0, 1.73, 0.092, 1.19);
    const trap = bell(k, y, 0.521, 1.989 - 0.537 * k, 0.367, 0.456);
    const seam = bell(k, y, 0.063, 1.97, 0.094, 0.336);
    const ab =
      bell(k, y, 0.293, 1.369, 0.28, 0.18) +
      0.86 * bell(k, y, 0.28, 1.036, 0.276, 0.177) +
      0.67 * bell(k, y, 0.264, 0.727, 0.261, 0.186);
    const neckCord = bell(k, y, 0.43 + 0.996 * (y - 2.48), 2.583, 0.173, 0.272);
    const edge = 0.3 + 0.208 * k + 0.023 * sin(k * 15);
    const ridge = bell(k, y, 0.53, edge, 0.72, 0.067);
    const pec = bell(k, y, 0.454, 1.991, 0.381, 0.248);
    const navel = bell(k, y, 0, 0.812, 0.072, 0.05);
    const notch = bell(k, y, 0, 2.236, 0.132, 0.093);
    const delta =
      force * (0.191 * chest - 0.052 * cut + 0.098 * collar - 0.077 * seam + 0.091 * ab) +
      0.065 * neckCord +
      0.043 * ridge +
      0.045 * pec -
      0.028 * navel -
      0.067 * notch;
    const px = x * (rx + 0.039 * force * trap),
      pz = cz + rz * z + f * delta - back * (0.107 * trap - 0.071 * spine);
    const occ =
      1 -
      0.183 * cut * force * f -
      0.113 * seam * f -
      0.21 * spine * back -
      0.16 * bell(k, y, 0.77, 1.693, 0.211, 0.187) -
      0.205 * bell(k, y, 0.32, 2.58, 0.637, 0.243);
    const shade =
      1 -
      0.141 * cut -
      0.167 * seam -
      0.28 * navel -
      0.26 * notch -
      0.074 * force * bell(k, y, 0.23, 2.177 + 0.083 * k, 0.542, 0.049) +
      0.08 * collar -
      0.083 * bell(k, y, 0.625, 1.33 - 0.453 * k, 0.153, 0.417) -
      0.19 * bell(k, y, 0.14, 0.488, 0.657, 0.087) * max(0, gain);
    const light =
      occ *
      shade *
      (0.948 + 0.056 * f - 0.125 * smooth(k, 0.75, 1)) *
      (0.823 + 0.177 * smooth(y, -0.43, 0.58));
    const col = shell(t, coat(tone, light, 0.114 + 0.127 * chest), y, x, z, a);
    return [px, y, pz, col, px * 0.752 + pz * 0.368, y * 0.58 + pz * 0.198];
  });
  const idx = [],
    weight = [];
  const pos = g.attributes.position;
  for (let n = 0; n < pos.count; n++) {
    const w = smooth(pos.getY(n), -0.252, 1.44);
    idx.push(0, 1, 0, 0);
    weight.push(w, 1 - w, 0, 0);
  }
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(idx, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(weight, 4));
  return new T.Mesh(g, hide);
}
function rings(part) {
  return [
    // Y, radius x, radius z, lateral drift, forward drift, texture coordinate.
    [
      [0.381, 0.006, 0.009, 0, 0, 242],
      [0.309, 0.246, 0.227, 0, 0, 253],
      [0.21, 0.361, 0.332, 0, 0, 266],
      [0.032, 0.423, 0.43, 0, 0, 283],
      [-0.233, 0.385, 0.382, 0.06, 0, 313],
      [-0.628, 0.324, 0.378, 0.132, 0.08, 357],
      [-1.045, 0.247, 0.25, 0.143, 0.041, 402],
      [-1.237, 0.243, 0.27, 0.158, 0.021, 428],
      [-1.374, 0.173, 0.178, 0.16, 0.02, 441],
    ],
    [
      [0.18, 0.133, 0.15, 0, 0.01, 414],
      [0.017, 0.24, 0.26, 0, 0, 432],
      [-0.282, 0.295, 0.302, 0, 0.014, 463],
      [-0.521, 0.262, 0.27, 0.029, 0.043, 489],
      [-0.883, 0.182, 0.189, 0.032, 0.031, 539],
      [-1.052, 0.145, 0.167, 0.024, 0.067, 576],
      [-1.26, 0.078, 0.13, 0, 0.114, 596],
    ],
    [
      [0.31, 0.186, 0.26, 0, 0, 567],
      [0.084, 0.374, 0.4, 0, 0, 593],
      [-0.44, 0.445, 0.512, 0.04, 0.008, 648],
      [-0.759, 0.388, 0.476, 0.086, 0.077, 701],
      [-1.209, 0.256, 0.318, 0.043, 0.057, 785],
      [-1.495, 0.252, 0.284, 0, 0.027, 821],
      [-1.721, 0.152, 0.177, 0, 0.016, 836],
    ],
    [
      [0.262, 0.151, 0.157, 0, 0.026, 801],
      [0.117, 0.259, 0.279, 0, 0.046, 818],
      [0.013, 0.259, 0.286, 0, 0.041, 836],
      [-0.25, 0.256, 0.309, -0.033, -0.087, 881],
      [-0.583, 0.281, 0.316, -0.031, -0.112, 928],
      [-1.031, 0.176, 0.213, 0, -0.056, 1007],
      [-1.396, 0.143, 0.149, 0.016, 0, 1078],
      [-1.604, 0.111, 0.117, 0, 0, 1117],
    ],
  ][part];
}
// The two halves of a limb share one surface. A half-angle joint preserves
// volume in the crook of the elbow and under a high-stepping knee.
function member(t, arm, d, cheap) {
  const unit = arm ? 1 : t.leg;
  const joint = arm ? 1.26 : 1.55;

  const top = rings(arm ? 0 : 2).slice(0, -2);
  const stations = [
    ...top,
    ...(arm
      ? [
          [-1.172, 0.251, 0.257, 0.155, 0.021],
          [-1.261, 0.236, 0.239, 0.16, 0.025],
          [-1.371, 0.25, 0.254, 0.154, 0.04],
        ]
      : [
          [-1.384, 0.262, 0.289, 0.021, 0.022],
          [-1.549, 0.248, 0.266, 0, 0.028],
          [-1.67, 0.246, 0.261, -0.008, -0.002],
        ]),
    ...rings(arm ? 1 : 3)
      .filter((pt) => pt[0] < -0.19)
      .map(([y, w, h, x, z]) => [y - joint, w, h, x + 0.16 * Number(arm), z + 0.047 * Number(arm)]),
  ];
  const idx = [],
    weights = [];
  const color = new T.Color(skinTones[t.kind]);
  const g = surface(cheap ? 10 : 22, cheap ? 17 : 38, (u, x, z, a) => {
    const [y, rx, rz, dx, dz] = section(stations, u);
    const axis = y + joint,
      side = x * d;
    const near = bell(side, axis, 0.0, 0, 1, 0.225);
    const patella = bell(side, axis, 0, 0.023, 0.48, 0.205);
    const vastus = bell(side, axis, 0.464, 0.537, 0.41, 0.455);
    const tendon = bell(side, axis, 0.166, -0.876, 0.13, 0.59);
    const inner = bell(side, axis, -0.511, 0.285, 0.363, 0.247);
    const twist = sin(4 * a + 0.583 * sin(u * 5.2));
    const relief = 1 + (arm ? 0.029 : 0.019) * twist * muscles[t.kind] * sin(Math.PI * u);
    const thick = t.thick * relief;

    const px = x * rx * thick + dx * d;
    const py = y * unit;
    const pop =
      max(0, z) * (0.027 * vastus + 0.024 * inner + (arm ? 0.006 : 0.048) * patella + 0.021 * tendon);
    const pz = z * rz * thick + dz * unit + pop + 0.031 * near * max(0, -z);
    const shade =
      0.922 +
      0.093 * side +
      0.039 * twist -
      0.104 * abs(x) ** 4 -
      0.128 * near +
      0.069 * patella +
      0.12 * vastus -
      0.067 * u * u +
      0.062 * tendon -
      0.056 * bell(side, axis, 0.218 + 0.337 * axis, 0.036, 0.115, 0.654);
    const occ = 1 - 0.133 * Math.exp(-(((u - 0.036) / 0.082) ** 2));
    let c = coat(color, shade * occ, 0.63 * near + 0.14 * smooth(u, 0.814, 1));
    if (!arm) c = shell(t, c, -py - 0.373, 0.37 + 0.238 * side, z, a);
    const w = smooth(abs(axis), 0, (arm ? 0.501 : 0.563) * (0.175 + 0.825 * t.thick));
    idx.push(0, 1, 2, 0);
    weights.push(axis > 0 ? w : 0, 1 - w, axis < 0 ? w : 0, 0);
    return [px, py, pz, c, px * 0.646 + pz * 0.323, py * 0.561 + pz * 0.216];
  });
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(idx, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  // Account for the complete arc of the lower bone, including attacks.
  g.boundingSphere = new T.Sphere(new T.Vector3(0, -joint * unit, 0), 2.167 * unit);
  return new T.Mesh(g, hide);
}
function bind(parent, template, bones) {
  const skin = new T.SkinnedMesh(template.geometry, template.material);
  parent.add(skin);
  parent.updateWorldMatrix(true, true);
  skin.bind(new T.Skeleton(bones));
  skin.boundingSphere =
    template.geometry.boundingSphere?.clone() || new T.Sphere(new T.Vector3(0, 1.34, 0), 2.8);
  return skin;
}
function connect(root, model, pivot, end) {
  const bend = new Bend(pivot, end, 0.5),
    distal = new Bend(pivot, end, 1);
  root.add(bend, distal);
  return bind(root, model, [root, bend, distal]);
}
function mano(t, d, cheap) {
  const tone = skinTones[t.kind];
  const g = new T.Group(),
    s = new Sculpture(g);
  const closed = t.kind === 2 || t.kind === 4;
  const curl = closed ? 0.153 : 0.0;
  const ext = t.kind === 3 || t.kind === 5;
  s.finger(tone, [
    [0, 0.19, 0, 0.01],
    [0, 0.12, 0, 0.139],
    [0, -0.028, 0.012, 0.186],
    [0, -0.146, 0.03, 0.187],
    [0, -0.198, 0.024, 0.115],
    [0, -0.217, 0.027, 0.004],
  ]);
  if (cheap) {
    s.finger(tone, [
      [0, -0.112, 0.026, 0.163],
      [0, -0.243, 0.053, 0.142],
      [0, -0.357 + curl * 0.524, -0.014, 0.101],
      [0, -0.453 + curl * 0.63, -0.069, 0.021],
    ]);
  } else
    for (let j = 0; j < 4; j++) {
      const x = (j - 1.5) * d * 0.102;
      const straight = ext && j === 0;
      const bend = curl + (ext && !straight ? 0.163 : 0);
      const l = (straight ? 0.574 : 0.474) - [0.036, 0, 0.021, 0.113][j];
      const tip = x * (closed ? 0.92 : 1.45);
      s.finger(tone, [
        [x * 0.52, 0.034, 0.048, 0.04],
        [x * 0.93, -0.135, 0.063, 0.079],
        [x, -0.199, 0.069, 0.063],
        [x * 1.136, -0.289, 0.048 - bend * 0.184, 0.057],
        [tip, -l + 0.075 + bend * 0.346, -0.016 - bend * 0.64, 0.05],
        [tip, -l + 0.039 + bend * 1.19, -0.066 - bend * 0.76, 0.037],
        [tip, -l + bend * 1.335, -0.09 - bend * 0.714, 0.006],
      ]);
    }
  s.finger(tone, [
    [-d * 0.096, -0.024, -0.036, 0.088],
    [-d * 0.205, -0.062, -0.041, 0.093],
    [-d * 0.269, -0.164, -0.053, 0.067],
    [-d * (0.291 - curl), -0.252, -0.129, 0.052],
    [-d * (0.284 - curl), -0.286, -0.132, 0.006],
  ]);
  const m = s.finish(0.89);
  m.scale.set(1, 0.991, 0.85).multiplyScalar(0.54 + 0.46 * t.thick);
  m.userData.unique = false;
  return m;
}
function build(t, cheap) {
  const key = t.kind + Number(cheap) * 9;
  if (!shapes.has(key)) {
    const head = portrait(t.kind, cheap);
    const members = [-1, 1].map((d) => [true, false].map((arm) => member(t, arm, d, cheap)));
    shapes.set(key, {
      ...head,
      chest: torso(t, cheap),
      members,
      hand: [-1, 1].map((d) => mano(t, d, cheap)),
    });
  }
  return shapes.get(key);
}
// Near and distant meshes use the same skeleton. The gallery and battle camera
// always have animated hair and jaws. Far silhouettes share lightweight geometry.
export function wanderer(p, far = false) {
  const t = strain(p),
    { kind: i, span, hip, leg, thick } = t;
  const root = new T.Group(),
    hips = group(root, 0, 0.132 + 3.088 * leg, 0),
    trunk = group(hips),
    head = group(trunk, 0, 2.728, 0.061);
  root.scale.setScalar(p.h / nativeHeight(t));
  head.scale.setScalar(t.head);
  const limbs = [-1, 1].map((d, j) => {
    const a = group(trunk, d * span, 2.059, 0),
      elbow = group(a, d * 0.16, -1.26, 0.047),
      hand = group(elbow, d * 0.021, -1.154, 0.092);
    const l = group(hips, d * (hip * 0.558), 0, 0),
      k = group(l, 0, -1.55 * leg, 0),
      ankle = group(k, 0, -1.538 * leg, 0);
    const color = skinTones[i];
    oval(ankle, color, 0, -0.046, 0.17, 0.246, 0.164, 0.467);
    for (let n = -2; n <= 2; n++) {
      const length = 0.152 - d * n * 0.013;
      oval(ankle, color, 0.09 * n, -0.118, 0.483 + length * 0.51 - d * n * 0.012, 0.057, 0.074, length);
    }
    for (let n = -1; n <= 1; n++) oval(ankle, color, 0.084 * n, 0.007, 0.156, 0.066, 0.113, 0.352);
    oval(ankle, color, 0, 0.047, 0.043, 0.163, 0.161, 0.189);
    batch(ankle);
    ankle.userData.fullSole = ankle.children[0].geometry;
    ankle.scale.set(0.806 + 0.194 * thick, 1, 0.916 + 0.084 * thick);
    return { a, elbow, hand, l, k, ankle, d };
  });
  let current, skull, locks;
  const slots = [];
  function detail(cheap = false) {
    if (current === cheap) return;
    current = cheap;
    const base = build(t, cheap);
    let j = 0;
    function use(parent, model, rig) {
      if (!model) return;
      const m = (slots[j] ??= !rig
        ? new T.Mesh(model.geometry, model.material)
        : rig.length === 1
          ? bind(parent, model, [parent, rig[0]])
          : connect(parent, model, ...rig));
      if (m.geometry !== model.geometry) {
        m.geometry = model.geometry;
        m.material = model.material;
        m.morphTargetInfluences = undefined;
        m.morphTargetDictionary = undefined;
        m.updateMorphTargets();
      }
      if (!m.parent) parent.add(m);
      m.castShadow = m.receiveShadow = true;
      m.scale.copy(model.scale);
      j++;
      return m;
    }
    use(trunk, base.chest, [hips]);
    skull = use(head, base.skull);
    use(head, base.ear);
    use(head, base.cap);
    locks = use(head, base.locks);
    limbs.forEach(({ a, elbow, hand, l, k }, j) => {
      use(a, base.members[j][0], [elbow, hand]);
      const { ankle } = limbs[j];
      ankle.children[0].geometry = cheap ? distantFoot : ankle.userData.fullSole;
      use(l, base.members[j][1], [k, ankle]);
      use(hand, base.hand[j]);
    });
  }
  detail(far);
  const express = (jaw, brow, swing, drag) => {
    if (skull.morphTargetInfluences) {
      skull.morphTargetInfluences[0] = jaw;
      skull.morphTargetInfluences[1] = brow;
    }
    if (locks?.morphTargetInfluences) {
      locks.morphTargetInfluences[0] = swing;
      locks.morphTargetInfluences[1] = drag;
    }
  };
  return { root, hips, trunk, head, limbs, t, detail, express };
}
