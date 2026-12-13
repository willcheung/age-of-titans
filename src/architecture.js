// Recesses, joinery and street furniture use the same batchable material set as the town.
export function townKit({ box, orb, group, shape, post, rock, slate, tiles, stoneBox, batch, rand }) {
  const oak = 0x80502f,
    ebony = 0x3e2c24,
    lead = 0x333637,
    pine = 0xbb8650,
    gilt = 0xc99a53;
  function facade(g, h, c) {
    const tint = [0x495952, 0x6a3532, 0x625345, 0x45505a, 0x64462d][Math.floor(rand() * 5)];
    // Low barns have a wide double door. Taller townhouses get shutters and a bay.
    const barn = h <= 1.1;
    const width = barn ? 0.89 : 0.535;
    for (const side of [-1, 1]) {
      const inset = group(g, side * width * 0.5, 0.62, 1.401);
      box(inset, ebony, 0, 0, 0, 0.065, 0.856, 0.09);
      if (!barn) box(inset, pine, 0, 0.055, 0.047, 0.038, 0.752, 0.031);
    }
    for (let j = 0; j < 5; j++)
      box(
        g,
        j % 2 ? oak : 0x6d4228,
        (width * (j - 2)) / 5,
        0.601,
        1.404,
        width / 5 - 0.006,
        0.773,
        0.049,
      );
    for (const y of [0.418, 0.866]) box(g, lead, 0, y, 1.434, width, 0.039, 0.032);
    box(g, gilt, width * 0.264, 0.624, 1.459, 0.039, 0.047, 0.042);
    box(g, 0x9b8a70, 0, 0.165, 1.521, width + 0.168, 0.113, 0.25);
    if (barn) return;
    const flanked = rand() < 0.49;
    for (let f = 1; f < 3; f++) {
      const y = ((f + 0.497) * h) / 3,
        sy = Math.min(0.864, h * 0.196);
      const shutter = group(g, 0, y, 1.351);
      shutter.scale.set(1, sy, 1);
      for (let x of flanked ? [-0.478, 0.478] : [0]) {
        box(shutter, ebony, x, 0, 0, 0.387, 1.012, 0.095);
        box(shutter, rand() > 0.8 ? 0xcb9b53 : 0x455051, x, 0, 0.046, 0.313, 0.86, 0.041);
        box(shutter, 0xd2c2a6, x, 0.091, 0.083, 0.306, 0.035, 0.019);
        box(shutter, 0xd2c2a6, x, 0, 0.083, 0.027, 0.862, 0.019);
        for (const d of [-1, 1]) {
          box(shutter, tint, x + d * 0.303, 0, 0.025, 0.167, 0.943, 0.087);
          for (let v of [-0.277, 0.311])
            box(shutter, ebony, x + d * 0.303, v, 0.075, 0.166, 0.061, 0.024);
        }
        box(shutter, c, x, -0.5, 0.065, 0.499, 0.109, 0.195);
      }
      if (f === 1) {
        if (rand() < 0.46) {
          box(g, 0x91572b, 0, y - sy * 0.448, 1.556, 1.55, 0.1, 0.451);
          box(g, ebony, 0, y - 0.028, 1.764, 1.548, 0.062, 0.069);
          for (let j = -4; j <= 4; j++)
            box(g, 0x583929, j * 0.174, y - sy * 0.233, 1.756, 0.036, sy * 0.492, 0.037);
          for (let d of [-1, 1])
            box(g, ebony, d * 0.677, y - sy * 0.41, 1.54, 0.092, sy * 0.84, 0.118).rotation.x = 0.851;
        } else {
          box(g, oak, 0, y - sy * 0.419, 1.522, 1.269, 0.153, 0.208);
          for (let j = -5; j <= 5; j++) {
            box(g, j % 2 ? 0x496037 : 0x779042, j * 0.103, y - sy * 0.31, 1.525, 0.134, 0.132, 0.14);
            box(g, j % 2 ? 0xe78948 : 0xc04844, j * 0.103, y - sy * 0.246, 1.538, 0.074, 0.088, 0.066);
          }
        }
      }
    }
    for (let d of [-1, 1]) {
      box(g, ebony, d * 0.749, 0.718, 1.387, 0.12, 0.991, 0.09);
      box(g, tint, d * 0.686, 0.767, 1.406, 0.27, 0.51, 0.081);
      box(g, c, d * 0.687, 0.466, 1.425, 0.378, 0.086, 0.166);
      for (let j of [-1, 1]) box(g, ebony, d * 1.042, h * 0.53, j * 0.488, 0.094, h * 0.933, 0.093);
      box(g, ebony, d * 1.04, h * 0.34, 0, 0.082, 0.093, 2.65);
    }
    // Clay chimney pots, a stone cap and a dark flue.
    for (let j of [-1, 1]) {
      box(g, 0x88523a, 0.65 + j * 0.114, h + 1.852, -0.66, 0.143, 0.255, 0.157);
      box(g, ebony, 0.65 + j * 0.114, h + 1.99, -0.66, 0.172, 0.043, 0.185);
    }
  }
  function barrel(g, x, z, size = 1) {
    const cask = group(g, x, 0.084, z);
    cask.scale.setScalar(size);
    shape(cask, post, 0x95633b, 0, 0.345, 0, 0.253, 0.682, 0.253);
    for (const y of [0.073, 0.318, 0.612]) shape(cask, post, lead, 0, y, 0, 0.267, 0.041, 0.267);
    shape(cask, post, pine, 0, 0.691, 0, 0.238, 0.018, 0.238);
  }
  function marketStand(g, side) {
    const stall = group(g, 1.211 * side, 0.042, 1.163);
    for (const d of [-1, 1]) {
      box(stall, ebony, d * 0.914, 0.891, -0.627, 0.103, 1.782, 0.112);
      box(stall, ebony, d * 0.914, 0.72, 0.716, 0.099, 1.435, 0.11);
      box(stall, pine, d * 0.914, 1.551, 0.051, 0.089, 0.08, 1.699).rotation.x = 0.232;
      box(stall, oak, 0, 0.375, d * 0.46, 1.898, 0.641, 0.114);
      for (let i = 0; i < 8; i++)
        box(
          stall,
          i % 2 ? 0x976435 : 0x80512b,
          (i - 3.5) * 0.232,
          0.366,
          d * 0.531,
          0.213,
          0.641,
          0.041,
        );
      box(stall, lead, 0, 0.181, d * 0.561, 1.904, 0.056, 0.036);
    }
    for (let j = -4; j <= 4; j++) {
      const color = j % 2 ? 0xf0dfb7 : side === 1 ? 0x972d25 : 0x24606c;
      box(stall, color, 0.226 * j, 1.592, 0.032, 0.227, 0.072, 1.827).rotation.x = 0.232;
      box(stall, color, 0.226 * j, 1.303, 0.931, 0.227, 0.173, 0.074);
      orb(stall, color, 0.226 * j, 1.218, 0.935, 0.112, 0.062, 0.048);
    }
    box(stall, pine, 0, 0.717, 0.042, 1.947, 0.092, 1.248);
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.561,
        shade = (side === 1 ? [0xbc3026, 0x94b451, 0xe09624] : [0xa0773e, 0x5d7b30, 0x6c485d])[j + 1];
      for (const d of [-1, 1]) {
        box(stall, oak, x + d * 0.262, 0.792, 0.235, 0.039, 0.126, 0.697);
        box(stall, oak, x, 0.792, 0.24 + d * 0.351, 0.563, 0.126, 0.067);
      }
      for (let n = 0; n < 12; n++) {
        const y = 0.862 + (n >= 9 ? 0.102 : 0);
        orb(
          stall,
          shade,
          x + ((n % 3) - 1) * 0.159,
          y,
          0.101 + ((Math.floor(n / 3) + 1) % 3) * 0.188,
          0.09,
          0.089,
          0.096,
        );
      }
    }
    barrel(stall, side * 0.686, 0.931, 0.675);
  }
  function millBase(g, age) {
    // Central spindle sits forward of the mill cap.
    stoneBox(g, 0xc3af96, 0, 1.664, 0, 2.364, 3.252, 2.279);
    stoneBox(g, 0xefe0ba, 0, 3.569, 0, 2.036, 2.348, 1.994);
    shape(g, slate, age ? 0xb2c5d8 : 0xf0dbb1, 0, 5.586, 0, 2.238, 1.945, 2.238);
    for (let d of [-1, 1]) {
      box(g, ebony, d * 0.9, 3.541, 1.016, 0.134, 2.23, 0.122);
      box(g, ebony, 0, 4.549, 1.004, 2.081, 0.172, 0.124);
      box(g, lead, d * 0.688, 3.71, 1.026, 0.246, 0.564, 0.069);
      box(g, ebony, 0, 1.738, 1.153, 0.286, 0.678, 0.055);
      box(g, pine, d * 1.125, 2.609, 0, 0.908, 0.119, 2.975);
      for (let k = -2; k <= 2; k++) box(g, oak, d * 1.513, 2.915, k * 0.679, 0.077, 0.766, 0.077);
      box(g, ebony, d * 1.518, 3.257, 0, 0.076, 0.094, 2.919);
      for (let n = 0; n < 3; n++) {
        const x = d * (1.27 + 0.227 * n);
        shape(g, post, 0x714426, x, 0.247, 1.747, 0.157, 1.205, 0.157, Math.PI / 2);
        shape(g, post, 0xce9659, x + d * 0.61, 0.247, 1.747, 0.151, 0.017, 0.151, Math.PI / 2);
      }
    }
    box(g, oak, 0, 4.212, 1.386, 0.287, 0.286, 0.786);
    barrel(g, -0.698, 1.434, 0.845);
    if (age)
      for (let d of [-1, 1]) {
        shape(g, post, 0x765443, d * 1.286, 3.078, -0.974, 0.25, 6.061, 0.25);
        shape(g, post, lead, d * 1.286, 6.101, -0.974, 0.286, 0.24, 0.286);
      }
  }
  function windmill(g) {
    const hub = group(g, 0, 4.214, 1.853);
    for (let j = 0; j < 4; j++) {
      const arm = group(hub);
      arm.rotation.z = j * Math.PI * 0.5;
      box(arm, ebony, 0, 1.327, 0, 0.096, 2.757, 0.11);
      box(arm, oak, 0.595, 1.79, 0, 0.063, 1.884, 0.092);
      const sail = box(arm, 0xe8d7b5, 0.29, 1.769, 0.007, 0.56, 1.852, 0.043);
      sail.rotation.y = 0.052;
      for (let n = 0; n < 7; n++)
        box(arm, 0xa37c4b, 0.288, 0.836 + n * 0.311, 0.033, 0.696, 0.033, 0.044);
      box(arm, 0x953c30, 0.297, 2.492, 0.034, 0.566, 0.096, 0.047);
    }
    shape(hub, post, oak, 0, 0, 0, 0.214, 0.371, 0.214).rotation.x = Math.PI * 0.5;
    orb(hub, gilt, 0, 0, 0.213, 0.138, 0.147, 0.085);
    hub.rotation.z = 0.661;
    batch(hub);
    g.userData.sails = hub;
  }
  return { facade, marketStand, millBase, windmill, barrel };
}
