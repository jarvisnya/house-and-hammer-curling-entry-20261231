// Stone physics: ice friction, curl from the handle, sweeping, and stone-on-stone
// collisions (equal masses, near-elastic, with a whisper of spin transfer).
import { SHEET, STONE_R, FRICTION, SWEPT_FRICTION, CURL_ACCEL, FAR_HOG, BACK_LINE } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * 6.28, active: true, touched: false, thrown: false };
}
export const speed = (s) => Math.hypot(s.vx, s.vy);

/**
 * Advance every stone by dt. `sweeping` is the stone being swept (or null).
 * Returns events: {hit: strength} for the loudest collision this step.
 */
export function stepStones(stones, dt, sweeping) {
  let hit = 0;
  for (const s of stones) {
    if (!s.active) continue;
    const v = speed(s);
    if (v > 0) {
      const swept = sweeping === s;
      // Curl: the handle bends the path sideways, more as the stone slows.
      const curl = s.spin * CURL_ACCEL * (swept ? 0.4 : 1) * Math.min(1, 130 / Math.max(v, 1));
      const px = -s.vy / v, py = s.vx / v; // left-hand perpendicular
      s.vx += px * curl * dt; s.vy += py * curl * dt;
      const nv = speed(s), dec = (swept ? SWEPT_FRICTION : FRICTION) * dt;
      if (nv <= dec || nv < 4) { s.vx = 0; s.vy = 0; }
      else { const k = (nv - dec) / nv; s.vx *= k; s.vy *= k; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.angle += s.spin * dt * 0.9 + v * dt * 0.004;
    }
  }
  // Collisions, a few relaxation passes so clusters settle honestly.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (!a.active || !b.active) continue;
      let dx = b.x - a.x, dy = b.y - a.y;
      let d = Math.hypot(dx, dy);
      if (d >= STONE_R * 2) continue;
      if (d < 0.01) { dx = 1; dy = 0; d = 1; }
      const nx = dx / d, ny = dy / d, overlap = (STONE_R * 2 - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel > 0) {
        const e = 0.94, impulse = ((1 + e) / 2) * rel;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        // A glancing hit leaves a little spin on the struck stone.
        b.spin = clamp(b.spin + ((a.vx * ny - a.vy * nx) * 0.002), -1, 1);
        a.touched = b.touched = true;
        hit = Math.max(hit, rel);
      }
    }
  }
  // Out of play: fully over a sideline or the back line.
  for (const s of stones) {
    if (!s.active) continue;
    if (s.y - STONE_R < SHEET.y || s.y + STONE_R > SHEET.y + SHEET.h || s.x - STONE_R > BACK_LINE) {
      s.active = false; s.vx = 0; s.vy = 0;
    }
  }
  return { hit };
}

export const allStopped = (stones) => stones.every((s) => !s.active || speed(s) === 0);

/** Hog-line rule: a thrown stone that stops short of the far hog, untouched, is removed. */
export function applyHogRule(stone) {
  if (stone && stone.active && !stone.touched && stone.x + STONE_R < FAR_HOG) {
    stone.active = false; return true;
  }
  return false;
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
