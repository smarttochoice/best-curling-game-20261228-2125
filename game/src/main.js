// LANTERN HOUSE — game state, turns, input, scoring, challenges, medals.
// One rule runs the whole game: swept ice stays warm, and a stone riding
// the warm amber trail keeps its speed and runs true, while cold ice
// bends it. Everything else — match, challenges, hotseat, practice —
// is built on that single readable mechanic.

import { W, H, SHEET, STONES_PER_TEAM, MATCH_ENDS, mulberry, clamp, distToButton, inHouse } from './config.js';
import { TEAMS, VENUES, RIVALS, CHALLENGES, MEDALS, freshStats } from './data.js';
import { makeStone, launch, stepStones, anyMoving, predictPath, powerForDistance } from './physics.js';
import { planShot } from './ai.js';
import { drawScene } from './render.js';
import { ensureAudio, setRumble, setSweep, clack, chime, releaseWhoosh } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rng = mulberry(seed * 100003 + 17);

const S = {
  mode: 'match', menuMode: 'match', phase: 'menu',
  venueIdx: 0, rivalIdx: 4, venue: VENUES[0], rival: RIVALS[4],
  stones: [], trail: [], pebble: [], pines: [], snow: [],
  score: [0, 0], endScores: [], end: 1, hammer: 0, turnTeam: 0,
  thrownCount: [0, 0], aimAngle: 0, aimOffset: 0, power: 40, drawPower: 40,
  curlDir: 1, charging: false, chargeDir: 1, predicted: null,
  activeStone: null, sweeping: false, sweepHeld: false,
  message: '', banner: { title: '', lines: [] },
  challengeIdx: 0, challengeThrowsLeft: 1, stars: [], starsTotal: 0,
  stats: freshStats(), medalsLit: MEDALS.map(() => false), medalsUnlocked: 0,
  practice: { points: 0, streak: 0, best: 0 },
  aiTimer: 0, aiPlan: null, paused: false, showHelp: false, showMedals: false,
  frozen: false, trailed: false, shotSnapshot: null, lakesSet: [], rivalsSet: [],
  mouse: { x: 900, y: 360, down: false }, time: 0, lastThrowAt: 0,
};

function save() {
  try {
    localStorage.setItem('lantern-house-v1', JSON.stringify({
      stats: S.stats, stars: S.stars, medalsLit: S.medalsLit,
      lakesSet: S.lakesSet, rivalsSet: S.rivalsSet,
    }));
  } catch { /* private mode: play on without saving */ }
}
function load() {
  try {
    const raw = localStorage.getItem('lantern-house-v1');
    if (!raw) return;
    const d = JSON.parse(raw);
    Object.assign(S.stats, d.stats || {});
    S.stars = d.stars || [];
    S.medalsLit = MEDALS.map((_, i) => Boolean(d.medalsLit && d.medalsLit[i]));
    S.lakesSet = d.lakesSet || [];
    S.rivalsSet = d.rivalsSet || [];
  } catch { /* corrupted save: start fresh */ }
  S.starsTotal = S.stars.reduce((a, b) => a + (b || 0), 0);
  S.medalsUnlocked = S.medalsLit.filter(Boolean).length;
  S.stats.stars = S.starsTotal;
  S.stats.challengesCleared = S.stars.filter((s) => s > 0).length;
  S.stats.rivalsBeaten = S.rivalsSet.length;
  S.stats.lakesPlayed = S.lakesSet.length;
}

function buildScenery() {
  const r = mulberry(seed * 7919 + S.venueIdx * 131);
  S.pebble = Array.from({ length: S.venue.pebble }, () => ({
    x: SHEET.x0 + r() * (SHEET.x1 - SHEET.x0),
    y: SHEET.y0 + r() * (SHEET.y1 - SHEET.y0),
    r: 0.8 + r() * 1.6,
  }));
  S.pines = [];
  for (let x = 280; x < W; x += 46 + r() * 40) {
    S.pines.push({ x, y: 58 + r() * 14, h: 44 + r() * 40 });
    S.pines.push({ x: x + 22, y: H - 6 - r() * 10, h: 40 + r() * 38 });
  }
  S.snow = Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * H, r: 0.8 + r() * 1.8, v: 14 + r() * 26 }));
}

function setMessage(msg) {
  S.message = msg;
  statusEl.textContent = msg;
}

function refreshMedals() {
  let lit = 0;
  MEDALS.forEach((m, i) => {
    if (!S.medalsLit[i] && (S.stats[m.key] || 0) >= m.at) {
      S.medalsLit[i] = true;
      setMessage(`Medal lit: ${m.name}`);
      chime([784, 1046]);
    }
    if (S.medalsLit[i]) lit++;
  });
  S.medalsUnlocked = lit;
  save();
}

function isHumanTurn() {
  if (S.mode === 'hotseat') return true;
  return S.turnTeam === 0;
}

function resetSheet() {
  S.stones = [];
  S.trail = [];
  S.thrownCount = [0, 0];
  S.activeStone = null;
  S.sweeping = false;
  S.drawPower = powerForDistance(SHEET.house.x - SHEET.hackX, S.venue);
  S.power = S.drawPower;
}

function startMode(mode) {
  S.mode = mode;
  S.menuMode = mode;
  S.venue = VENUES[S.venueIdx];
  S.rival = RIVALS[S.rivalIdx];
  buildScenery();
  if (!S.lakesSet.includes(S.venueIdx)) { S.lakesSet.push(S.venueIdx); S.stats.lakesPlayed = S.lakesSet.length; }
  S.score = [0, 0];
  S.endScores = [];
  S.end = 1;
  S.hammer = 0;
  S.trailed = false;
  S.practice = { points: 0, streak: 0, best: 0 };
  if (mode === 'challenge') { setupChallenge(S.challengeIdx); return; }
  resetSheet();
  S.turnTeam = S.hammer === 0 ? 1 : 0;
  beginTurn();
  setMessage(mode === 'practice'
    ? 'Practice: draw to the button. Hold to charge, release to throw.'
    : `${TEAMS[S.turnTeam].name} to throw. ${S.rival.name} waits by the house.`);
}

function setupChallenge(idx) {
  S.challengeIdx = clamp(idx, 0, CHALLENGES.length - 1);
  const ch = CHALLENGES[S.challengeIdx];
  resetSheet();
  S.score = [S.starsTotal, 72];
  S.hammer = 0;
  S.turnTeam = 0;
  S.thrownCount = [8 - ch.throws, 8];
  S.challengeThrowsLeft = ch.throws;
  for (const [team, dx, dy] of ch.stones) {
    const st = makeStone(team, SHEET.house.x + dx, SHEET.house.y + dy);
    st.thrown = true;
    S.stones.push(st);
  }
  S.phase = 'aim';
  setMessage(`${ch.name}: ${ch.par}.`);
}

function beginTurn() {
  if (S.mode === 'match' && S.turnTeam === 1) {
    S.aiPlan = planShot(S, S.rival, rng);
    S.aimAngle = S.aiPlan.angle;
    S.power = S.aiPlan.power;
    S.curlDir = S.aiPlan.curlDir;
    S.phase = 'aiAim';
    S.aiTimer = 1.15;
    setMessage(`${S.rival.name}: "${S.aiPlan.callout}"`);
  } else {
    S.phase = 'aim';
    S.power = S.drawPower;
    S.aimOffset = 0;
    if (S.mode !== 'challenge' && S.mode !== 'practice') {
      setMessage(`${TEAMS[S.turnTeam].name} stone ${S.thrownCount[S.turnTeam] + 1} of 8. Aim, hold, release.`);
    }
  }
}

function throwStone(angle, power, curlDir) {
  const st = makeStone(S.turnTeam, SHEET.hackX, SHEET.centreY);
  S.stones.push(st);
  S.activeStone = st;
  S.shotSnapshot = {
    rivalAlive: S.stones.filter((s) => s.team !== S.turnTeam && !s.removed && s.thrown).length,
    rivalInHouse: S.stones.filter((s) => s.team !== S.turnTeam && !s.removed && inHouse(s)).length,
  };
  launch(st, angle, power, curlDir);
  S.phase = 'moving';
  S.lastThrowAt = S.time;
  releaseWhoosh();
  if (S.turnTeam === 0) { S.stats.throws++; }
}

function releaseCharge() {
  if (S.phase !== 'aim' || !S.charging) return;
  S.charging = false;
  throwStone(S.aimAngle, S.power, S.curlDir);
}

function resolveShot() {
  const st = S.activeStone;
  // Hog-line and back-line removals.
  for (const s of S.stones) {
    if (s.removed || !s.thrown) continue;
    if (s.x + SHEET.stoneR < SHEET.hogX) s.removed = true;
    if (s.x - SHEET.stoneR > SHEET.backX) s.removed = true;
  }
  const mine = S.turnTeam === 0;
  if (st && mine && !st.removed) {
    if (inHouse(st)) {
      S.stats.inHouse++;
      if (distToButton(st) <= SHEET.house.r4) S.stats.buttonHits++;
      if (st.warmRide) S.stats.warmRides++;
    }
    if (st.x > SHEET.hogX && st.x < SHEET.house.x - SHEET.house.r12 && Math.abs(st.y - SHEET.centreY) < 42) S.stats.guards++;
    const rivalNow = S.stones.filter((s) => s.team !== 0 && !s.removed && s.thrown).length;
    const removed = Math.max(0, (S.shotSnapshot?.rivalAlive || 0) - rivalNow);
    S.stats.takeouts += removed;
    if (removed >= 2) S.stats.doubles++;
    const touching = S.stones.some((s) => s !== st && s.team !== 0 && !s.removed
      && Math.hypot(s.x - st.x, s.y - st.y) < SHEET.stoneR * 2 + 3);
    if (touching && inHouse(st)) S.stats.freezes++;
  }
  refreshMedals();

  if (S.mode === 'practice') {
    const d = st && !st.removed ? distToButton(st) : 999;
    const pts = d <= SHEET.house.r12 + SHEET.stoneR ? Math.max(10, Math.round(130 - d)) : 0;
    S.practice.points += pts;
    S.practice.streak = pts ? S.practice.streak + 1 : 0;
    S.practice.best = Math.max(S.practice.best, S.practice.streak);
    S.stats.practicePoints += pts;
    if (pts) S.stats.practiceIn++;
    setMessage(pts ? `Draw scores ${pts}. Streak ${S.practice.streak}. Again.` : 'Outside the house. Read the curl and go again.');
    S.stones = S.stones.filter((s) => s === st && !s.removed).slice(-1);
    S.thrownCount = [0, 8];
    S.turnTeam = 0;
    refreshMedals();
    beginTurn();
    return;
  }

  if (S.mode === 'challenge') {
    S.challengeThrowsLeft--;
    S.thrownCount[0]++;
    if (S.challengeThrowsLeft > 0) {
      S.phase = 'aim';
      S.power = S.drawPower;
      setMessage('One more stone. Make it count.');
      return;
    }
    gradeChallenge();
    return;
  }

  S.thrownCount[S.turnTeam]++;
  if (S.thrownCount[0] >= STONES_PER_TEAM && S.thrownCount[1] >= STONES_PER_TEAM) {
    scoreEnd();
    return;
  }
  S.turnTeam = S.turnTeam === 0 ? 1 : 0;
  beginTurn();
}

function gradeChallenge() {
  const ch = CHALLENGES[S.challengeIdx];
  const alive = S.stones.filter((s) => !s.removed && s.thrown);
  const mine = alive.filter((s) => s.team === 0);
  const theirs = alive.filter((s) => s.team === 1);
  const myBest = mine.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const theirBest = theirs.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  let stars = 0;
  let verdict = 'Not this time. The ice remembers; try again.';
  if (ch.kind === 'closest' && myBest && (!theirBest || distToButton(myBest) < distToButton(theirBest))) {
    stars = distToButton(myBest) <= SHEET.house.r4 ? 3 : distToButton(myBest) <= SHEET.house.r8 ? 2 : 1;
    verdict = 'Shot stone is yours.';
  } else if (ch.kind === 'button' && myBest && distToButton(myBest) <= SHEET.house.r4 + 8) {
    stars = distToButton(myBest) <= 20 ? 3 : distToButton(myBest) <= SHEET.house.r4 ? 2 : 1;
    verdict = 'On the button, by lantern light.';
  } else if (ch.kind === 'guard') {
    const guard = mine.find((s) => s.x > SHEET.hogX && s.x < SHEET.house.x - SHEET.house.r12 && Math.abs(s.y - SHEET.centreY) < 46);
    if (guard) { stars = Math.abs(guard.y - SHEET.centreY) < 16 ? 3 : Math.abs(guard.y - SHEET.centreY) < 30 ? 2 : 1; verdict = 'Guard posted on the centre line.'; }
  } else if (ch.kind === 'takeout') {
    const left = theirs.filter(inHouse).length;
    const started = ch.stones.filter(([t]) => t === 1).length;
    if (left === 0) { stars = myBest ? 3 : 2; verdict = 'House cleared.'; }
    else if (left < started) { stars = 1; verdict = 'Partly cleared.'; }
  } else if (ch.kind === 'count2') {
    const sorted = alive.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
    let count = 0;
    for (const s of sorted) { if (s.team === 0) count++; else break; }
    if (count >= 2) { stars = count >= 3 ? 3 : 2; verdict = `Counting ${count}.`; }
    else if (count === 1) { stars = 1; verdict = 'Counting one.'; }
  }
  const before = S.stars[S.challengeIdx] || 0;
  if (stars > before) S.stars[S.challengeIdx] = stars;
  S.starsTotal = S.stars.reduce((a, b) => a + (b || 0), 0);
  S.stats.stars = S.starsTotal;
  S.stats.challengesCleared = S.stars.filter((s) => s > 0).length;
  S.score = [S.starsTotal, 72];
  refreshMedals();
  if (stars) chime([660, 880, 1100]);
  S.banner = {
    title: stars ? `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} ${ch.name}` : ch.name,
    lines: [verdict, `Stars ${S.starsTotal} of 72 · challenges cleared ${S.stats.challengesCleared} of 24`, 'Enter: next challenge · B: retry this one'],
  };
  S.phase = 'banner';
  S.bannerNext = () => setupChallenge(Math.min(S.challengeIdx + 1, CHALLENGES.length - 1));
}

function scoreEnd() {
  const inH = S.stones.filter((s) => !s.removed && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  let scorer = -1, points = 0;
  if (inH.length) {
    scorer = inH[0].team;
    for (const s of inH) { if (s.team === scorer) points++; else break; }
  }
  S.endScores.push(scorer === 0 ? [points, 0] : scorer === 1 ? [0, points] : [0, 0]);
  if (scorer >= 0) S.score[scorer] += points;
  if (S.score[0] < S.score[1]) S.trailed = true;

  if (scorer === 0) {
    S.stats.endsWon++;
    S.stats.shotStones++;
    if (points === 2) S.stats.twoCounts++;
    if (points >= 3) S.stats.bigEnds++;
    if (S.hammer === 0) S.stats.hammerScores++; else S.stats.steals++;
    if (S.venue.name === 'The Long Dark') S.stats.longDarkScores++;
    chime([660, 880, 1100]);
  } else if (scorer === -1 && S.hammer === 0) {
    S.stats.blanks++;
  }
  refreshMedals();

  const lines = [
    scorer === -1 ? 'Blank end — hammer stays put.'
      : `${TEAMS[scorer].name} scores ${points}.`,
    `Score: EMBER ${S.score[0]} — ${S.score[1]} TIDE`,
  ];
  if (S.end >= MATCH_ENDS) {
    finishMatch(lines);
    return;
  }
  S.hammer = scorer === -1 ? S.hammer : (scorer === 0 ? 1 : 0);
  lines.push(`End ${S.end + 1} next. Hammer: ${TEAMS[S.hammer].name}.`);
  S.banner = { title: `END ${S.end} COMPLETE`, lines };
  S.phase = 'banner';
  S.bannerNext = () => {
    S.end++;
    resetSheet();
    S.turnTeam = S.hammer === 0 ? 1 : 0;
    beginTurn();
  };
}

function finishMatch(lines) {
  const won = S.score[0] > S.score[1];
  const tied = S.score[0] === S.score[1];
  if (S.mode === 'hotseat') S.stats.hotseatMatches++;
  if (won && S.mode === 'match') {
    S.stats.matchesWon++;
    if (!S.rivalsSet.includes(S.rivalIdx)) { S.rivalsSet.push(S.rivalIdx); S.stats.rivalsBeaten = S.rivalsSet.length; }
    if (S.rival.name === 'Mother Winter') S.stats.motherWinter = 1;
    if (S.trailed) S.stats.comebacks++;
    if (S.score[1] === 0) S.stats.shutouts++;
    chime([660, 880, 1100, 1320]);
  }
  refreshMedals();
  S.banner = {
    title: tied ? 'A DRAW ON THE ICE' : won ? 'EMBER TAKES THE HOUSE' : `${S.rival.name.toUpperCase()} PREVAILS`,
    lines: [...lines, `Ends: ${S.endScores.map((e) => `${e[0]}-${e[1]}`).join('  ')}`,
      `Medals lit ${S.medalsUnlocked} of 36 · stars ${S.starsTotal} of 72`],
  };
  S.phase = 'over';
}

// ---- staged screenshots: deterministic, real game state, frozen ----
function stageShot(kind) {
  S.frozen = true;
  S.venue = VENUES[kind === 'sweep' ? 3 : 0]; S.rival = RIVALS[kind === 'sweep' ? 9 : 4];
  S.venueIdx = kind === 'sweep' ? 3 : 0;
  buildScenery();
  resetSheet();
  S.score = [5, 4];
  S.endScores = [[2, 0], [0, 1], [1, 0], [0, 2], [2, 1]];
  S.end = 6;
  S.hammer = 0;
  S.thrownCount = [5, 6];
  S.stars = [3, 2, 3, 1, 2, 0, 3, 2]; S.starsTotal = 16;
  S.medalsUnlocked = 9;
  const put = (team, dx, dy) => {
    const st = makeStone(team, SHEET.house.x + dx, SHEET.house.y + dy);
    st.thrown = true; st.angle = dx * 0.02;
    S.stones.push(st); return st;
  };
  put(0, -18, -26); put(1, 34, 30); put(0, 58, -58); put(1, -72, 52);
  put(0, -196, 8); put(1, -262, -34); put(0, 96, 74); put(1, -44, -88);
  // A warm brush trail curving into the house.
  S.trail = [];
  for (let i = 0; i <= 46; i++) {
    const t = i / 46;
    S.trail.push({
      x: 560 + t * 500,
      y: SHEET.centreY + 66 - Math.sin(t * Math.PI * 0.85) * 92,
      t: 9.4 + t * 2.3,
    });
  }
  if (kind === 'cover' || kind === 'sweep') {
    const st = makeStone(0, kind === 'cover' ? 858 : 796, kind === 'cover' ? 322 : 348);
    st.thrown = true; st.moving = true; st.vx = 190; st.vy = -26; st.angle = 0.6;
    S.stones.push(st);
    S.activeStone = st;
    S.sweeping = true;
    S.phase = 'moving';
    S.turnTeam = 0;
    if (kind === 'sweep') {
      S.end = 8; S.score = [6, 6]; S.hammer = 1;
      S.endScores = [[2, 0], [0, 1], [1, 0], [0, 2], [2, 1], [0, 1], [1, 1]];
      setMessage('Final end, tied 6-6. Sweep it warm, sweep it true.');
    } else {
      setMessage('Sweep! Warm ice runs true — ride the amber lane home.');
    }
  } else if (kind === 'aim') {
    S.phase = 'aim';
    S.turnTeam = 0;
    S.curlDir = -1;
    S.aimAngle = Math.atan2(-58, SHEET.house.x - SHEET.hackX);
    S.power = 36;
    S.predicted = predictPath(S.aimAngle, S.power, S.curlDir, S.venue, S.trail, 12);
    setMessage('Draw weight. Q/E flips the curl; hold to charge.');
  } else if (kind === 'challenge') {
    S.mode = 'challenge';
    S.challengeIdx = 9;
    S.challengeThrowsLeft = 1;
    S.score = [16, 72];
    S.phase = 'aim';
    S.turnTeam = 0;
    S.curlDir = 1;
    S.aimAngle = Math.atan2(24, SHEET.house.x - SHEET.hackX);
    S.power = 52;
    S.predicted = predictPath(S.aimAngle, S.power, S.curlDir, S.venue, S.trail, 12);
    setMessage('Double Trouble: clear the house in one.');
  }
}

// ---- input ----
function toLogical(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) / rect.width * W,
    y: (evt.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointermove', (evt) => {
  S.mouse = { ...S.mouse, ...toLogical(evt) };
});
canvas.addEventListener('pointerdown', (evt) => {
  ensureAudio();
  S.mouse = { ...toLogical(evt), down: true };
  if (S.showHelp || S.showMedals) { S.showHelp = false; S.showMedals = false; return; }
  if (S.phase === 'menu') { menuClick(S.mouse.x, S.mouse.y); return; }
  if (S.phase === 'banner') { const next = S.bannerNext; S.bannerNext = null; if (next) next(); return; }
  if (S.phase === 'over') return;
  if (S.phase === 'aim' && isHumanTurn()) {
    S.charging = true;
    S.power = 0;
    S.chargeDir = 1;
  }
  if (S.phase === 'moving') S.sweepHeld = true;
});
window.addEventListener('pointerup', () => {
  S.mouse.down = false;
  S.sweepHeld = false;
  if (S.charging) releaseCharge();
});

function menuClick(x, y) {
  const cx = 264 + (W - 264) / 2;
  const modes = ['match', 'challenge', 'hotseat', 'practice'];
  modes.forEach((m, i) => {
    const mx = cx - 420 + i * 216;
    if (x >= mx && x <= mx + 200 && y >= 212 && y <= 316) S.menuMode = m;
  });
  if (x >= cx - 150 && x <= cx + 150 && y >= 448 && y <= 506) startMode(S.menuMode);
  if (y >= 352 && y <= 396) { S.venueIdx = (S.venueIdx + 1) % VENUES.length; S.venue = VENUES[S.venueIdx]; buildScenery(); }
  if (y >= 396 && y <= 436) { S.rivalIdx = (S.rivalIdx + 1) % RIVALS.length; S.rival = RIVALS[S.rivalIdx]; }
}

window.addEventListener('keydown', (evt) => {
  const k = evt.key.toLowerCase();
  ensureAudio();
  if (k === 'h') { S.showHelp = !S.showHelp; return; }
  if (k === 'g') { S.showMedals = !S.showMedals; return; }
  if (k === 'escape') { S.showHelp = false; S.showMedals = false; return; }
  if (k === 'p') { S.paused = !S.paused; return; }
  if (k === 'm') { S.phase = 'menu'; S.menuMode = S.mode; return; }
  if (S.phase === 'menu') {
    if (k >= '1' && k <= '4') S.menuMode = ['match', 'challenge', 'hotseat', 'practice'][Number(k) - 1];
    if (k === 'v') { S.venueIdx = (S.venueIdx + 1) % VENUES.length; S.venue = VENUES[S.venueIdx]; buildScenery(); }
    if (k === 'r') { S.rivalIdx = (S.rivalIdx + 1) % RIVALS.length; S.rival = RIVALS[S.rivalIdx]; }
    if (k === 'enter') startMode(S.menuMode);
    return;
  }
  if (k === 'enter' && S.phase === 'banner') { const next = S.bannerNext; S.bannerNext = null; if (next) next(); return; }
  if (k === 'enter' && S.phase === 'over') { startMode(S.mode); return; }
  if (S.mode === 'challenge' && k === 'n') { setupChallenge(S.challengeIdx + 1); return; }
  if (S.mode === 'challenge' && k === 'b') { setupChallenge(S.challengeIdx); return; }
  if (k === 'q' || k === 'e') S.curlDir = -S.curlDir;
  if (k === 'arrowleft') S.aimOffset = clamp(S.aimOffset - 0.004, -0.06, 0.06);
  if (k === 'arrowright') S.aimOffset = clamp(S.aimOffset + 0.004, -0.06, 0.06);
  if (k === ' ' || k === 'spacebar') {
    evt.preventDefault();
    if (S.phase === 'aim' && isHumanTurn() && !S.charging) { S.charging = true; S.power = 0; S.chargeDir = 1; }
    if (S.phase === 'moving') S.sweepHeld = true;
  }
});
window.addEventListener('keyup', (evt) => {
  if (evt.key === ' ') {
    S.sweepHeld = false;
    if (S.charging) releaseCharge();
  }
});

// ---- main loop ----
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!S.paused && !S.frozen) update(dt);
  drawScene(ctx, S, S.frozen ? 12 : S.time);
  requestAnimationFrame(frame);
}

function update(dt) {
  S.time += dt;
  S.trail = S.trail.filter((p) => S.time - p.t < 8);

  if (S.phase === 'aim' && isHumanTurn()) {
    const base = Math.atan2(S.mouse.y - SHEET.centreY, Math.max(60, S.mouse.x - SHEET.hackX));
    S.aimAngle = clamp(base, -0.24, 0.24) + S.aimOffset;
    if (S.charging) {
      S.power += S.chargeDir * dt * 58;
      if (S.power >= 100) { S.power = 100; S.chargeDir = -1; }
      if (S.power <= 0) { S.power = 0; S.chargeDir = 1; }
    }
    S.predicted = predictPath(S.aimAngle, S.charging ? S.power : S.drawPower, S.curlDir, S.venue, S.trail, S.time);
    if (!S.charging) S.power = S.drawPower;
  }

  if (S.phase === 'aiAim') {
    S.predicted = predictPath(S.aimAngle, S.power, S.curlDir, S.venue, S.trail, S.time);
    S.aiTimer -= dt;
    if (S.aiTimer <= 0) throwStone(S.aiPlan.angle, S.aiPlan.power, S.aiPlan.curlDir);
  }

  if (S.phase === 'moving') {
    const st = S.activeStone;
    const humanSweep = S.sweepHeld && st && (S.mode === 'hotseat' || st.team === 0);
    const aiSweep = st && st.team === 1 && S.mode === 'match' && S.aiPlan
      && (S.aiPlan.kind === 'draw' || S.aiPlan.kind === 'freeze')
      && Math.hypot(st.vx, st.vy) < 300 && st.x < SHEET.house.x - 40;
    S.sweeping = Boolean(st && st.moving && (humanSweep || aiSweep));
    if (S.sweeping && st) {
      const speed = Math.hypot(st.vx, st.vy) || 1;
      S.trail.push({ x: st.x + (st.vx / speed) * 36, y: st.y + (st.vy / speed) * 36, t: S.time });
      if (S.trail.length > 1100) S.trail.splice(0, S.trail.length - 1100);
      if (st.team === 0) S.stats.sweepSeconds += dt;
    }
    setSweep(S.sweeping);
    const events = stepStones(S.stones, S.venue, S.trail, S.time, dt, S.sweeping ? st?.id : null);
    for (const e of events) if (e.type === 'clack') clack(clamp(e.speed / 320, 0.1, 1));
    const fastest = Math.max(0, ...S.stones.filter((s) => s.moving).map((s) => Math.hypot(s.vx, s.vy)));
    setRumble(fastest);
    if (!anyMoving(S.stones) && S.time - S.lastThrowAt > 0.4) {
      S.sweeping = false;
      setSweep(false);
      setRumble(0);
      resolveShot();
    }
  } else {
    S.sweeping = false;
  }
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);

load();
buildScenery();
resetSheet();
resize();
const shot = params.get('shot');
if (shot) stageShot(shot);
else setMessage('Pick a mode, a lake, a rival. Enter throws the first stone.');
window.__lanternHouse = { S, startMode, throwStone, setupChallenge, TEAMS };
requestAnimationFrame(frame);
