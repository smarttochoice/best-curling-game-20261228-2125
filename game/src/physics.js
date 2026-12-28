// Stone physics: friction, late curl, elastic collisions, and the house
// rule of the game — a swept warm trail cuts friction and straightens curl
// for any stone that rides it, while cold ice bends the stone harder.

import { SHEET, clamp } from './config.js';

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0, angle: 0, spin: 1,
    moving: false, removed: false, thrown: false,
    swept: false, warmRide: false, hitCount: 0, id: Math.random().toString(36).slice(2, 8),
  };
}

export function launch(stone, angle, power, curlDir) {
  const speed = 235 + power * 4.1; // power 0..100 -> 235..645 px/s
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = curlDir;
  stone.moving = true;
  stone.thrown = true;
  stone.hitCount = 0;
  stone.warmRide = false;
}

// How warm is the ice under this point? Trail points fade over ~7 seconds.
export function warmthAt(trail, x, y, now) {
  let warm = 0;
  for (let i = trail.length - 1; i >= 0; i -= 2) {
    const p = trail[i];
    const age = now - p.t;
    if (age > 7) continue;
    const d2 = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d2 < 30 * 30) warm = Math.max(warm, 1 - age / 7);
    if (warm > 0.9) break;
  }
  return warm;
}

// Advance every moving stone by dt. Returns events for sound/stats.
export function stepStones(stones, venue, trail, now, dt, sweepingId) {
  const events = [];
  const sub = 3;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const st of stones) {
      if (!st.moving || st.removed) continue;
      const speed = Math.hypot(st.vx, st.vy);
      if (speed < 4) { st.vx = 0; st.vy = 0; st.moving = false; continue; }
      const warm = warmthAt(trail, st.x, st.y, now);
      if (warm > 0.35 && speed > 60) st.warmRide = true;
      const beingSwept = sweepingId === st.id;
      // Friction: cold ice bites, warm trail and active sweeping glide.
      let friction = venue.friction * (1 - 0.45 * warm) * (beingSwept ? 0.52 : 1);
      // Curl grows as the stone slows, and warm ice straightens it.
      const curlAccel = st.spin * venue.curl * clamp(1.7 - speed / 280, 0.2, 1.5) * (1 - 0.65 * warm) * (beingSwept ? 0.7 : 1);
      const ux = st.vx / speed, uy = st.vy / speed;
      st.vx += (-ux * friction + -uy * curlAccel) * h;
      st.vy += (-uy * friction + ux * curlAccel) * h;
      st.x += st.vx * h;
      st.y += st.vy * h;
      st.angle += st.spin * h * (0.6 + speed / 220);
      // Side lines: a stone that leaves the sheet is out of play.
      if (st.y < SHEET.y0 + 6 || st.y > SHEET.y1 - 6 || st.x > SHEET.backX + 26) {
        if (st.x > SHEET.backX + 26 || Math.abs(st.y - SHEET.centreY) > (SHEET.y1 - SHEET.y0) / 2 - 4) {
          st.removed = true; st.moving = false;
          events.push({ type: 'out', stone: st });
        }
      }
    }
    // Equal-mass elastic collisions with a whisper of energy loss.
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        if (a.removed || b.removed) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = SHEET.stoneR * 2;
        if (d === 0 || d >= min) continue;
        const nx = dx / d, ny = dy / d;
        const overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
        const along = rvx * nx + rvy * ny;
        if (along >= 0) continue;
        const impulse = -along * 0.94;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.moving = Math.hypot(a.vx, a.vy) > 4;
        b.moving = Math.hypot(b.vx, b.vy) > 4;
        if (a.thrown) a.hitCount++;
        if (b.thrown) b.hitCount++;
        events.push({ type: 'clack', speed: Math.abs(along), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      }
    }
  }
  return events;
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving && !s.removed);
}

// Ghost path for the aim preview: same friction/curl model, no collisions.
export function predictPath(angle, power, curlDir, venue, trail, now) {
  const pts = [];
  let x = SHEET.hackX, y = SHEET.centreY;
  const speed0 = 235 + power * 4.1;
  let vx = Math.cos(angle) * speed0, vy = Math.sin(angle) * speed0;
  const h = 1 / 60;
  for (let i = 0; i < 60 * 8; i++) {
    const speed = Math.hypot(vx, vy);
    if (speed < 8) break;
    const warm = warmthAt(trail, x, y, now);
    const friction = venue.friction * (1 - 0.45 * warm);
    const curlAccel = curlDir * venue.curl * clamp(1.7 - speed / 280, 0.2, 1.5) * (1 - 0.65 * warm);
    const ux = vx / speed, uy = vy / speed;
    vx += (-ux * friction + -uy * curlAccel) * h;
    vy += (-uy * friction + ux * curlAccel) * h;
    x += vx * h; y += vy * h;
    if (i % 4 === 0) pts.push({ x, y });
    if (x > SHEET.x1 || y < SHEET.y0 || y > SHEET.y1) break;
  }
  pts.push({ x, y, end: true });
  return pts;
}

// Power that stops a stone near targetX on cold ice (for AI + hints).
export function powerForDistance(distance, venue) {
  const v = Math.sqrt(2 * venue.friction * Math.max(40, distance));
  return clamp((v - 235) / 4.1, 4, 100);
}
