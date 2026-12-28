// All drawing. The cover screenshot must read at 768px wide, so the sheet,
// house, both teams' stones, the amber brush trail, and END / HAMMER /
// SCORE are drawn large; detail lives underneath that first read.

import { W, H, PANEL_W, SHEET, clamp } from './config.js';
import { TEAMS, VENUES, RIVALS, CHALLENGES, MEDALS, MODES } from './data.js';

const INK = '#12242f';
const PAPER = '#f4ead8';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color = PAPER, align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawScene(ctx, S, now) {
  drawBackdrop(ctx, S, now);
  drawSheet(ctx, S, now);
  drawTrail(ctx, S, now);
  if ((S.phase === 'aim' || S.phase === 'charge' || S.phase === 'aiAim') && S.predicted) drawPrediction(ctx, S);
  for (const st of S.stones) if (!st.removed && st.thrown) drawStone(ctx, st, S);
  if (S.phase === 'aim' || S.phase === 'charge') drawThrower(ctx, S, now);
  if (S.sweeping && S.activeStone && !S.activeStone.removed) drawSweepers(ctx, S, now);
  drawPanel(ctx, S, now);
  if (S.mode === 'challenge' && S.phase !== 'menu') drawChallengeCard(ctx, S);
  if (S.phase === 'menu') drawMenu(ctx, S, now);
  if (S.phase === 'banner' || S.phase === 'over') drawBanner(ctx, S);
  if (S.showHelp) drawHelp(ctx, S);
  if (S.showMedals) drawMedals(ctx, S);
  if (S.paused) {
    ctx.fillStyle = 'rgba(10,20,28,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED — P to resume', W / 2, H / 2, 40, PAPER, 'center');
  }
}

function drawBackdrop(ctx, S, now) {
  const v = S.venue;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, v.bank);
  grad.addColorStop(0.5, '#16283a');
  grad.addColorStop(1, '#0e1c29');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Pine silhouettes top and bottom.
  ctx.fillStyle = 'rgba(8,22,26,0.85)';
  for (const p of S.pines) {
    const sway = Math.sin(now * 0.4 + p.x) * 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x + sway, p.y - p.h);
    ctx.lineTo(p.x - p.h * 0.32, p.y);
    ctx.lineTo(p.x + p.h * 0.32, p.y);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p.x + sway, p.y - p.h * 0.72);
    ctx.lineTo(p.x - p.h * 0.42, p.y - p.h * 0.28);
    ctx.lineTo(p.x + p.h * 0.42, p.y - p.h * 0.28);
    ctx.closePath(); ctx.fill();
  }
  // Snow banks framing the sheet.
  ctx.fillStyle = '#e8f1f4';
  rr(ctx, SHEET.x0 - 16, SHEET.y0 - 18, SHEET.x1 - SHEET.x0 + 32, SHEET.y1 - SHEET.y0 + 36, 26); ctx.fill();
  ctx.fillStyle = 'rgba(160,195,215,0.5)';
  rr(ctx, SHEET.x0 - 16, SHEET.y1 + 2, SHEET.x1 - SHEET.x0 + 32, 16, 8); ctx.fill();
  // Lanterns along both banks, glowing.
  for (let i = 0; i < 9; i++) {
    const x = SHEET.x0 + 40 + i * ((SHEET.x1 - SHEET.x0 - 80) / 8);
    drawLantern(ctx, x, SHEET.y0 - 34, v.lantern, now + i);
    drawLantern(ctx, x, SHEET.y1 + 34, v.lantern, now + i * 1.7);
  }
  // Falling snow, gentle.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const f of S.snow) {
    const y = (f.y + now * f.v) % H;
    const x = f.x + Math.sin(now * 0.7 + f.y) * 8;
    ctx.beginPath(); ctx.arc(x, y, f.r, 0, Math.PI * 2); ctx.fill();
  }
}

function drawLantern(ctx, x, y, color, t) {
  const flicker = 0.82 + Math.sin(t * 7) * 0.08 + Math.sin(t * 13.7) * 0.05;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 46);
  glow.addColorStop(0, color + 'cc');
  glow.addColorStop(1, color + '00');
  ctx.globalAlpha = flicker;
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#0c1a24'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x, y - 7); ctx.stroke();
  ctx.fillStyle = '#1c2f3d';
  rr(ctx, x - 6, y - 8, 12, 16, 3); ctx.fill();
  ctx.fillStyle = color;
  rr(ctx, x - 3.5, y - 5, 7, 10, 2); ctx.fill();
}

function drawSheet(ctx, S, now) {
  const v = S.venue;
  const grad = ctx.createLinearGradient(SHEET.x0, 0, SHEET.x1, 0);
  grad.addColorStop(0, v.iceDeep);
  grad.addColorStop(0.45, v.ice);
  grad.addColorStop(1, v.iceDeep);
  ctx.fillStyle = grad;
  rr(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18); ctx.fill();
  ctx.save();
  rr(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18); ctx.clip();
  // Pebble texture.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const p of S.pebble) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(120,165,190,0.35)';
  for (let i = 0; i < S.pebble.length; i += 3) {
    const p = S.pebble[i];
    ctx.beginPath(); ctx.arc(p.x + 2, p.y + 2, p.r * 0.8, 0, Math.PI * 2); ctx.fill();
  }
  // Centre line and lane shading.
  ctx.fillStyle = 'rgba(70,130,165,0.16)';
  ctx.fillRect(SHEET.x0, SHEET.centreY - 64, SHEET.x1 - SHEET.x0, 128);
  ctx.strokeStyle = 'rgba(38,92,128,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.x0, SHEET.centreY); ctx.lineTo(SHEET.x1, SHEET.centreY); ctx.stroke();
  // Hog line, tee line, back line.
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(SHEET.hogX, SHEET.y0); ctx.lineTo(SHEET.hogX, SHEET.y1); ctx.stroke();
  text(ctx, 'HOG', SHEET.hogX, SHEET.y0 + 20, 15, '#c0392b', 'center', 800, 'Verdana, sans-serif');
  ctx.strokeStyle = 'rgba(38,92,128,0.7)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.teeX, SHEET.y0); ctx.lineTo(SHEET.teeX, SHEET.y1); ctx.stroke();
  ctx.strokeStyle = '#c0392b';
  ctx.beginPath(); ctx.moveTo(SHEET.backX, SHEET.y0); ctx.lineTo(SHEET.backX, SHEET.y1); ctx.stroke();
  // Guard zone tint.
  ctx.fillStyle = 'rgba(255,179,71,0.07)';
  ctx.fillRect(SHEET.hogX, SHEET.y0, SHEET.house.x - SHEET.house.r12 - SHEET.hogX, SHEET.y1 - SHEET.y0);
  // Hack.
  ctx.fillStyle = '#24343f';
  rr(ctx, SHEET.hackX - 26, SHEET.centreY - 30, 12, 24, 3); ctx.fill();
  rr(ctx, SHEET.hackX - 26, SHEET.centreY + 6, 12, 24, 3); ctx.fill();
  text(ctx, 'HACK', SHEET.hackX - 20, SHEET.centreY - 52, 14, '#33566b', 'center', 800, 'Verdana, sans-serif');
  // The house: 12 / 8 / 4 foot rings and the button.
  const h = SHEET.house;
  const rings = [
    [h.r12, '#2e6da4'], [h.r8, '#f2f6f8'], [h.r4, '#c0392b'], [h.button, '#f2f6f8'],
  ];
  for (const [r, color] of rings) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(h.x, h.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(18,36,47,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(h.x, h.y, 4, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'HOUSE', h.x, h.y - h.r12 - 18, 16, '#33566b', 'center', 800, 'Verdana, sans-serif');
  // Warm-ice legend painted on the sheet.
  ctx.fillStyle = 'rgba(255,150,50,0.85)';
  rr(ctx, SHEET.x0 + 18, SHEET.y1 - 40, 54, 10, 5); ctx.fill();
  text(ctx, 'warm swept ice runs true', SHEET.x0 + 82, SHEET.y1 - 34, 15, '#7a4a16', 'left', 700, 'Verdana, sans-serif');
  ctx.restore();
  ctx.strokeStyle = 'rgba(18,36,47,0.5)'; ctx.lineWidth = 2;
  rr(ctx, SHEET.x0, SHEET.y0, SHEET.x1 - SHEET.x0, SHEET.y1 - SHEET.y0, 18); ctx.stroke();
}

function drawTrail(ctx, S, now) {
  if (!S.trail.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < S.trail.length; i++) {
    const a = S.trail[i - 1], b = S.trail[i];
    const age = now - b.t;
    if (age > 7) continue;
    const alpha = clamp(0.62 * (1 - age / 7), 0, 0.62);
    ctx.strokeStyle = `rgba(255,150,45,${alpha})`;
    ctx.lineWidth = 24 * (1 - age / 14);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = `rgba(255,205,110,${alpha})`;
    ctx.lineWidth = 10 * (1 - age / 14);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.restore();
}

function drawPrediction(ctx, S) {
  ctx.save();
  ctx.fillStyle = 'rgba(18,36,47,0.75)';
  S.predicted.forEach((p, i) => {
    if (p.end) {
      ctx.strokeStyle = TEAMS[S.turnTeam].handle; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, SHEET.stoneR, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.x - 8, p.y); ctx.lineTo(p.x + 8, p.y);
      ctx.moveTo(p.x, p.y - 8); ctx.lineTo(p.x, p.y + 8);
      ctx.stroke();
    } else if (i % 2 === 0) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.restore();
}

export function drawStone(ctx, st, S) {
  const team = TEAMS[st.team];
  const r = SHEET.stoneR;
  // Shadow
  ctx.fillStyle = 'rgba(20,45,65,0.35)';
  ctx.beginPath(); ctx.ellipse(st.x + 4, st.y + 6, r, r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
  // Granite body
  const grad = ctx.createRadialGradient(st.x - 5, st.y - 6, 3, st.x, st.y, r);
  grad.addColorStop(0, '#8d99a3');
  grad.addColorStop(0.65, '#5d6a73');
  grad.addColorStop(1, '#3c464e');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(st.x, st.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(10,20,28,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  // Speckle
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 7; i++) {
    const a = st.angle + i * 0.9;
    ctx.beginPath(); ctx.arc(st.x + Math.cos(a) * r * 0.62, st.y + Math.sin(a) * r * 0.62, 1.3, 0, Math.PI * 2); ctx.fill();
  }
  // Running band + handle, rotated by spin
  ctx.strokeStyle = team.handle; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(st.x, st.y, r - 3.5, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(st.angle);
  ctx.fillStyle = team.handleDark;
  rr(ctx, -3, -r + 2, 6, 7, 2); ctx.fill();
  ctx.strokeStyle = team.handle; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -r + 6); ctx.quadraticCurveTo(9, -4, 0, 2); ctx.stroke();
  ctx.fillStyle = team.glow;
  ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (S && S.activeStone === st && st.moving) {
    ctx.strokeStyle = 'rgba(255,180,80,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(st.x, st.y, r + 5 + Math.sin(performance.now() / 120) * 1.5, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawFigure(ctx, x, y, color, lean = 0, brushAngle = null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  // legs
  ctx.strokeStyle = '#1c2f3d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-9, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(10, 22); ctx.stroke();
  // coat
  ctx.fillStyle = color;
  rr(ctx, -9, -16, 18, 26, 7); ctx.fill();
  // head + hat
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath(); ctx.arc(0, -24, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#24343f';
  rr(ctx, -9, -34, 18, 7, 3); ctx.fill();
  if (brushAngle !== null) {
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4;
    const bx = Math.cos(brushAngle) * 34, by = Math.sin(brushAngle) * 34 + 14;
    ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#e4572e';
    rr(ctx, bx - 13, by - 4, 26, 8, 3); ctx.fill();
  }
  ctx.restore();
}

function drawThrower(ctx, S, now) {
  const bob = Math.sin(now * 2.2) * 1.6;
  drawFigure(ctx, SHEET.hackX - 44, SHEET.centreY + 6 + bob, TEAMS[S.turnTeam].handle, 0.28);
  // Stone waiting at the hack.
  drawStone(ctx, { team: S.turnTeam, x: SHEET.hackX, y: SHEET.centreY, angle: S.curlDir * 0.5, moving: false }, null);
}

function drawSweepers(ctx, S, now) {
  const st = S.activeStone;
  const speed = Math.hypot(st.vx, st.vy) || 1;
  const ux = st.vx / speed, uy = st.vy / speed;
  const wiggle = Math.sin(now * 26) * 0.5;
  const bx = st.x + ux * 34, by = st.y + uy * 34;
  drawFigure(ctx, bx - uy * 34, by + ux * 34, TEAMS[st.team].handle, 0.15, Math.atan2(uy, ux) + wiggle);
  drawFigure(ctx, bx + uy * 34, by - ux * 34, TEAMS[st.team].handleDark, 0.15, Math.atan2(uy, ux) - wiggle);
  text(ctx, 'SWEEP!', bx, by - 52, 19, '#a8540f', 'center', 900, 'Verdana, sans-serif');
}

function drawPanel(ctx, S, now) {
  ctx.fillStyle = 'rgba(13,27,39,0.92)';
  ctx.fillRect(0, 0, PANEL_W, H);
  ctx.fillStyle = S.venue.lantern;
  ctx.fillRect(PANEL_W - 3, 0, 3, H);
  text(ctx, 'LANTERN', 22, 40, 34, PAPER, 'left', 900);
  text(ctx, 'HOUSE', 22, 74, 34, S.venue.lantern, 'left', 900);
  text(ctx, 'sweep the ice warm,', 22, 104, 15, '#b9cdd8', 'left', 600, 'Verdana, sans-serif');
  text(ctx, 'the stone runs true', 22, 124, 15, '#b9cdd8', 'left', 600, 'Verdana, sans-serif');

  // END + HAMMER, big enough for the contact sheet.
  const endLabel = S.mode === 'challenge'
    ? `CHALLENGE ${S.challengeIdx + 1}/24`
    : S.mode === 'practice' ? 'PRACTICE' : `END ${Math.min(S.end, 8)} OF 8`;
  ctx.fillStyle = 'rgba(244,234,216,0.10)';
  rr(ctx, 16, 142, PANEL_W - 32, 58, 10); ctx.fill();
  text(ctx, endLabel, PANEL_W / 2, 164, 25, PAPER, 'center', 900, 'Verdana, sans-serif');
  const hammerName = TEAMS[S.hammer].name;
  text(ctx, `HAMMER: ${hammerName}`, PANEL_W / 2, 188, 17, TEAMS[S.hammer].glow, 'center', 800, 'Verdana, sans-serif');

  // Score block.
  for (let t = 0; t < 2; t++) {
    const y = 238 + t * 62;
    ctx.fillStyle = TEAMS[t].handle;
    rr(ctx, 16, y - 26, 14, 52, 5); ctx.fill();
    text(ctx, TEAMS[t].name, 42, y - 10, 21, PAPER, 'left', 900, 'Verdana, sans-serif');
    const who = S.mode === 'challenge' ? (t === 0 ? 'stars lit' : 'stars in the circuit') : t === 0 ? (S.mode === 'hotseat' ? 'player one' : 'you') : (S.mode === 'hotseat' ? 'player two' : S.rival.name);
    text(ctx, who, 42, y + 14, 13, '#9fb8c6', 'left', 600, 'Verdana, sans-serif');
    text(ctx, String(S.score[t]), PANEL_W - 30, y, 44, PAPER, 'right', 900, 'Verdana, sans-serif');
    // Stones remaining pips.
    const left = 8 - S.thrownCount[t];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < left ? TEAMS[t].handle : 'rgba(244,234,216,0.18)';
      ctx.beginPath(); ctx.arc(46 + i * 17, y + 30, 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  // End-by-end strip.
  if (S.endScores.length) {
    text(ctx, 'ENDS  ' + S.endScores.map((e) => `${e[0]}-${e[1]}`).join('  '), 20, 386, 13, '#9fb8c6', 'left', 700, 'Verdana, sans-serif');
  }

  // Venue + rival + content counters (the title numbers, visible).
  text(ctx, `Lake: ${S.venue.name}`, 20, 416, 15, PAPER, 'left', 700, 'Verdana, sans-serif');
  text(ctx, S.mode === 'match' ? `Rival: ${S.rival.name}` : MODES.find((m) => m.id === S.mode).name, 20, 440, 15, PAPER, 'left', 700, 'Verdana, sans-serif');
  text(ctx, `12 rivals · 6 lakes`, 20, 468, 14, '#9fb8c6', 'left', 600, 'Verdana, sans-serif');
  text(ctx, `24 challenges · ${S.starsTotal}/72 stars`, 20, 490, 14, '#9fb8c6', 'left', 600, 'Verdana, sans-serif');
  text(ctx, `36 medals · ${S.medalsUnlocked} lit`, 20, 512, 14, '#9fb8c6', 'left', 600, 'Verdana, sans-serif');
  if (S.mode === 'practice') {
    text(ctx, `Draw points ${S.practice.points} · streak ${S.practice.streak}`, 20, 538, 14, S.venue.lantern, 'left', 700, 'Verdana, sans-serif');
  }

  // Power + curl.
  if (S.phase === 'aim' || S.phase === 'charge' || S.phase === 'aiAim') {
    text(ctx, 'WEIGHT', 20, 566, 13, '#9fb8c6', 'left', 800, 'Verdana, sans-serif');
    ctx.fillStyle = 'rgba(244,234,216,0.15)';
    rr(ctx, 20, 580, PANEL_W - 40, 16, 8); ctx.fill();
    const pw = clamp(S.power, 0, 100) / 100;
    ctx.fillStyle = pw < 0.45 ? '#7fc97f' : pw < 0.72 ? '#ffb347' : '#e4572e';
    rr(ctx, 20, 580, (PANEL_W - 40) * pw, 16, 8); ctx.fill();
    // Draw-weight marker for this lake.
    ctx.fillStyle = PAPER;
    const marker = 20 + (PANEL_W - 40) * clamp(S.drawPower, 0, 100) / 100;
    ctx.fillRect(marker - 1.5, 576, 3, 24);
    text(ctx, 'draw', marker, 610, 11, '#9fb8c6', 'center', 700, 'Verdana, sans-serif');
    text(ctx, S.curlDir > 0 ? 'CURL: in-turn ↷ (Q/E)' : 'CURL: out-turn ↶ (Q/E)', 20, 636, 14, PAPER, 'left', 700, 'Verdana, sans-serif');
  }

  if (!(S.phase === 'aim' || S.phase === 'charge' || S.phase === 'aiAim')) {
    text(ctx, 'Aim: mouse · hold: weight', 20, 566, 13.5, '#9fb8c6', 'left', 600, 'Verdana, sans-serif');
    text(ctx, 'Q/E curl · hold while running: sweep', 20, 590, 13.5, '#9fb8c6', 'left', 600, 'Verdana, sans-serif');
    text(ctx, 'H help · G medals · M menu', 20, 614, 13.5, '#9fb8c6', 'left', 600, 'Verdana, sans-serif');
  }

  // Message line.
  if (S.message) {
    ctx.fillStyle = 'rgba(255,179,71,0.14)';
    rr(ctx, 12, H - 64, PANEL_W - 24, 52, 10); ctx.fill();
    wrapText(ctx, S.message, PANEL_W / 2, H - 38, PANEL_W - 44, 15, PAPER);
  }
}

function wrapText(ctx, str, x, y, maxWidth, size, color) {
  ctx.font = `700 ${size}px Verdana, sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxWidth && line) { lines.push(line); line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, x, y + (i - (Math.min(lines.length, 2) - 1) / 2) * 19, size, color, 'center', 700, 'Verdana, sans-serif'));
}

function drawChallengeCard(ctx, S) {
  const ch = CHALLENGES[S.challengeIdx];
  ctx.fillStyle = 'rgba(13,27,39,0.88)';
  rr(ctx, SHEET.x0 + 18, 18, 560, 58, 12); ctx.fill();
  ctx.strokeStyle = S.venue.lantern; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `${S.challengeIdx + 1}. ${ch.name} — ${'★'.repeat(S.stars[S.challengeIdx] || 0)}${'☆'.repeat(3 - (S.stars[S.challengeIdx] || 0))}`, SHEET.x0 + 36, 38, 19, PAPER, 'left', 800, 'Verdana, sans-serif');
  text(ctx, `${ch.par} · stones left ${S.challengeThrowsLeft} · N next, B back`, SHEET.x0 + 36, 62, 14, '#b9cdd8', 'left', 600, 'Verdana, sans-serif');
}

function drawMenu(ctx, S, now) {
  ctx.fillStyle = 'rgba(9,19,28,0.72)';
  ctx.fillRect(PANEL_W, 0, W - PANEL_W, H);
  const cx = PANEL_W + (W - PANEL_W) / 2;
  text(ctx, 'LANTERN HOUSE', cx, 92, 58, PAPER, 'center', 900);
  text(ctx, 'Sweep the ice warm and the stone runs true.', cx, 132, 21, S.venue.lantern, 'center', 700, 'Verdana, sans-serif');
  text(ctx, '8 ends · 16 stones · 12 rival skips · 6 frozen lakes · 24 challenges · 36 medals', cx, 164, 17, '#cfe0ea', 'center', 700, 'Verdana, sans-serif');

  MODES.forEach((m, i) => {
    const x = cx - 420 + i * 216, y = 212;
    const selected = S.menuMode === m.id;
    ctx.fillStyle = selected ? 'rgba(255,179,71,0.92)' : 'rgba(244,234,216,0.12)';
    rr(ctx, x, y, 200, 104, 14); ctx.fill();
    if (selected) { ctx.strokeStyle = PAPER; ctx.lineWidth = 3; ctx.stroke(); }
    text(ctx, `${i + 1}`, x + 100, y + 24, 16, selected ? INK : '#9fb8c6', 'center', 900, 'Verdana, sans-serif');
    text(ctx, m.name, x + 100, y + 52, 19, selected ? INK : PAPER, 'center', 900, 'Verdana, sans-serif');
    wrapText(ctx, m.blurb, x + 100, y + 82, 180, 13, selected ? '#4a3a20' : '#b9cdd8');
  });

  // Lake + rival selectors.
  text(ctx, `LAKE  ◀ ${S.venue.name} ▶   (V) — ${S.venue.note}`, cx, 376, 19, PAPER, 'center', 700, 'Verdana, sans-serif');
  text(ctx, `RIVAL  ◀ ${S.rival.name}, ${S.rival.title} ▶   (R)`, cx, 412, 19, PAPER, 'center', 700, 'Verdana, sans-serif');
  ctx.fillStyle = '#e4572e';
  rr(ctx, cx - 150, 448, 300, 58, 14); ctx.fill();
  text(ctx, 'THROW FIRST STONE  (Enter)', cx, 478, 20, '#fff7ea', 'center', 900, 'Verdana, sans-serif');
  text(ctx, 'Aim with mouse · hold to charge weight · Q/E curl · hold mouse/Space to sweep', cx, 548, 16, '#cfe0ea', 'center', 600, 'Verdana, sans-serif');
  text(ctx, 'H help · G medals · P pause · M menu', cx, 576, 15, '#9fb8c6', 'center', 600, 'Verdana, sans-serif');
  drawLantern(ctx, cx - 330, 92, S.venue.lantern, now);
  drawLantern(ctx, cx + 330, 92, S.venue.lantern, now + 2);
}

function drawBanner(ctx, S) {
  ctx.fillStyle = 'rgba(9,19,28,0.62)';
  ctx.fillRect(PANEL_W, 0, W - PANEL_W, H);
  const cx = PANEL_W + (W - PANEL_W) / 2;
  ctx.fillStyle = 'rgba(244,234,216,0.97)';
  rr(ctx, cx - 330, 196, 660, 300, 20); ctx.fill();
  ctx.strokeStyle = S.venue.lantern; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, S.banner.title, cx, 252, 40, INK, 'center', 900);
  S.banner.lines.forEach((line, i) => {
    text(ctx, line, cx, 308 + i * 34, 20, '#33566b', 'center', 700, 'Verdana, sans-serif');
  });
  text(ctx, S.phase === 'over' ? 'Enter: rematch · M: menu' : 'Enter / click: continue', cx, 462, 16, '#7a5a20', 'center', 800, 'Verdana, sans-serif');
}

function drawHelp(ctx, S) {
  ctx.fillStyle = 'rgba(9,19,28,0.88)';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  text(ctx, 'HOW TO CURL BY LANTERN LIGHT', cx, 84, 36, PAPER, 'center', 900);
  const lines = [
    'Aim: move the mouse (or ← →). The dotted ghost bends with the curl.',
    'Weight: hold mouse or Space to charge, release to throw. The white tick is draw weight.',
    'Curl: Q / E flips in-turn and out-turn. Cold ice bends the stone late.',
    'Sweep: while your stone runs, hold mouse or Space. Sweeping lays a warm amber trail:',
    'stones on warm ice keep their speed and run true; the trail stays warm for seconds,',
    'so a later stone can ride the lane you swept. That is the house rule of Lanternmere.',
    'Scoring: after 16 stones, the team closest to the button scores one per stone',
    'closer than the rival best. Scoring loses the hammer; a blank end keeps it.',
    'Hog line: a stone that stops short of the hog line is removed. Back line too.',
    'Modes: 1 Match · 2 Challenges (N/B next/back) · 3 Hotseat · 4 Practice. V lake, R rival.',
    'G medal wall · P pause · M menu · H close help.',
  ];
  lines.forEach((l, i) => text(ctx, l, cx, 140 + i * 34, 18, '#cfe0ea', 'center', 600, 'Verdana, sans-serif'));
}

function drawMedals(ctx, S) {
  ctx.fillStyle = 'rgba(9,19,28,0.92)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, `MEDAL WALL — ${S.medalsUnlocked} OF 36 LIT`, W / 2, 52, 34, PAPER, 'center', 900);
  MEDALS.forEach((m, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 70 + col * 300, y = 104 + row * 64;
    const lit = S.medalsLit[i];
    ctx.fillStyle = lit ? 'rgba(255,179,71,0.9)' : 'rgba(244,234,216,0.10)';
    rr(ctx, x, y, 282, 52, 10); ctx.fill();
    text(ctx, `${lit ? '★' : '☆'} ${m.name}`, x + 16, y + 17, 16, lit ? INK : PAPER, 'left', 800, 'Verdana, sans-serif');
    text(ctx, m.need, x + 16, y + 38, 12.5, lit ? '#5a4218' : '#9fb8c6', 'left', 600, 'Verdana, sans-serif');
  });
  text(ctx, 'G or Esc to close', W / 2, H - 30, 15, '#9fb8c6', 'center', 600, 'Verdana, sans-serif');
}

export { VENUES, RIVALS };
