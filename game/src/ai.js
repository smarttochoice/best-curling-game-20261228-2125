// Rival skip brain: reads the house, picks draw / guard / takeout / freeze
// by personality, then throws with error scaled by skill. The aim point is
// offset against the curl so the stone bends onto the target late.

import { SHEET, distToButton, inHouse, clamp } from './config.js';
import { powerForDistance } from './physics.js';

export function planShot(state, rival, rng) {
  const stones = state.stones.filter((s) => !s.removed && s.thrown);
  const mine = stones.filter((s) => s.team === 1 && inHouse(s));
  const theirs = stones.filter((s) => s.team === 0 && inHouse(s));
  const theirBest = theirs.sort((a, b) => distToButton(a) - distToButton(b))[0];
  const myBest = mine.sort((a, b) => distToButton(a) - distToButton(b))[0];
  const thrown = state.thrownCount[1];
  const lastStone = thrown === 7;

  let kind = 'draw';
  let tx = SHEET.house.x, ty = SHEET.house.y;
  let extraPower = 0;

  if (theirBest && (!myBest || distToButton(theirBest) < distToButton(myBest))) {
    // They hold shot: take it out, or freeze onto it if it is buried.
    const buried = stones.some((s) => s !== theirBest && s.x < theirBest.x - 20 && Math.abs(s.y - theirBest.y) < 34);
    if (buried && rng() > rival.aggression) {
      kind = 'freeze'; tx = theirBest.x - 26; ty = theirBest.y;
    } else if (rng() < rival.aggression + (lastStone ? 0.25 : 0)) {
      kind = 'takeout'; tx = theirBest.x; ty = theirBest.y; extraPower = 26;
    } else {
      kind = 'draw'; tx = SHEET.house.x - 18; ty = SHEET.house.y + (rng() < 0.5 ? -34 : 34);
    }
  } else if (myBest && thrown < 6 && rng() < 0.55) {
    kind = 'guard';
    tx = SHEET.hogX + 150 + rng() * 90;
    ty = SHEET.centreY + (myBest.y - SHEET.centreY) * 0.55;
  } else if (myBest) {
    kind = 'draw';
    tx = SHEET.house.x + 26; ty = SHEET.house.y + (rng() < 0.5 ? -46 : 46);
  } else if (thrown < 2 && rng() < 0.4) {
    kind = 'guard'; tx = SHEET.hogX + 170; ty = SHEET.centreY + (rng() - 0.5) * 40;
  }

  // Aim against the curl: choose a bend direction, offset the line.
  const curlDir = ty >= SHEET.centreY ? 1 : -1;
  const distance = Math.hypot(tx - SHEET.hackX, ty - SHEET.centreY);
  const curlOffset = state.venue.curl * 2.6 * curlDir;
  const aimY = ty - curlOffset;
  let angle = Math.atan2(aimY - SHEET.centreY, tx - SHEET.hackX);
  let power = powerForDistance(distance, state.venue) + extraPower;

  // Skill error: angle and weight wobble, smaller for better skips.
  const gauss = () => (rng() + rng() + rng() - 1.5) / 1.5;
  angle += gauss() * rival.skill * 0.55;
  power = clamp(power + gauss() * rival.skill * 130, 5, 100);

  const callouts = {
    draw: ['Draw weight, sweep it home', 'Softly now, to the button', 'Draw to the four-foot'],
    guard: ['Guard up, protect the house', 'Centre guard, no hurry', 'Hide behind this one'],
    takeout: ['Peel weight — clear it out', 'Hit and stay, hard', 'Takeout, no mercy'],
    freeze: ['Freeze onto theirs', 'Kiss it and sit', 'Freeze, soft hands'],
  };
  const lines = callouts[kind];
  return { kind, angle, power, curlDir, callout: lines[Math.floor(rng() * lines.length)] };
}
