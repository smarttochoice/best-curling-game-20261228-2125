// LANTERN HOUSE content tables. Every number in the title is real and
// counted from these tables: 12 rival skips, 6 frozen lakes, 24 shot
// challenges, 36 medals. The HUD counters read the same arrays.

export const TEAMS = [
  { id: 'ember', name: 'EMBER', handle: '#e4572e', handleDark: '#a83a1c', glow: '#ffb37a' },
  { id: 'tide', name: 'TIDE', handle: '#1f7a8c', handleDark: '#14555f', glow: '#8fd8e8' },
];

// Six frozen lakes. friction is stone deceleration in px/s^2 on cold ice,
// curl scales the late lateral bend. Warm swept ice cuts both.
export const VENUES = [
  { name: 'Lanternmere', friction: 96, curl: 15, ice: '#dceef5', iceDeep: '#b9d9e8', bank: '#274156', lantern: '#ffb347', pebble: 900, note: 'the home sheet, true and kind' },
  { name: 'Blackglass Tarn', friction: 82, curl: 19, ice: '#cfe4ee', iceDeep: '#9fc3d8', bank: '#1d2f42', lantern: '#ffd27a', pebble: 500, note: 'fast black ice, bends late and hard' },
  { name: 'Pebblewick', friction: 112, curl: 11, ice: '#e6f0f2', iceDeep: '#c3d8dc', bank: '#33505a', lantern: '#ff9e5e', pebble: 1600, note: 'heavy pebble, stones die young' },
  { name: 'Aurora Reach', friction: 90, curl: 17, ice: '#d8ecf7', iceDeep: '#a9cfe6', bank: '#22354f', lantern: '#9ef0c0', pebble: 700, note: 'green light, honest curl' },
  { name: 'Emberfall Pond', friction: 100, curl: 13, ice: '#e2edf0', iceDeep: '#bcd2d8', bank: '#3d3448', lantern: '#ff7a59', pebble: 1100, note: 'warm banks, soft middle' },
  { name: 'The Long Dark', friction: 86, curl: 22, ice: '#c9dfec', iceDeep: '#93b8d2', bank: '#16222f', lantern: '#ffe9a8', pebble: 350, note: 'midnight ice, the stone wanders' },
];

// Twelve rival skips. skill is aim/power error sigma (lower is better),
// aggression is how often they choose the takeout over the draw.
export const RIVALS = [
  { name: 'Mabel Frost', title: 'the patient draw', skill: 0.030, aggression: 0.25 },
  { name: 'Old Tam Rook', title: 'guards first, always', skill: 0.038, aggression: 0.30 },
  { name: 'Sister Wren', title: 'button or nothing', skill: 0.026, aggression: 0.35 },
  { name: 'Captain Hush', title: 'silent takeouts', skill: 0.032, aggression: 0.70 },
  { name: 'Piotr Lantern', title: 'sweeps like weather', skill: 0.028, aggression: 0.45 },
  { name: 'Granny Nocturne', title: 'has seen every end', skill: 0.022, aggression: 0.40 },
  { name: 'Felix Brine', title: 'young, loud, heavy', skill: 0.045, aggression: 0.85 },
  { name: 'Ana Quill', title: 'freezes stones together', skill: 0.027, aggression: 0.38 },
  { name: 'The Ferryman', title: 'collects the last stone', skill: 0.024, aggression: 0.55 },
  { name: 'Bishop Cold', title: 'never blinks', skill: 0.020, aggression: 0.50 },
  { name: 'Little Sparks', title: 'chaos with a broom', skill: 0.055, aggression: 0.65 },
  { name: 'Mother Winter', title: 'the final house', skill: 0.016, aggression: 0.48 },
];

// 24 shot challenges. Setup stones are offsets from the button in px
// (x toward the hack is negative). kind decides how the shot is graded.
const C = (name, kind, stones, throws, par) => ({ name, kind, stones, throws, par });
export const CHALLENGES = [
  C('First Light', 'closest', [], 1, 'draw into the house'),
  C('Button Kiss', 'button', [], 1, 'stop inside the 4-foot'),
  C('Centre Guard', 'guard', [], 1, 'park on the centre line, short of the house'),
  C('Quiet Takeout', 'takeout', [[1, 0, 0]], 1, 'remove the tide stone from the house'),
  C('Draw Behind', 'closest', [[0, -150, 0]], 1, 'hide behind your own guard'),
  C('Freeze Frame', 'closest', [[1, 30, 40]], 1, 'freeze onto their stone and steal shot'),
  C('Two Count', 'count2', [[0, 20, -30]], 1, 'make it two counting'),
  C('Corner Pocket', 'closest', [[1, -40, -70]], 2, 'use two stones, finish shot'),
  C('The Long Sweep', 'button', [[1, 60, 60]], 2, 'sweep it home to the button'),
  C('Double Trouble', 'takeout', [[1, -20, 25], [1, 35, -20]], 1, 'clear the house in one'),
  C('Guard the Guard', 'guard', [[0, -170, 30]], 1, 'a second guard, centre lane'),
  C('Tick and Roll', 'closest', [[1, -90, 0], [1, 10, 50]], 2, 'tick the guard, roll to shot'),
  C('Blank Canvas', 'closest', [[1, -60, 80], [1, 70, -60]], 2, 'thread between their stones'),
  C('Hammer Time', 'count2', [[1, 0, -45], [0, 45, 30]], 1, 'turn one into two with the hammer'),
  C('The Surgeon', 'takeout', [[0, -40, 0], [1, 15, 5]], 1, 'take theirs, keep yours'),
  C('Port and Starboard', 'count2', [[0, -30, 65]], 2, 'build a pair across the house'),
  C('Ice Reading', 'button', [[1, -120, -40]], 1, 'read the curl, land the button'),
  C('Stone Soup', 'closest', [[1, -30, -30], [1, 40, 40], [0, 80, -70]], 2, 'last stone wins the soup'),
  C('The Peel', 'takeout', [[1, -160, 0], [1, 0, 0]], 1, 'peel the guard and the shot stone'),
  C('Whisper Weight', 'guard', [[1, 0, 0]], 1, 'the softest guard you own'),
  C('Around the Horn', 'closest', [[1, -150, -20], [1, -150, 60]], 2, 'come around the wall'),
  C('Champions Draw', 'button', [[1, -50, 0], [1, 55, 55]], 1, 'the full-pressure draw'),
  C('Clean Sheet', 'takeout', [[1, -20, -40], [1, 30, 30], [1, 75, -10]], 2, 'empty their house'),
  C('Lantern House', 'count2', [[1, 0, 0], [1, -70, 60], [0, 60, -60]], 2, 'the house is yours to light'),
];

// 36 medals, graded from the running stats book.
const M = (name, need, key, at) => ({ name, need, key, at });
export const MEDALS = [
  M('First Stone', 'throw 1 stone', 'throws', 1),
  M('Warm Hands', 'sweep for 5 seconds', 'sweepSeconds', 5),
  M('House Guest', 'land 1 stone in the house', 'inHouse', 1),
  M('Button Kiss', 'stop within the 4-foot once', 'buttonHits', 1),
  M('Shot Stone', 'hold shot stone 3 times', 'shotStones', 3),
  M('Takeout Artist', 'remove 3 rival stones', 'takeouts', 3),
  M('Guard Duty', 'throw 3 centre guards', 'guards', 3),
  M('End Winner', 'win 1 end', 'endsWon', 1),
  M('Blank Keeper', 'blank an end with hammer', 'blanks', 1),
  M('Two Count', 'score 2 in an end', 'twoCounts', 1),
  M('Big End', 'score 3 or more in an end', 'bigEnds', 1),
  M('Match Winner', 'win 1 match', 'matchesWon', 1),
  M('Challenge Spark', 'earn 3 challenge stars', 'stars', 3),
  M('Challenge Flame', 'earn 12 challenge stars', 'stars', 12),
  M('Challenge Lantern', 'earn 36 challenge stars', 'stars', 36),
  M('Full Circuit', 'clear all 24 challenges', 'challengesCleared', 24),
  M('Sweep Master', 'sweep for 60 seconds', 'sweepSeconds', 60),
  M('Ice Reader', 'land 10 stones in the house', 'inHouse', 10),
  M('Button Regular', 'stop within the 4-foot 5 times', 'buttonHits', 5),
  M('Dead Weight', 'throw 25 stones', 'throws', 25),
  M('Century Sheet', 'throw 100 stones', 'throws', 100),
  M('Hammer Hand', 'score with hammer 5 times', 'hammerScores', 5),
  M('Steal Artist', 'steal 2 ends without hammer', 'steals', 2),
  M('Comeback', 'win a match after trailing', 'comebacks', 1),
  M('Shutout End', 'hold a rival scoreless a match', 'shutouts', 1),
  M('Double Clear', 'remove 2 stones with one shot', 'doubles', 1),
  M('Freeze Specialist', 'freeze onto a stone 3 times', 'freezes', 3),
  M('Draw Weight', '10 practice draws in the house', 'practiceIn', 10),
  M('Practice Lantern', 'score 500 practice points', 'practicePoints', 500),
  M('Rival Beater', 'beat 3 different rival skips', 'rivalsBeaten', 3),
  M('Lake Walker', 'play on 3 different lakes', 'lakesPlayed', 3),
  M('All Six Lakes', 'play on all 6 lakes', 'lakesPlayed', 6),
  M('Hotseat Host', 'finish a two-player match', 'hotseatMatches', 1),
  M('Warm Trail', 'ride a warm trail into the house', 'warmRides', 1),
  M('Cold Read', 'score on The Long Dark', 'longDarkScores', 1),
  M('Mother Winter', 'beat the final rival', 'motherWinter', 1),
];

export const MODES = [
  { id: 'match', name: 'MATCH', blurb: '8 ends against a rival skip' },
  { id: 'challenge', name: 'CHALLENGES', blurb: '24 shot challenges, 72 stars' },
  { id: 'hotseat', name: 'HOTSEAT 2P', blurb: 'two humans, one sheet' },
  { id: 'practice', name: 'PRACTICE DRAW', blurb: 'endless draws, closest wins' },
];

export function freshStats() {
  return {
    throws: 0, sweepSeconds: 0, inHouse: 0, buttonHits: 0, shotStones: 0,
    takeouts: 0, guards: 0, endsWon: 0, blanks: 0, twoCounts: 0, bigEnds: 0,
    matchesWon: 0, stars: 0, challengesCleared: 0, hammerScores: 0,
    steals: 0, comebacks: 0, shutouts: 0, doubles: 0, freezes: 0,
    practiceIn: 0, practicePoints: 0, rivalsBeaten: 0, lakesPlayed: 0,
    hotseatMatches: 0, warmRides: 0, longDarkScores: 0, motherWinter: 0,
  };
}
