// Deterministic staged states for screenshots (?shot=start|play|house|end).
// These are real game states drawn by the real renderer — stones, brush trail,
// sweepers, scoreboard, hammer — frozen so a capture is reproducible.
import { HOUSE, CY, STONES_PER_END } from './config.js';

function place(makeStone, S, team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y); s.angle = angle; s.thrown = true; S.stones.push(s); return s;
}
function trailBehind(S, s) {
  for (let i = 0; i < 26; i++) {
    const back = i * 13;
    for (const side of [-1, 1]) {
      S.trail.push({
        x: s.x - back, y: s.y - back * 0.06 + side * 20 + Math.sin(i * 1.7) * 4,
        a: 0.06, life: 1 - i / 30,
      });
    }
  }
}
function midMatch(S, makeStone) {
  S.screen = 'play'; S.end = 3; S.totalEnds = 4; S.hammer = 0;
  S.scores = [[2, 0, null, null], [0, 1, null, null]];
  S.totals = [2, 1];
  S.left = [2, 3];
  // A lived-in house: red shot stone on the button, yellow counting second,
  // guards out front, one stone biting the 12-foot.
  place(makeStone, S, 0, HOUSE.x - 14, CY + 10, 0.4);
  place(makeStone, S, 1, HOUSE.x + 44, CY - 38, 2.1);
  place(makeStone, S, 0, HOUSE.x - 88, CY + 74, 1.2);
  place(makeStone, S, 1, HOUSE.x - 196, CY - 26, 2.8);       // centre guard
  place(makeStone, S, 0, HOUSE.x - 252, CY + 58, 0.9);       // corner guard
  place(makeStone, S, 1, HOUSE.x + 118, CY + 66, 1.7);
  place(makeStone, S, 1, HOUSE.x - 40, CY - 118, 2.4);
}
export function stageShot(name, S, { makeStone }) {
  S.stones = []; S.trail = []; S.particles = []; S.banner = null; S.zoom = false;
  if (name === 'play') {
    midMatch(S, makeStone);
    const s = place(makeStone, S, 0, 648, CY - 34, 0.3);
    s.vx = 150; s.vy = 9; s.spin = 1;
    S.moving = s; S.phase = 'sliding'; S.sweeping = true; S.left = [1, 3];
    trailBehind(S, s);
    S.message = 'Sweep! 🧹 Hold to carry it farther';
    S.hint = 'Hold mouse / SPACE to sweep · sweeping = farther & straighter';
  } else if (name === 'house') {
    midMatch(S, makeStone);
    S.phase = 'aim'; S.power = 54; S.curl = 1;
    S.aimAngle = Math.atan2(CY - 44 - CY, HOUSE.x - 168);
    S.zoom = true;
    S.message = '🔨 Your hammer stone — make it count!';
    S.hint = 'Aim with mouse/arrows · Q/E curl · hold & release to throw';
  } else if (name === 'end') {
    midMatch(S, makeStone);
    S.end = 4; S.hammer = 0;
    S.scores = [[2, 0, 1, 2], [0, 1, 0, 0]];
    S.totals = [5, 1]; S.left = [0, 0]; S.phase = 'settle';
    S.screen = 'over'; S.message = '';
    S.banner = {
      kind: 'over', title: '🏆 YOU WIN!',
      subtitle: 'Final score 5 — 1 after 4 ends',
      footer: 'Shot stone after shot stone. The hammer was yours.',
      buttonLabel: '▶  Play again',
    };
    S.hint = '';
  } else { // start / title, sheet dressed behind the card
    midMatch(S, makeStone);
    S.screen = 'title'; S.phase = 'aim'; S.message = ''; S.hint = '';
    S.left = [STONES_PER_END, STONES_PER_END];
  }
}
