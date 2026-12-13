import * as T from "three";
import { onSpan, castIndex, bridgeSide, openBridgeSite } from "./hardening.mjs";
import { blockedStrike, formFor } from "./campaign.mjs";
import { position } from "./frontier.mjs";

const ease = T.MathUtils.smootherstep;
// Both the tabletop demonstrations and the live battlefield build each surface
// in order, from where hardening first forms to its last visible tip.
export function formations(scene) {
  const mesh = (parent, geo, count, color, glow = 0x0d3146) => {
    const material = new T.MeshStandardMaterial({
      color,
      emissive: glow,
      roughness: 0.4,
      metalness: 0.12,
      flatShading: true,
    });
    const m = new T.InstancedMesh(geo, material, count);
    m.castShadow = m.receiveShadow = m.userData.unique = true;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(m);
    return m;
  };
  const bridge = new T.Group(),
    roots = new T.Group();
  scene.add(bridge, roots);
  const sections = 47,
    branches = 11,
    steps = 10;
  const slab = mesh(bridge, new T.BoxGeometry(), sections, 0xbbd9e5);
  const ribs = mesh(bridge, new T.CylinderGeometry(1, 1, 1, 6), sections * 2, 0xbedae0);
  const ribsTips = mesh(bridge, new T.OctahedronGeometry(1), sections * 2, 0xeffaff);
  const crown = mesh(roots, new T.CylinderGeometry(0.73, 1, 1, 7), steps * branches, 0xcfdedc, 0x432b38);
  const barbs = mesh(roots, new T.OctahedronGeometry(), branches * 4, 0xfaf4e0);
  const line = mesh(roots, new T.OctahedronGeometry(), 25, 0xf1d6af);
  const temp = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    axis = new T.Vector3();
  const join = (m, i, a, b, w, d = w) => {
    axis.subVectors(b, a);
    temp.position.lerpVectors(a, b, 0.5);
    temp.scale.set(w, Math.max(0.012, axis.length() * 1.07), d);
    temp.quaternion.setFromUnitVectors(up, axis.normalize());
    temp.updateMatrix();
    m.setMatrixAt(i, temp.matrix);
  };
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  function growBridge(u, preview = false, side = 1) {
    bridge.visible = u > 0.003;
    if (!bridge.visible) return;
    if (preview) {
      bridge.scale.setScalar(0.38);
      bridge.rotation.y = 1.32;
      bridge.position.set(0.06, 0, 1.91);
    } else {
      bridge.position.set(18 * side, 0, -30);
      bridge.scale.set(side, 1, 1);
    }
    const arc = (t) => {
      const { x, y, z } = onSpan(t);
      return vec(x - 18, y - 0.19, z + 30);
    };
    for (let j = 0; j < sections; j++) {
      const k = j / sections,
        from = arc(k),
        to = arc((j + 1) / sections),
        strength = Math.max(0.001, ease(u, 0.79 * k, 0.18 + 0.82 * k));
      join(slab, j, from, to, 3.86 * strength, 0.58 * strength);
      for (let q = 0; q < 2; q++) {
        const d = 2 * q - 1,
          n = j * 2 + q;
        const a = from.clone(),
          b = to.clone();
        a.x += d * 1.741 * strength;
        b.x += d * 1.741 * strength;
        join(ribs, n, a, b, 0.424 * strength);
        const h =
          (0.22 + 0.54 * Math.pow(Math.cos(51 * k), 4) + 0.56 * Math.sin(Math.PI * k)) * strength;
        a.y += 0.295;
        a.x += d * 0.269;
        const tip = a.clone().add(vec(d * 0.446 * h, 1.541 * h, -0.39 * h));
        join(ribsTips, n, a, tip, 0.329 * strength, 0.28 * strength);
      }
    }
    for (const m of bridge.children) m.instanceMatrix.needsUpdate = true;
  }
  function growRoots(u, point, preview = false) {
    roots.visible = !!point && u > 0.003;
    if (!roots.visible) return;
    roots.position.set(point.x, 0, point.z);
    roots.scale.setScalar(preview ? 0.742 : 1);
    line.visible = !preview;
    const source = preview ? vec(0, 0, 0) : vec(11 - point.x, 0.051, -34 - point.z);
    if (!preview)
      for (let j = 0; j < 25; j++) {
        const k = j / 25,
          p = source.clone().multiplyScalar(1 - k);
        const r = 0.191 + 0.117 * Math.cos(95 * k),
          h = Math.max(0.001, ease(u, 0.45 * k, 0.45 * k + 0.1));
        p.x += 0.381 * Math.sin(k * 17);
        join(
          line,
          j,
          p,
          p.clone().add(vec(0.163, 0.913 + 0.457 * Math.cos(k * 33), -0.172)),
          r * h,
          0.326 * h,
        );
      }
    const curve = (j, f) => {
      const a = (2 * j * Math.PI) / branches + f * (j % 2 ? 1.773 : -1.024);
      const r = 3.94 - 1.72 * ease(f, 0, 0.412) + 0.391 * Math.cos(6 * f + 0.219 * j);
      return vec(Math.cos(a) * r, f * (7.74 + 0.837 * Math.cos(j * 2.72)), Math.sin(a) * r);
    };
    for (let j = 0; j < branches; j++) {
      const growth = 0.964 * ease(u, preview ? 0 : 0.429, 0.88 + j * 0.011);
      const at = (k) => curve(j, (k * growth) / steps);
      for (let k = 0; k < steps; k++) {
        const a = at(k),
          b = at(k + 1);
        const width = Math.max(0.002, (0.305 - (0.19 * k) / steps) * ease(growth, 0, 0.216));
        join(crown, j * steps + k, a, b, width);
        if (k % 3 === 0) {
          const d = k === 9 ? 1.23 : 0.524;
          const tip = b.clone().add(vec(a.x * 0.236 * growth, d * growth, a.z * 0.224 * growth));
          join(barbs, j * 4 + k / 3, a, tip, width * 1.24);
        }
      }
    }
    for (const m of roots.children) m.instanceMatrix.needsUpdate = true;
  }
  bridge.visible = roots.visible = false;
  return {
    preview(phase, charge) {
      growBridge(phase === 4 ? charge : 0, true);
      growRoots(phase === 5 ? charge : 0, { x: 0, z: 0 }, true);
    },
    field(s, wind) {
      const t = s.tactic;
      const phase = !s.peace && formFor(s) === 7 && !blockedStrike(s) ? castIndex(s) : -1;
      const grow = ease(3.6 - wind, 0.123, 3.583);
      const live = s.bridge && (s.bridge.end > s.time || s.pures.some((p) => p.crossing != null));
      const bound = s.bramble?.key;
      growBridge(live ? 1 : phase === 4 && openBridgeSite(s) ? grow : 0, false, bridgeSide(s));
      const key = bound || t.plan?.key;
      growRoots(bound ? 1 : phase === 5 ? grow : 0, key && position(key));
    },
  };
}
