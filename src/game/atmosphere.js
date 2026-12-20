import { elevation } from "./routes.js";
// The visual and sound cues share the simulation clock, including pauses.
const strikes = [
  [4.8, 1.35],
  [17.6, 2.4],
  [26.3, 0.88],
  [42, 1.9],
  [53.4, 1.1],
];
export function weather(time, flashes = true) {
  const t = time % 64;
  const index = strikes.findLastIndex(([at]) => at <= t);
  const [at, delay] = strikes[index] || [-10, 1];
  const age = t - at;
  const flash = flashes ? Math.min(1, age * 18) * Math.exp(-age * 4.4) : 0;
  const sag = (a, w) =>
    Math.abs(a) < w ? Math.cos(((a / w) * Math.PI) / 2) ** 2 : 0;
  const power = flashes
    ? 1 -
      0.69 * sag(age - 0.39, 0.18) -
      0.47 * sag(age - 0.98, 0.25) -
      0.43 * sag(age - 4.5, 0.38)
    : 1;
  return {
    flash,
    power,
    index,
    thunder: Math.floor(time / 64) * 64 + at + delay,
  };
}
export function stepSound(m, x, y, angle, level, hidden) {
  const dx = m.x - x,
    dz = m.y - y,
    d = Math.hypot(dx, dz);
  const height = (x, y, l) =>
    x >= 7 && x < 10 && y >= 6 && y < 7
      ? (x - 7) / 3
      : l + elevation(x, y, l) / 1.16;
  const gap = Math.abs(height(x, y, level) - height(m.x, m.y, m.level));
  const gain =
    Math.max(0, 1 - d / 9) ** 2 *
    Math.max(0.06, 1 - 0.82 * gap) *
    (hidden ? 0.53 : 1);
  return {
    gain,
    pan: (dz * Math.cos(angle) - dx * Math.sin(angle)) / Math.max(0.5, d),
  };
}
// Cached, original mono samples. Separate noise seed keeps loot placement unchanged.
function sample(ac, name) {
  const rate = 24000,
    duration = { rain: 4, thunder: 3.7, creak: 0.56, step: 0.32 }[name];
  const buffer = ac.createBuffer(1, Math.round(duration * rate), rate);
  const data = buffer.getChannelData(0);
  let seed = 8125,
    slow = 0,
    mid = 0,
    phase = 0;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const n = seed / 2147483648 - 1,
      t = i / rate;
    slow += (n - slow) * 0.022;
    mid += (n - mid) * 0.26;
    let v;
    if (name === "rain")
      v =
        (mid + 0.28 * n) *
        (0.46 +
          0.09 * Math.sin(Math.PI * t) +
          0.06 * Math.sin(1.5 * Math.PI * t));
    if (name === "thunder") {
      const roll =
        Math.exp(-1.06 * t) +
        0.46 * Math.exp(-((t - 1.08) ** 2) / 0.08) +
        0.24 * Math.exp(-((t - 2.14) ** 2) / 0.19);
      v =
        (slow * 2.7 +
          0.3 * mid * Math.exp(-6 * t) +
          0.09 * Math.sin(2 * Math.PI * 43 * t + slow)) *
        roll;
    }
    if (name === "step")
      v =
        (0.65 * Math.sin(2 * Math.PI * (112 * t - 104 * t * t)) + mid * 0.64) *
          Math.exp(-18 * t) +
        mid * 0.29 * Math.exp(-((t - 0.108) ** 2) / 0.001);
    if (name === "creak") {
      phase +=
        (2 * Math.PI * (234 + 198 * t + 26 * Math.sin(t * 23) + mid * 9)) /
        rate;
      v =
        (0.33 * Math.sin(phase) + 0.17 * Math.sin(phase * 2.03) + 0.18 * mid) *
        Math.sin((Math.PI * t) / duration) ** 2 *
        (0.68 + 0.29 * Math.sin(t * 91));
    }
    data[i] = Math.tanh(v) * Math.min(1, t * 320, (duration - t) * 55);
  }
  return buffer;
}
export function ambience(ac) {
  const bus = ac.createGain(),
    cache = new Map();
  bus.gain.value = 0;
  bus.connect(ac.destination);
  function play(name, volume, pan = 0, rate = 1) {
    if (volume <= 0) return;
    if (!cache.has(name)) cache.set(name, sample(ac, name));
    const src = ac.createBufferSource(),
      gain = ac.createGain();
    src.buffer = cache.get(name);
    src.loop = name === "rain";
    if (src.playbackRate) src.playbackRate.value = rate;
    gain.gain.value = volume;
    src.connect(gain);
    if (ac.createStereoPanner && pan) {
      const stereo = ac.createStereoPanner();
      stereo.pan.value = Math.max(-1, Math.min(1, pan));
      gain.connect(stereo);
      stereo.connect(bus);
    } else gain.connect(bus);
    src.start();
  }
  play("rain", 0.066);
  let distance = 0,
    next = 1.35,
    board = 0;
  return {
    volume(value) {
      bus.gain.value = value / 100;
    },
    reset() {
      distance = board = 0;
      next = 1.35;
    },
    advance(time, dt, walk, low, running) {
      const { thunder, index } = weather(time);
      if (time >= thunder && time - dt < thunder)
        play("thunder", 0.34, index % 2 ? 0.31 : -0.31, 0.86 + index * 0.047);
      distance += walk;
      if (distance >= next) {
        distance -= next;
        board++;
        next = [1.6, 3.8, 2.1, 4.2, 2.65][board % 5];
        play(
          "creak",
          low ? 0.045 : running ? 0.155 : 0.105,
          board % 2 ? -0.18 : 0.18,
          0.69 + ((board * 7) % 11) * 0.047,
        );
      }
    },
    foot(m, x, y, a, level, hidden) {
      const { gain, pan } = stepSound(m, x, y, a, level, hidden);
      play(
        "step",
        gain * (m.stride > 2 ? 0.53 : 0.4),
        pan,
        (m.phase > 0.5 ? 0.79 : 0.87) + (m.stride > 2 ? 0.16 : 0),
      );
    },
  };
}
