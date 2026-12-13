// Camera moves are relative to live world space. Executed immediately before
// renderWorld in the temporary recorder bundle. No gameplay edits or baked poses.
function eye(o) {
  const {
    camera,
    center,
    s,
    enemy,
    E,
    H,
    scouts,
    walls,
    scene,
    shake,
    V,
    sightDepth,
    cutsWall,
    boulder,
  } = o;
  const { clip, frame } = window.take;
  const { name, n, phone: v } = clip;
  const t = frame / (n - 1),
    ease = t * t * (3 - 2 * t);
  const L = (a, b) => a + t * (b - a);
  const K = (a, b) => a + ease * (b - a);
  const pt = (x, y, z) => new V(x, y, z);
  const P = E.position;
  const at = (x, y, z) => P.clone().add(pt(x, y, z));
  const face = enemy.head.getWorldPosition(new V());
  const head = (x, y, z) => face.clone().add(pt(x, y, z));
  let focus = 0,
    full = false;
  const move = (pos, target, defocus = true) => {
    camera.position.copy(pos);
    camera.lookAt(target);
    center.copy(target);
    focus = defocus ? target.distanceTo(pos) : 0;
  };
  const orbit = (target, d, a, e, defocus = true) => {
    let pos = new V().setFromSphericalCoords(d, Math.PI / 2 - e, a).add(target);
    pos.y = Math.max(pos.y, 0.68);
    move(pos, target, defocus);
  };
  const amount = shake * (0.73 + 0.27 * Math.cos(frame * 2.1));
  if (clip.swarm)
    full = window.gateLens({ s, packs: o.packs, scouts, pt, move, orbit, L, K, t, frame, name });
  else
    switch (name) {
      case "omen":
        orbit(
          head(0, L(-3.3, -0.37), 1.65),
          L(v ? 42 : 29, v ? 28 : 16),
          L(-0.51, -0.032),
          L(-0.192, -0.122),
        );
        break;
      case "kick":
        move(
          pt(v ? 22 : 21, L(v ? 9.2 : 7, v ? 7.8 : 4.4), L(-42, -36)),
          pt(0, v ? 7 : 8, v ? -31.35 : -32),
        );
        full = true;
        break;
      case "town":
        orbit(pt(-1, 3.7, 0.2), L(v ? 35 : 29, v ? 57 : 52), L(-0.39, 0.105), L(0.375, 0.697));
        break;
      case "build":
        orbit(pt(-5.5, L(1.85, 4), 5.7), L(v ? 14 : 10, v ? 21 : 16), L(0.765, 0.396), L(0.352, 0.251));
        break;
      case "rider": {
        const p = s.rider;
        orbit(pt(p.x, 1.63, p.z - 0.4), L(v ? 10 : 7.6, v ? 8 : 6.1), L(-2.49, -1.44), L(0.099, 0.208));
        break;
      }
      case "doors":
        move(pt(0.03, L(1.6, 2.5), L(-15.8, v ? -13.9 : -12.92)), pt(0, L(4.1, v ? 5.2 : 5.84), -30));
        full = true;
        break;
      case "rush":
        move(pt(L(10, 6), L(7, 5), L(-15, -13)), pt(0, v ? 3.76 : 4.02, L(-26.8, -23)));
        full = true;
        break;
      case "wings": {
        const p = scouts[0].g.position;
        const q = scouts[1].g.position;
        orbit(
          q.clone().lerp(p, v ? 0.111 : 0.32),
          L(v ? 13.7 : 9.7, v ? 6.3 : 5.99),
          L(-3.104, -2.003),
          L(0.194, -0.031),
        );
        break;
      }
      case "charge":
        move(pt(v ? 21 : 20, L(8.5, 5.7), L(-39, -34)), at(0, v ? 8 : 9, 1.2));
        full = true;
        break;
      case "scream":
        orbit(head(0, -0.54, 0.25), L(v ? 11.2 : 8.4, v ? 8 : 5.66), L(0.72, 0.235), -0.144);
        break;
      case "scale":
        orbit(at(0, 10.5, 0), L(21, 17) * (v ? 1.13 : 1), L(2.11, 1.757), L(0.235, 0.187));
        full = true;
        break;
      case "leap":
        orbit(at(0, 2.5, v ? 1.6 : 0.1), L(v ? 26 : 19, v ? 23 : 14.7), L(1.31, 0.775), L(0.32, 0.16));
        full = true;
        break;
      case "cart":
        orbit(
          head(0, -0.03, v ? -0.54 : -1.15),
          L(v ? 16 : 11.8, v ? 14 : 9.6),
          L(-0.388, -0.916),
          L(0.037, 0.14),
        );
        break;
      case "cut":
        orbit(at(-1.3, 3.2, 0.1), L(v ? 24 : 15, v ? 27 : 16), L(-2.83, -3.4), L(0.038, 0.31));
        break;
      case "pitch":
        orbit(head(-1.67, -0.47, -0.35), L(v ? 25 : 21, v ? 21 : 23), L(-0.765, -0.555), 0.062);
        break;
      case "hit":
        move(
          pt(v ? 21 : 16, L(16.24, 10), -34),
          pt(-10.5, v ? 12 : 10, K(v ? -38.5 : -39, -27)),
          false,
        );
        full = true;
        break;
      case "mask":
        orbit(head(0, -1.39, 0), L(v ? 13 : 10, v ? 15 : 13), L(-0.534, -0.94), -0.038);
        break;
      case "span":
        orbit(
          pt(v ? 15.3 : 16, L(12.4, v ? 12.6 : 12.85), L(-30, -26)),
          L(v ? 43 : 35, v ? 43 : 32.8),
          L(-1.916, -1.298),
          L(0.475, 0.36),
          false,
        );
        full = true;
        break;
      case "duel":
        if (clip.ui) return;
        orbit(
          head(0, -0.996, -0.51),
          L(v ? 16.1 : 12.2, v ? 12.7 : 10.6),
          L(-0.995, -0.252),
          L(0.148, -0.083),
        );
        break;
      case "return":
        orbit(
          enemy
            .nape()
            .clone()
            .add(pt(0, 0.35, -0.35)),
          L(v ? 12 : 9, v ? 9 : 6.3),
          L(-2.25, -3.66),
          L(0.027, 0.305),
        );
        break;
      case "verdict":
      case "title": {
        const end = name === "title";
        const before = v ? 45 : 60;
        const at = end ? frame + before : frame;
        const rate = at / (before + (v ? 90 : 105) - 1);
        const sc = Math.min(1, Math.max(0, (at - before + 17) / 38));
        const slide = sc * sc * (3 - 2 * sc);
        move(
          pt(-20 + 15 * rate, 16 + 9 * rate, 34 + 9 * rate),
          pt(v ? 0 : -25 * slide, 36.9 - 1.28 * rate + (v ? 0.5 : 0), -37),
          false,
        );
        break;
      }
      default:
        return;
    }
  if (amount > 0.001) {
    camera.position.y += amount * Math.sin(frame * 2.52) * 0.19;
    camera.position.x += amount * Math.sin(frame * 1.73) * 0.072;
  }
  camera.updateMatrixWorld();
  walls.forEach(
    (w, i) =>
      (w.visible =
        ["town", "title", "verdict"].includes(name) && i === 2
          ? false
          : full || !cutsWall(i, camera.position, center)),
  );
  scene.fog.density = 0.00366;
  sightDepth.value = focus;
  window.take.focus = focus;
  window.take.pose = {
    p: P.toArray(),
    head: face.toArray(),
    cam: camera.position.toArray(),
    scouts: scouts.map((m) => m.g.position.toArray()),
    boulder: boulder.visible ? boulder.position.toArray() : null,
  };
}
module.exports = eye;
