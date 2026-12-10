export type Point = [number, number];

// ISO/IEC 7810 ID-1: every bank, credit and ID card shares this long side.
export const CARD_CM = 8.56;
// Within this many centimetres of a legal length, a photo is not good enough.
export const NEAR_LIMIT_CM = 2;

const distance = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(bx - ax, by - ay);

export const roundHalf = (cm: number) => Math.round(cm * 2) / 2;

// Points are in the photo's own pixels, so the answer does not depend on how
// large the photo happens to be drawn on screen.
export function measureLength(reference: [Point, Point], referenceCm: number, fish: [Point, Point]): number | null {
  const referencePx = distance(...reference);
  if (!(referenceCm > 0) || referencePx < 4) return null;
  const cm = (distance(...fish) / referencePx) * referenceCm;
  return cm > 0 ? roundHalf(cm) : null;
}

export function nearLimit(lengthCm: number, limits: number[], margin = NEAR_LIMIT_CM): number | null {
  const close = limits
    .filter((limit) => Math.abs(lengthCm - limit) < margin)
    .sort((a, b) => Math.abs(lengthCm - a) - Math.abs(lengthCm - b));
  return close[0] ?? null;
}
