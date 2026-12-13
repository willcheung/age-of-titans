import * as T from "three";

const smooth = T.MathUtils.smootherstep;
const mix = T.MathUtils.lerp;

// Blend out of the exact last living pose. Knees buckle first, then the
// shoulders roll and steam carries the silhouette away. Keep shared materials
// intact so the next pack never inherits a previous Titan's opacity.
export function collapse(actor, form, h) {
  const { root, pelvis, body, head, legs, knees, feet, arms, elbows } = actor;
  const low = form === 4 || form === 5,
    pure = form < 0;
  const side = (Math.floor(Math.abs(root.position.x) * 4) + form) % 2 ? 1 : -1;
  const duration = pure ? 1.8 : form === 0 ? 3.39 : low ? 2.21 : 2.8;
  const start = pelvis.position.y,
    z = pelvis.position.z;
  const from = root.position.y;
  const original = new Map();
  for (const bone of [body, head, ...legs, ...knees, ...feet, ...arms, ...elbows])
    original.set(bone, bone.rotation.clone());
  const angle = (bone, prop, v, f) => {
    const r = original.get(bone)[prop],
      a = v - r;
    bone.rotation[prop] = r + Math.atan2(Math.sin(a), Math.cos(a)) * f;
  };
  if (actor.hammer) actor.hammer.visible = false;
  actor.dismiss?.();
  const fading = new Map(),
    surfaces = new Map();
  root.traverse((m) => {
    if (!m.isMesh || !m.visible) return;
    const mat = m.material;
    surfaces.set(m, mat);
    if (!fading.has(mat)) {
      const copy = mat.clone();
      copy.onBeforeCompile = mat.onBeforeCompile;
      copy.customProgramCacheKey = mat.customProgramCacheKey;
      copy.transparent = true;
      copy.depthWrite = true;
      fading.set(mat, copy);
    }
    m.material = fading.get(mat);
  });
  root.addEventListener("removed", () => {
    for (const mat of fading.values()) mat.dispose();
    for (const [m, mat] of surfaces) if (m.userData.unique) mat.dispose();
    surfaces.clear();
    fading.clear();
  });
  let time = 0;
  const update = (dt) => {
    time += dt;
    const p = Math.min(1, time / duration);
    const land = smooth(p, 0, 0.316);
    const buckle = smooth(p, 0.012, 0.483),
      slump = smooth(p, 0.32, 0.793);
    const recoil = Math.sin(Math.PI * smooth(p, 0, 0.341));
    const weight = Math.sin(Math.PI * smooth(p, 0.338, 0.583));
    const rest = smooth(p, 0.688, 1);
    root.position.y = from * (1 - land);
    const height = low ? 0.97 : pure ? 1.064 : 1.843;
    pelvis.position.y =
      mix(mix(start, start * (low ? 0.755 : 0.581), buckle), height, slump) -
      weight * (pure ? 0.092 : 0.166);
    pelvis.position.z = z - (0.231 * buckle + 0.37 * slump) * (pure ? 0.56 : 1);
    angle(body, "x", low ? 1.56 : 0.629 - 0.195 * slump, buckle);
    body.rotation.x -= recoil * 0.23;
    angle(body, "z", side * (low ? 0.25 : 1.554), slump);
    angle(body, "y", side * (0.197 - 0.413 * slump), buckle);
    angle(head, "x", low ? -0.911 : 0.56 - 0.359 * slump, buckle);
    head.rotation.x -= recoil * 0.341;
    angle(head, "z", -0.241 * side, buckle);
    for (let j = 0; j < 2; j++) {
      const d = j ? 1 : -1,
        near = d !== side;
      angle(legs[j], "x", low ? -1.08 : -0.136 - slump * (near ? 0.842 : 1.067), buckle);
      angle(legs[j], "z", d * (0.127 + 0.115 * slump), buckle);
      angle(knees[j], "x", low ? 2.414 : 1.661 + slump * (near ? 0.827 : 1.037), buckle);
      angle(feet[j], "x", -0.627, buckle);
      angle(arms[j], "x", low ? -1.95 : mix(-0.977, near ? -1.821 : -0.218, slump), buckle);
      angle(arms[j], "z", d * (0.337 + 0.252 * weight), buckle);
      angle(arms[j], "y", 0.417 * side * slump, buckle);
      angle(elbows[j], "x", low ? -0.31 : near ? -0.715 : -0.49, buckle);
      arms[j].rotation.z += d * recoil * 0.45;
    }
    for (const [original, mat] of fading) mat.opacity = original.opacity * (1 - rest);
    if (rest > 0.36)
      root.traverse((m) => {
        m.castShadow = false;
      });
    return p;
  };
  return { root, update, h, progress: 0 };
}
