// The rival skip: reads the house, picks a shot (draw, guard, freeze, takeout,
// double, or a peel), then throws it with human-sized error for the difficulty.
import { HOUSE, HACK, STONE_R, speedForDistance } from './config.js';
import { clamp } from './physics.js';

export const LEVELS = [
  { name: 'Club', aimErr: 26, weightErr: 0.045 },
  { name: 'Pro', aimErr: 13, weightErr: 0.025 },
  { name: 'World', aimErr: 6, weightErr: 0.013 },
];
const distHouse = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
export function counting(stones) {
  const inHouse = stones.filter((s) => s.active && distHouse(s) <= HOUSE.r12 + STONE_R)
    .sort((a, b) => distHouse(a) - distHouse(b));
  if (!inHouse.length) return { team: -1, points: 0, shot: null };
  const team = inHouse[0].team;
  let points = 0;
  for (const s of inHouse) { if (s.team === team) points++; else break; }
  return { team, points, shot: inHouse[0] };
}

/** Decide a throw for `team`. Returns {angle, speed, curl, call} from the hack. */
export function planThrow(stones, team, stonesLeft, level, rand = Math.random) {
  const c = counting(stones);
  const mine = stones.filter((s) => s.active && s.team === team);
  const theirs = stones.filter((s) => s.active && s.team !== team);
  let tx = HOUSE.x, ty = HOUSE.y, extra = 0, call = 'Draw to the button';
  if (c.team === team && c.points >= 1 && stonesLeft > 1) {
    // Sitting shot: guard it, centre-line, a few feet in front of the house.
    tx = HOUSE.x - HOUSE.r12 - 95; ty = HOUSE.y + (c.shot.y - HOUSE.y) * 0.55; call = 'Guard the shot stone';
  } else if (c.team !== -1 && c.team !== team) {
    const target = c.shot;
    const guard = theirs.find((s) => s.x < HOUSE.x - HOUSE.r12 && Math.abs(s.y - target.y) < 46 && s.x > HOUSE.x - HOUSE.r12 - 190);
    if (guard && stonesLeft > 1 && rand() < 0.7) {
      tx = target.x - 8; ty = target.y + (target.y > HOUSE.y ? 44 : -44); call = 'Draw around the guard';
    } else if (distHouse(target) < 40 && rand() < 0.45) {
      tx = target.x - STONE_R * 2 - 2; ty = target.y; call = 'Freeze onto shot stone';
    } else {
      tx = target.x; ty = target.y; extra = 230; call = 'Takeout!';
    }
  } else if (mine.length && rand() < 0.4) {
    tx = HOUSE.x + 30; ty = HOUSE.y + (rand() < 0.5 ? -78 : 78); call = 'Draw to the side of the house';
  }
  const dx = tx - HACK.x, dy = ty - HACK.y;
  const travel = Math.hypot(dx, dy);
  const curl = rand() < 0.5 ? -1 : 1;
  // Aim off-line so the curl bends the stone back onto the target.
  const bend = clamp(travel * 0.055, 18, 52);
  // Positive spin bends the stone toward +y, so aim the release line the other way.
  const angle = Math.atan2(dy - curl * bend, dx);
  const err = () => (rand() * 2 - 1);
  const speed = (speedForDistance(travel + extra)) * (1 + err() * level.weightErr);
  const finalAngle = angle + (err() * level.aimErr) / Math.max(travel, 1);
  return { angle: finalAngle, speed, curl, call };
}
