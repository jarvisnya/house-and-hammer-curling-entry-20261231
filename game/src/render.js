// All drawing: arena, pebbled ice, house, stones, sweepers, brush trails, HUD.
import { W, H, SHEET, CY, HOUSE, HACK, NEAR_HOG, FAR_HOG, BACK_LINE, TEE_LINE, STONE_R, TEAMS } from './config.js';

let icePattern = null;
function makeIce() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dceef7'; g.fillRect(0, 0, 256, 256);
  let seed = 1234567; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 0.6 + rnd() * 1.7;
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(150,190,215,0.35)';
    g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill();
  }
  for (let i = 0; i < 26; i++) { // faint skate scratches
    g.strokeStyle = 'rgba(255,255,255,0.20)'; g.lineWidth = 1;
    g.beginPath(); const x = rnd() * 256, y = rnd() * 256;
    g.moveTo(x, y); g.lineTo(x + 30 + rnd() * 70, y + (rnd() - 0.5) * 14); g.stroke();
  }
  return c;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function text(g, s, x, y, size, color = '#fff', align = 'center', weight = 700) {
  g.font = `${weight} ${size}px system-ui, 'Segoe UI', sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y);
}

export function drawArena(g, t) {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0d2138'); bg.addColorStop(0.55, '#123152'); bg.addColorStop(1, '#0a1a2e');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // Arena crowd glow + boards
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % W, y = 8 + ((i * 37) % 34);
    g.fillStyle = `hsla(${(i * 47) % 360},55%,${52 + (i % 3) * 10}%,0.5)`;
    g.beginPath(); g.arc(x, y, 3.2, 0, 6.29); g.fill();
  }
  g.fillStyle = '#f4f8fb'; g.fillRect(0, 46, W, 30);
  text(g, 'HOUSE  &  HAMMER  CURLING  CLUB', W / 2, 62, 19, '#16406e', 'center', 800);
  for (const x of [120, 1160]) { text(g, '🥌', x, 62, 20); }
  // Sheet surround (blue carpet) and ice
  rr(g, SHEET.x - 16, SHEET.y - 16, SHEET.w + 32, SHEET.h + 32, 18);
  g.fillStyle = '#1b4f82'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.stroke();
  if (!icePattern) icePattern = g.createPattern(makeIce(), 'repeat');
  const ice = g.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.w, 0);
  ice.addColorStop(0, '#cfe6f2'); ice.addColorStop(0.5, '#eef7fc'); ice.addColorStop(1, '#d8edf8');
  rr(g, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 8); g.fillStyle = ice; g.fill();
  g.save(); rr(g, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 8); g.clip();
  g.fillStyle = icePattern; g.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  drawMarkings(g);
  // Light sheen sweeping the ice
  const sheen = g.createLinearGradient(SHEET.x + ((t * 40) % 1600) - 300, 0, SHEET.x + ((t * 40) % 1600), 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0.10)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sheen; g.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  g.restore();
}
function line(g, x1, y1, x2, y2, color, width, dash = []) {
  g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash);
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
}
function drawMarkings(g) {
  const { x, y, w, h } = SHEET;
  // House: 12ft blue, 8ft white, 4ft red, button white
  const rings = [[HOUSE.r12, '#2b6cb0'], [HOUSE.r8, '#f7fafc'], [HOUSE.r4, '#c53030'], [HOUSE.button, '#f7fafc']];
  for (const [r, col] of rings) {
    g.beginPath(); g.arc(HOUSE.x, HOUSE.y, r, 0, 6.29); g.fillStyle = col; g.fill();
    g.strokeStyle = 'rgba(20,50,80,0.45)'; g.lineWidth = 2; g.stroke();
  }
  line(g, x, CY, x + w, CY, 'rgba(43,108,176,0.55)', 2);                       // centre line
  line(g, TEE_LINE, y, TEE_LINE, y + h, 'rgba(43,108,176,0.55)', 2);           // tee line
  line(g, BACK_LINE, y, BACK_LINE, y + h, 'rgba(197,48,48,0.8)', 3);           // back line
  line(g, NEAR_HOG, y, NEAR_HOG, y + h, 'rgba(197,48,48,0.75)', 5);            // hog lines
  line(g, FAR_HOG, y, FAR_HOG, y + h, 'rgba(197,48,48,0.75)', 5);
  text(g, 'HOG', FAR_HOG, y + 16, 13, 'rgba(160,30,30,0.85)');
  text(g, 'HOG', NEAR_HOG, y + h - 16, 13, 'rgba(160,30,30,0.85)');
  text(g, 'TEE', TEE_LINE, y + h - 16, 13, 'rgba(30,80,130,0.8)');
  // Hack footholds
  for (const dy of [-16, 16]) {
    rr(g, HACK.x - 26, CY + dy - 7, 34, 14, 4); g.fillStyle = '#33475e'; g.fill();
    g.strokeStyle = '#8fb6d4'; g.lineWidth = 1.5; g.stroke();
  }
  // Free-guard-zone tint between far hog and house
  g.fillStyle = 'rgba(43,108,176,0.06)';
  g.fillRect(FAR_HOG, y, HOUSE.x - HOUSE.r12 - FAR_HOG, h);
}

export function drawStone(g, s, highlight = false) {
  if (!s.active) return;
  const team = TEAMS[s.team];
  g.save(); g.translate(s.x, s.y);
  g.beginPath(); g.ellipse(3, 6, STONE_R, STONE_R * 0.82, 0, 0, 6.29);
  g.fillStyle = 'rgba(15,40,65,0.30)'; g.fill();                              // shadow
  const body = g.createRadialGradient(-6, -7, 3, 0, 0, STONE_R + 2);
  body.addColorStop(0, '#fdfdfd'); body.addColorStop(0.55, '#c9d4dc'); body.addColorStop(1, '#7e93a3');
  g.beginPath(); g.arc(0, 0, STONE_R, 0, 6.29); g.fillStyle = body; g.fill();
  g.strokeStyle = '#5a7182'; g.lineWidth = 1.6; g.stroke();
  g.beginPath(); g.arc(0, 0, STONE_R - 4.5, 0, 6.29);                          // running band
  g.strokeStyle = 'rgba(90,113,130,0.65)'; g.lineWidth = 2.4; g.stroke();
  const cap = g.createRadialGradient(-4, -5, 2, 0, 0, 12);
  cap.addColorStop(0, team.light); cap.addColorStop(0.6, team.color); cap.addColorStop(1, team.dark);
  g.beginPath(); g.arc(0, 0, 11.5, 0, 6.29); g.fillStyle = cap; g.fill();
  g.rotate(s.angle);                                                            // handle
  rr(g, -9, -3.4, 18, 6.8, 3.4); g.fillStyle = team.dark; g.fill();
  rr(g, -9, -3.4, 18, 3, 1.5); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill();
  g.beginPath(); g.arc(0, 0, 3.4, 0, 6.29); g.fillStyle = '#eef4f8'; g.fill();
  g.restore();
  if (highlight) {
    g.beginPath(); g.arc(s.x, s.y, STONE_R + 6, 0, 6.29);
    g.strokeStyle = 'rgba(255,210,63,0.95)'; g.lineWidth = 3; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]);
  }
}

/** Two sweepers with brushes flanking the moving stone; brush heads scrub. */
export function drawSweepers(g, s, t, team) {
  if (!s || !s.active) return;
  const v = Math.hypot(s.vx, s.vy); if (v < 5) return;
  const ux = s.vx / v, uy = s.vy / v, px = -uy, py = ux;
  for (const side of [-1, 1]) {
    const bx = s.x + ux * 30 + px * side * 20, by = s.y + uy * 30 + py * side * 20;
    const scrub = Math.sin(t * 26 + side * 2) * 7;
    const hx = bx + px * scrub, hy = by + py * scrub;
    // brush head
    g.save(); g.translate(hx, hy); g.rotate(Math.atan2(uy, ux));
    rr(g, -4, -15, 8, 30, 3); g.fillStyle = '#f2c14e'; g.fill();
    g.strokeStyle = '#8a6410'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(-4, -15, 8, 4);
    g.restore();
    // sweeper body behind the brush
    const sx = bx - ux * 34 + px * side * 8, sy = by - uy * 34 + py * side * 8;
    line(g, sx, sy, hx, hy, '#274b6d', 4);                                      // broom shaft
    g.beginPath(); g.arc(sx, sy + 4, 11, 0, 6.29);                              // jacket
    g.fillStyle = TEAMS[team].color; g.fill(); g.strokeStyle = TEAMS[team].dark; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.arc(sx, sy - 8, 6.5, 0, 6.29);                             // head + cap
    g.fillStyle = '#f2c9a0'; g.fill();
    g.beginPath(); g.arc(sx, sy - 10, 6.5, Math.PI, 6.29); g.fillStyle = TEAMS[team].dark; g.fill();
  }
}

export function drawTrail(g, trail) {
  for (const p of trail) {
    g.beginPath(); g.ellipse(p.x, p.y, 17, 10, p.a, 0, 6.29);
    g.fillStyle = `rgba(70,150,205,${0.42 * p.life})`; g.fill();
    g.beginPath(); g.ellipse(p.x, p.y, 11, 5.5, p.a, 0, 6.29);
    g.fillStyle = `rgba(255,255,255,${0.75 * p.life})`; g.fill();
  }
}
export function drawParticles(g, parts) {
  for (const p of parts) {
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.29);
    g.fillStyle = `rgba(240,250,255,${0.8 * p.life})`; g.fill();
  }
}

/** Dotted predicted path: simulate the throw so the dots bend with the curl. */
export function drawAim(g, path, power) {
  for (let i = 0; i < path.length; i++) {
    const p = path[i], k = i / path.length;
    g.beginPath(); g.arc(p.x, p.y, 4.5 - k * 2.2, 0, 6.29);
    g.fillStyle = `rgba(255,${Math.round(210 - k * 90)},60,${0.95 - k * 0.45})`; g.fill();
  }
  if (path.length) {
    const end = path[path.length - 1];
    g.beginPath(); g.arc(end.x, end.y, STONE_R, 0, 6.29);
    g.strokeStyle = 'rgba(255,170,40,0.9)'; g.lineWidth = 2.5; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]);
    text(g, `${Math.round(power)}%`, end.x, end.y - STONE_R - 14, 15, '#b35c00');
  }
}

export function drawHUD(g, st) {
  // Top bar: end, hammer, score, stones left
  rr(g, 56, 82 - 34, 1168, 0, 0); // (keeps layout constants honest; bar drawn below)
  rr(g, 40, 76, 1200, 0, 0);
  const y = 92;
  // Scoreboard card, top-left over the boards edge
  rr(g, 40, 78, 430, 0, 0);
  drawScoreboard(g, st, 40, 78);
  // Message banner centre-top of the sheet
  if (st.message) {
    g.font = "800 21px system-ui, sans-serif";
    const w = g.measureText(st.message).width + 44;
    rr(g, W / 2 - w / 2, SHEET.y + 10, w, 38, 19);
    g.fillStyle = 'rgba(10,32,56,0.82)'; g.fill();
    g.strokeStyle = 'rgba(255,210,63,0.8)'; g.lineWidth = 2; g.stroke();
    text(g, st.message, W / 2, SHEET.y + 30, 21, '#ffe9a8');
  }
  void y;
}

function drawScoreboard(g, st, x, y) {
  const ends = st.totalEnds, cw = 30, labelW = 118, totalW = 44;
  const w = labelW + ends * cw + totalW, h = 76;
  rr(g, x, y - 66, w, h, 10);
  g.fillStyle = 'rgba(8,26,46,0.92)'; g.fill();
  g.strokeStyle = 'rgba(140,190,230,0.7)'; g.lineWidth = 1.6; g.stroke();
  const top = y - 66;
  text(g, `END ${Math.min(st.end, ends)}/${ends}`, x + labelW / 2, top + 13, 14, '#9fd0f5');
  for (let e = 0; e < ends; e++) text(g, `${e + 1}`, x + labelW + e * cw + cw / 2, top + 13, 13, '#9fd0f5');
  text(g, 'TOT', x + labelW + ends * cw + totalW / 2, top + 13, 13, '#ffd23f');
  for (let team = 0; team < 2; team++) {
    const ry = top + 36 + team * 24;
    g.beginPath(); g.arc(x + 16, ry, 8, 0, 6.29); g.fillStyle = TEAMS[team].color; g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.stroke();
    text(g, TEAMS[team].name, x + 30, ry, 15, '#fff', 'left', 800);
    if (st.hammer === team) text(g, '🔨', x + labelW - 14, ry, 15);
    for (let e = 0; e < ends; e++) {
      const v = st.scores[team][e];
      text(g, v === null || v === undefined ? '·' : `${v}`, x + labelW + e * cw + cw / 2, ry, 15,
        e === st.end - 1 ? '#ffd23f' : '#dceef7');
    }
    text(g, `${st.totals[team]}`, x + labelW + ends * cw + totalW / 2, ry, 18, '#ffd23f', 'center', 900);
  }
  // Stones remaining, as mini stones on a dark pill under the card
  rr(g, x, top + h + 4, w, 26, 13);
  g.fillStyle = 'rgba(8,26,46,0.88)'; g.fill();
  g.strokeStyle = 'rgba(140,190,230,0.55)'; g.lineWidth = 1.2; g.stroke();
  for (let team = 0; team < 2; team++) {
    for (let i = 0; i < st.stonesPerEnd; i++) {
      const sx = x + 16 + i * 22, sy = top + h + 17;
      if (team === 1) continue;
      g.beginPath(); g.arc(sx, sy, 8, 0, 6.29);
      g.fillStyle = i < st.left[0] ? TEAMS[0].color : 'rgba(255,255,255,0.25)'; g.fill();
      g.strokeStyle = 'rgba(20,50,80,0.5)'; g.lineWidth = 1; g.stroke();
    }
  }
  for (let i = 0; i < st.stonesPerEnd; i++) {
    const sx = x + w - 16 - i * 22, sy = top + h + 17;
    g.beginPath(); g.arc(sx, sy, 8, 0, 6.29);
    g.fillStyle = i < st.left[1] ? TEAMS[1].color : 'rgba(255,255,255,0.25)'; g.fill();
    g.strokeStyle = 'rgba(20,50,80,0.5)'; g.lineWidth = 1; g.stroke();
  }
  text(g, 'stones left', x + w / 2, top + h + 17, 10, 'rgba(188,217,239,0.75)');
}

export function drawControls(g, st) {
  const y = SHEET.y + SHEET.h + 34;
  // Power meter with weight zones
  const mx = 330, mw = 548, mh = 22;
  rr(g, mx, y, mw, mh, 11); g.fillStyle = 'rgba(8,26,46,0.9)'; g.fill();
  g.strokeStyle = 'rgba(140,190,230,0.7)'; g.lineWidth = 1.5; g.stroke();
  const zones = [[0, 38, '#3d7ea6', 'GUARD'], [38, 62, '#35a06b', 'DRAW'], [62, 82, '#e0a52e', 'HIT'], [82, 100, '#c53030', 'PEEL']];
  for (const [a, b, col, label] of zones) {
    g.save(); rr(g, mx, y, mw, mh, 11); g.clip();
    g.fillStyle = col + '55'; g.fillRect(mx + (a / 100) * mw, y, ((b - a) / 100) * mw, mh);
    g.restore();
    text(g, label, mx + ((a + b) / 200) * mw, y + mh + 14, 12, '#bcd9ef');
  }
  if (st.power !== null && st.power !== undefined) {
    const px = mx + (st.power / 100) * mw;
    rr(g, mx + 2, y + 2, Math.max(0, px - mx - 2), mh - 4, 9);
    const grad = g.createLinearGradient(mx, 0, mx + mw, 0);
    grad.addColorStop(0, '#57c7ff'); grad.addColorStop(0.55, '#ffd23f'); grad.addColorStop(1, '#ff5a3c');
    g.fillStyle = grad; g.fill();
    line(g, px, y - 5, px, y + mh + 5, '#fff', 3);
  }
  text(g, 'POWER', mx - 14, y + mh / 2, 14, '#bcd9ef', 'right', 800);
  // Curl selector
  const cx = 1064;
  text(g, 'CURL', cx, y - 12, 12, '#bcd9ef');
  for (const [v, label] of [[-1, '◀ in'], [0, 'straight'], [1, 'out ▶']]) {
    const bx = cx + v * 74;
    rr(g, bx - 34, y + 2, 68, 26, 8);
    g.fillStyle = st.curl === v ? '#ffd23f' : 'rgba(20,50,84,0.9)'; g.fill();
    text(g, label, bx, y + 15, 13, st.curl === v ? '#5a3d00' : '#dceef7');
  }
  // Sweep button / hint, bottom-left
  const sweeping = st.sweeping;
  rr(g, 56, y - 4, 190, 40, 10);
  g.fillStyle = sweeping ? '#ffd23f' : 'rgba(20,50,84,0.92)'; g.fill();
  g.strokeStyle = sweeping ? '#fff' : 'rgba(140,190,230,0.7)'; g.lineWidth = 2; g.stroke();
  text(g, sweeping ? '🧹 SWEEPING!' : '🧹 HOLD TO SWEEP', 151, y + 16, 15, sweeping ? '#5a3d00' : '#fff', 'center', 800);
  text(g, st.hint || '', W / 2, H - 16, 14, 'rgba(190,220,245,0.9)');
  text(g, st.muted ? '🔇 M' : '🔊 M', W - 44, H - 16, 14, '#bcd9ef');
}

export function drawOverlay(g, st) {
  g.fillStyle = 'rgba(6,20,38,0.55)'; g.fillRect(0, 0, W, H);
  const bw = 640, bh = st.kind === 'title' ? 528 : 430, bx = W / 2 - bw / 2, by = H / 2 - bh / 2;
  rr(g, bx, by, bw, bh, 22);
  const grad = g.createLinearGradient(0, by, 0, by + bh);
  grad.addColorStop(0, 'rgba(16,48,84,0.97)'); grad.addColorStop(1, 'rgba(9,30,56,0.97)');
  g.fillStyle = grad; g.fill();
  g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.stroke();
  if (st.kind === 'title') {
    text(g, '🥌 HOUSE & HAMMER', W / 2, by + 58, 44, '#fff', 'center', 900);
    text(g, 'C U R L I N G', W / 2, by + 100, 20, '#ffd23f', 'center', 800);
    const lines = [
      'Out-draw, out-guard and out-takeout the rival skip.',
      'Closest stone to the button scores — every stone of yours',
      'nearer than their best one counts. Last stone is the hammer 🔨.',
      '',
      '🎯  Mouse / ←→↑↓ aim      Q / E  curl handle',
      '💪  Hold mouse or SPACE to charge, release to throw',
      '🧹  Hold mouse / SPACE while it slides to sweep it farther',
      '🔍  Z house zoom      M mute      R restart',
    ];
    lines.forEach((s, i) => text(g, s, W / 2, by + 146 + i * 27, 17, '#dceef7', 'center', 600));
    // Option pills: ends + difficulty (clickable; main.js hit-tests the same boxes)
    st.buttons = [];
    const opt = (label, cx, cy, active, action) => {
      rr(g, cx - 62, cy - 19, 124, 38, 19);
      g.fillStyle = active ? '#ffd23f' : 'rgba(255,255,255,0.12)'; g.fill();
      text(g, label, cx, cy, 16, active ? '#5a3d00' : '#fff', 'center', 800);
      st.buttons.push({ x: cx - 62, y: cy - 19, w: 124, h: 38, action });
    };
    text(g, 'Ends', W / 2 - 190, by + 368, 15, '#9fd0f5', 'right');
    [2, 4, 6].forEach((n, i) => opt(`${n} ends`, W / 2 - 60 + i * 136, by + 368, st.totalEnds === n, `ends${n}`));
    text(g, 'Rivals', W / 2 - 190, by + 414, 15, '#9fd0f5', 'right');
    ['Club', 'Pro', 'World'].forEach((n, i) => opt(n, W / 2 - 60 + i * 136, by + 414, st.levelName === n, `level${i}`));
    rr(g, W / 2 - 150, by + bh - 66, 300, 46, 23); g.fillStyle = '#e33b3b'; g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke();
    text(g, '▶  START MATCH', W / 2, by + bh - 43, 20, '#fff', 'center', 900);
    st.buttons.push({ x: W / 2 - 150, y: by + bh - 66, w: 300, h: 46, action: 'start' });
    return;
  }
  // Game over / end summary
  text(g, st.title, W / 2, by + 56, 40, '#fff', 'center', 900);
  text(g, st.subtitle, W / 2, by + 100, 19, '#ffd23f', 'center', 700);
  // Final scoreboard table
  const ends = st.totalEnds, cw = 44, labelW = 130, tw = labelW + ends * cw + 56;
  const tx = W / 2 - tw / 2, ty = by + 140;
  text(g, '', tx, ty, 14);
  for (let e = 0; e < ends; e++) text(g, `${e + 1}`, tx + labelW + e * cw + cw / 2, ty, 15, '#9fd0f5');
  text(g, 'TOT', tx + labelW + ends * cw + 28, ty, 15, '#ffd23f');
  for (let team = 0; team < 2; team++) {
    const ry = ty + 38 + team * 40;
    g.beginPath(); g.arc(tx + 16, ry, 10, 0, 6.29); g.fillStyle = TEAMS[team].color; g.fill();
    text(g, TEAMS[team].name, tx + 34, ry, 18, '#fff', 'left', 800);
    if (st.hammer === team) text(g, '🔨', tx + labelW - 18, ry, 16);
    for (let e = 0; e < ends; e++) text(g, `${st.scores[team][e] ?? '·'}`, tx + labelW + e * cw + cw / 2, ry, 18, '#dceef7');
    text(g, `${st.totals[team]}`, tx + labelW + ends * cw + 28, ry, 22, '#ffd23f', 'center', 900);
  }
  text(g, st.footer, W / 2, by + bh - 66, 17, '#dceef7', 'center', 600);
  rr(g, W / 2 - 130, by + bh - 48, 260, 0, 0);
  st.buttons = [{ x: W / 2 - 130, y: by + bh - 50, w: 260, h: 40, action: 'again' }];
  rr(g, W / 2 - 130, by + bh - 50, 260, 40, 20); g.fillStyle = '#ffd23f'; g.fill();
  text(g, st.buttonLabel, W / 2, by + bh - 30, 17, '#5a3d00', 'center', 900);
}
