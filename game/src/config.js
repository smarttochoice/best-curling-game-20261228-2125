// Sheet geometry, one place. Logical stage 1280x720; the sheet runs
// left (hack) to right (house) so the whole end reads at contact-sheet size.

export const W = 1280;
export const H = 720;
export const PANEL_W = 264;

export const SHEET = {
  x0: 292, x1: 1252, y0: 92, y1: 628,
  centreY: 360,
  hackX: 368,
  hogX: 648,
  teeX: 1112,
  backX: 1232,
  house: { x: 1112, y: 360, r12: 116, r8: 78, r4: 40, button: 13 },
  stoneR: 15,
};

export const STONES_PER_TEAM = 8;
export const MATCH_ENDS = 8;

// Deterministic rng so screenshots and pebble are stable per seed.
export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const distToButton = (s) => dist(s.x, s.y, SHEET.house.x, SHEET.house.y);
export const inHouse = (s) => distToButton(s) <= SHEET.house.r12 + SHEET.stoneR;
