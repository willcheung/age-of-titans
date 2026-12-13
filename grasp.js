import * as T from "three";

// Lay the same finger stations out over a clenched fist and a loaded palm.
// The middle joints carry the weight of a push, the last ones taper into
// separate fingertips. A climbing hand can change shape without a mesh swap.
export function knuckles(hand, d, climber, open, sinew = false) {
  const skin = sinew ? 0x9c392b : climber ? 0xbe836b : 0xba8056;
  const nail = sinew ? 0xe4b08e : climber ? 0xe2b19c : 0xd2a682;
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * d * 0.163;
    const curve = [0.004, 0, 0.021, 0.057][j];
    const w = [0.99, 1, 0.957, 0.861][j];
    const f = (p) => [p[0] * x, p[1] + curve, p[2], p[3] * w, p[4]];
    const shared = [
      [x * 0.46, 0.17, 0.049, 0.061, 0.644],
      [x * 0.79, 0.041, 0.095, 0.076, 0.89],
      [x * 0.916, -0.078, 0.117, 0.081, 1.021],
      [x, -0.173 + curve, 0.124, 0.096 * w, 1.131],
    ];
    const fold = [
      [1.01, -0.221, 0.135, 0.086, 1.081],
      [1.024, -0.281, 0.115, 0.083, 0.967],
      [1.027, -0.319, 0.09, 0.092, 1.076],
      [1.013, -0.337, 0.042, 0.087, 0.894],
      [0.996, -0.343, -0.019, 0.078, 0.817],
      [0.98, -0.327, -0.087, 0.083, 0.969],
      [0.974, -0.294, -0.121, 0.085, 0.83],
      [0.965, -0.246, -0.138, 0.072, 0.76],
      [0.93, -0.186, -0.137, 0.071, 0.74],
      [0.918, -0.131, -0.119, 0.061, 0.697],
      [0.911, -0.095, -0.101, 0.026, 0.572],
      [0.892, -0.086, -0.094, 0.001, 0.61],
    ];
    const spread = [
      [1.067, -0.246, 0.079, 0.082, 1.071],
      [1.14, -0.33, 0.051, 0.078, 0.943],
      [1.23, -0.401, 0.023, 0.077, 1.023],
      [1.257, -0.457, -0.01, 0.069, 0.966],
      [1.284, -0.493, -0.044, 0.065, 0.87],
      [1.335, -0.549, -0.057, 0.067, 1.02],
      [1.371, -0.582, -0.08, 0.063, 0.912],
      [1.399, -0.63, -0.09, 0.06, 0.83],
      [1.425, -0.674 + curve, -0.093, 0.061, 1.032],
      [1.451, -0.73 + curve, -0.098, 0.057, 1.05],
      [1.466, -0.767 + curve, -0.098, 0.043, 0.946],
      [1.475, -0.785 + curve, -0.098, 0.001, 0.774],
    ];
    hand.finger(skin, [...shared, ...fold.map(f)]);
    open?.finger(skin, [...shared, ...spread.map(f)]);
    // Tendons narrow toward the wrist and fan into each raised knuckle.
    for (const h of [hand, open])
      if (h)
        h.lock(
          sinew ? 0xd79669 : climber ? 0xa36151 : 0x9f6744,
          [x * 0.474, 0.19, 0.102],
          [x * 0.707, 0.038, 0.191],
          [x, -0.183 + curve, 0.216],
          0.022,
          0.74,
          6,
        );
    hand.finger(nail, [
      [x * 0.928, -0.188 + curve, -0.195, 0.004, 0.72],
      [x * 0.923, -0.159 + curve, -0.181, 0.029, 0.81],
      [x * 0.911, -0.133 + curve, -0.151, 0.035, 0.88],
      [x * 0.896, -0.103 + curve, -0.128, 0.003, 0.67],
    ]);
    open?.finger(nail, [
      [x * 1.435, -0.666 + curve * 2, -0.037, 0.004, 0.737],
      [x * 1.443, -0.683 + curve * 2, -0.048, 0.031, 0.934],
      [x * 1.455, -0.723 + curve * 2, -0.056, 0.036, 0.969],
      [x * 1.468, -0.76 + curve * 2, -0.052, 0.004, 0.836],
    ]);
  }
  hand.finger(skin, [
    [-d * 0.113, 0.181, -0.032, 0.065, 0.81],
    [-d * 0.248, 0.096, -0.066, 0.114, 0.953],
    [-d * 0.314, 0.003, -0.126, 0.106, 1.04],
    [-d * 0.337, -0.081, -0.158, 0.097, 0.995],
    [-d * 0.304, -0.15, -0.194, 0.091, 0.89],
    [-d * 0.235, -0.202, -0.228, 0.086, 0.981],
    [-d * 0.144, -0.241, -0.239, 0.084, 1.04],
    [-d * 0.062, -0.255, -0.236, 0.073, 0.98],
    [-d * 0.008, -0.258, -0.216, 0.051, 0.787],
    [d * 0.018, -0.246, -0.195, 0.002, 0.68],
  ]);
  open?.finger(skin, [
    [-d * 0.113, 0.181, -0.032, 0.065, 0.81],
    [-d * 0.25, 0.084, -0.021, 0.119, 0.953],
    [-d * 0.334, -0.002, -0.022, 0.095, 1.04],
    [-d * 0.374, -0.055, -0.026, 0.087, 0.995],
    [-d * 0.428, -0.119, -0.042, 0.084, 0.89],
    [-d * 0.463, -0.163, -0.059, 0.086, 0.981],
    [-d * 0.51, -0.202, -0.076, 0.081, 1.04],
    [-d * 0.538, -0.249, -0.081, 0.074, 0.98],
    [-d * 0.557, -0.283, -0.086, 0.063, 0.787],
    [-d * 0.569, -0.308, -0.091, 0.002, 0.68],
  ]);
}

export function handPose(hand, target) {
  const mesh = hand.finish(),
    geo = mesh.geometry;
  if (geo.attributes.position.array.length !== target.points.length)
    throw Error("Incompatible finger poses");
  geo.morphAttributes.position = [new T.Float32BufferAttribute(target.points, 3)];
  const end = new T.BufferGeometry();
  end.setIndex(geo.index);
  end.setAttribute("position", geo.morphAttributes.position[0]);
  end.computeVertexNormals();
  geo.morphAttributes.normal = [end.attributes.normal];
  mesh.updateMorphTargets();
  return mesh.morphTargetInfluences;
}

// Return the back of the hand to horizontal as the forearm changes angle.
// A normal and a tangent transform differently through a nonuniformly
// scaled skeleton. Use both so the palm stays flat throughout the pull.
export function brace(palm, weight) {
  const elbow = palm.parent;
  elbow.updateWorldMatrix(true, false);
  const normal = new T.Vector3(0, 1, 0).transformDirection(elbow.matrixWorld.clone().transpose());
  const wrist = new T.Vector3(0, 0, -1).transformDirection(elbow.matrixWorld.clone().invert());
  const across = new T.Vector3().crossVectors(wrist, normal).normalize();
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across, wrist, normal));
  palm.quaternion.slerp(q, weight);
  palm.userData.spread[0] = weight;
}
