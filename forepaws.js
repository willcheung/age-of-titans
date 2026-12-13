import * as T from "three";

// Both quadrupeds transfer their weight through the palm, then spread the
// fingers under load. The palm heel sits directly under the forearm. The
// Jaw's finger bones are plated, with tendon showing between each segment.
export function forepaw(hand, d, claws) {
  const thickness = claws ? 1 : 0.81,
    length = claws ? 1 : 0.902;
  const color = new T.Color(claws ? 0x966347 : 0xba8767);
  const rows = [
    [-0.224, 0.008, 0.02, 0.017],
    [-0.164, -0.016, 0.146, 0.192],
    [-0.101, -0.083, 0.203, 0.284],
    [-0.008, -0.12, 0.206, 0.326],
    [0.068, -0.213, 0.248, 0.259],
    [0.148, -0.291, 0.289, 0.227],
    [0.237, -0.344, 0.334, 0.171],
    [0.294, -0.361, 0.326, 0.145],
    [0.354, -0.366, 0.311, 0.098],
    [0.392, -0.374, 0.253, 0.056],
    [0.405, -0.374, 0.017, 0.009],
  ];
  const n = 24;
  for (let k = 0; k < rows.length; k++) {
    const [z, y, w, h] = rows[k],
      base = hand.points.length / 3;
    for (let j = 0; j < n; j++) {
      const t = (2 * Math.PI * j) / n;
      const x = Math.cos(t),
        v = Math.sin(t);
      hand.vertex(
        new T.Vector3(d * x * w * thickness, (y + h * v) * thickness, z * length),
        color,
        0.853 + 0.142 * v + 0.046 * Math.sin(x * 12.7 + z),
      );
    }
    if (k) hand.ring(base, n, d < 0);
  }
  // Each ray angles away from the center. The thumb starts behind the first
  // knuckle and opposes the other four rather than forming a row of five.
  for (let j = -1; j < 4; j++) {
    const thumb = j < 0,
      root = thumb ? -0.204 : (j - 1.5) * 0.154 + 0.025;
    const tip = [-0.557, -0.288, 0.028, 0.314, 0.535][j + 1];
    const end = [0.477, 0.821, 0.914, 0.811, 0.66][j + 1];
    const girth = thickness * (thumb ? 1.13 : j === 3 ? 0.924 : 1);
    const start = thumb ? 0.1 : 0.262,
      delta = end - start;
    const center = (t) => root + (tip - root) * t;
    const P = (t, y, r, k = 1) => [
      d * center(t) * thickness,
      y * thickness,
      (start + delta * t) * length,
      r * girth,
      k,
    ];
    hand.lock(
      claws ? 0xd19a6d : 0xb68363,
      [d * root * 0.237, 0.037, -0.069],
      [d * root * thickness * 0.764, -0.142, 0.173],
      [d * root * thickness, -0.298, start * length],
      0.027,
      0.738,
      6,
    );
    if (claws) {
      hand.finger(0x973928, [
        P(-0.15, -0.274, 0.039),
        P(0.018, -0.38, 0.101),
        P(0.28, -0.477, 0.083),
        P(0.496, -0.529, 0.075),
        P(0.787, -0.58, 0.067),
        P(0.943, -0.612, 0.047),
        P(1.046, -0.636, 0.005),
      ]);
      hand.finger(0xdec8a3, [
        P(-0.17, -0.31, 0.039),
        P(0.031, -0.365, 0.099),
        P(0.193, -0.389, 0.088),
        P(0.372, -0.435, 0.074),
        P(0.409, -0.458, 0.031, 0.75),
      ]);
      hand.finger(0xf1dec2, [
        P(0.38, -0.424, 0.026, 0.76),
        P(0.458, -0.459, 0.082),
        P(0.601, -0.479, 0.071),
        P(0.747, -0.526, 0.068),
        P(0.808, -0.551, 0.025, 0.65),
      ]);
      // Folded outer hook with a dark seam at the root and a fine ivory point.
      const startClaw = center(0.779),
        l = thumb ? 0.129 : 0.203;
      const claw = (t, y, r, shade) => [
        d * (startClaw + (tip - startClaw) * t * 1.844),
        y,
        start + delta * 0.779 + l * t * 1.587,
        r * girth,
        shade,
      ];
      hand.finger(0xffedce, [
        claw(-0.15, -0.552, 0.029, 0.58),
        claw(0.036, -0.527, 0.081, 0.85),
        claw(0.211, -0.552, 0.075, 1.086),
        claw(0.504, -0.597, 0.063, 1.17),
        claw(0.769, -0.681, 0.038, 1.05),
        claw(0.908, -0.758, 0.019, 0.973),
        claw(1, -0.835, 0.001, 0.858),
      ]);
    } else {
      hand.finger(color, [
        P(-0.15, -0.29, 0.033),
        P(0.063, -0.362, 0.103, 1.114),
        P(0.224, -0.389, 0.081),
        P(0.388, -0.453, 0.077, 0.897),
        P(0.483, -0.464, 0.084, 1.092),
        P(0.637, -0.543, 0.065, 0.96),
        P(0.721, -0.582, 0.072, 1.069),
        P(0.859, -0.607, 0.067, 0.96),
        P(0.943, -0.612, 0.062, 0.91),
        P(1, -0.608, 0.044, 0.854),
        P(1.037, -0.606, 0.002, 0.789),
      ]);
      hand.finger(0xd7ac8b, [
        P(0.794, -0.552, 0.006, 0.77),
        P(0.863, -0.55, 0.032, 0.9),
        P(0.967, -0.554, 0.03, 1.1),
        P(1.009, -0.577, 0.006, 0.83),
      ]);
    }
  }
}
