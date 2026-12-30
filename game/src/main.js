// House & Hammer — a complete curling match: ends, hammer, guards, draws,
// takeouts, sweeping, a rival skip, scoreboard, zoom and sound. Offline, no assets.
import { W, H, HOUSE, HACK, CY, STONE_R, STONES_PER_END, TEAMS, powerToSpeed } from './config.js';
import { makeStone, stepStones, allStopped, applyHogRule, speed, clamp } from './physics.js';
import { planThrow, counting, LEVELS } from './ai.js';
import { drawArena, drawStone, drawSweepers, drawTrail, drawParticles, drawAim, drawHUD, drawControls, drawOverlay } from './render.js';
import { unlockAudio, setSweep, toggleMute, isMuted, sndThrow, sndHit, sndScore, sndClick } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const S = {
  screen: 'title',            // title | play | endbanner | over
  phase: 'aim',               // aim | charging | sliding | aiAim | aiSliding | settle
  stones: [], trail: [], particles: [],
  end: 1, totalEnds: 4, level: 1,
  scores: [[], []], totals: [0, 0], hammer: 1, // rivals hold hammer in end 1
  left: [STONES_PER_END, STONES_PER_END], turn: 0,
  aimAngle: 0, power: 52, chargeDir: 1, curl: 1,
  moving: null, aiPlan: null, aiTimer: 0, settleTimer: 0,
  message: '', hint: '', zoom: false, buttons: [], time: 0,
  lastCall: '', banner: null, mouse: { x: HOUSE.x, y: CY, down: false },
  keys: new Set(), extraEnd: false,
};
const level = () => LEVELS[S.level];
const say = (m) => { statusEl.textContent = m; };

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  canvas.dataset.dpr = dpr;
}
addEventListener('resize', resize); resize();
function toLogical(ev) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = (r.width - W * scale) / 2, oy = (r.height - H * scale) / 2;
  return { x: (ev.clientX - r.left - ox) / scale, y: (ev.clientY - r.top - oy) / scale };
}

function newMatch() {
  S.scores = [Array(S.totalEnds).fill(null), Array(S.totalEnds).fill(null)];
  S.totals = [0, 0]; S.end = 1; S.hammer = 1; S.extraEnd = false;
  startEnd();
  S.screen = 'play';
}
function startEnd() {
  S.stones = []; S.trail = []; S.particles = [];
  S.left = [STONES_PER_END, STONES_PER_END];
  S.turn = 1 - S.hammer;               // non-hammer team throws first
  S.moving = null; S.banner = null;
  nextTurn();
}
function nextTurn() {
  if (S.left[0] === 0 && S.left[1] === 0) return finishEnd();
  if (S.left[S.turn] === 0) S.turn = 1 - S.turn;
  const team = S.turn, stoneNo = STONES_PER_END - S.left[team] + 1;
  const hammerStone = team === S.hammer && S.left[team] === 1;
  if (team === 0) {
    S.phase = 'aim'; S.power = 52; S.chargeDir = 1;
    S.aimAngle = Math.atan2(CY - S.curl * 44 - HACK.y, HOUSE.x - HACK.x);
    S.message = hammerStone ? '🔨 Your hammer stone — make it count!' : `Your stone ${stoneNo} of ${STONES_PER_END}`;
    S.hint = 'Aim with mouse/arrows · Q/E curl · hold & release to throw';
  } else {
    S.phase = 'aiAim'; S.aiTimer = 1.15;
    S.aiPlan = planThrow(S.stones, 1, S.left[1], level());
    S.message = hammerStone ? '🔨 Rival hammer stone…' : `Rivals throw stone ${stoneNo} — ${S.aiPlan.call}`;
    S.hint = 'Watch the line — you sweep only your own stones';
  }
  say(S.message);
}
function throwStone(team, angle, spd, curl) {
  const s = makeStone(team, HACK.x, HACK.y);
  s.vx = Math.cos(angle) * spd; s.vy = Math.sin(angle) * spd;
  s.spin = curl; s.thrown = true;
  S.stones.push(s); S.left[team]--; S.moving = s;
  S.phase = team === 0 ? 'sliding' : 'aiSliding';
  S.message = team === 0 ? 'Sweep! 🧹 Hold to carry it farther' : `${S.aiPlan?.call || 'Rivals throw'}…`;
  S.hint = team === 0 ? 'Hold mouse / SPACE to sweep · sweeping = farther & straighter' : '';
  say(S.message);
  sndThrow();
}
function finishEnd() {
  const c = counting(S.stones);
  const e = S.end - 1;
  if (e < S.totalEnds) {
    S.scores[0][e] = c.team === 0 ? c.points : 0;
    S.scores[1][e] = c.team === 1 ? c.points : 0;
  }
  S.totals = [0, 1].map((t) => S.scores[t].reduce((a, v) => a + (v || 0), 0) + (S.extraEnd && c.team === t ? c.points : 0));
  const blank = c.team === -1;
  if (!blank) S.hammer = 1 - c.team;   // team scored against gets the hammer
  const tied = S.totals[0] === S.totals[1];
  const lastEnd = S.end >= S.totalEnds;
  sndScore(c.team === 0);
  if (lastEnd && !tied) {
    S.screen = 'over';
    S.banner = {
      kind: 'over',
      title: S.totals[0] > S.totals[1] ? '🏆 YOU WIN!' : 'Rivals take it',
      subtitle: `Final score ${S.totals[0]} — ${S.totals[1]} after ${S.totalEnds} ends${S.extraEnd ? ' + extra end' : ''}`,
      footer: S.totals[0] > S.totals[1] ? 'Shot stone after shot stone. The hammer was yours.' : 'Shake hands — then run it back, skip.',
      buttonLabel: '▶  Play again',
    };
    S.message = '';
  } else {
    S.screen = 'endbanner';
    S.banner = {
      kind: 'over',
      title: blank ? `End ${S.end}: blank end` : `End ${S.end}: ${TEAMS[c.team].name} score ${c.points}`,
      subtitle: `Match score  YOU ${S.totals[0]} — ${S.totals[1]} RIVALS · 🔨 hammer: ${TEAMS[S.hammer].name}`,
      footer: lastEnd && tied ? 'Tied! One extra end decides it — hammer stays put.' : 'Next end: hammer team throws last.',
      buttonLabel: lastEnd && tied ? '▶  Extra end' : `▶  End ${S.end + 1}`,
    };
    S.message = '';
  }
  say(S.banner.title);
}
function advanceAfterBanner() {
  if (S.screen === 'over') { S.screen = 'title'; S.banner = null; return; }
  if (S.end >= S.totalEnds) { S.extraEnd = true; S.totalEnds += 1; S.scores[0].push(null); S.scores[1].push(null); }
  S.end++;
  S.screen = 'play';
  startEnd();
}

// Predicted path for the aim dots: same physics, ghost stone, no collisions.
function aimPath() {
  const ghost = makeStone(0, HACK.x, HACK.y);
  const spd = powerToSpeed(S.power);
  ghost.vx = Math.cos(S.aimAngle) * spd; ghost.vy = Math.sin(S.aimAngle) * spd; ghost.spin = S.curl;
  const pts = [], sim = [ghost];
  for (let i = 0; i < 520; i++) {
    stepStones(sim, 1 / 60, null);
    if (i % 9 === 0) pts.push({ x: ghost.x, y: ghost.y });
    if (speed(ghost) === 0 || !ghost.active) break;
  }
  pts.push({ x: ghost.x, y: ghost.y });
  return pts;
}

function update(dt) {
  S.time += dt;
  for (const p of S.trail) p.life -= dt * 0.55;
  S.trail = S.trail.filter((p) => p.life > 0);
  for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt * 1.6; }
  S.particles = S.particles.filter((p) => p.life > 0);
  if (S.screen !== 'play') { setSweep(false); return; }

  const aiSweeps = S.phase === 'aiSliding' && S.moving && speed(S.moving) > 40 &&
    S.moving.x + (speed(S.moving) ** 2) / (2 * 54) < HOUSE.x - 24; // only carry a stone that would stop short
  const sweepingNow = (S.phase === 'sliding' && (S.mouse.down || S.keys.has(' '))) || aiSweeps;
  setSweep(!!sweepingNow && S.moving && speed(S.moving) > 8);
  if (sweepingNow && S.moving && speed(S.moving) > 8) {
    const s = S.moving, v = speed(s), ux = s.vx / v, uy = s.vy / v;
    for (const side of [-1, 1]) {
      S.trail.push({ x: s.x + ux * 34 - uy * side * 20, y: s.y + uy * 34 + ux * side * 20, a: Math.atan2(uy, ux), life: 1 });
    }
    if (Math.random() < 0.7) S.particles.push({
      x: s.x + ux * 36 + (Math.random() - 0.5) * 40, y: s.y + uy * 36 + (Math.random() - 0.5) * 40,
      vx: -ux * 30 + (Math.random() - 0.5) * 40, vy: -uy * 30 - 20, r: 1.6 + Math.random() * 2, life: 0.8,
    });
  }
  S.sweeping = !!sweepingNow;

  if (S.phase === 'charging') {
    S.power += S.chargeDir * dt * 62;
    if (S.power >= 100) { S.power = 100; S.chargeDir = -1; }
    if (S.power <= 4) { S.power = 4; S.chargeDir = 1; }
  }
  if (S.phase === 'aim' || S.phase === 'charging') {
    const step = dt * 0.55;
    if (S.keys.has('arrowleft')) S.aimAngle -= step * 0.35;
    if (S.keys.has('arrowright')) S.aimAngle += step * 0.35;
    if (S.keys.has('arrowup')) S.power = clamp(S.power + dt * 34, 4, 100);
    if (S.keys.has('arrowdown')) S.power = clamp(S.power - dt * 34, 4, 100);
  }
  if (S.phase === 'aiAim') {
    S.aiTimer -= dt;
    if (S.aiTimer <= 0) throwStone(1, S.aiPlan.angle, S.aiPlan.speed, S.aiPlan.curl);
  }
  if (S.phase === 'sliding' || S.phase === 'aiSliding') {
    const sub = 3;
    for (let i = 0; i < sub; i++) {
      const { hit } = stepStones(S.stones, dt / sub, sweepingNow ? S.moving : null);
      if (hit > 26) sndHit(hit);
    }
    if (allStopped(S.stones)) {
      if (applyHogRule(S.moving)) S.message = 'Hogged! Stone removed — it never crossed the far hog line';
      S.phase = 'settle'; S.settleTimer = 0.85; setSweep(false);
    }
  } else if (S.phase === 'settle') {
    S.settleTimer -= dt;
    if (S.settleTimer <= 0) { S.turn = 1 - S.turn; S.moving = null; nextTurn(); }
  }
}

function draw() {
  const dpr = Number(canvas.dataset.dpr || 1);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0a1626'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  void dpr;
  drawArena(g, S.time);
  const shotStone = counting(S.stones).shot;
  // Zoom: magnify the house region (Z), HUD stays put.
  g.save();
  if (S.zoom) {
    const zx = HOUSE.x, zy = CY, k = 1.9;
    g.beginPath(); g.rect(560, 104, 664, 512); g.clip();
    g.translate(892, 360); g.scale(k, k); g.translate(-zx, -zy);
    drawArena(g, S.time);
  }
  drawTrail(g, S.trail);
  if (S.screen === 'play' && (S.phase === 'aim' || S.phase === 'charging')) drawAim(g, aimPath(), S.power);
  if (S.screen === 'play' && S.phase === 'aiAim' && S.aiPlan) {
    const ghost = makeStone(1, HACK.x, HACK.y);
    ghost.vx = Math.cos(S.aiPlan.angle) * S.aiPlan.speed; ghost.vy = Math.sin(S.aiPlan.angle) * S.aiPlan.speed; ghost.spin = S.aiPlan.curl;
    const pts = [], sim = [ghost];
    for (let i = 0; i < 520; i++) { stepStones(sim, 1 / 60, null); if (i % 11 === 0) pts.push({ x: ghost.x, y: ghost.y }); if (speed(ghost) === 0 || !ghost.active) break; }
    drawAim(g, pts, 0);
  }
  for (const s of S.stones) drawStone(g, s, s === shotStone && S.screen === 'play');
  if ((S.phase === 'sliding' || S.phase === 'aiSliding') && S.sweeping) drawSweepers(g, S.moving, S.time, S.moving.team);
  drawParticles(g, S.particles);
  g.restore();
  if (S.zoom) {
    g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.strokeRect(560, 104, 664, 512);
    g.font = "800 15px system-ui, sans-serif"; g.textAlign = 'left'; g.fillStyle = '#5a3d00';
    g.fillText('🔍 HOUSE ZOOM — Z to exit', 572, 600);
  }
  drawHUD(g, {
    end: S.end, totalEnds: S.totalEnds, scores: S.scores, totals: S.totals,
    hammer: S.hammer, left: S.left, stonesPerEnd: STONES_PER_END, message: S.message,
  });
  drawControls(g, {
    power: S.screen === 'play' && (S.phase === 'aim' || S.phase === 'charging') ? S.power : null,
    curl: S.curl, sweeping: S.sweeping, hint: S.hint, muted: isMuted(),
  });
  if (S.screen === 'title') {
    const overlay = { kind: 'title', totalEnds: S.totalEnds, levelName: level().name, buttons: [] };
    drawOverlay(g, overlay);
    S.buttons = overlay.buttons;
  } else if (S.banner) {
    const overlay = { ...S.banner, totalEnds: S.totalEnds, scores: S.scores, totals: S.totals, hammer: S.hammer, buttons: [] };
    drawOverlay(g, overlay);
    S.buttons = overlay.buttons;
  }
}

// ---- input ----
function press() {
  unlockAudio();
  if (S.screen !== 'play') return;
  if (S.phase === 'aim') { S.phase = 'charging'; S.chargeDir = S.power > 92 ? -1 : 1; }
}
function release() {
  if (S.screen !== 'play') return;
  if (S.phase === 'charging') throwStone(0, S.aimAngle, powerToSpeed(S.power), S.curl);
}
canvas.addEventListener('pointermove', (ev) => {
  const p = toLogical(ev); S.mouse.x = p.x; S.mouse.y = p.y;
  if (S.screen === 'play' && (S.phase === 'aim')) {
    S.aimAngle = clamp(Math.atan2(p.y - HACK.y, Math.max(60, p.x - HACK.x)), -0.32, 0.32);
  }
});
canvas.addEventListener('pointerdown', (ev) => {
  const p = toLogical(ev); S.mouse.down = true; unlockAudio();
  if (S.screen !== 'play' || S.banner) {
    const b = S.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (b) {
      sndClick();
      if (b.action === 'start') newMatch();
      else if (b.action === 'again') advanceAfterBanner();
      else if (b.action.startsWith('ends')) S.totalEnds = Number(b.action.slice(4));
      else if (b.action.startsWith('level')) S.level = Number(b.action.slice(5));
    }
    return;
  }
  press();
});
addEventListener('pointerup', () => { S.mouse.down = false; release(); });
addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) ev.preventDefault();
  if (ev.repeat) return;
  S.keys.add(k); unlockAudio();
  if (k === 'q') S.curl = clamp(S.curl - 1, -1, 1);
  if (k === 'e') S.curl = clamp(S.curl + 1, -1, 1);
  if (k === 'm') toggleMute();
  if (k === 'z') S.zoom = !S.zoom;
  if (k === 'r') { S.screen = 'title'; S.banner = null; S.stones = []; S.message = ''; }
  if (k === 'enter') {
    if (S.screen === 'title') newMatch();
    else if (S.banner) advanceAfterBanner();
  }
  if (k === ' ') press();
});
addEventListener('keyup', (ev) => {
  const k = ev.key.toLowerCase();
  S.keys.delete(k);
  if (k === ' ') release();
});

// Screenshot staging (?shot=start|play|house|end) — real game states, frozen.
if (shotMode) stageShot(shotMode, S, { makeStone, counting });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shotMode) update(dt); else S.time += dt;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
