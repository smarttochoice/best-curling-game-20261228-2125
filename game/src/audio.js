// Synthesised rink sound: stone rumble, granite clack, brush sweep, and a
// soft lantern chime for scoring. No audio files, no network.

let ctx = null;
let rumble = null;
let sweepNode = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { ctx = null; }
  return ctx;
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function setRumble(speed) {
  if (!ctx) return;
  if (speed > 12 && !rumble) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(2); src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 240;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    rumble = { src, gain, filter };
  }
  if (rumble) {
    const target = Math.min(0.16, speed / 2600);
    rumble.gain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    rumble.filter.frequency.setTargetAtTime(180 + speed * 0.7, ctx.currentTime, 0.1);
    if (speed <= 12) {
      const old = rumble; rumble = null;
      setTimeout(() => { try { old.src.stop(); } catch { /* already stopped */ } }, 350);
    }
  }
}

export function setSweep(on) {
  if (!ctx) return;
  if (on && !sweepNode) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(1.5); src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 1900; filter.Q.value = 0.8;
    const gain = ctx.createGain(); gain.gain.value = 0.05;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    sweepNode = { src, gain };
  } else if (!on && sweepNode) {
    const old = sweepNode; sweepNode = null;
    old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    setTimeout(() => { try { old.src.stop(); } catch { /* already stopped */ } }, 220);
  }
}

export function clack(strength = 0.5) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1450 + strength * 700, t);
  osc.frequency.exponentialRampToValueAtTime(620, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.min(0.35, 0.08 + strength * 0.3), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.13);
}

export function chime(notes = [660, 880]) {
  if (!ctx) return;
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    osc.type = 'triangle'; osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.55);
  });
}

export function releaseWhoosh() {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.5);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(500, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + 0.3);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.07, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}
