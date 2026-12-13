// Fine forms added to the parent surface. All coordinates are local to the
// joint, so the same geometry appears in the guide and in a moving battle.
export function profile(s, i) {
  // The naked ear rim folds around a shadowed concha. Its lower root follows
  // the mandibular tendon and the ridge of the cheekbone.
  const red = i === 0;
  const tone = red ? 0xbb8060 : 0xbd9160;
  for (const d of [-1, 1]) {
    s.shield(
      red ? 0x6b2e26 : 0x84462d,
      0.46 * d,
      0.311,
      0.006,
      0.089,
      0.162,
      0.036,
      -0.13 * d,
      d * 1.47,
      -0.14,
    );
    s.finger(tone, [
      [d * 0.427, 0.189, 0.058, 0.044, 0.69],
      [d * 0.464, 0.186, 0.024, 0.043, 0.85],
      [d * 0.501, 0.269, -0.048, 0.035, 1.08],
      [d * 0.518, 0.398, -0.062, 0.031, 1.18],
      [d * 0.494, 0.457, -0.033, 0.027, 1.25],
      [d * 0.458, 0.477, 0.015, 0.024, 1.01],
      [d * 0.448, 0.432, 0.068, 0.021, 0.91],
      [d * 0.437, 0.383, 0.093, 0.001, 0.62],
    ]);
    s.lock(
      tone,
      [d * 0.469, 0.243, 0.043],
      [d * 0.501, 0.294, -0.043],
      [d * 0.489, 0.407, 0.008],
      0.024,
      0.81,
      5,
    );
    if (red) {
      // Fan of thin temporal fibres beneath the pale cranial cap.
      for (let j = 0; j < 8; j++) {
        const q = j / 7;
        s.lock(
          j % 3 === 0 ? 0x9a4932 : 0x712822,
          [d * 0.418, 0.332, 0.128],
          [d * (0.464 - q * 0.039), 0.404 + q * 0.212, 0.133 - 0.288 * q],
          [d * (0.387 - q * 0.212), 0.682 + 0.124 * q, 0.186 - 0.476 * q],
          0.032,
          0.56,
          6,
        );
      }
      s.finger(0xc19574, [
        [d * 0.29, -0.127, 0.398, 0.009],
        [d * 0.418, 0.042, 0.23, 0.043],
        [d * 0.449, 0.236, 0.143, 0.041],
        [d * 0.46, 0.315, 0.131, 0.027],
        [d * 0.387, 0.349, 0.237, 0.001],
      ]);
      for (let j = 0; j < 3; j++) {
        s.lock(
          j ? 0x88402f : 0xc0916c,
          [d * 0.434, 0.229 - 0.037 * j, -0.056],
          [d * 0.446, 0.031 - 0.039 * j, -0.352],
          [d * 0.147, 0.226 - 0.081 * j, -0.456],
          0.028,
          0.71,
          7,
        );
      }
    }
  }
}

export function undercut(s, shades) {
  // The shorter locks over the ears point back, long ones drop to the nape.
  const hair = s.hair;
  s.hair = 0.043;
  for (let k = 0; k < 179; k++) {
    const a = 1.02 + s.random() * 4.25,
      x = Math.sin(a),
      z = Math.cos(a);
    const f = s.random(),
      seed = s.random();
    const y = 0.916 - 0.499 * f + 0.148 * (z + 0.71);
    const spread = 0.504 + 0.04 * seed;
    s.lock(
      shades[k % shades.length],
      [x * 0.362, y - 0.085, z * 0.416],
      [x * spread, y + 0.046, z * 0.593 - 0.114],
      [
        x * (0.465 + 0.115 * seed),
        y - 0.13 - 0.137 * f + 0.114 * seed,
        z * (0.493 + 0.075 * seed) - 0.265,
      ],
      0.042 + 0.033 * seed,
      0.624,
      4,
    );
  }
  for (const d of [-1, 1])
    for (let k = 0; k < 24; k++) {
      const q = s.random(),
        v = s.random();
      s.lock(
        shades[k % shades.length],
        [d * 0.231, 0.818 + 0.101 * q, 0.25],
        [d * (0.453 + 0.058 * q), 0.767 + 0.122 * q, 0.344 - 0.262 * v],
        [d * (0.422 + 0.051 * v), 0.377 + 0.299 * q, 0.203 - 0.132 * v],
        0.049,
        0.64,
        4,
      );
    }
  s.hair = hair;
}

// Articulated dorsal scales follow the natural curve, with bare seams along
// the spine where the shoulders need to roll. Keep the nape exposed.
export function carapace(s, palette) {
  const contour = [
    [3.84, 0.71],
    [3.58, 0.728],
    [3.32, 0.78],
    [3.06, 0.835],
    [2.8, 0.867],
    [2.54, 0.812],
    [2.28, 0.701],
    [2.02, 0.666],
    [1.76, 0.624],
    [1.5, 0.611],
    [1.24, 0.612],
    [0.98, 0.608],
    [0.72, 0.615],
    [0.46, 0.648],
    [0.2, 0.639],
    [-0.06, 0.688],
  ];
  for (let j = 0; j < contour.length; j++) {
    const [y, z] = contour[j],
      w = 0.164 + 0.091 * Math.sin((Math.PI * j) / 16);
    s.shield(palette[(j + 3) % 5], 0, y, -z, w, 0.151, 0.13, 0, Math.PI, 0.05);
  }
  for (const d of [-1, 1]) {
    s.shield(0xc19d6d, d * 0.698, 3.711, -0.571, 0.641, 0.213, 0.212, d * 0.441, Math.PI + d * 0.15);
    s.shield(0xd5af80, d * 0.472, 3.341, -0.721, 0.338, 0.422, 0.236, d * 0.296, Math.PI - d * 0.121);
    for (let j = 0; j < 5; j++) {
      const f = j / 4;
      s.shield(
        palette[(j + 2) % 5],
        d * (0.801 - 0.117 * f),
        2.259 - 0.39 * j,
        -0.652 + 0.103 * f,
        0.691 - 0.096 * f,
        0.19,
        0.167,
        -d * (0.415 - 0.143 * f),
        Math.PI - d * 0.338,
        -0.07,
      );
      s.shield(
        palette[(j + 1) % 5],
        d * (1.376 - 0.207 * f),
        2.323 - 0.383 * j,
        -0.125,
        0.407,
        0.172,
        0.163,
        -d * 0.44,
        d * 1.727,
        0.084,
      );
    }
    s.shield(0xcaa26c, d * 0.811, 0.121, -0.596, 0.618, 0.305, 0.193, d * 0.19, Math.PI - d * 0.41);
  }
}
export function shins(s, thigh, lower, d) {
  lower.shield(0xd8b77c, d * 0.23, -0.46, -0.316, 0.257, 0.479, 0.166, -d * 0.076, Math.PI - d * 0.41);
  lower.shield(0xc69f69, d * 0.217, -1.17, -0.24, 0.196, 0.44, 0.117, -d * 0.078, Math.PI - d * 0.65);
  thigh.shield(0xb28e60, d * 0.511, -1.019, -0.59, 0.43, 0.977, 0.278, d * 0.14, Math.PI - d * 0.78);
  thigh.shield(0xcfac73, d * 0.172, -1.46, -0.684, 0.271, 0.688, 0.166, -d * 0.16, Math.PI - d * 0.28);
  s.shield(0xb79566, d * 0.226, -0.806, -0.711, 0.254, 0.775, 0.189, -d * 0.096, Math.PI - d * 0.39);
  s.shield(0xd9b781, -d * 0.121, -1.15, -0.621, 0.176, 0.718, 0.196, d * 0.103, Math.PI + d * 0.25);
  s.shield(0xb59562, d * 0.122, -2.187, 0.221, 0.21, 0.452, 0.153, d * 0.116, d * 0.274);
}

// Use groups of tapered cubic sweeps instead of a uniform row. Shorter
// strands follow the same part as the large locks but peel off near the tips.
export function parting(s, i, shades) {
  const long = i === 1;
  const tuft = (p, b, c, t, r, count, k) => {
    const rows = [p, b, c, t],
      spread = r * 0.81;
    for (let j = 0; j < count; j++) {
      const shift = (s.random() - 0.5) * 2,
        out = s.random() - 0.5;
      const strand = rows.map(([x, y, z], a) => {
        const u = 0.33 + 0.29 * a;
        return [
          x + u * spread * shift + (s.random() - 0.5) * 0.025,
          y + u * spread * out,
          z + u * spread * out + (s.random() - 0.5) * 0.025,
        ];
      });
      const e = strand[3];
      e[1] += (s.random() - 0.5) * r * 1.62;
      if (j > 3) e[0] += (s.random() - 0.5) * 0.145;
      s.lock(
        shades[(j + k) % shades.length],
        strand[0],
        strand[1],
        e,
        r * (j ? (j > 3 ? 0.186 : 0.552) : 0.911),
        0.724,
        7,
        strand[2],
      );
    }
  };
  s.hair = long ? 0.98 : 0.773;
  for (let n = 0; n < 33; n++) {
    const a = 0.864 + (n / 32) * 4.57,
      x = Math.sin(a),
      z = Math.cos(a);
    const q = s.random(),
      v = s.random(),
      wave = Math.sin(n * 2.72),
      ear = Math.abs(z) < 0.385;
    const p = [0.129 * x - (long ? 0 : 0.105), 1.025 - 0.049 * q, 0.211 * z];
    const b = [x * (0.654 + 0.064 * v), 1.132 - 0.099 * v, z * 0.772];
    const c = [(0.531 + 0.146 * q) * x, 0.164, z * 0.794 - 0.036];
    const t = long
      ? [
          x * (0.434 + 0.212 * q) + 0.121 * wave,
          -0.153 - 0.509 * v + 0.09 * wave,
          z * 0.583 - 0.144 - 0.171 * q,
        ]
      : [
          x * (0.473 + 0.084 * v) + 0.052 * wave,
          -0.167 - 0.146 * v - 0.307 * (z * 0.5 + 0.5) + 0.079 * wave,
          z * 0.549 - 0.031,
        ];
    if (ear && long) {
      c[2] -= 0.087;
      t[2] -= 0.084;
    }
    tuft(p, b, c, t, 0.102 + q * 0.034, 5, n);
  }
  // A side part leaves both eyes readable, even in profile.
  for (const d of [-1, 1]) {
    const f = long ? 0 : 0.176;
    for (let j = 0; j < 6; j++) {
      const u = j / 5,
        v = s.random();
      const xx = 0.368 + u * 0.225;
      const root = [d * (0.055 + 0.094 * v) - f, 1.036 - 0.046 * v, 0.128 + 0.22 * u];
      const arch = [d * (0.341 + 0.125 * u), 1.13 - 0.091 * v, 0.683 - 0.242 * u];
      const cheek = [d * (0.451 + 0.178 * u), 0.314 - 0.182 * u, 0.461 - 0.346 * u + 0.059 * v];
      const end = [
        d * (xx - 0.107 + 0.177 * v),
        -0.159 - 0.337 * v - 0.069 * u,
        0.334 - 0.263 * u - 0.084 * v,
      ];
      if (long) {
        end[0] += d * (0.16 * v - 0.084);
        end[1] += 0.174 * u;
        end[2] -= 0.17 * u;
        arch[0] -= 0.166;
      }
      tuft(root, arch, cheek, end, 0.071 + 0.025 * v, 5, 2 * j + 1);
    }
  }
  s.hair = 0.312;
  if (long) {
    // Broken fringe falls forward on one side and splits around the ear.
    const locks = [
      [
        [0.166, 1.048, 0.063],
        [-0.172, 1.18, 0.546],
        [-0.365, 0.553, 0.638],
        [-0.643, 0.362, 0.353],
        0.102,
      ],
      [
        [0.205, 1.039, 0.034],
        [-0.158, 1.19, 0.532],
        [-0.087, 0.316, 0.724],
        [-0.203, -0.069, 0.581],
        0.032,
      ],
      [[0.095, 1.01, 0.16], [0.006, 0.975, 0.666], [-0.124, 0.53, 0.622], [-0.137, 0.298, 0.601], 0.038],
      [
        [0.216, 1.016, 0.048],
        [-0.024, 0.935, 0.638],
        [0.069, 0.744, 0.61],
        [-0.047, 0.427, 0.625],
        0.062,
      ],
      [[0.178, 1.055, 0.137], [0.371, 0.833, 0.647], [0.147, 0.731, 0.59], [0.337, 0.439, 0.422], 0.097],
      [
        [0.238, 1.027, 0.136],
        [0.576, 1.005, 0.428],
        [0.412, 0.698, 0.378],
        [0.631, 0.367, 0.235],
        0.071,
      ],
      [
        [-0.045, 0.958, 0.14],
        [-0.49, 1.138, 0.519],
        [-0.565, 0.687, 0.426],
        [-0.843, 0.639, 0.454],
        0.039,
      ],
      [
        [-0.129, 0.962, -0.139],
        [-0.737, 0.873, 0.426],
        [-0.534, 0.341, 0.198],
        [-0.823, 0.128, 0.274],
        0.044,
      ],
      [[0.03, 0.981, 0.08], [0.396, 1.118, 0.286], [0.589, 0.793, 0.374], [0.828, 0.807, 0.259], 0.025],
    ];
    locks.forEach((row, j) => tuft(...row, 5, 2 * j));
  } else {
    const locks = [
      [
        [-0.171, 1.043, 0.227],
        [-0.11, 0.824, 0.732],
        [0.107, 0.724, 0.703],
        [0.225, 0.064, 0.654],
        0.061,
      ],
      [
        [-0.185, 1.062, 0.229],
        [-0.015, 0.858, 0.592],
        [0.382, 0.612, 0.556],
        [0.406, 0.267, 0.484],
        0.041,
      ],
      [
        [-0.127, 1.004, 0.161],
        [0.168, 0.96, 0.697],
        [0.312, 0.683, 0.507],
        [0.543, 0.491, 0.453],
        0.089,
      ],
      [[-0.151, 1.04, 0.116], [0.16, 0.939, 0.554], [0.509, 0.591, 0.364], [0.745, 0.238, 0.242], 0.077],
      [
        [-0.164, 0.937, 0.175],
        [-0.277, 0.884, 0.682],
        [-0.432, 0.42, 0.379],
        [-0.345, -0.223, 0.379],
        0.074,
      ],
      [
        [-0.207, 0.97, 0.23],
        [-0.461, 0.643, 0.668],
        [-0.479, 0.371, 0.202],
        [-0.681, 0.082, 0.178],
        0.055,
      ],
      [
        [-0.173, 0.976, 0.196],
        [-0.238, 0.903, 0.649],
        [-0.162, 0.734, 0.616],
        [-0.219, 0.553, 0.521],
        0.041,
      ],
    ];
    locks.forEach((row, j) => tuft(...row, 6, j + 1));
  }
  s.hair = 0;
  if (long)
    for (const d of [-1, 1]) {
      // Keep the pointed helix solid, with a recessed fold instead of a spike.
      s.finger(0xac7055, [
        [d * 0.393, 0.223, 0.151, 0.044],
        [d * 0.466, 0.283, 0.148, 0.104],
        [d * 0.533, 0.403, 0.11, 0.112],
        [d * 0.636, 0.514, 0.065, 0.084],
        [d * 0.774, 0.639, 0.012, 0.035],
        [d * 0.851, 0.703, -0.046, 0.002],
      ]);
      s.lock(
        0x532d25,
        [d * 0.458, 0.252, 0.242],
        [d * 0.535, 0.473, 0.223],
        [d * 0.799, 0.657, 0.023],
        0.081,
        0.422,
        7,
      );
      s.lock(
        0xc78861,
        [d * 0.452, 0.256, 0.252],
        [d * 0.54, 0.334, 0.205],
        [d * 0.718, 0.573, 0.089],
        0.034,
        0.663,
        6,
      );
      s.lock(
        0xd19371,
        [d * 0.449, 0.338, 0.215],
        [d * 0.536, 0.451, 0.204],
        [d * 0.841, 0.692, -0.015],
        0.025,
        0.763,
        6,
      );
    }
}

// The white membrane closes over the mask. Narrow dark strips continue
// past the cheek and turn into horizontal rings at the throat.
export function ivoryMask(s) {
  for (const d of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const base = 0.207 - j * 0.069;
      const path = (offset, radius) =>
        Array.from({ length: 13 }, (_, n) => {
          const a = n / 12;
          const u = 0.934 + a * 2.138;
          const y = base - 0.067 * Math.sin(a * 2.05) + 0.134 * a * a;
          const z = (0.491 + offset) * Math.cos(u) + 0.046 * (0.57 - y);
          return [
            d * (0.419 + offset - (0.063 * j) / 5) * Math.sin(u),
            y,
            z,
            radius * (0.98 - 0.534 * a ** 3) * (n === 0 || n === 12 ? 0.024 : 1),
            0.879 + 0.121 * Math.sin(a * 2.98),
          ];
        });
      s.finger(0x61312b, path(-0.003, 0.036));
      s.finger(0xe5dfd0, path(0.018, 0.025));
    }
    // Angular brow and orbital lip, kept close to the mask surface.
    s.finger(0xd7d2c5, [
      [d * 0.014, 0.384, 0.531, 0.004],
      [d * 0.124, 0.442, 0.499, 0.021],
      [d * 0.221, 0.488, 0.439, 0.032],
      [d * 0.311, 0.539, 0.348, 0.035],
      [d * 0.381, 0.607, 0.239, 0.016],
      [d * 0.435, 0.626, 0.109, 0.002],
    ]);
    s.finger(0xdcd7cb, [
      [d * 0.272, -0.128, 0.392, 0.004],
      [d * 0.312, -0.051, 0.382, 0.027],
      [d * 0.367, 0.073, 0.298, 0.032],
      [d * 0.411, 0.175, 0.229, 0.018],
      [d * 0.419, 0.259, 0.148, 0.002],
    ]);
  }
}
export function throat(s) {
  const profile = [
    [4.32, 0.445, 0.483],
    [4.216, 0.473, 0.498],
    [4.113, 0.501, 0.511],
    [4.01, 0.543, 0.549],
    [3.912, 0.567, 0.577],
    [3.805, 0.852, 0.602],
    [3.71, 0.992, 0.633],
  ];
  for (let j = 0; j < profile.length; j++) {
    const [y, w, dep] = profile[j];
    const strip = (offset, radius) =>
      Array.from({ length: 40 }, (_, n) => {
        const t = (n / 39 - 0.5) * Math.PI * 2;
        const x = (w + offset) * Math.sin(t);
        const f = Math.cos(t);
        const dip = (j * 0.021 + 0.065) * Math.max(0, f) ** 3;
        return [
          x,
          y - dip,
          (dep + offset) * f + 0.046 * (1 - j / 6),
          radius * (0.933 + 0.066 * f),
          0.827 + 0.173 * f,
        ];
      });
    s.finger(0x571d1b, strip(0.001, 0.057));
    s.finger(0xe1ddd2, strip(0.029, 0.034));
  }
}
