import * as T from "three";
import { workRoute } from "./village.mjs";

// A single dynamic ribbon batch shows street-level routes on selection.
// The mini-map and world use the same path the simulation will follow.
export function workLines(scene) {
  const capacity = 8192;
  const geometry = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage);
  const pigment = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", pos);
  geometry.setAttribute("color", pigment);
  const material = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    side: T.DoubleSide,
    vertexColors: true,
  });
  const lines = new T.Mesh(geometry, material);
  lines.frustumCulled = false;
  lines.visible = false;
  lines.renderOrder = 2;
  scene.add(lines);
  const cyan = new T.Color(0x80ffe8),
    amber = new T.Color(0xffdb82),
    red = new T.Color(0xff6955);
  let count = 0,
    ink = cyan;
  function vertex(x, z) {
    pos.setXYZ(count, x, 0.353, z);
    pigment.setXYZ(count, ink.r, ink.g, ink.b);
    count++;
  }
  function line(x, z, u, v, w) {
    if (count > capacity - 6) return;
    const length = Math.hypot(u - x, v - z);
    if (length < 0.002) return;
    const a = ((v - z) * w) / length,
      b = ((x - u) * w) / length;
    vertex(x - a, z - b);
    vertex(x + a, z + b);
    vertex(u - a, v - b);
    vertex(x + a, z + b);
    vertex(u - a, v - b);
    vertex(u + a, v + b);
  }
  function ribbon(s, w, dist) {
    const route = workRoute(s, w);
    if (!route) return;
    const pts = route.points;
    ink = !route.reached ? red : w.load || w.task ? amber : cyan;
    const width = Math.min(0.22, Math.max(0.046, dist * 0.00119));
    const stride = width * 15;
    let start = stride * (((s.time * 0.82) % 1) - 1);
    for (let j = 1; j < pts.length; j++) {
      const { x, z } = pts[j - 1],
        dx = pts[j].x - x,
        dz = pts[j].z - z;
      const d = Math.hypot(dx, dz);
      if (d < 0.005) continue;
      for (; start < d; start += stride) {
        const a = Math.max(0, start) / d,
          b = Math.min(d, start + stride * 0.543) / d;
        if (a < b) line(x + dx * a, z + dz * a, x + dx * b, z + dz * b, width);
      }
      start -= d + stride;
    }
    const end = pts.at(-1);
    const r = 0.63 + width * 3 + Math.sin(s.time * 3.12) * 0.125;
    for (let j = 0; j < 20; j++) {
      const a = (j * Math.PI) / 10,
        b = a + Math.PI / 10;
      line(
        end.x + Math.cos(a) * r,
        end.z + Math.sin(a) * r,
        end.x + Math.cos(b) * r,
        end.z + Math.sin(b) * r,
        width,
      );
    }
  }
  let flash = [],
    until = -1,
    game;
  const display = (s, w, selected) =>
    selected.includes(w.id) || w.approach || (game === s && s.time < until && flash.includes(w.id));
  return {
    acknowledge(s, ids) {
      flash = ids;
      game = s;
      until = s.time + 2.5;
    },
    draw(s, selected, show, dist) {
      count = 0;
      if (show) for (const w of s.people) if (display(s, w, selected)) ribbon(s, w, dist);
      lines.visible = !!count;
      if (count) {
        geometry.setDrawRange(0, count);
        for (const attr of [pos, pigment]) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0, count * 3);
          attr.needsUpdate = true;
        }
      }
    },
    map(s, selected, ctx) {
      ctx.save();
      ctx.lineWidth = 0.84;
      for (const w of s.people) {
        if (!display(s, w, selected)) continue;
        const course = workRoute(s, w);
        if (!course) continue;
        ctx.beginPath();
        ctx.moveTo(w.x, w.z);
        ctx.strokeStyle = course.reached ? (w.task || w.load ? "#ffc76c" : "#58f6df") : "#ff675b";
        for (const p of course.points) ctx.lineTo(p.x, p.z);
        ctx.stroke();
      }
      ctx.restore();
    },
  };
}
