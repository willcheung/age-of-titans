import { cartHead } from "./cart.js";
import { flightTime, tangent as pitchTangent, wallAim, fling } from "./weight.mjs";
import { stature, gait } from "./stride.mjs";
import { wake, lines } from "./wake.js";
import { airborne } from "./airborne.js";
import { mantle } from "./mantle.js";
import { jawRings, expression } from "./expression.js";
import { dermis } from "./dermis.js";
import { sculptFoot } from "./feet.js";
import { brace } from "./grasp.js";
import { launchPoint } from "./hardening.mjs";
import { connectJoint, connectWaist } from "./flex.js";
import { wanderer } from "./wanderer.js";
import { gaitPose } from "./swarm-motion.js";
import { head as humanHead, insignia } from "./uniform.js";
import { conjuration, forgeHead } from "./conjure.js";
import { anatomy, sculptTrunk, mask, climberPlates, cranium, backMuscle } from "./anatomy.js";
import {
  Sculpture,
  crown,
  crystalFist,
  torsoRelief,
  limbRelief,
  cartRig,
  hammerRig,
  hammerSwing,
  reach,
  largeRock,
  legSurface,
} from "./sculpt.js";
import { giants } from "./frontier.mjs";
import { scene, group, box, rounded as orb, cone, batch, V } from "./world.js";
import * as T from "three";
import skinUrl from "../assets/colossal.png";
import facesUrl from "../assets/faces.png";
const load = (url) => {
  let map = new T.TextureLoader().load(url);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};
const skin = load(skinUrl),
  faces = load(facesUrl);
export { names } from "./campaign.mjs";
// Loft anatomical cross sections. Each ring gives texture row, half width, depth and center offsets.
function loft(parent, sections, pivot, material, face = -1, mirror = 1) {
  let positions = [],
    uv = [],
    indices = [],
    segments = 64;
  const trunk = !pivot[0] && pivot[1] === 1250;
  if (pivot[1] === 250) {
    jawRings(sections, face + 1);
    if (face === 6) {
      // More samples across the close-set ridges of the jaw.
      segments = 128;
      const profile = sections;
      sections = [];
      for (let j = 0; j < profile.length - 1; j++) {
        const a = profile[j],
          b = profile[j + 1];
        const count = a[0] < 135 ? 2 : 5;
        for (let k = 0; k < count; k++) {
          const f = k / count;
          sections.push([0, 1, 2, 3, 4].map((id) => (1 - f) * (a[id] || 0) + f * (b[id] || 0)));
        }
      }
      sections.push(profile.at(-1));
    }
  }
  if (trunk) {
    // A continuous mass from the occipital ridge down to the hip. The rear
    // contour ends inside the head, even with the neck tilted forwards.
    const profile = [
      [190, 12, 17, 0, 107],
      [222, 68, 68, 0, 61],
      [255, 102, 118, 0, 24],
      ...sections.slice(2, -1),
      [1229, 302, 155],
      [1284, 321, 177, 0, -9],
      [1343, 309, 164, 0, -11],
      [1403, 243, 127, 0, -6],
      [1458, 134, 71],
      [1481, 29, 23],
      [1482, 1, 1],
    ];
    sections = [];
    for (let row = 0; row < profile.length - 1; row++) {
      const a = profile[row],
        b = profile[row + 1],
        prev = profile[Math.max(0, row - 1)],
        next = profile[Math.min(profile.length - 1, row + 2)];
      for (let d = 0; d < 5; d++) {
        const f = d / 5;
        sections.push(
          [0, 1, 2, 3, 4].map((k) => {
            const n = prev[k] || 0,
              x = a[k] || 0,
              y = b[k] || 0,
              z = next[k] || 0;
            return (
              x + 0.5 * f * (y - n + f * (2 * n - 5 * x + 4 * y - z + f * (3 * x - 3 * y + z - n)))
            );
          }),
        );
      }
    }
    sections.push(profile.at(-1));
  }
  if (pivot[0]) {
    // Subdivide the shoulder, elbow and wrist silhouette while keeping the
    // same anatomical landmarks for texture sampling.
    const base = sections;
    sections = [];
    for (let i = 0; i < base.length - 1; i++) {
      const a = base[i],
        b = base[i + 1],
        prev = base[i - 1] || a,
        next = base[i + 2] || b;
      sections.push(a);
      // Tight bends at either end of a joint already have small round caps.
      if (i > 0 && i < base.length - 2)
        sections.push(
          [0, 1, 2, 3, 4].map(
            (k) => (9 * ((a[k] || 0) + (b[k] || 0)) - (prev[k] || 0) - (next[k] || 0)) / 16,
          ),
        );
    }
  }
  for (let i = 0; i < sections.length; i++) {
    let [y, w, d, x = 0, z = 0] = sections[i];
    for (let j = 0; j <= segments; j++) {
      let a = (j / segments - 0.5) * Math.PI * 2,
        u = Math.sin(a),
        f = Math.cos(a),
        xx = x + u * w,
        zz = z + f * d;
      if (face >= 0 || pivot[1] === 250) {
        let bump = (cx, cy, w, h) => Math.exp(-(((xx - cx) / w) ** 2 + ((y - cy) / h) ** 2));
        zz +=
          Math.max(0, f) *
          (38 * bump(0, 195, 22, 42) +
            11 * bump(0, 144, 88, 12) +
            12 * bump(0, 262, 48, 24) -
            10 * bump(45, 160, 24, 18) -
            10 * bump(-45, 160, 24, 18));
        if (face === 6) {
          const rib = Math.cos((xx / 19.61) * Math.PI * 2);
          const height = T.MathUtils.smoothstep(
            y,
            196 + Math.abs(xx) * 0.371,
            236 + Math.abs(xx) * 0.341,
          );
          zz += Math.max(0, f) * (height * (6 * rib + 8) - 14 * bump(0, 195, 22, 42));
        }
      } else if (!pivot[0]) {
        zz +=
          Math.max(0, f) *
          (42 * Math.exp(-(((Math.abs(xx) - 175) / 147) ** 2 + ((y - 620) / 126) ** 2)) +
            12 * Math.sin((y - 757) * 0.064) * Math.exp(-((xx / 122) ** 2)));
      }
      if (trunk) {
        const muscle = (u, v, s, t) => Math.exp(-(((Math.abs(xx) - u) / s) ** 2 + ((y - v) / t) ** 2));
        if (f > 0) {
          let core = 0;
          for (let b = 0; b < 5; b++) core += 21 * muscle(62, 806 + 90 * b, 44, 33);
          const hipLine = 23 * muscle(153, 1331, 124, 86);
          const sideStripes =
            15 * muscle(214, 954, 91, 281) * Math.sin((y + Math.abs(xx) * 0.661) * 0.068);
          const chest = 18 * muscle(167, 641, 147, 99) - 22 * muscle(0, 622, 23, 147);
          zz += f * (core + hipLine + chest + sideStripes);
        } else {
          zz += f * (57 * muscle(162, 1332, 123, 103) + 18 * muscle(168, 1221, 144, 80));
        }
      }
      if (pivot[0]) {
        const t = i / (sections.length - 1),
          deltoid = pivot[1] === 537;
        const taper = (deltoid ? 0.042 : 0.03) * Math.sin(t * Math.PI);
        const fold = (Math.cos(a * 3 - 2 * t) * 0.65 + 0.44 * Math.cos(a * 5 + t * 3)) * taper;
        xx += (xx - x) * fold;
        zz +=
          (zz - z) * fold +
          (deltoid ? 15 : 7) *
            Math.pow(Math.max(0, f), 2) *
            Math.exp(-(((t - (deltoid ? 0.612 : 0.38)) / 0.243) ** 2));
      }
      positions.push((xx - pivot[0]) * mirror * 0.0045, (pivot[1] - y) * 0.0045, zz * 0.0045);
      let tx = (627 + mirror * xx) / 1254,
        ty = Math.min(1246, y) / 1254;
      if (trunk) {
        if (y > 1184) {
          const t = T.MathUtils.smoothstep(y, 1184, 1382);
          ty =
            (1184 +
              53 * Math.sin(Math.min(1, (y - 1184) / 146) * 1.571) -
              t * 131 +
              t * Math.abs(u) * 92) /
            1254;
          tx = (627 + xx * (1 - 0.26 * t)) / 1254;
        }
        if (y < 375) {
          const radius = 81 + Math.max(0, y - 250) * 1.442;
          tx =
            (627 +
              u * T.MathUtils.lerp(Math.min(radius, w), w, T.MathUtils.smootherstep(y, 283, 375))) /
            1254;
        }
      }
      if (pivot[1] === 537 && y < 638) {
        // Keep the top of the deltoid inside the actual shoulder instead of
        // projecting the sheet background onto the side of the arm.
        const edge = T.MathUtils.smoothstep(y, 390, 562);
        const radius = Math.min(w * 0.908, 49 + edge * 87);
        const skew = Math.sign(u) * Math.abs(u) ** 1.2;
        tx = (627 + mirror * (x + skew * radius)) / 1254;
        const protectedEdge = Math.max(0, x + u * radius - 424);
        ty = (y + (1 - edge) * (22 + 11 * Math.abs(u) + protectedEdge * 0.275)) / 1254;
      }
      if (f < 0 && pivot[1] === 1250 && pivot[0] === 0) {
        // Isolate the nape and shoulder blades from the front neck and abdomen.
        const blend = Math.min(1, -f * 3);
        const u = tx < 0.5 ? 0.135 + 0.195 * Math.abs(xx / 410) : 0.865 - 0.195 * Math.abs(xx / 410);
        tx = tx * (1 - blend) + u * blend;
        ty = ty * (1 - blend) + (0.424 + (0.414 * y) / 1254) * blend;
      }
      if (face < 0 && pivot[0] && y > 806) {
        const xx = Math.min(165, Math.max(33, 627 - x - u * w));
        tx = mirror === 1 ? 1 - xx / 1254 : xx / 1254;
      }
      if (face >= 0) {
        tx = ((face % 4) + 0.5 + xx / 279) / 4;
        ty = (Math.floor(face / 4) + 0.02 + y / 350) / 2;
      }
      uv.push(tx, 1 - ty);
      let v = i * (segments + 1) + j;
      if (i && j) indices.push(v - segments - 2, v - 1, v, v - segments - 2, v, v - segments - 1);
    }
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(mirror === 1 ? indices : indices.reverse());
  geo.computeVertexNormals();
  let m = new T.Mesh(geo, material);
  parent.add(m);
  m.castShadow = m.receiveShadow = true;
  m.userData.unique = true;
  return m;
}
export function titan(i, x, z) {
  const root = group(scene, x, 0, z),
    body = group(root, 0, 3.98, 0),
    low = i === 4 || i === 5;
  const spec = giants[i],
    hip = low ? (i === 5 ? 2.89 : 3.04) : 5.63;
  const width = [0.94, 0.78, 0.663, 1, 0.83, 0.71, 1.079, 0.795][i];
  const surfaces = anatomy(i);
  const pelvis = group(root, 0, hip, 0);
  pelvis.add(body);
  body.position.y = 0;
  body.scale.set(width, i === 6 ? 0.93 : 1, width);
  const color = [0xeee4dd, 0xc88359, 0xd39983, 0xb75235, 0xd8ab82, 0xb3836c, 0xa97e61, 0xd2cdc7][i];
  let mat = new T.MeshStandardMaterial({
    map: skin,
    color: i ? 0xffffff : color,
    roughness: 0.72,
    bumpMap: skin,
    bumpScale: 0.03,
  });
  if (i)
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
 float lum=dot(diffuseColor.rgb,vec3(.55,.36,.09));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${new T.Color(color)
   .toArray()
   .map((v) => v.toFixed(4))
   .join(",")})*(.196+lum*2.29),${i === 2 ? ".5" : i === 3 ? ".42" : i === 1 ? ".85" : ".993"});`,
      );
    };
  mat.customProgramCacheKey = () => String(i);
  const torso = loft(
    body,
    [
      [190, 60, 80],
      [250, 96, 117],
      [286, 156, 128],
      [335, 265, 147],
      [390, 325, 152],
      [440, 377, 166],
      [540, 403, 188],
      [620, 389, 201],
      [700, 369, 187],
      [760, 355, 160],
      [810, 347, 159],
      [870, 323, 155],
      [925, 307, 153],
      [985, 300, 150],
      [1030, 298, 148],
      [1080, 298, 145],
      [1130, 298, 145],
      [1180, 298, 149],
      [1250, 301, 146],
    ],
    [0, 1250],
    mat,
  );
  // Adjust silhouettes independently of the facial UVs.
  const vertices = torso.geometry.attributes.position;
  for (let n = 0; n < vertices.count; n++) {
    const y = vertices.getY(n),
      a = Math.exp(-((y - 1.24) ** 2)),
      b = Math.exp(-((y - 3.02) ** 2));
    const waist = [-0.04, -0.13, -0.27, -0.06, -0.1, -0.05, 0.15, -0.2][i];
    vertices.setX(n, vertices.getX(n) * (1 + waist * a + (i === 3 ? 0.12 : 0) * b));
    const cap = i === 2 && vertices.getZ(n) > 0 ? -0.309 * Math.exp(-(((y - 2.93) / 0.568) ** 2)) : 0;
    vertices.setZ(n, vertices.getZ(n) * (1 + waist * a + cap));
  }
  torso.geometry.computeVertexNormals();
  if ([1, 4, 5, 6, 7].includes(i)) sculptTrunk(torso, i);
  if ([0, 2, 3].includes(i)) backMuscle(torso, i);
  const head = group(body, 0, 4.5, i === 6 ? 0.34 : i === 7 ? 0.18 : 0.42);
  if (i) head.scale.set((low ? 1.21 : 1.08) / width, 1.13, 1.05 / width);
  if (i === 5) {
    head.scale.x *= 1.046;
    head.scale.y *= 1.111;
    head.scale.z *= 0.938;
    cartHead(head, Sculpture);
  } else {
    const hm = new T.MeshStandardMaterial({
      map: i ? faces : skin,
      roughness: 0.78,
      bumpMap: i ? faces : skin,
      bumpScale: 0.012,
    });
    const face = loft(
      head,
      [
        [5, 2, 3],
        [10, 31, 40],
        [22, 54, 72],
        [48, 81, 97],
        [80, 94, 110],
        [116, 99, 113],
        [131, 99, 112],
        [143, 99, 112],
        [155, 100, 110],
        [165, 105, 113],
        [180, 103, 114],
        [196, 99, 114],
        [209, 97, 112],
        [225, 96, 111],
        [243, 93, 108],
        [260, 89, 100],
        [282, 74, 88, 0, 10],
        [305, 48, 63, 0, 38],
        [326, 26, 36, 0, 59],
        [333, 1, 2, 0, 72],
      ],
      [0, 250],
      hm,
      i - 1,
    );
    if (i === 4) mask(face);
    cranium(face, i);
    expression(face, i);
    crown(i, head);
    dermis(face.material, i, "head");
  }
  const damage = i === 2 || i === 3 ? { value: 0 } : null;
  torsoRelief(i, body, damage);
  if (i === 2) climberPlates(body);

  if (i === 4) head.scale.multiplyScalar(1.286);
  if (i === 6) head.scale.multiplyScalar(0.886);
  if (i === 2) head.scale.x *= 1.07;
  let shells = [];
  let arms = [],
    legs = [];
  // Reuse the sinew detail on the lower extremities with local UVs.
  function tissue(parent, x, y, z, w, h, d, u, v) {
    let geo = new T.SphereGeometry(1, 24, 16),
      uv = geo.attributes.uv,
      xyz = geo.attributes.position;
    for (let j = 0; j < uv.count; j++) {
      const y = v - xyz.getY(j) * 119;
      const ratio = T.MathUtils.smoothstep(y, 711, 989);
      const x = u < 224 ? 149 - ratio * 68 + (60 - 11 * ratio) * xyz.getX(j) : u + xyz.getX(j) * 65;
      uv.setXY(j, x / 1254, 1 - y / 1254);
    }
    let m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.castShadow = true;
    m.userData.unique = true;
    surfaces?.detail(m, parent === pelvis);
    parent.add(m);
  }
  if (!low && i !== 6) connectWaist(torso, body, pelvis);
  else tissue(pelvis, 0, -0.11, 0, width * 1.39, 0.83, 0.77, 407, 962);
  let elbows = [],
    ankles = [],
    knees = [],
    hands = [];
  // The Beast's coarse dark undercoat also covers the gaps between moving layers of fur.
  const coat =
    i === 6
      ? new T.MeshStandardMaterial({
          color: 0x38261f,
          bumpMap: skin,
          bumpScale: 0.054,
          roughness: 0.96,
        })
      : null;
  const armLength = i === 6 ? 2.068 : low ? 1.42 : 1.13;
  const rig = i === 5 ? cartRig(body) : null;
  const hammer = i === 7 ? hammerRig(body) : null;
  const forge = i === 7 ? conjuration(root) : null;
  const hardening = hammer && forgeHead(hammer);
  const heldRock = i === 6 ? largeRock(body) : null;
  if (heldRock) {
    heldRock.scale.setScalar(0.93);
    heldRock.visible = false;
  }
  // Keep the center of the stone just off the palm in the Titan's own frame.
  function cradle(j, weight, curl, release) {
    const palm = hands[j],
      side = j ? 1 : -1;
    const axis = new V(0.195 * side, 0.737, 0.774).normalize();
    const up = new V(0.071 * side, -0.67, 0.64);
    const across = new V().crossVectors(up, axis).normalize();
    up.crossVectors(axis, across);
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across, up, axis));
    q.multiply(new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), release * 0.85));
    const local = root.getWorldQuaternion(new T.Quaternion()).multiply(q);
    local.premultiply(palm.parent.getWorldQuaternion(new T.Quaternion()).invert());
    palm.quaternion.slerp(local, weight);
    palm.userData.curl[0] = curl;
    return axis.multiplyScalar(1.09);
  }
  // The shoulder and elbow inherit the narrow rib cage's nonuniform
  // scale. Transform the ground normal and the horizontal tangent separately.
  // Decomposing a sheared transform as a quaternion would angle the fingertips.
  const localArm = new T.Matrix4();
  const upPalm = new V(),
    forwardPalm = new V(),
    acrossPalm = new V(),
    orient = new T.Matrix4();
  function levelClaw(j) {
    const elbow = elbows[j];
    elbow.updateWorldMatrix(true, false);
    localArm.copy(root.matrixWorld).invert().multiply(elbow.matrixWorld);
    const m = localArm.elements;
    upPalm.set(m[1], m[5], m[9]).normalize();
    forwardPalm.set(0, 0, 1).transformDirection(localArm.invert());
    acrossPalm.crossVectors(upPalm, forwardPalm).normalize();
    orient.makeBasis(acrossPalm, upPalm, forwardPalm);
    return hands[j].quaternion.setFromRotationMatrix(orient).normalize();
  }
  // Spring off the hind feet, bank over the coping, then reach down to take
  // the landing on both claws. The field guide and the siege share this pose.
  function vault(p) {
    if (p <= 0 || p >= 1) return;
    const smooth = T.MathUtils.smootherstep;
    const curl = smooth(p, 0.052, 0.39) * (1 - smooth(p, 0.58, 0.94));
    const air = smooth(p, 0, 0.25) * (1 - smooth(p, 0.79, 1));
    const aim = smooth(p, 0.24, 0.79);
    pelvis.rotation.z = 0.773 * curl;
    body.rotation.x = T.MathUtils.lerp(body.rotation.x, 1.048 + 0.684 * aim, air);
    body.rotation.y += 0.237 * curl;
    body.rotation.z -= 0.195 * curl;
    head.rotation.x = T.MathUtils.lerp(head.rotation.x, -body.rotation.x + 0.021 + 0.326 * aim, air);
    head.rotation.z -= 0.376 * curl;
    head.rotation.y -= 0.24 * curl;
    head.userData.mandible.rotation.x += 0.642 * air;
    const blend = (obj, axis, to, w) =>
      (obj.rotation[axis] = T.MathUtils.lerp(obj.rotation[axis], to, w));
    const recover = smooth(p, 0.49, 0.74);
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1;
      const arm = arms[j],
        elbow = elbows[j],
        wrist = hands[j];
      const old = arm.quaternion.clone(),
        lower = elbow.quaternion.clone();
      const extend =
        smooth(p, 0.212 - j * 0.04, 0.404 + j * 0.021) * (1 - smooth(p, 0.603 + j * 0.063, 0.947));
      // In the shoulder's frame +Y runs along the spine and +Z faces the ground.
      const end = j ? new V(5.722, 2.083 + 0.978 * aim, 0.745) : new V(-4.277, 5.796, 2.37);
      reach(arm, elbow, wrist, end, new V(side * 0.44, -0.908, -0.829));
      arm.quaternion.slerp(old, 1 - extend);
      elbow.quaternion.slerp(lower, 1 - extend);
      const rake = new T.Quaternion().setFromEuler(
        new T.Euler(0.173 + aim * 0.45, side * (j ? 1.236 : 0.53), j ? 0.93 : 0.357),
      );
      levelClaw(j).multiply(rake.slerp(new T.Quaternion(), 1 - extend));
      // Scissor the legs, drawing one ankle up as the opposite leg trails.
      blend(legs[j], "x", j ? -0.963 : 1.216 - 1.926 * recover, air);
      blend(legs[j], "z", side * (j ? 0.726 : 0.245), curl);
      blend(knees[j], "x", j ? 2.258 : 0.381 + 1.795 * recover, air);
      blend(ankles[j], "x", j ? -0.489 : -0.66 - 0.286 * recover, air);
      blend(ankles[j], "z", side * 0.23, curl);
    }
  }
  for (let side of [-1, 1]) {
    let arm = group(body, side * (i === 6 ? 2.019 : i === 2 ? 1.774 : 1.81), 3.21, 0);
    arms.push(arm);
    if (low || i === 7 || i === 2 || i === 1) arm.scale.setScalar(armLength);
    else if (i === 6) arm.scale.set(armLength * 0.472, armLength, armLength * 0.472);
    else arm.scale.y = armLength;
    let elbow = group(arm, side * 0.42, -1.66, 0);
    elbows.push(elbow);
    const upperArm = loft(
      arm,
      [
        [379, 0.011, 0.011, 386],
        [392, 68, 81, 384],
        [425, 110, 111, 387],
        [482, 143, 140, 391],
        [564, 152, 154, 401],
        [633, 154, 144, 402],
        [697, 118, 122, 447],
        [760, 108, 118, 463],
        [830, 94, 112, 479],
        [908, 75, 85, 495],
        [945, 54, 60, 498],
        [972, 1, 1, 499],
      ],
      [402, 537],
      mat,
      -1,
      side,
    );
    if (i === 6 || i === 3) tissue(elbow, 0, 0, 0, 0.34, 0.35, 0.38, 143, 850);
    const forearm = loft(
      elbow,
      [
        [831, 1, 1, 492],
        [853, 51, 58, 493],
        [908, 75, 85, 495],
        [984, 81, 93, 531],
        [1049, 78, 81, 533],
        [1124, 59, 67, 542],
        [1200, 49, 60, 544, 5],
        [1250, 47, 52, 544, 15],
        [1285, 9, 11, 545, 24],
      ],
      [495, 906],
      mat,
      -1,
      side,
    );
    if (low) {
      const p = forearm.geometry.attributes.position;
      for (let n = 0; n < p.count; n++) {
        const x = p.getX(n),
          z = p.getZ(n),
          y = -p.getY(n);
        const f = T.MathUtils.smootherstep(y, 0.91, 1.661);
        const tuck = T.MathUtils.smoothstep(y, 1.296, 1.704);
        const ratio = i === 4 ? 0.843 : 0.686;
        // Carry the bone center into the heel of the hand. Taper only
        // the last ring, so a flexed wrist still has a rounded contour.
        const radius = 1 - 0.254 * T.MathUtils.smootherstep(y, 1.123, 1.641) - 0.029 * tuck;
        p.setXYZ(
          n,
          (x - side * 0.219) * radius + side * T.MathUtils.lerp(0.219, 0.23 / ratio, f),
          -y - 0.114 * f - 0.015 * tuck,
          (z - 0.086 * f) * radius + (0.12 * f) / ratio,
        );
      }
    } else if (i === 1 || i === 2 || i === 0) {
      const p = forearm.geometry.attributes.position;
      for (let n = 0; n < p.count; n++) {
        const v = T.MathUtils.smootherstep(-p.getY(n), 1.092, 1.699);
        p.setXYZ(
          n,
          p.getX(n) + side * v * (i === 2 ? 0.036 : 0.009),
          p.getY(n) - v * 0.073,
          p.getZ(n) + 0.034 * v,
        );
      }
    }
    surfaces?.limb(upperArm, 0, side);
    surfaces?.limb(forearm, 1, side);
    let fist = group(elbow, side * 0.23, -1.73, 0.12);
    if (i === 7) {
      upperArm.scale.set(0.859, 1, 0.948);
      forearm.scale.set(0.914, 1, 0.923);
    }
    if (i === 1 || i === 2 || i === 5 || i === 4) {
      const k = i === 5 ? 0.686 : i === 4 ? 0.843 : i === 2 ? 0.876 : 0.977;
      for (const seg of [upperArm, forearm]) seg.scale.set(k, 1, k);
      if (i === 1) fist.scale.setScalar(0.976);
      if (i === 2) fist.scale.setScalar(0.997);
    }
    hands.push(fist);
    if (i === 6) fist.scale.set(1.295, 0.72, 1.16);
    if (i === 1) {
      shells.push(crystalFist(fist, side));
    }
    if (i === 0 || i === 1 || i === 2 || i === 3)
      tissue(fist, 0, -0.022, 0, 0.316, 0.313, i === 2 ? 0.16 : 0.181, 730, 950);
    else if (i === 7) tissue(fist, 0, 0.241, -0.039, 0.324, 0.173, 0.223, 730, 950);
    else if (!low) tissue(fist, 0, 0, 0, 0.318, 0.352, 0.248, 730, 950);
    else {
      const w = i === 4 ? 0.173 : 0.142;
      tissue(fist, -side * 0.006, -0.091, -0.071, w * 0.912, w * 1.118, w * 0.94, 704, 865);
    }
    let leg = group(pelvis, side * (i === 2 ? 0.807 : 0.72) * width, 0, 0),
      knee = group(leg, 0, -2.78, 0),
      foot = group(knee, 0, -2.66, 0);
    if (low) leg.scale.setScalar(0.76);
    if (i === 2) leg.scale.x = 1.183;
    limbRelief(i, side, arm, elbow, fist, leg, knee, foot, damage);
    if (low) {
      const pads = fist.children.find((x) => x.geometry?.attributes.color);
      pads.geometry.computeBoundingBox();
      fist.userData.pad = -pads.geometry.boundingBox.min.y;
    }
    legs.push(leg);
    knees.push(knee);
    ankles.push(foot);
    let thigh = group(leg),
      shin = group(knee);
    thigh.scale.x = shin.scale.x = width;
    if (i === 7) {
      thigh.scale.z = 0.91;
      shin.scale.z = 0.934;
      thigh.scale.x *= 0.951;
      shin.scale.x *= 0.932;
    }
    if (i === 5) {
      thigh.scale.z = 0.72;
      shin.scale.z = 0.746;
      thigh.scale.x *= 0.856;
      shin.scale.x *= 0.878;
    }
    const thighMesh = legSurface(thigh, mat, side, false),
      shinMesh = legSurface(shin, mat, side, true);
    surfaces?.limb(thighMesh, 2, side);
    surfaces?.limb(shinMesh, 3, side);
    if (coat) {
      tissue(thigh, side * 0.23, -1.31, 0.359, 0.441, 1.241, 0.454, 114, 966);
      tissue(shin, -side * 0.038, -0.05, 0.391, 0.37, 0.4, 0.197, 111, 980);
    }
    if (coat)
      for (const segment of [arm, elbow, thigh, shin])
        for (const part of segment.children) {
          if (part.isMesh && (part.material === mat || part.material === surfaces.mat))
            part.material = coat;
        }
    if (i === 6) {
      // The undercoat follows the shorter cap on the deltoid. Keep the
      // shoulder pivot in place so the pitch and boulder release stay aligned.
      const muscle = upperArm.geometry.attributes.position;
      for (let n = 0; n < muscle.count; n++) {
        const y = muscle.getY(n);
        if (y > 0) muscle.setY(n, y * 0.352);
      }
      upperArm.geometry.computeVertexNormals();
      // Put the taper on the mesh, leaving uniform joint scales at both hinges.
      arm.scale.setScalar(armLength);
      for (const link of [arm, elbow])
        for (const part of link.children) {
          part.position.x *= 0.472;
          part.position.z *= 0.472;
          if (part !== elbow) {
            part.scale.x *= 0.472;
            part.scale.z *= 0.472;
          }
        }
    }
    // Fur and armor cover the rotating joint on the two plated silhouettes.
    if (i !== 6 && i !== 3) {
      const sleeve = connectJoint(arm, elbow, fist, upperArm, forearm, side);
      if (low) dermis(sleeve.material, i, "forearm");
      const legsMesh = connectJoint(leg, knee, foot, thighMesh, shinMesh);
      legsMesh.material.userData.side = side;
      dermis(legsMesh.material, i, "leg");
    }
    foot.scale.x = low ? 0.86 : width;
    foot.scale.z = low ? 0.88 : i === 2 ? 0.78 : 0.91;
    sculptFoot(foot, i, side);
  }
  dermis(torso.material, i, "torso");
  root.traverse((part) => {
    if (!part.isMesh || !part.userData.unique) return;
    const m = part.material;
    if (
      m.isMeshStandardMaterial &&
      (part.isSkinnedMesh || m === mat || m === surfaces?.mat || (m.map === surfaces?.mat.map && m.map))
    )
      dermis(m, i);
  });
  const landing = { step: 0, weight: 0, low };
  const scale = spec.height / stature[i];
  root.scale.setScalar(scale);
  return {
    root,
    scale,
    hands,
    head,
    pelvis,
    body,
    feet: ankles,
    landing,
    hammer,
    legs,
    knees,
    arms,
    elbows,
    dismiss() {
      if (forge) forge.form({ t: 0 });
      if (heldRock) heldRock.visible = false;
    },
    nape(lateral = 0) {
      return body.localToWorld(
        new V(
          lateral,
          4.094,
          [-0.722, -0.594, -0.747, -0.745, -0.812, -0.728, -0.946, -0.541][i] +
            Math.abs(lateral) * 0.106,
        ),
      );
    },
    cast(opts) {
      if (!forge) return;
      forge.form(opts);
      hardening(opts);
    },
    tetherPoint: forge?.point,
    splitArmor(amount) {
      if (i === 3) damage.value = amount;
    },
    cargo: rig,
    showCargo(since, remaining, stamp, time) {
      if (rig) rig.userData.action(time, since, remaining, stamp, pelvis.position.x * 9.51);
    },
    pitch(wind, hand) {
      // The wrist follows a measured arc in the Titan's coordinate space. The same
      // release position can be evaluated when a save opens halfway through a flight.
      const d = hand ? 1 : -1,
        arm = arms[hand],
        elbow = elbows[hand];
      const t = flightTime - wind;
      const smooth = T.MathUtils.smootherstep;
      const reaching = smooth(t, -1.82, -1.17) * (1 - smooth(t, 0.511, 0.991));
      const grip = new V(3.27 * d, 3.12, 1.071);
      const high = new V(d * 3.894, 10.314, -3.452);
      const curl = reaching * (1 - smooth(t, -0.102, 0.106));
      const offset = new V(0.195 * d, 0.737, 0.774).setLength(1.09);
      const launch = new V(d * 2.233, 10.506, 5.698);
      const end = launch.clone().sub(offset);
      const tangent = pitchTangent(launch, scale);
      if (t < -0.664) grip.lerp(high, smooth(t, -1.38, -0.664));
      else if (t < 0) {
        const u = (t + 0.664) / 0.664;
        const a = u * u * (3 - 2 * u);
        // Carry the launch velocity into the ballistic segment. Both paths
        // meet at end even if the engine skips the exact release frame.
        grip.lerpVectors(high, end, a).addScaledVector(tangent, 0.664 * u * u * (u - 1));
        grip.y += 2.773 * 16 * u * u * (1 - u) * (1 - u);
      } else {
        const u = Math.min(1, t / 0.495);
        grip.lerpVectors(end, new V(0.311 * d, 5.624, 6.018), u * u * (3 - 2 * u));
        grip.addScaledVector(tangent, 0.495 * u * (u - 1) * (u - 1));
      }
      const pre = arm.quaternion.clone(),
        lower = elbow.quaternion.clone();
      const goal = body.worldToLocal(root.localToWorld(grip));
      reach(arm, elbow, hands[hand], goal, new V(d * 0.942, -0.49, -0.028));
      arm.quaternion.slerp(pre, 1 - reaching);
      elbow.quaternion.slerp(lower, 1 - reaching);
      cradle(hand, reaching, curl, smooth(t, -0.026, 0.38));
      if (t >= 0) return root.localToWorld(launch);
      const palm = hands[hand].getWorldPosition(new V());
      return palm.add(
        offset
          .multiplyScalar(root.scale.y)
          .applyQuaternion(root.getWorldQuaternion(new T.Quaternion())),
      );
    },
    pose(t, wind, hit, studio) {
      if (!studio) return;
      if (!low) pelvis.position.y -= [0.025, 0.161, 0.086, 0.057, 0, 0, 0.068, 0.131][i];
      if (i === 4 || i === 5) {
        body.rotation.y = 0.061 * Math.sin(t * 1.42);
        head.rotation.y = -0.15;
        if (i === 4) head.rotation.x -= 0.172;
      }
      if (i === 6) {
        heldRock.visible = hit < 0.38;
        arms[1].rotation.x = -0.9 - 0.6 * wind - hit * 0.87;
        elbows[1].rotation.x = -1.9 + hit * 1.88;
        arms[1].rotation.z = 0.49;
        const offset = cradle(1, 1, 1, 0);
        const palm = root.worldToLocal(hands[1].getWorldPosition(new V()));
        heldRock.position.copy(body.worldToLocal(root.localToWorld(palm.add(offset))));
      }
      if (!low) {
        for (let j = 0; j < 2; j++) {
          const d = j ? 1 : -1;
          legs[j].rotation.z = d * [0.084, 0.25, 0.166, 0.12, 0, 0, 0.158, 0.223][i];
          ankles[j].rotation.z = -legs[j].rotation.z;
          ankles[j].rotation.y = d * 0.2;
          legs[j].rotation.x += d * (i === 1 ? 0.129 : i === 2 ? 0.125 : 0.042);
          ankles[j].rotation.x -= d * (i === 1 ? 0.129 : i === 2 ? 0.125 : 0.042);
        }
      }
      if (i === 1 || i === 2) {
        body.rotation.y += i === 1 ? -0.22 : 0.25;
        head.rotation.y -= body.rotation.y * 0.81;
        for (let j = 0; j < 2; j++) {
          const d = j ? 1 : -1;
          const dest =
            i === 1
              ? new V(d * (j ? 2.362 : 3.775), j ? 3.047 : 0.693, j ? 1.946 : 1.213)
              : new V(d * (j ? 1.821 : 1.64), j ? 3.551 : 2.657, j ? 1.543 : 2.356);
          dest.z += !j ? hit * 1.52 : 0;
          reach(arms[j], elbows[j], hands[j], dest, new V(d * 0.76, -1, -0.174));
        }
      }
      if (forge) forge.tether(ankles[1]);
      if (i === 3) {
        body.rotation.x += 0.27;
        arms[0].rotation.x -= 0.87;
        elbows[0].rotation.x -= 0.811;
        elbows[1].rotation.x -= 1.493;
      }
    },
    demonstrate(t, impact) {
      const smooth = T.MathUtils.smootherstep;
      const k = t - impact;
      if (i === 4) {
        const p = T.MathUtils.clamp((k + 0.715) / 0.718, 0, 1);
        root.position.y = 4 * p * (1 - p) * 1.4;
        vault(p);
      }
      if (i === 2) {
        const lift = smooth(k, -0.932, -0.192) * (1 - smooth(k, 0.122, 0.865));
        const extension = smooth(k, -0.4, -0.018) * (1 - smooth(k, 0.11, 0.44));
        body.rotation.z += lift * 0.59;
        head.rotation.z -= lift * 0.27;
        legs[1].rotation.x -= lift * 1.719;
        legs[1].rotation.z += lift * 0.455;
        knees[1].rotation.x += lift * 0.714 - extension * 1.206;
        ankles[1].rotation.x += lift * 0.698;
        arms[1].rotation.x -= lift * 0.543;
      }
      if (i === 3) {
        const lean = smooth(k, -1.28, -0.153) * (1 - smooth(k, 0.126, 0.828));
        body.rotation.x += lean * 0.458;
        body.rotation.y += lean * 0.7;
        head.rotation.x -= lean * 0.358;
      }
      if (i === 5) {
        // Brace the forelegs and carry a low, open-mouthed lunge forward.
        const lunge = smooth(k, -0.581, -0.078) * (1 - smooth(k, 0.197, 0.764));
        head.rotation.x += 0.21 * lunge;
        head.rotation.y += 0.169 * lunge;
        head.userData.voice(0.035 + 0.94 * smooth(k, -0.641, -0.172) * (1 - smooth(k, 0.01, 0.166)));
      }
      if (i === 6) {
        heldRock.visible = k < flightTime;
        const point = this.pitch(flightTime - k, 1);
        if (k > 0) {
          const metres = root.worldToLocal(point).multiplyScalar(scale);
          fling(metres, { x: 0, ...wallAim }, k);
          root.localToWorld(metres.divideScalar(scale));
        }
        heldRock.position.copy(body.worldToLocal(point));
        heldRock.rotation.x = (Math.max(0, k) / flightTime) * 6;
      }
    },
    animate(
      t,
      hit,
      step,
      travel,
      climb = 0,
      windup = 0,
      until = 0,
      strikes = 0,
      swipe = 0,
      studioWalk = false,
      raid = null,
      openGate = false,
    ) {
      body.rotation.z = 0;
      pelvis.rotation.z = 0;
      head.rotation.z = 0;
      if (i === 4)
        head.userData.mandible.rotation.x = 0.005 + (0.77 * windup + 0.37 * swipe) * (1 - hit);
      // Every pose is evaluated from simulation state. Never accumulate a swipe across frames.
      for (let j = 0; j < 2; j++) {
        arms[j].rotation.set(0, 0, 0);
        elbows[j].rotation.set(0, 0, 0);
        hands[j].quaternion.identity();
        if (i === 6) hands[j].userData.curl[0] = 0;
        if (i === 2) hands[j].userData.spread[0] = 0;
        if (i === 0) {
          hands[j].userData.spread[0] =
            (0.758 + 0.077 * Math.sin(t * 1.19 + 1.21 * j)) * (1 - 0.68 * hit - 0.23 * windup);
          hands[j].rotation.y = (j ? 1 : -1) * 1.083;
        }
        if (i === 1 || i === 2 || i === 3)
          hands[j].rotation.y = (j ? 1 : -1) * (i === 2 ? 0.691 : 0.738) * (1 - hit);
        legs[j].rotation.set(0, 0, 0);
        ankles[j].rotation.set(0, 0, 0);
        ankles[j].userData.flex[0] = 0;
      }
      if (heldRock) heldRock.visible = false;
      // Feet move back exactly as far as the hip moves forward during stance.
      // The other half-cycle lifts the foot and returns it ahead of the hip.
      const { stride, cycles, step: beat, patrol } = gait(i, scale, travel, until, raid);
      const run =
        i === 3
          ? T.MathUtils.smoothstep(travel, 8, 33) * (1 - T.MathUtils.smoothstep(-until, 0.15, 1))
          : 0;
      const cry = i === 2 ? Math.max(0, 1 - Math.abs(until) * 0.85) : 0;
      if (head.userData.voice) {
        const effort = Math.min(1, 0.69 * hit + 0.294 * windup + 0.394 * swipe);
        const breath = 0.042 * (0.5 + 0.5 * Math.sin(t * 1.71 + 0.78 * i));
        let intensity =
          i === 2
            ? 0.89 * cry + 0.218 * effort
            : i === 3
              ? 0.334 * run + 0.611 * effort
              : i === 6
                ? 0.229 + 0.715 * effort
                : i === 1
                  ? 0.153 + 0.819 * effort
                  : i === 0
                    ? 0.633 * effort
                    : i === 5
                      ? 0.139 + effort * 0.78
                      : 0;
        head.userData.voice(intensity + breath);
      }
      const phase = cycles * Math.PI * 2;
      let weight = T.MathUtils.smoothstep(Math.min(travel, 34 - travel) / scale, 0, 0.92);
      if (patrol)
        weight =
          T.MathUtils.smoothstep(Math.abs(Math.cos((until * Math.PI) / 5)), 0.018, 0.32) *
          T.MathUtils.smoothstep(-until, 0, 0.421);
      if (studioWalk) weight = 1;
      if (raid) weight = raid.pace;
      landing.step = beat;
      landing.weight = weight;
      const swing = weight * Math.sin(phase);
      const heel = cycles * 2 - beat;
      const shock = weight * Math.exp(-(((heel - 0.164) / 0.133) ** 2));
      let rise = climb > 0 && climb < 1 ? Math.sin(Math.PI * climb) : 0;
      if (head.userData.breeze) {
        const bend = head.userData.breeze;
        bend[0] =
          0.186 * Math.sin(t * 2.8) +
          0.083 * Math.cos(t * 5.2) +
          0.33 * swing +
          0.531 * (step ? 1 : -1) * (windup - hit) +
          0.364 * swipe;
        bend[1] =
          0.065 +
          0.052 * Math.sin(t * 1.6) +
          weight * (0.52 + 0.136 * Math.cos(phase * 2 - 0.63)) +
          0.7 * rise +
          0.452 * hit +
          0.296 * swipe +
          0.38 * cry;
      }
      pelvis.position.y =
        hip +
        (-weight * Math.cos(2 * phase) * (low ? 0.062 : 0.081) -
          0.036 * shock +
          (1 - weight) * Math.sin(t * 1.6) * 0.022) -
        0.24 * windup -
        0.14 * hit;
      pelvis.position.x = -swing * (low ? 0.085 : 0.113);
      body.rotation.x =
        (low ? 1.42 : 0.05) +
        hit * (low ? 0.08 : 0.27) -
        windup * (low ? 0.063 : 0.15) +
        (low ? 0 : rise * 0.17);
      body.rotation.y = swing * 0.06 + (step ? 1 : -1) * (hit * 0.13 - windup * 0.21);
      head.rotation.x =
        (low ? -1.31 : 0.06) + Math.sin(t * 1.8) * 0.035 + hit * 0.17 - (low ? 0 : rise * 0.3);
      head.rotation.y = 0.05 * Math.sin(t * 0.9);
      if (i === 3)
        body.rotation.x += run * (0.264 - 0.128 * hit + 0.051 * hit ** 4) + 0.164 * hit * (1 - run);
      if (i === 6) body.rotation.x += 0.16;
      if (raid && i === 2) body.rotation.x += hit * 0.39;
      if (i === 4) {
        pelvis.position.z = raid ? 0.655 * hit - 0.167 * windup : 0;
        head.position.z = raid ? 0.42 + 0.511 * hit : 0.42;
        if (raid) {
          // Coil, push through the back feet, snap the jaws and brace on both hands.
          body.rotation.x += hit * 0.152;
          head.rotation.x += 0.26 * hit - 0.27 * windup;
        }
      }
      if (low) {
        body.rotation.z += 0.051 * swing;
        head.rotation.z -= 0.039 * swing;
        if (i === 5) head.rotation.x += 0.101 - 0.311 * windup - 0.096 * hit;
      }
      body.rotation.y += run * 0.53;
      head.rotation.x -= cry * 0.7 + run * 0.4;
      if (i === 0) body.rotation.x -= hit * 0.38;
      if (!low) {
        body.rotation.z -= 0.037 * swing;
        head.rotation.z += 0.025 * swing;
        body.rotation.x += 0.022 * shock;
        head.rotation.x -= 0.014 * shock;
      }
      const groundScale = low
        ? new V(0, 1, 0)
            .applyQuaternion(body.quaternion.clone().invert())
            .multiply(body.scale)
            .length() * armLength
        : 0;
      for (let j = 0; j < 2; j++) {
        const side = j ? 1 : -1;
        let f = (cycles + j * 0.5) % 1;
        let lift = f < 0.5 ? 0 : weight * Math.sin((f - 0.5) * Math.PI * 2);
        let dz =
          weight * (f < 0.5 ? 0.25 - f : -0.25 + 0.5 * T.MathUtils.smootherstep(f, 0.5, 1)) * stride;
        let dy = pelvis.position.y - (low ? 0.342 : 0.45) - 0.67 * lift;
        dz += low ? -1.93 : 0;
        if (rise && !low) {
          let p = climb * 4 * Math.PI + j * Math.PI;
          dz += rise * 0.8;
          dy -= rise * (1 + 0.8 * Math.cos(p));
        }
        if (i === 0 && j === step) {
          // Lift the kicking foot, then extend until the toes reach the wooden doors.
          // The other ankle stays planted under the shifting pelvis.
          const extend = T.MathUtils.smootherstep(hit, 0.017, 0.961);
          dz = dz * (1 - extend) + (openGate ? 0.882 : 1.121) * extend - 0.387 * windup * (1 - extend);
          dy -= 1.553 * windup * (1 - extend) + (openGate ? 1.551 : 0.768) * extend;
        }
        let l = 2.78 * (low ? 0.76 : 1),
          m = 2.66 * (low ? 0.76 : 1),
          d = Math.min(l + m - 0.001, Math.hypot(dz, dy));
        const bend = Math.acos(T.MathUtils.clamp((d * d - l * l - m * m) / (2 * l * m), -1, 1));
        legs[j].rotation.x =
          -Math.atan2(dz, dy) - Math.atan2(m * Math.sin(bend), l + m * Math.cos(bend));
        knees[j].rotation.x = bend;
        const push =
          i === 4 || f < 0.5
            ? 0
            : weight * T.MathUtils.smoothstep(f, 0.5, 0.535) * Math.exp(-(((f - 0.597) / 0.067) ** 2));
        ankles[j].rotation.x = -legs[j].rotation.x - bend + 0.204 * lift + 0.139 * push;
        ankles[j].userData.flex[0] = push;
        legs[j].rotation.z =
          side * (low ? 0.184 : 0.055) * (1 - weight * 0.7) - pelvis.position.x / (low ? 2.739 : 5.184);
        ankles[j].rotation.z = -legs[j].rotation.z;
        ankles[j].rotation.y = 0.147 * side;
        if (i === 0 && j === step) {
          legs[j].rotation.z -= side * hit * 0.119;
          ankles[j].rotation.z = -legs[j].rotation.z;
          ankles[j].rotation.x -= 0.137 * hit;
          ankles[j].rotation.y *= 1 - hit;
        }
        if (i === 1) {
          const growth = j === step ? T.MathUtils.smootherstep(hit + windup, 0, 0.58) : 0;
          shells[j].visible = growth > 0.02;
          shells[j].scale.setScalar(0.434 + 0.715 * growth);
        }
        let punch = !low && j === step && i !== 0 && i !== 3,
          thrower = i === 6;
        let arm = arms[j],
          elbow = elbows[j];
        arm.rotation.x =
          (low ? -1.28 : 0.07) - side * weight * Math.cos(phase - 0.273) * (i === 6 ? 0.216 : 0.32);
        elbow.rotation.x = low ? -0.18 : -0.23;
        arm.rotation.z = side * (0.046 + 0.11 * windup);
        if (low) {
          // Map an alternating stance target from the ground into the rotated shoulder frame.
          const phase = (cycles + 0.5 + j * 0.5) % 1;
          const arc = phase < 0.5 ? 0 : weight * Math.sin((phase - 0.5) * Math.PI * 2);
          const forward =
            3.75 +
            weight *
              stride *
              (phase < 0.5 ? 0.25 - phase : -0.25 + 0.5 * T.MathUtils.smootherstep(phase, 0.5, 1));
          const dest = new V(
            side * (i === 4 ? 2.27 : 1.96),
            hands[j].userData.pad * groundScale + 0.002 + 0.59 * arc,
            forward,
          );
          const grip = body.worldToLocal(root.localToWorld(dest));
          reach(arm, elbow, hands[j], grip, new V(0.25 * side, -0.5, -1));
          levelClaw(j);
        }
        if (punch) {
          arm.rotation.x += windup * (thrower ? -2.74 : 0.63) - hit * (thrower ? 1.52 : 1.23);
          elbow.rotation.x -= windup * 0.86;
        }
        if (i === 1) {
          elbow.rotation.x -= 1.23 * (1 - hit);
          arm.rotation.x -= 0.44 * (1 - hit);
          if (j !== step) arm.rotation.x -= 0.97 * windup;
        }
        if (i === 2 && !rise && !swipe && travel < 31.8) {
          const grip = new V(side * (j ? 1.87 : 1.66), j ? 3.486 : 2.645, j ? 1.47 : 2.148);
          grip.z += swing * side * 0.934;
          reach(arm, elbow, hands[j], grip, new V(side * 0.761, -1, -0.31));
        }
        if (i === 3) {
          arm.rotation.x += run * (j ? 0.78 : 1.206);
          elbow.rotation.x -= run * (j ? 1.41 : 1.12);
          arm.rotation.z += side * run * 0.24;
          if (j === step) {
            arm.rotation.x += windup * 0.84 * (1 - run);
            elbow.rotation.x -= 0.45 * windup * (1 - run);
          }
        }
        // The lead shoulder takes the charge. Subsequent blows and the
        // fighter's alternating hooks have separate targets on the facade.
        if ((i === 1 || i === 3) && step === j && hit > 0 && !(i === 3 && until > -0.94)) {
          const aim =
            i === 3
              ? new V(0.98 * side, openGate ? 9.19 : 6.36, openGate ? 2.526 : 3.521)
              : new V(2.32 * side, 8.63, 3.962);
          const goal = body.worldToLocal(root.localToWorld(aim.divideScalar(scale)));
          const old = arm.quaternion.clone(),
            lower = elbow.quaternion.clone();
          reach(arm, elbow, hands[j], goal, new V(side * 0.89, -0.44, -0.42));
          const f = T.MathUtils.smootherstep(hit, 0.018, 0.986);
          arm.quaternion.slerp(old, 1 - f);
          elbow.quaternion.slerp(lower, 1 - f);
        }
        if (i === 7) {
          arm.rotation.z += side * (0.36 + 0.87 * windup);
          arm.rotation.x -= 0.45 * windup;
        }
        if (rise && !low) {
          // Reach for the parapet, draw the elbows back as the shoulders rise, then release.
          let reach = -1.66;
          let pull = T.MathUtils.smootherstep(climb, 0.055 + 0.04 * j, 0.42 + 0.04 * j);
          arm.rotation.x = T.MathUtils.lerp(
            arm.rotation.x,
            reach + 1.77 * pull + 0.15 * Math.sin(climb * 4 * Math.PI + j * Math.PI),
            Math.min(1, rise * 6),
          );
          elbow.rotation.x = -0.12 - 0.83 * Math.sin(pull * Math.PI);
        }
        // Keep the upright climber's palms at the coping until her shoulders clear it.
        if (swipe > 0 && !rise && j === 1) {
          arm.rotation.x -= swipe * (low ? 0.55 : 1.87);
          arm.rotation.y -= swipe * 1.21;
          arm.rotation.z += swipe * 0.76;
          elbow.rotation.x -= swipe * 0.55;
        }
        if (i === 2 && travel > 31.25 && climb < 0.351 && !studioWalk) {
          const oldArm = arm.quaternion.clone(),
            oldElbow = elbow.quaternion.clone();
          // Each merlon is 0.82 m wide and sits 0.8 m to the side of its wall segment.
          const edge = new V(root.position.x + (j ? 1.2 : -1.8), 10.9505, -27.83);
          const grip = body.worldToLocal(edge);
          reach(arm, elbow, hands[j], grip, new V(side * 0.79, -1, -0.321));
          const pull =
            T.MathUtils.smootherstep(travel, 31.25 + j * 0.3, 33.86) *
            (1 - T.MathUtils.smootherstep(climb, 0.238 + j * 0.021, 0.344));
          arm.quaternion.slerp(oldArm, 1 - pull);
          elbow.quaternion.slerp(oldElbow, 1 - pull);
          brace(hands[j], pull);
        }
      }
      if (i === 4) vault(climb);
      if (raid && i === 2 && step === 1) {
        const lift = Math.min(1, hit + 0.582 * windup);
        body.rotation.z += 0.341 * lift;
        head.rotation.z -= 0.178 * lift;
        legs[1].rotation.x -= 1.024 * lift;
        knees[1].rotation.x += 0.521 * windup - 0.257 * hit;
        legs[1].rotation.z += 0.233 * lift;
        ankles[1].rotation.x += 0.683 * lift;
      }
      if (hammer) {
        hammerSwing(hammer, arms, elbows, hands, windup, hit, scale);
        forge.tether(ankles[1]);
      }
    },
  };
}
export function scout() {
  let g = group(scene);
  const suit = airborne(g);
  for (let j of [-1, 1]) {
    orb(g, 0x97c6db, j * 0.25, 0.06, -0.25, 0.12, 0.38, 0.13).userData.tier = 1;
    box(g, 0xf9bd54, j * 0.41, 0.22, -0.23, 0.41, 0.13, 0.08, j * 0.44).userData.tier = 2;
    box(g, 0xeae4dc, j * 0.75, 0.32, -0.34, 0.9, 0.26, 0.12, j * 0.32).userData.tier = 3;
  }
  const line = lines();
  scene.add(line);
  line.frustumCulled = false;
  const cape = mantle(g);
  function flutter(t, dive, phase = t * 2.33, evading = 0, flight = 1, action) {
    const air = dive ? 1 : flight;
    suit.pose(t, dive, phase, evading, air, action);
    cape(t, dive, air, phase, evading, action?.recoil || 0);
  }
  const trail = wake();
  scene.add(trail);
  return { g, line, trail, flutter, limbs: suit.limbs };
}
export function pureTitan(p, far = false) {
  const rig = wanderer(p, far);
  const { root, hips, trunk, head, limbs } = rig;
  scene.add(root);
  const captive = group(limbs[0].elbow, 0, -1.42, 0.08);
  box(captive, 0x405c65, 0, 0, 0.05, 0.25, 0.47, 0.19);
  orb(captive, 0xe8ae88, 0, 0.37, 0, 0.128, 0.154, 0.131);
  for (let d of [-1, 1]) {
    box(captive, 0x3c302a, d * 0.115, -0.395, 0, 0.111, 0.414, 0.136, d * 0.27);
    box(captive, 0x775340, d * 0.244, 0.13, 0, 0.119, 0.385, 0.122, -d * 0.71);
  }
  batch(captive);
  let lastPose,
    pace = 0;
  return {
    root,
    body: trunk,
    pelvis: hips,
    head,
    detail: rig.detail,
    legs: limbs.map((o) => o.l),
    knees: limbs.map((o) => o.k),
    feet: limbs.map((o) => o.ankle),
    arms: limbs.map((o) => o.a),
    elbows: limbs.map((o) => o.elbow),
    dismiss() {
      captive.visible = false;
    },
    nape(lateral = 0) {
      return trunk.localToWorld(new V(lateral, 2.567, -0.345));
    },
    animate(t, v, gates) {
      root.position.set(v.x, v.y || 0, v.z);
      const crossing = v.crossing ?? -1;
      const glide =
        T.MathUtils.smoothstep(crossing, launchPoint, launchPoint + 0.115) *
        (1 - T.MathUtils.smoothstep(crossing, 0.878, 1));
      const slope =
        (v.pitch || 0) *
        T.MathUtils.smoothstep(crossing, 0, 0.044) *
        (1 - T.MathUtils.smoothstep(crossing, 0.473, launchPoint));
      const climb = Math.max(0, slope);
      const loading =
        T.MathUtils.smoothstep(crossing, 0.464, 0.518) *
        (1 - T.MathUtils.smoothstep(crossing, 0.518, launchPoint));
      const elapsed = v.landed == null ? 2 : t - v.landed;
      const impact =
        T.MathUtils.smoothstep(elapsed, 0, 0.108) * (1 - T.MathUtils.smoothstep(elapsed, 0.108, 0.41));
      // Lower the crest through the arch. Include space for the next forward step.
      const wall = Math.max(Math.abs(v.x), Math.abs(v.z)),
        lane = Math.min(Math.abs(v.x), Math.abs(v.z));
      const side = Math.abs(v.x) > Math.abs(v.z) ? (v.x < 0 ? 1 : 3) : v.z < 0 ? 0 : 2;
      const tuck =
        crossing < 0 && lane < 6 && gates?.[side]
          ? (1 - T.MathUtils.smootherstep(Math.abs(wall - 27), 2.21, 5.98)) *
            (1 - T.MathUtils.smoothstep(lane, 4.2, 6))
          : 0;
      const crouch = loading * 0.791 + impact + tuck * T.MathUtils.smoothstep(v.h, 7.08, 8.6) * 0.976;
      const dt = lastPose == null || lastPose > t ? 1 : t - lastPose;
      lastPose = t;
      pace += ((v.step > 0 ? 1 : 0) - pace) * (1 - Math.exp(-dt * 19));
      root.rotation.x = 0;
      const turn = Math.atan2(Math.sin(v.dir - root.rotation.y), Math.cos(v.dir - root.rotation.y));
      root.rotation.y += turn * (v.walk < 0.2 ? 1 : 1 - Math.exp(-dt * 16));
      const grab = v.feeding
        ? T.MathUtils.smootherstep(1.5 - v.feeding, 0, 1.05) *
          T.MathUtils.smootherstep(v.feeding, 0, 0.29)
        : 0;
      captive.visible = v.feeding > 0.21;
      captive.rotation.x = grab * 2.55;
      captive.rotation.z = Math.sin(t * 8) * 0.3;
      gaitPose(rig, v, t, {
        climb,
        crouch,
        slope,
        impact,
        glide,
        grab,
        tuck,
        pace: v.gallery ? Number(v.step > 0) : pace,
      });
    },
  };
}

function handcart(root) {
  const cart = group(root),
    frame = group(cart);
  for (let d of [-1, 1]) {
    box(frame, 0x78421e, 0.324 * d, 0.602, 0.712, 0.055, 0.062, 1.094).rotation.x = 0.165;
    box(frame, 0x4a382c, 0.324 * d, 0.664, 0.351, 0.068, 0.076, 0.23).rotation.x = 0.165;
    box(frame, 0x91572d, 0.315 * d, 0.612, 1.015, 0.083, 0.236, 0.723);
    box(frame, 0x754327, 0, 0.621, 1.015 + d * 0.32, 0.671, 0.225, 0.058);
    for (let l of [-1, 1])
      box(frame, 0x574234, 0.31 * d, 0.626, 1.028 + l * 0.297, 0.106, 0.255, 0.051);
  }
  box(frame, 0x694931, 0, 0.465, 1, 0.711, 0.063, 0.715);
  box(frame, 0x403532, 0, 0.321, 1.056, 1.07, 0.071, 0.095);
  batch(frame);
  const wheels = group(cart, 0, 0.317, 1.056);
  for (let d of [-1, 1]) {
    const x = d * 0.425;
    orb(wheels, 0x614331, x, 0, 0, 0.14, 0.096, 0.096);
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8;
      box(
        wheels,
        0x382c22,
        x,
        Math.cos(a) * 0.301,
        Math.sin(a) * 0.301,
        0.084,
        0.064,
        0.122,
      ).rotation.x = a;
      if (j % 2 === 0)
        box(
          wheels,
          0xaa7343,
          x,
          Math.cos(a) * 0.148,
          Math.sin(a) * 0.148,
          0.029,
          0.292,
          0.031,
        ).rotation.x = a;
    }
  }
  batch(wheels);
  return { cart, wheels };
}
// A crew works from the street. The hands swing the pail together and water
// follows a ballistic arc from its lip while the base of the building cools.
function bucketCrew(root, chest, arm, other) {
  const bucket = group(chest);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    box(
      bucket,
      i % 2 ? 0x945f31 : 0xa37144,
      Math.sin(a) * 0.177,
      -0.224,
      Math.cos(a) * 0.177,
      0.094,
      0.326,
      0.024,
    ).rotation.y = a;
    for (let y of [-0.095, -0.309])
      box(
        bucket,
        0x454744,
        Math.sin(a) * 0.191,
        y,
        Math.cos(a) * 0.191,
        0.101,
        0.024,
        0.017,
      ).rotation.y = a;
  }
  for (const d of [-1, 1]) {
    box(bucket, 0x3f423c, d * 0.182, -0.044, 0, 0.018, 0.13, 0.023);
    box(bucket, 0x635c48, d * 0.191, 0.016, 0, 0.129, 0.038, 0.043);
  }
  batch(bucket);
  const water = group(bucket);
  orb(water, 0x78ccdb, 0, -0.081, 0, 0.17, 0.021, 0.17);
  const drops = Array.from({ length: 23 }, (_, i) =>
    orb(root, i % 3 ? 0x7dc9e1 : 0xe4f8ff, 0, 0, 0, 0.033, 0.056, 0.033),
  );
  return function (t, id, paused) {
    const u = paused ? 0 : (t * 0.696 + id * 0.227) % 1;
    const swell =
      T.MathUtils.smootherstep(u, 0.038, 0.344) * (1 - T.MathUtils.smootherstep(u, 0.4, 0.78));
    const pour =
      T.MathUtils.smootherstep(u, 0.305, 0.464) * (1 - T.MathUtils.smootherstep(u, 0.494, 0.768));
    chest.rotation.x = 0.13 - 0.167 * swell + 0.4 * pour;
    const angle = -0.516 - swell * 1.171;
    arm.rotation.x = other.rotation.x = angle;
    arm.rotation.y = -0.192;
    other.rotation.y = 0.192;
    bucket.position.set(
      0,
      0.451 - 0.476 * Math.cos(angle) - 0.229 * Math.sin(angle),
      0.019 - 0.476 * Math.sin(angle) + 0.229 * Math.cos(angle),
    );
    bucket.rotation.x = 1.774 * pour;
    water.visible = u < 0.38 || u > 0.915;
    for (const [i, drop] of drops.entries()) {
      const flight = (u - 0.356 - (i % 6) * 0.016) * 2.53;
      drop.visible = flight >= 0 && flight < 1;
      if (!drop.visible) continue;
      const x = Math.sin(3.781 * i);
      drop.position.set(
        x * (0.063 + 0.382 * flight),
        1.26 + flight * (2.87 + 0.345 * x) - 3.28 * flight * flight,
        0.731 + (1.573 + 0.318 * Math.cos(i)) * flight,
      );
      drop.scale.setScalar((0.073 - 0.039 * flight) * (1 + x * 0.23));
      drop.scale.z *= 1.43;
    }
  };
}
export function artisan() {
  const root = group(scene),
    chest = group(root, 0, 0.61, 0);
  const legs = [-1, 1].map((d) => {
    const leg = group(root, d * 0.121, 0.706, 0),
      trousers = group(leg);
    orb(trousers, 0x584b3c, 0, -0.15, 0, 0.117, 0.261, 0.117);
    orb(trousers, 0x483c31, 0, -0.087, 0.011, 0.116, 0.127, 0.122);
    orb(trousers, 0x574635, 0, -0.341, 0.023, 0.09, 0.103, 0.1);
    batch(trousers);
    const shin = group(leg, 0, -0.327, 0);
    orb(shin, 0x443126, 0, -0.092, -0.019, 0.094, 0.181, 0.114);
    orb(shin, 0x563a29, 0, -0.187, -0.013, 0.088, 0.173, 0.095);
    orb(shin, 0x2a2019, 0, -0.091, 0, 0.097, 0.039, 0.121);
    orb(shin, 0x30241e, 0, -0.302, 0.064, 0.098, 0.094, 0.177);
    box(shin, 0x1c1814, 0, -0.368, 0.052, 0.169, 0.029, 0.263);
    batch(shin);
    return { leg, shin };
  });
  const body = group(chest);
  orb(body, 0x9e6239, 0, 0.274, 0, 0.277, 0.354, 0.197);
  orb(body, 0x6d422e, 0, 0.127, 0, 0.277, 0.192, 0.203);
  orb(body, 0x724b36, 0, 0.031, 0.021, 0.263, 0.124, 0.19);
  orb(body, 0x392c24, 0, 0.103, 0, 0.286, 0.082, 0.227);
  for (let k = 0; k < 4; k++) orb(body, 0xca9a57, 0, 0.199 + 0.079 * k, 0.196, 0.012, 0.012, 0.014);
  humanHead(body, 0.798, 0.936, true);
  for (let d of [-1, 1]) {
    orb(body, 0x613d26, d * 0.134, 0.257, -0.104, 0.114, 0.18, 0.137, -d * 0.176);
    box(body, 0x5e3623, d * 0.16, 0.119, 0.212, 0.098, 0.111, 0.073);
    box(body, 0xc8a36c, d * 0.16, 0.148, 0.259, 0.081, 0.024, 0.009);
  }
  box(body, 0xc39b60, 0, 0.098, 0.232, 0.093, 0.077, 0.035);
  orb(body, 0x416866, 0, 0.54, 0, 0.266, 0.092, 0.195);
  orb(body, 0x355153, 0.17, 0.455, 0.124, 0.077, 0.134, 0.058, 0.571);
  for (let d of [-1, 1]) {
    box(body, 0x603d2a, 0.139 * d, 0.323, 0.159, 0.052, 0.461, 0.045, d * -0.163);
    box(body, 0xb68a48, 0.131 * d, 0.292, 0.192, 0.048, 0.039, 0.019);
  }
  batch(body);
  function sleeve(d) {
    const shoulder = group(chest, d * 0.259, 0.451, 0.019);
    orb(shoulder, 0xa88354, d * 0.035, -0.059, 0, 0.124, 0.134, 0.133);
    orb(shoulder, 0xd9c59b, d * 0.05, -0.149, 0.021, 0.106, 0.183, 0.106);
    orb(shoulder, 0xecdbb3, d * 0.062, -0.247, 0.042, 0.108, 0.073, 0.107);
    orb(shoulder, 0xc08963, d * 0.073, -0.343, 0.104, 0.077, 0.164, 0.073, -d * 0.074).rotation.x =
      -0.511;
    orb(shoulder, 0x442e21, d * 0.079, -0.421, 0.158, 0.084, 0.093, 0.085);
    orb(shoulder, 0x6a4932, d * 0.072, -0.471, 0.211, 0.082, 0.107, 0.077);
    for (let n = 0; n < 4; n++)
      orb(shoulder, 0x84583b, d * (0.015 + n * 0.031), -0.493, 0.245, 0.026, 0.058, 0.046);
    return batch(shoulder);
  }
  const arm = sleeve(1),
    other = sleeve(-1);
  const tool = group(arm);
  box(tool, 0x704128, 0.074, -0.482, 0.384, 0.058, 0.064, 0.654);
  box(tool, 0x34261e, 0.074, -0.482, 0.306, 0.063, 0.068, 0.211);
  box(tool, 0x7e8483, 0.074, -0.489, 0.652, 0.154, 0.252, 0.147);
  box(tool, 0x444849, 0.074, -0.382, 0.649, 0.13, 0.076, 0.12);
  box(tool, 0xb0b3b1, 0.074, -0.608, 0.654, 0.157, 0.044, 0.158);
  batch(tool);
  const folio = group(chest, 0, 0.258, 0.432);
  for (const d of [-1, 1]) {
    box(folio, 0x713c24, 0.139 * d, 0, 0, 0.304, 0.041, 0.328, d * 0.34);
    for (const y of [0.035, 0.057])
      box(folio, 0xe3cb8c, 0.139 * d, y, 0, 0.275, 0.022, 0.311, d * 0.34);
    for (let n = 0; n < 6; n++)
      box(folio, 0x866c41, 0.135 * d, 0.072, 0.039 * n - 0.102, 0.197, 0.006, 0.01, d * 0.34);
  }
  batch(folio);
  folio.visible = false;
  let wagon;
  const cargo = {};
  for (const kind of ["gold", "wood", "food", "science"]) {
    const bundle = group(root, 0, 0.95, -0.26);
    box(bundle, 0x775037, 0, 0, 0, 0.55, 0.34, 0.36);
    for (let y of [-0.13, 0.14]) box(bundle, 0xb88756, 0, y, 0, 0.58, 0.055, 0.39);
    for (let j = -1; j <= 1; j++) {
      if (kind === "wood")
        orb(bundle, 0x96572f, 0.15 * j, 0.21, 0, 0.114, 0.115, 0.57).rotation.y = 1.57;
      else
        orb(
          bundle,
          { gold: 0xe8b233, food: 0xc8412f, science: 0x629bc4 }[kind],
          0.153 * j,
          0.2,
          0,
          0.139,
          0.147,
          0.126,
        );
    }
    cargo[kind] = batch(bundle);
    bundle.visible = false;
  }
  const dust = group(root);
  for (let i = 0; i < 7; i++)
    box(
      dust,
      0xf4bc59,
      Math.sin(i * 25) * 0.32,
      0.6 + (i % 3) * 0.14,
      Math.cos(i) * 0.26,
      0.044,
      0.12,
      0.042,
      i,
    );
  batch(dust);
  let waterCrew;
  return {
    root,
    douse(t, id, paused) {
      tool.visible = dust.visible = false;
      waterCrew ??= bucketCrew(root, chest, arm, other);
      waterCrew(t, id, paused);
    },
    walk(w, kind, carts = false) {
      tool.visible = w.state === "work" && (kind === "wood" || kind === "gold");
      const cycle = w.step / 1.56;
      for (let i = 0; i < 2; i++) {
        const { leg, shin } = legs[i],
          f = (cycle + i * 0.5) % 1;
        const arc = w.walking && f > 0.5 ? Math.sin((f - 0.5) * Math.PI * 2) : 0;
        const forward = w.walking
          ? (f < 0.5 ? 0.25 - f : 0.5 * T.MathUtils.smootherstep(f, 0.5, 1) - 0.25) * 1.56
          : 0;
        const height = 0.617 - arc * 0.167;
        const angle = Math.acos(
          T.MathUtils.clamp(
            (forward * forward + height * height - 0.327 ** 2 - 0.309 ** 2) / (2 * 0.327 * 0.309),
            -1,
            1,
          ),
        );
        leg.rotation.x = -Math.atan2(forward, height) - angle * 0.474;
        shin.rotation.x = angle;
      }
      other.rotation.x = w.walking ? 0.32 * Math.sin(cycle * 2 * Math.PI) : -0.206;
      const pushing = carts && w.load > 0 && w.kind !== "science";
      if (pushing) wagon ??= handcart(root);
      if (wagon) {
        wagon.cart.visible = !!pushing;
        wagon.wheels.rotation.x = w.step / 0.317;
      }
      for (let k in cargo) {
        cargo[k].visible = w.kind === k && w.load > 0;
        if (cargo[k].visible) cargo[k].position.set(0, pushing ? 0.739 : 0.95, pushing ? 1.042 : -0.26);
      }
      folio.visible = w.state === "work" && kind === "science";
      if (pushing) {
        chest.rotation.x = 0.153;
        arm.rotation.x = other.rotation.x = -0.291;
        dust.visible = false;
        return;
      }
      if (folio.visible) {
        dust.visible = false;
        chest.rotation.x = 0.122;
        arm.rotation.x = -0.687 + Math.sin(w.progress * 5.354) * 0.137;
        other.rotation.x = -0.685;
        return;
      }
      if (w.state === "work" && kind === "food") {
        dust.visible = false;
        const pull = 0.5 + 0.5 * Math.sin(w.progress * 5.71);
        chest.rotation.x = 0.321 + pull * 0.571;
        arm.rotation.x = -0.799 + pull * 0.758;
        other.rotation.x = -0.619 + pull * 0.199;
        return;
      }
      if (w.state !== "work") {
        dust.visible = false;
        arm.rotation.x = w.walking ? -0.361 * Math.sin(cycle * 2 * Math.PI) : -0.164;
        chest.rotation.x = w.load ? 0.24 : 0;
        return;
      }
      this.work(w.progress, w.id, false);
    },
    work(t, id, stun) {
      let phase = (t * 1.18 + id * 0.23) % 1,
        hit = stun ? 0 : (0.5 - 0.5 * Math.cos(phase * 6.283)) ** 2;
      chest.rotation.x = 0.04 + 0.43 * hit;
      other.rotation.x = -0.61 + 0.253 * hit;
      arm.rotation.x = -2.14 + hit * 1.95;
      dust.visible = hit > 0.79;
      dust.position.set(0.32, -0.31, 0.7);
      dust.scale.setScalar(0.62 + hit * 0.52);
    },
  };
}
