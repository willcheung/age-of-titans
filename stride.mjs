// The mesh, footstep Foley and footprints all follow distance travelled.
// Measure heel-to-crown, excluding cargo and held items.
export const stature = [11.193, 11.411, 11.4, 11.602, 5.36, 4.292, 10.711, 11.349];
export const strideLength = (i) => (i === 0 ? 2.348 : i === 4 || i === 5 ? 3.4 : 4.3);
export function gait(i, scale, travel, until, raid) {
  let distance = travel + (raid?.step || 0);
  // Integrate the absolute distance on both sides of each patrol reversal.
  const patrol = i === 5 && until < 0;
  if (patrol) {
    const theta = (-until * Math.PI) / 5;
    const turns = Math.floor((theta + Math.PI / 2) / Math.PI);
    distance += 12 * (turns * 2 + Math.sin(theta) * (turns % 2 ? -1 : 1));
  }
  const stride = strideLength(i);
  const cycles = distance / (scale * stride);
  const step = Math.floor(2 * cycles);
  return { stride, cycles, step, patrol };
}
