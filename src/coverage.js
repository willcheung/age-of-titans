import * as T from "three";
import { position, reach } from "./frontier.mjs";

// Same radii as the simulation. The outer siege ring is broken into arcs to
// distinguish it from the shorter solid range even without color.
export function coverage(scene) {
  const root = new T.Group();
  const bands = [];
  function band(type, radius, color, dashed) {
    const group = new T.Group(),
      n = dashed ? 56 : 1;
    const mat = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.91,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const arc = new T.RingGeometry(
      radius - 0.126,
      radius + 0.126,
      dashed ? 5 : 144,
      1,
      0,
      ((2 * Math.PI) / n) * (dashed ? 0.632 : 1),
    );
    const ring = new T.InstancedMesh(arc, mat, n);
    for (let i = 0; i < n; i++)
      ring.setMatrixAt(i, new T.Matrix4().makeRotationZ((i * 2 * Math.PI) / n));
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);
    const area = new T.Mesh(
      new T.CircleGeometry(radius, 100),
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: dashed ? 0.026 : 0.074,
        depthWrite: false,
      }),
    );
    area.rotation.x = -Math.PI / 2;
    group.add(area);
    bands.push({ group, type, radius, color, dashed });
    root.add(group);
  }
  band("Tower", reach.Tower, "#86fce0", false);
  band("Tower", reach.siege, "#ffdf8b", true);
  band("Outpost", reach.Outpost, "#ffdf8b", false);
  root.visible = false;
  scene.add(root);
  return {
    show(k, t) {
      root.visible = !!k && (t === "Tower" || t === "Outpost");
      if (!root.visible) return;
      const p = position(k);
      root.position.set(p.x, 0.244, p.z);
      for (const b of bands) b.group.visible = b.type === t;
    },
    map(ctx) {
      if (!root.visible) return;
      ctx.save();
      ctx.lineWidth = 1.4;
      for (const b of bands)
        if (b.group.visible) {
          ctx.setLineDash(b.dashed ? [3.2, 3.2] : []);
          ctx.strokeStyle = b.color;
          ctx.beginPath();
          ctx.arc(root.position.x, root.position.z, b.radius, 0, 2 * Math.PI);
          ctx.stroke();
        }
      ctx.restore();
    },
  };
}
