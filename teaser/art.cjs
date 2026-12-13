// Transparent title and chapter lettering, drawn over the recorded frames.
// The two type families and shield are shared with the playable game.
async function titles({ phone: v, clips, fonts }) {
  for (const [name, url] of Object.entries(fonts)) {
    const font = new FontFace(name, "url(" + url + ")");
    await font.load();
    document.fonts.add(font);
  }
  const W = v ? 1080 : 1920,
    H = v ? 1920 : 1080;
  const stage = (w = W, h = H) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };
  const surface = stage(),
    ctx = surface.getContext("2d", { willReadFrequently: true });
  const cap = Math.min,
    clamp = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const out = (x) => 1 - (1 - clamp(x)) ** 3;
  const roll = (x, m = 1) => ((x % m) + m) % m;
  const start = Object.fromEntries(clips.map((s) => [s.name, s.first]));
  const last = clips.at(-1);
  const swarm = !!last.swarm;
  const end = last.first + last.n;
  const gold = "#edc67d";
  const stop = (gradient, colors) => {
    colors.forEach(([a, c]) => gradient.addColorStop(a, c));
    return gradient;
  };
  const fill = (color, c = ctx) => {
    c.fillStyle = color;
    c.fillRect(0, 0, W, H);
  };
  const ramp = (x, y, p, q, colors) => stop(ctx.createLinearGradient(x, y, p, q), colors);
  const radial = (x, y, size, colors) => stop(ctx.createRadialGradient(x, y, 0, x, y, size), colors);
  const full = (alpha, color) => {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    fill(color);
    ctx.restore();
  };
  const gem = (x, y, a, fill = gold) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI * 0.25);
    ctx.fillStyle = fill;
    ctx.fillRect(-a / 2, -a / 2, a, a);
    ctx.restore();
  };
  const type = (c, font, size, space) => {
    c.font = size + "px " + font;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.letterSpacing = space + "px";
    c.fontKerning = "normal";
  };
  let seed = 24421;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const sparks = Array.from({ length: 128 }, (_, i) => [
    random(),
    random(),
    random(),
    random(),
    random(),
  ]);
  function ash(time, strength) {
    if (strength <= 0.002) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let j = 0; j < sparks.length; j++) {
      const [px, py, jitter, size, rate] = sparks[j];
      const xx = roll(px + 0.021 * time + 0.018 * Math.sin(time * 1.97 + 31 * jitter)) * W;
      const yy = roll(py - time * (0.048 + 0.126 * rate)) * H;
      const a = 0.55 + 1.45 * size ** 3;
      const pulse =
        (0.38 + 0.62 * Math.sin(3.05 * time + 21 * px + 27 * py) ** 2) *
        (v ? 0.49 + (0.51 * yy) / H : 1 - (0.53 * xx) / W);
      const size2 = rate * a;
      ctx.globalAlpha = clamp(strength * 0.842 * pulse);
      ctx.fillStyle = radial(xx, yy, a * 9, [
        [0, "#ffb35cce"],
        [0.25, "#fc550c55"],
        [1, "#ff732600"],
      ]);
      ctx.fillRect(xx - 9 * a, yy - 9 * a, 18 * a, 18 * a);
      ctx.fillStyle = j % 3 === 0 ? "#ffe9a2" : "#ff963e";
      ctx.beginPath();
      ctx.ellipse(
        xx,
        yy,
        a * 0.78,
        a * (1 + size2 * 1.78),
        0.28 + 0.11 * Math.sin(time + px),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
  // Bake subtle foil wear into the type instead of changing grain per frame.
  const logo = stage(1280, 410);
  const text = logo.getContext("2d", { willReadFrequently: true });
  const label = "TITANS";
  text.wordSpacing = "0px";
  type(text, "C", 185, 2);
  const pts = Math.min(284, (185 * 1160) / text.measureText(label).width);
  type(text, "C", pts, 2);
  text.lineJoin = "round";
  for (let i = 7; i > 0; i--) {
    text.fillStyle = i === 7 ? "#24170e" : i > 4 ? "#674427" : "#996133";
    text.fillText(label, 640, 292 + i);
  }
  text.lineWidth = 2.8;
  text.strokeStyle = "#ffebbb";
  text.strokeText(label, 640, 292);
  text.fillStyle = stop(text.createLinearGradient(0, 292 - pts * 0.768, 0, 294), [
    [0, "#fff3cf"],
    [0.17, "#ffe6ae"],
    [0.475, "#eed19b"],
    [0.498, "#f0d4a5"],
    [0.52, "#d0a260"],
    [0.81, "#e7bb72"],
    [0.968, "#f1d9aa"],
    [1, "#b77840"],
  ]);
  text.fillText(label, 640, 292);
  // Fixed-scale wear remains legible in the smaller social export.
  const px = text.getImageData(0, 0, 1280, 410);
  for (let y = 0; y < 410; y++)
    for (let x = 0; x < 1280; x++) {
      const i = (y * 1280 + x) * 4;
      if (px.data[i + 3] === 0) continue;
      const grit =
        (random() - 0.5) * 42 -
        (random() < 0.036 ? random() * 93 : 0) +
        7.1 * Math.sin(x * 0.095 + y * 0.147) * Math.sin(y * 0.051 + x * 0.012);
      for (let k = 0; k < 3; k++) px.data[i + k] += grit;
    }
  text.putImageData(px, 0, 0);
  const crest = (x, y, s) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.translate(-32, -38);
    ctx.strokeStyle = "#ffdb94";
    ctx.lineWidth = 1.73;
    const shield = new Path2D("M3 4H61V45Q60 59 32 73Q4 59 3 45Z");
    ctx.fillStyle = "#101c24e8";
    ctx.fill(shield);
    ctx.stroke(shield);
    const feather = new Path2D("M7 8L36 37V45L12 24ZM9 25L39 49V55L16 40ZM13 41L40 58L32 59L18 52Z");
    ctx.fillStyle = "#fff2cd";
    ctx.fill(feather);
    ctx.translate(64, 0);
    ctx.scale(-1, 1);
    ctx.fillStyle = "#c4995c";
    ctx.fill(feather);
    ctx.restore();
  };
  function rule(x, y, inside, span, side, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(side, 1);
    ctx.globalAlpha *= alpha;
    const tip = inside + span;
    ctx.fillStyle = ramp(inside, y, tip, y, [
      [0, "#f8ce8a"],
      [0.62, "#ffc3718b"],
      [1, "#ebae5c00"],
    ]);
    ctx.fillRect(inside, -1, span, 2);
    gem(inside - 11, 0, 7.7);
    ctx.restore();
  }
  const shaft = (x, y, r, opacity) => {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.scale(1, 0.022);
    ctx.fillStyle = radial(0, 0, r, [
      [0, "#ffe29dee"],
      [0.12, "#ffba4f9f"],
      [0.86, "#ff82260b"],
      [1, "#ff9d4000"],
    ]);
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.restore();
  };
  function title(frame, hero = false) {
    const f = hero ? 54 : frame - start.title;
    if (f < -14) return;
    const load = ease((f + 14) / 21);
    const sign = out((f + 2) / 13);
    const sub = ease((f - 12) / 13);
    ctx.save();
    const fog = v
      ? ramp(0, H * 0.29, 0, H, [
          [0, "#090d1600"],
          [0.21, "#1117252b"],
          [0.447, "#080f18d8"],
          [0.673, "#040c15ed"],
          [1, "#08121b9d"],
        ])
      : ramp(0, 0, W * 0.73, 0, [
          [0, "#030a13f9"],
          [0.273, "#07101af5"],
          [0.572, "#09131fcf"],
          [0.74, "#0b132090"],
          [1, "#0b152100"],
        ]);
    full(load, fog);
    full(
      load * 0.7,
      ramp(0, H * 0.854, 0, H, [
        [0, "#0b132000"],
        [1, "#08111af4"],
      ]),
    );
    full(
      load * 0.77,
      radial(v ? W * 0.1 : W * 0.182, v ? H * 0.822 : H * 0.64, W * 0.321, [
        [0, "#ac422d38"],
        [0.411, "#b8482919"],
        [1, "#d64a2200"],
      ]),
    );
    ash(2 + f / 30, load * 0.69);
    ctx.restore();
    if (sign <= 0) return;
    const x = v ? W * 0.483 : W * 0.297;
    const y = v ? H * 0.64 : H * 0.52;
    const a = (v ? 0.746 : 0.84) * (1 + 0.138 * (1 - sign) - 0.025 * clamp(f / last.n));
    ctx.save();
    ctx.globalAlpha = sign;
    ctx.translate(x, y);
    ctx.scale(a, a);
    ctx.shadowBlur = 17;
    ctx.shadowColor = "rgba(3,6,9,.92)";
    ctx.shadowOffsetY = 4;
    crest(0, -280, 1.55);
    type(ctx, "C", 61, 15);
    ctx.fillStyle = "#ffedd0";
    ctx.fillText("AGE OF", 7.5, -151);
    for (const side of [1, -1]) rule(0, -173, 211, 338 * sign, side);
    ctx.drawImage(logo, -640, -199);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    // A small travelling glint follows the raised edge of the wordmark.
    const lightX = -591 + clamp((f - 3) / 40) * 1176;
    const glint = Math.sin(Math.PI * clamp((f - 3) / 40)) ** 2;
    if (glint > 0.01) {
      const burn = stage(1280, 410);
      const pen = burn.getContext("2d");
      pen.drawImage(logo, 0, 0);
      pen.globalCompositeOperation = "source-in";
      pen.fillStyle = stop(pen.createLinearGradient(lightX + 503, 204, lightX + 763, 274), [
        [0, "#fff0c000"],
        [0.46, "#ffffe1bb"],
        [0.64, "#ffda9752"],
        [1, "#ffdd8800"],
      ]);
      pen.fillRect(0, 0, 1280, 410);
      ctx.save();
      ctx.globalAlpha *= glint;
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(burn, -640, -199);
      ctx.restore();
      shaft(lightX, 64, 196, glint * 0.636);
    }
    for (const side of [1, -1]) rule(0, 143, 49, 450 * sign, side, 0.8);
    gem(0, 143, 13);
    shaft(0, 143, 316, 0.49 + 0.39 * (1 - sub));
    ctx.globalAlpha *= sub;
    ctx.shadowBlur = 11;
    ctx.shadowColor = "#100700cc";
    ctx.shadowOffsetY = 2;
    type(ctx, "B", v ? 52 : 45, v ? 4 : 6);
    ctx.fillStyle = "#fff0d6";
    ctx.fillText(
      swarm ? "CAN YOU HOLD THE NORTH GATE?" : "CAN YOU SURVIVE ALL EIGHT SIEGES?",
      0,
      246 + 16 * (1 - sub),
    );
    ctx.restore();
  }
  function line(frame, scene, lines, phoneLines) {
    const shot = clips.find((x) => x.name === scene);
    const u = frame - shot.first;
    if (u < 0 || u >= shot.n) return;
    const a = out((u + 1) / 8) * ease((shot.n - u) / 8);
    const intro = out((u + 1) / 14);
    const words = v ? phoneLines : lines;
    const sz = v ? 65 : 59;
    const x = W * (v ? 0.489 : 0.5),
      y = v ? H * 0.737 : H * 0.853;
    const pad = v ? 0.52 : 0.605;
    full(
      a,
      ramp(0, H * pad, 0, H, [
        [0, "#03091400"],
        [0.31, "#060d1861"],
        [0.58, "#050d17c4"],
        [0.87, "#07121bbb"],
        [1, "#070d18bc"],
      ]),
    );
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y + (1 - intro) * 17);
    ctx.scale(0.982 + (0.03 * u) / shot.n, 0.982 + (0.03 * u) / shot.n);
    type(ctx, "C", sz, v ? 2 : 3.35);
    const wide = Math.max(...words.map((l) => ctx.measureText(l).width));
    const top = -(words.length - 1) * sz * 1.096;
    for (let j = 0; j < words.length; j++) {
      const baseline = top + j * sz * 1.096;
      ctx.shadowColor = "#02060d";
      ctx.shadowOffsetY = 4;
      ctx.shadowBlur = 13;
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = "#19110fcc";
      ctx.strokeText(words[j], 0, baseline);
      ctx.fillStyle = ramp(0, baseline - sz * 0.86, 0, baseline, [
        [0, "#fffbe7"],
        [0.74, "#ffedc6"],
        [1, "#f7dfac"],
      ]);
      ctx.fillText(words[j], 0, baseline);
    }
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    for (let side of [-1, 1]) rule(0, 39, 34, cap(323, wide * 0.397) * intro, side);
    gem(0, 39, 12);
    shaft(0, 39, 178, 0.68);
    ctx.restore();
  }
  const pop = swarm
    ? [
        [start.shutter + 47, 6, 0.14],
        [start.pass + 7, 4, 0.092],
        [start.escape + 8, 5, 0.129],
      ]
    : [
        [start.kick + 25, 6, 0.18],
        [start.charge + 41, 5, 0.133],
        [start.hit + 31, 7, 0.147],
        [start.span + 16, 7, 0.09],
        [start.return + 23, 4, 0.118],
      ];
  window.art = (frame, hero = false) => {
    ctx.clearRect(0, 0, W, H);
    const c = clips.find((t) => t.first <= frame && t.first + t.n > frame);
    if (c.ui) return "clear";
    if (!hero && frame <= 11) ash(frame / 30, 0.295 * (1 - ease(frame / 11)));
    if (swarm) {
      line(frame, "stampede", ["TWO WAVES OF NINE"]);
      line(frame, "sortie", ["NINE SCOUTS"]);
    } else {
      line(frame, "town", ["BUILD YOUR CITY"], ["BUILD YOUR CITY"]);
      line(frame, "rider", ["OPEN THE GATE TO TRADE"], ["OPEN THE GATE", "TO TRADE"]);
      line(frame, "wings", ["SEND IN THE SCOUTS"], ["SEND IN", "THE SCOUTS"]);
    }
    let active = ["town", "rider", "wings", "stampede", "sortie"].includes(c.name) || frame < 12;
    // Quick changes of exposure come only on contact, no full-frame white flashes.
    for (const [f, n, g] of pop)
      if (frame >= f && frame < f + n) {
        full(g * (1 - (frame - f) / n) ** 2, "#ffddb1");
        active = true;
      }
    if (!swarm && frame >= start.town - 10 && frame < start.town + 8) {
      full(
        0.927 *
          (frame < start.town
            ? ease((frame - start.town + 10) / 9)
            : 1 - ease((frame - start.town + 1) / 8)),
        "#050b13",
      );
      active = true;
    }
    if (frame >= start.verdict - 5 && frame < start.verdict + 8) {
      full(
        0.931 *
          (frame < start.verdict
            ? ease((frame - start.verdict + 5) / 4)
            : 1 - ease((frame - start.verdict + 1) / 8)),
        "#04080d",
      );
      active = true;
    }
    if (frame >= start.title - 14) {
      title(frame, hero);
      if (!hero) full(ease((frame - end + 16) / 15), "#02060a");
      active = true;
    }
    return active ? surface.toDataURL("image/png").split(",")[1] : "clear";
  };
  ctx.clearRect(0, 0, W, H);
  return surface.toDataURL("image/png").split(",")[1];
}
module.exports = titles;
