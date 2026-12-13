// Distances in metres, time in simulation seconds. The same trajectory
// applies in the field guide however large the model is on its stage.
export const gravity = 9.81;
export const flightTime = 1.12;
export const wallAim = { y: 10.13, z: 15.82 }; // stone centre relative to the thrower
export const lift = (t) => 0.5 * gravity * t * (flightTime - t);
export function fling(launch, aim, time) {
  const t = Math.max(0, Math.min(flightTime, time));
  const f = t / flightTime;
  launch.x += (aim.x - launch.x) * f;
  launch.y += (aim.y - launch.y) * f + lift(t);
  launch.z += (aim.z - launch.z) * f;
  return launch;
}
export function tangent(launch, scale) {
  return launch
    .clone()
    .set(
      -launch.x / flightTime,
      (wallAim.y / scale - launch.y) / flightTime + (0.5 * gravity * flightTime) / scale,
      (wallAim.z / scale - launch.z) / flightTime,
    );
}

const smooth = (x, a, b) => {
  const t = Math.max(0, Math.min((x - a) / (b - a), 1));
  return t * t * (3 - 2 * t);
};
// Settle into the supporting leg, carry the limb through the point of contact,
// then let its inertia bleed away. Adjacent punches must use different arms
// without flipping between poses while a hand is still extended.
export function stroke(i, wind, elapsed, strikes) {
  const combo = i === 1;
  const release = combo ? 0.264 : i === 0 ? 0.535 : 0.345;
  const recovery = combo ? 0.35 : i === 0 ? 0.787 : i === 3 ? 0.63 : 0.571;
  const pending = wind < release ? 1 - smooth(wind, 0.044, release) : 0;
  const recoil = strikes && elapsed >= 0 ? 1 - smooth(elapsed, 0.057, recovery) : 0;
  const previous = strikes && elapsed >= 0 && elapsed < recovery;
  const anticipation = combo && strikes % 2 ? 0.554 : i === 0 ? 1.326 : 0.984;
  const pause = combo && strikes % 2 ? 0.324 : i === 0 ? 0.571 : 0.446;
  const load = (1 - smooth(wind, pause, anticipation)) * smooth(wind, -0.096, pause);
  const transfer = combo && strikes % 2 ? smooth(elapsed, recovery, recovery + 0.128) : 1;
  return {
    hit: Math.max(pending, recoil),
    draw: load * transfer,
    side: (strikes + (previous ? 1 : 0)) % 2,
  };
}
