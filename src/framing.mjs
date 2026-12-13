import { giants } from "./frontier.mjs";

const lerp = (a, b, t) => a + (b - a) * t;
function ease(x, a, b) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * t * (t * (6 * t - 15) + 10);
}
// View the approach from ahead, then move onto the field side of the gatehouse
// by the time a fist, claw or construct reaches the stone. Keep the same side
// of the fight when a bridge appears so the camera never crosses the gate.
const onContact = [0.91, 1.631, 1.743, 1.825, 1.693, -2.813, 1.396, -1.718];
export function siegeView(i, position, bridge = 0) {
  const h = giants[i].height,
    { x, y, z } = position;
  const near = ease(z, -64, i === 6 ? -45 : -36) * (1 - ease(z, -30.5, -20));
  const bridgeWeight = i === 7 ? Math.abs(bridge) * near : 0;
  const farCorner = bridge < 0;
  const yaw =
    lerp(i === 0 ? 0.23 : i === 7 ? -0.403 : i === 5 ? -0.988 : 0.34, onContact[i], near) +
    (farCorner ? -0.793 : 0.508) * bridgeWeight;
  const pitch =
    i === 0
      ? 0.25
      : i === 5
        ? 0.345
        : i === 6
          ? 0.392
          : i === 7
            ? 0.396 + 0.149 * bridgeWeight
            : i === 2 || i === 4
              ? 0.46
              : 0.408;
  const shift = i === 1 || i === 3 ? 1.204 : i === 7 ? 1.62 : i === 6 ? 4.8 : i === 5 ? 0.71 : 0;
  return {
    yaw,
    pitch,
    x: x + (farCorner ? -15.56 : 2.87) * bridgeWeight,
    y: y + h * (i === 7 ? 0.542 : i === 0 ? 0.391 : i === 5 ? 0.556 : 0.466),
    z: z + near * shift + (i === 4 ? 2.1 : 0) + 0.34 * bridgeWeight,
  };
}
export function siegeDistance(i) {
  return Math.max(19, giants[i].height * [2.18, 2.15, 2.316, 2.22, 3.94, 4.86, 2.83, 2.795][i]);
}
