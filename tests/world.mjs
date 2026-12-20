import { decide, spawnHunter } from "../src/game/hunter.js";
import { createWorld } from "../src/render/world.js";
import { startGame } from "../src/game/runtime.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Vector3 } from "three";
let seed = 741;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem() {
      return null;
    },
    setItem() {},
  },
});
const gradient = () => ({ addColorStop() {} });
const ctx = new Proxy(
  {
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (t, k) => t[k] ?? (() => {}) },
);
const canvas = () => ({
  style: {},
  clientWidth: 1280,
  clientHeight: 720,
  getContext: () => ctx,
});
const nodes = {
  world: canvas(),
  c: canvas(),
  cover: {
    style: {},
    appendChild() {},
    querySelector: () => nodes.start,
    querySelectorAll: () => [],
  },
  hud: {},
  msg: {},
  start: { selectedIndex: 1 },
};
let tick, mouse;
globalThis.document = {
  createElement: canvas,
  getElementById: (id) =>
    id === "back" ? null : (nodes[id] ?? (nodes[id] = {})),
  documentElement: {},
  addEventListener: (k, fn) => {
    if (k === "mousemove") mouse = fn;
  },
};
globalThis.Image = class {
  naturalWidth = 560;
};
globalThis.window = globalThis;
globalThis.requestAnimationFrame = (f) => (tick = f);
globalThis.AudioContext = class {
  resume() {}
  createGain() {
    return { gain: { exponentialRampToValueAtTime() {} }, connect() {} };
  }
  createOscillator() {
    return {
      frequency: { exponentialRampToValueAtTime() {} },
      connect(n) {
        return n;
      },
      start() {},
      stop() {},
    };
  }
  createBuffer(c, n) {
    return { getChannelData: () => new Float32Array(n) };
  }
  createBufferSource() {
    return { connect() {}, start() {} };
  }
};
const world = createWorld(nodes.world, {
  setSize() {},
  shadowMap: {},
  render() {},
});
const game = startGame(world, {
  face: "",
  cry:
    "data:audio/pcm;base64," +
    readFileSync("src/game/cry.pcm").toString("base64"),
});
const { state, inspect, update, view } = game;
nodes.go.onclick();
nodes.start.onclick();
assert.equal(state().mode, "intro");
for (let i = 0; i < 145; i++) tick(500 + i * 60);
assert.equal(state().mode, "play");
const key = (code) => game.keyboard({ code });
function move(code, t) {
  key(code);
  for (let n = 0; n < t; n++) update(0.025);
  window.onkeyup({ code });
}
assert.equal(state().X, 2.5);
assert.equal(state().Y, 10.5);
move("KeyW", 10);
assert(state().Y < 10.2);
function sight(o, from, to) {
  const d = to.clone().sub(from);
  return world.pick({
    ...state(),
    level: from.y >= 1.16 ? 1 : 0,
    items: state().levels[from.y >= 1.16 ? 1 : 0].list,
    X: from.x,
    Y: from.z,
    A: Math.atan2(d.z, d.x),
    pitch: 465 * Math.atan2(d.y, Math.hypot(d.x, d.z)),
  });
}
function check(o, from, to) {
  let hit = sight(o, from, to);
  assert(
    hit === o,
    JSON.stringify({
      name: o.name || o.k,
      x: o.x,
      z: o.y,
      hit: hit?.k,
      from,
      to,
    }),
  );
}
const tested = new Set();
for (let n = 0; n < 16; n++) {
  game.reset();
  const s = state();
  for (let l = 0; l <= 1; l++)
    for (let o of s.levels[l].list) {
      const y = l * 1.16;
      const from = new Vector3(o.x + o.fx, y + 0.56, o.y + o.fy);
      const dest = (d, h, side = 0) =>
        new Vector3(
          o.x + d * o.fx + side * o.fy,
          y + h,
          o.y + d * o.fy - side * o.fx,
        );
      if (o.k === "box") {
        check(o, from, dest(0.344, 0.476, 0.218));
        assert.notEqual(sight(o, from, dest(0.29, 0.48)), o);
      } else if (o.k === "desk") {
        if (!o.open) {
          check(o, from, dest(0.35, 0.157));
          o.slide = 1;
          o.open = true;
        }
        if (o.color) {
          tested.add(o.x + "-" + o.y);
          check(
            o,
            from,
            dest(
              o.slide ? 0.445 : 0,
              o.slide ? 0.195 : o.name === "Ванна" ? 0.242 : 0.289,
            ),
          );
        }
      } else if (o.k === "exit")
        check(o, new Vector3(8.5, 0.56, 2), new Vector3(8.5, 0.5, 1.04));
      else if (o.k === "note")
        check(
          o,
          new Vector3(13.5, y + 0.56, 2.5),
          new Vector3(13.5, y + 0.376, 3.5),
        );
    }
}
assert.equal(tested.size, 7);
console.log("3D ray targets PASS", tested);
assert.equal(tested.size, 7);
const wait = (t) => {
  for (let i = 0; i < t; i++) {
    // Isolate progression from chase; test capture separately below.
    Object.assign(state().m, { x: 15.5, y: 11.5 });
    update(1 / 41);
  }
};
function face(a, p = 0) {
  const s = state();
  mouse({
    target: nodes.c,
    movementX: (a - s.A) / 0.003,
    movementY: (s.pitch - p) / 0.65,
  });
}
function walkTo(x, z) {
  const s = state(),
    walk = (q) => Math.round(q - 0.5);
  let q = [[walk(s.X), walk(s.Y), []]],
    done = new Set(),
    path;
  for (const [a, b, steps] of q) {
    let id = a + 32 * b;
    if (done.has(id)) continue;
    done.add(id);
    if (a === walk(x) && b === walk(z)) {
      path = steps;
      break;
    }
    for (const [i, j] of [
      [a + 1, b],
      [a, b + 1],
      [a - 1, b],
      [a, b - 1],
    ]) {
      if (s.M[j]?.[i] !== "." || (j === 6 && i >= 7 && i <= 9)) continue;
      if (
        s.items.some(
          (o) =>
            ["desk", "box"].includes(o.k) &&
            Math.floor(o.x) === i &&
            Math.floor(o.y) === j,
        )
      )
        continue;
      if (
        s.doors.some(
          (o) => o.x === i && o.y === j && o.locked && !inspect().hand,
        )
      )
        continue;
      q.push([i, j, [...steps, [i, j]]]);
    }
  }
  assert(path, "Route to " + x + "," + z);
  for (const [i, j] of path) {
    const a = state();
    face(Math.atan2(j + 0.5 - a.Y, i + 0.5 - a.X));
    const door = a.doors.find((o) => o.x === i && o.y === j);
    if (door?.shut) {
      key("KeyF");
      wait(24);
    }
    for (let n = 0; n < 40; n++) {
      const pos = state(),
        dx = i + 0.5 - pos.X,
        dz = j + 0.5 - pos.Y;
      if (Math.hypot(dx, dz) < 0.035) break;
      const dir = Math.atan2(dz, dx);
      face(dir);
      key("KeyW");
      wait(1);
      window.onkeyup({ code: "KeyW" });
      if (Math.hypot(state().X - pos.X, state().Y - pos.Y) < 0.02) {
        const hinge = a.doors.find(
          (o) => !o.shut && Math.hypot(o.cx - pos.X, o.cy - pos.Y) < 1,
        );
        assert(hinge, "unexpected obstruction");
        face(Math.atan2(pos.Y - hinge.cy, pos.X - hinge.cx));
        key("KeyW");
        wait(5);
        window.onkeyup({ code: "KeyW" });
      }
    }
    assert(
      Math.hypot(state().X - i - 0.5, state().Y - j - 0.5) < 0.1,
      "Blocked at " + i + "," + j + " from " + a.X + "," + a.Y,
    );
  }
}
function aim(o, d, h, x = 0) {
  const s = state(),
    dx = o.x + (o.fx || 0) * d + x - s.X,
    dz = o.y + (o.fy || 0) * d - s.Y;
  face(Math.atan2(dz, dx), 465 * Math.atan2(h - 0.56, Math.hypot(dx, dz)));
  assert(world.pick(state()) === o, "Miss " + o.k + " " + o.x + " " + o.y);
  key("KeyE");
  wait(26);
}
function take(color) {
  const o = state().items.find((o) => o.color === color);
  walkTo(o.x + o.fx, o.y + o.fy);
  if (!o.open) aim(o, 0.35, 0.157);
  aim(
    o,
    o.slide ? 0.445 : 0,
    o.slide ? 0.195 : o.name === "Ванна" ? 0.242 : 0.289,
  );
  assert.equal(inspect().hand, color);
}
function exit() {
  walkTo(8.5, 1.5);
  aim(
    state().items.find((o) => o.k === "exit"),
    0,
    0.5,
  );
}
function changeFloor() {
  let l = state().level;
  walkTo(l ? 10.5 : 6.5, 6.5);
  face(l ? Math.PI : 0);
  key("KeyW");
  wait(80);
  window.onkeyup({ code: "KeyW" });
  assert.equal(state().level, 1 - l);
}
function toStairs() {
  walkTo(6.5, 6.5);
  face(0);
}
game.reset();
toStairs();
move("KeyW", 38);
assert(state().X > 8 && state().X < 9);
view();
assert(world.camera.position.y > 1);
move("KeyW", 38);
assert.equal(state().level, 1);
move("KeyS", 76);
assert.equal(state().level, 0);
mouse({ target: nodes.c, movementX: 80, movementY: 5 });
assert(state().A > 0);
console.log("Stairs, mouse and scene initialization PASS");
for (const difficulty of [1, 0, 2]) {
  if (difficulty !== 1) {
    nodes.start.selectedIndex = difficulty;
    nodes.start.onclick();
    key("KeyE");
  }
  game.reset();
  assert.equal(state().story.total, [2, 3, 5][difficulty]);
  if (difficulty === 2) {
    assert(state().gear.on);
    walkTo(2.5, 2.5);
    aim(
      state().items.find((o) => o.k === "note"),
      0,
      0.376,
    );
    assert.equal(state().story.page, 1);
    key("KeyQ");
  }
  take("#ffd238");
  walkTo(13.5, 7.5);
  face(Math.PI / 2);
  key("KeyF");
  wait(26);
  assert(!inspect().hand);
  take("#ff4337");
  exit();
  if (difficulty > 0) {
    take("#54dd86");
    exit();
  }
  if (difficulty === 2)
    for (const color of ["#bd79ff", "#ff9032"]) {
      changeFloor();
      take(color);
      changeFloor();
      exit();
    }
  changeFloor();
  take("#36baff");
  walkTo(13.5, 2.5);
  aim(
    state().items.find((o) => o.k === "note"),
    0,
    0.376,
  );
  assert.equal(state().mode, "note");
  key("KeyQ");
  changeFloor();
  exit();
  exit();
  assert.equal(state().mode, "pad");
  for (const d of inspect().code) game.keyboard({ key: d, code: "Digit" + d });
  key("Enter");
  if (difficulty === 2) {
    assert(!state().unlocked);
    exit();
    for (const d of inspect().code)
      game.keyboard({ key: d, code: "Digit" + d });
    key("Enter");
    assert.equal(state().story.done, 1);
    exit();
    for (const d of state().story.codes[1])
      game.keyboard({ key: d, code: "Digit" + d });
    key("Enter");
  }
  assert(state().unlocked);
  exit();
  view();
  wait(22);
  assert.equal(state().mode, "win");
  console.log("Full keyboard escape PASS", difficulty);
}
nodes.start.selectedIndex = 1;
nodes.start.onclick();
if (game.state().mode === "intro") game.keyboard({ code: "KeyE" });
for (let n = 1; n <= 5; n++) {
  assert.equal(inspect().night, n);
  const s = state();
  Object.assign(s.m, { x: s.X - 0.4, y: s.Y, a: 0 });
  for (let i = 0; i < 84 && state().mode === "play"; i++) update(0.05);
  assert.equal(state().mode, "caught");
  for (let i = 0; i < 23; i++) tick((n * 100 + i) * 60);
  assert.equal(state().mode, n === 5 ? "lost" : "retry");
  if (n < 5) {
    for (let i = 23; i < 55; i++) tick((n * 100 + i) * 60);
    game.keyboard({ code: "KeyE", repeat: true });
    assert.equal(state().story.taps, 0);
    for (let i = 0; i < 19; i++) key("KeyE");
    assert.equal(state().mode, "retry");
    nodes.struggle.onclick();
    for (let i = 55; i < 82; i++) tick((n * 100 + i) * 60);
    assert.equal(state().mode, "play");
  }
  if (game.state().mode === "intro") game.keyboard({ code: "KeyE" });
}
console.log("Five nights and defeat PASS");
nodes.start.onclick();
if (game.state().mode === "intro") game.keyboard({ code: "KeyE" });
walkTo(3.5, 7.5);
const locker = state().items.find(
  (o) => o.k === "box" && o.x === 4.5 && o.y === 7.5,
);
const hide = () => {
  const dx = locker.x - 0.344 - state().X,
    dz = locker.y + 0.218 - state().Y;
  face(Math.atan2(dz, dx), 465 * Math.atan2(0.476 - 0.56, Math.hypot(dx, dz)));
  assert(world.pick(state()) === locker);
  key("KeyE");
  assert(state().hidden === locker);
};
hide();
for (let i = 0; i < 27; i++) {
  update(0.05);
  if (i % 6 === 0) view();
}
assert(!inspect().seen);
key("KeyE");
wait(38);
assert.equal(state().hidden, null);
Object.assign(state().m, { x: state().X - 1, y: state().Y, a: 0 });
hide();
assert(inspect().seen);
for (let i = 0; i < 25 && state().mode === "play"; i++) update(0.05);
assert.equal(state().mode, "caught");
for (let i = 0; i < 78; i++) tick(40000 + i * 60);
assert.equal(state().mode, "retry");
console.log("Locker escape, witnessed entry and scare PASS");
for (let i = 78; i < 109; i++) tick(40000 + i * 60);
for (let i = 0; i < 20; i++) nodes.struggle.onclick();
for (let i = 109; i < 136; i++) tick(40000 + i * 60);
if (game.state().mode === "intro") game.keyboard({ code: "KeyE" });
assert.equal(state().X, 2.5);
assert(Math.abs(state().Y - 5.483) < 0.001);
toStairs();
move("KeyW", 76);
assert.equal(state().level, 1);
move("KeyS", 76);
assert.equal(state().level, 0);
key("ControlLeft");
view();
assert.equal(world.camera.position.y, 0.305);
key("ControlLeft");
delete nodes.back;
key("Escape");
assert.equal(state().mode, "pause");
nodes.start.onclick();
if (game.state().mode === "intro") game.keyboard({ code: "KeyE" });
assert.equal(state().mode, "play");
console.log("Crouch and pause PASS");

// Validate both rendering passes with real Three transforms.
const passes = [];
const renderer = {
  autoClear: true,
  shadowMap: {},
  setSize() {},
  clearDepth() {
    passes.push("depth");
  },
  render(scene, camera) {
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const meshes = [];
    scene.traverseVisible((o) => {
      if (o.isMesh) {
        assert(o.matrixWorld.elements.every(Number.isFinite));
        meshes.push(o);
      }
    });
    passes.push(meshes);
  },
};
const stage = createWorld(nodes.world, renderer);
const sample = {
  ...state(),
  mode: "play",
  hidden: null,
  motion: null,
  hand: null,
  time: 1,
};
stage.draw(sample);
assert.equal(passes[1], "depth");
assert.equal(renderer.autoClear, true);
const empty = passes[2].length;
stage.draw({ ...sample, hand: "#36baff", time: 1.2 });
assert.equal(passes[5].length, empty + 4);
stage.attack(0.2, 0, 0, 0);
const pose = passes.at(-1).map((m) => m.matrixWorld.clone());
stage.attack(0.9, 1, 1, 1);
assert(
  passes.at(-1).filter((m, i) => !pose[i].equals(m.matrixWorld)).length > 15,
);
console.log("Animated hand, key, attack and renderer state PASS");

// Long unattended patrol while hidden without a witness.
game.reset();
walkTo(3.5, 7.5);
const safe = state().items.find(
  (o) => o.k === "box" && o.x === 4.5 && o.y === 7.5,
);
face(
  Math.atan2(safe.y + 0.218 - state().Y, safe.x - 0.344 - state().X),
  465 *
    Math.atan2(
      -0.084,
      Math.hypot(safe.x - 0.344 - state().X, safe.y + 0.218 - state().Y),
    ),
);
key("KeyE");
assert.equal(state().hidden, safe);
Object.assign(state().m, { x: 15.5, y: 1.5 });
const visited = new Set();
for (let i = 0; i < 5000; i++) {
  update(0.05);
  const { m } = state();
  if (m.scan > 0)
    visited.add([m.level, Math.floor(m.x), Math.floor(m.y)].join("/"));

  assert.equal(state().mode, "play");
}
console.log("Patrol, locked study and unwitnessed hiding PASS");
assert.equal(visited.size, 20);
for (const point of ["0/19/7", "0/3/15", "1/9/15"]) assert(visited.has(point));
for (const down of [false, true]) {
  nodes.start.onclick();
  if (game.state().mode === "intro") game.keyboard({ code: "KeyE" });
  assert.equal(state().mode, "play");
  toStairs();
  if (down) move("KeyW", 76);
  for (let i = 0; i < 140 && state().time < 3.41; i++) update(0.025);
  const dir = down ? "KeyS" : "KeyW";
  move(dir, 23);
  const { m } = state();
  Object.assign(m, {
    x: down ? 10.72 : 6.25,
    y: 6.5,
    a: down ? Math.PI : 0,
    level: Number(down),
  });
  update(0.05);
  assert.equal(m.behavior, "chase");
  key("ShiftLeft");
  move(dir, 31);
  window.onkeyup({ code: "ShiftLeft" });
  assert.equal(state().level, Number(!down));
  assert(m.x > 7 && m.x < 10);
  assert.equal(state().mode, "play");
  assert(state().time > 4);
  for (let i = 0; i < 50 && state().mode === "play"; i++) update(0.025);
  assert.equal(m.level, Number(!down));
  assert.equal(state().mode, "caught");
}
console.log("Stair pursuit in both directions PASS");
const hunter = spawnHunter();
const think = (visible = null, noise = null) =>
  decide(
    hunter,
    0.05,
    visible,
    noise,
    true,
    (x, y) => x > 1 && x < 16 && y > 1 && y < 12,
  );
const sighting = { x: 3.5, y: 2.5, level: 0 };
assert.equal(think(sighting), sighting);
assert.equal(think(), sighting);
assert.equal(hunter.tracking, false);
assert.equal(hunter.behavior, "search");
assert.equal(hunter.checks.length, 3);
for (let i = 0; i < 4; i++) {
  Object.assign(hunter, hunter.goal);
  assert.equal(think(), null);
  assert(hunter.scan > 0);
  for (let j = 0; j < 36; j++) think();
}
assert.equal(hunter.behavior, "patrol");
const footsteps = { x: 6.5, y: 6.5, level: 1 };
assert.equal(think(null, footsteps), footsteps);
assert.equal(hunter.tracking, false);
assert.equal(think(sighting, footsteps), sighting);
console.log("Search, fallback patrol and sight over sound PASS");

nodes.start.onclick();
if (game.state().mode === "intro") game.keyboard({ code: "KeyE" });
function collect(type, x, z) {
  const o = state().items.find((item) => item.type === type);
  walkTo(x, z);
  aim(o, 0, o.height);
  assert(o.taken, type);
  assert(!world.pick(state()) || world.pick(state()) !== o);
}
function studyDoor() {
  walkTo(13.5, 7.5);
  face(Math.PI / 2);
  const door = state().doors.find((o) => o.x === 13 && o.y === 8);
  assert(door.locked);
  return door;
}
collect("torch", 6.5, 6.5);
key("KeyT");
wait(25);
const belt = state().gear;
assert(belt.on && belt.left < 90);
view();
const beam = world.camera.children.find((o) => o.isSpotLight);
assert.equal(beam.intensity, 10);
key("KeyT");
const remaining = belt.left;
wait(20);
assert.equal(belt.left, remaining);
collect("battery", 2.5, 10.5);
assert.equal(belt.battery, 1);
belt.left = 0.04;
key("KeyT");
wait(4);
assert.equal(belt.battery, 0);
assert(belt.on && belt.left > 89);
belt.left = 0.04;
wait(4);
assert(!belt.on);
view();
assert.equal(beam.intensity, 3.8);
collect("hammer", 14.5, 6.5);
const door = studyDoor();
key("KeyG");
wait(10);
view();
assert.equal(state().motion.kind, "hammer");
wait(5);
assert.equal(state().m.behavior, "listen");
wait(28);
assert(!door.locked && !door.shut);
assert.equal(inspect().locks, 0);
game.reset();
assert(!state().gear.torch && !state().gear.hammer);
changeFloor();
collect("battery", 14.5, 6.5);
collect("pick", 3.5, 10.5);
assert(state().gear.pick);
changeFloor();
const lock = studyDoor();
key("KeyF");
wait(24);
view();
assert(lock.locked && state().motion.kind === "pick");
wait(65);
assert(!lock.locked && !lock.shut && !state().gear.pick);
assert.equal(inspect().locks, 0);
console.log("Gear pickup, power, hammer noise and quiet entry PASS");

import { weather, stepSound, ambience } from "../src/game/atmosphere.js";
assert(weather(4.87).flash > 0.6);
assert(weather(5.19).power < 0.4);
assert.equal(weather(5.19, false).power, 1);
assert.equal(weather(4.87, false).flash, 0);
const right = { x: 0, y: 2, level: 0, stride: 1, phase: 0.25 };
const cue = stepSound(right, 0, 0, 0, 0, false);
assert(cue.pan > 0.9);
assert(stepSound(right, 0, 0, Math.PI, 0, false).pan < -0.9);
assert(stepSound(right, 0, 0, 0, 1, false).gain < cue.gain * 0.25);
assert(stepSound(right, 0, 0, 0, 0, true).gain < cue.gain);
assert.equal(stepSound(right, 0, 12, 0, 0, false).gain, 0);
const clips = [],
  gains = [];
const mix = ambience({
  createGain() {
    const gain = {};
    gains.push(gain);
    return { gain, connect() {} };
  },
  createBuffer(_, n, rate) {
    const data = new Float32Array(n);
    return { data, seconds: n / rate, getChannelData: () => data };
  },
  createStereoPanner() {
    return { pan: {}, connect() {} };
  },
  createBufferSource() {
    return {
      connect() {},
      start() {
        clips.push(this);
      },
    };
  },
});
mix.volume(75);
assert.equal(gains[0].value, 0.75);
assert(clips[0].loop);
for (let i = 1; i <= 1280; i++) mix.advance(i / 20, 0.05, 0, false, false);
assert.equal(clips.length, 6);
mix.advance(65, 0.05, 1.5, false, false);
mix.foot(right, 0, 0, 0, 0, false);
assert.deepEqual(
  clips.slice(-2).map((o) => o.buffer.seconds),
  [0.56, 0.32],
);
for (const { buffer } of clips) {
  assert(buffer.data.every((n) => Number.isFinite(n) && Math.abs(n) <= 1));
  assert(buffer.data.some((n) => Math.abs(n) > 0.03));
}
mix.volume(0);
assert.equal(gains[0].value, 0);
stage.draw({ ...sample, time: 4.87, pref: { ...sample.pref, flashes: true } });
const lightning = stage.scene.children.find(
  (o) => o.isPointLight && o.distance === 4,
);
assert(lightning.intensity > 2);
stage.draw({ ...sample, time: 4.87, pref: { ...sample.pref, flashes: false } });
assert.equal(lightning.intensity, 0);
console.log(
  "Rain, thunder timing, window light, flicker, reduced flashes, floorboards, stereo steps and mute PASS",
);

// Each alternate exit is reached on foot, with normal pickup and center ray.
for (const id of ["garage", "cellar", "attic"]) {
  nodes.start.onclick();
  if (game.state().mode === "intro") game.keyboard({ code: "KeyE" });
  if (id === "garage") collect("hammer", 14.5, 6.5);
  if (id === "cellar") collect("torch", 6.5, 6.5);
  if (id === "attic") {
    changeFloor();
    take("#36baff");
  }
  const r = state().items.find((o) => o.id === id);
  walkTo(r.x - (r.east ? 0.5 : 0), r.y - (r.east ? 0 : 0.5));
  face(r.east ? 0 : Math.PI / 2);
  key("KeyW");
  wait(87);
  window.onkeyup({ code: "KeyW" });
  view();
  assert(
    Math.abs(world.camera.position.y - (0.56 + r.rise + r.level * 1.16)) < 0.01,
  );
  function use(u, d, h, expected) {
    const dx = r.x + (r.east ? d : u) - state().X,
      dz = r.y + (r.east ? -u : d) - state().Y;
    face(Math.atan2(dz, dx), 465 * Math.atan2(h - 0.56, Math.hypot(dx, dz)));
    assert(
      world.pick(state()) === expected,
      "Target " + id + " " + u + " from " + state().X + "," + state().Y,
    );
    key("KeyE");
  }
  const gate = () => use(-0.55, 4.87, 0.425, r);
  gate();
  assert(!state().motion);
  const order = id === "garage" ? [0, 1] : id === "cellar" ? [0, 2] : r.order;
  for (const i of order) use(0.79 - (i - 1) * 0.36, 4.81, 0.434, r.buttons[i]);
  assert(r.solved);
  if (id === "attic") {
    key("Space");
    gate();
    assert(!state().motion);
    const dropped = state().items.find((item) => item.k === "key");
    assert(dropped.fall);
    wait(42);
    assert(!dropped.fall);
    aim(dropped, 0, 0.024);
    assert.equal(state().hand, "#36baff");
  } else {
    const tool = id === "garage" ? "hammer" : "torch";
    state().gear[tool] = false;
    gate();
    assert(!state().motion);
    state().gear[tool] = true;
  }
  gate();
  assert.equal(state().motion?.kind, "escape");
  wait(58);
  assert.equal(state().mode, "win");
  console.log("Alternate escape PASS", id);
}

// Simulate closing the document and starting another game instance with only
// the same browser storage. Exercise actual menu and confirmation handlers.
const disk = new Map();
localStorage.getItem = (k) => disk.get(k) ?? null;
localStorage.setItem = (k, v) => disk.set(k, v);
localStorage.removeItem = (k) => disk.delete(k);
const events = {};
window.addEventListener = (name, fn) => (events[name] = fn);
document.getElementById = (id) =>
  id === "back" && !nodes.cover.innerHTML.includes('id="back"')
    ? null
    : (nodes[id] ?? (nodes[id] = {}));
const buttons = {};
nodes.cover.appendChild = (b) => {
  buttons[b.textContent] = b;
};
const actions = {};
nodes.cover.querySelectorAll = (selector) => {
  if (selector !== "[data-slot]") return [];
  return Array.from(
    nodes.cover.innerHTML.matchAll(/data-slot="(.*?)" data-action="(.*?)"/g),
    ([, slot, action]) =>
      (actions[action + slot] = { dataset: { action, slot } }),
  );
};
const reboot = () =>
  startGame(world, { face: "", cry: "data:audio/pcm;base64,AAAA" });
const first = reboot();
nodes.go.onclick();
nodes.start.onclick();
first.keyboard({ code: "KeyE" });
const original = first.state();
assert.deepEqual([original.X, original.Y], [2.5, 10.5]);
original.gear.torch = true;
original.gear.left = 47;
original.doors[0].f = 1;
original.doors[0].shut = false;
original.levels[1].list.find((o) => o.id === "attic").count = 2;
first.keyboard({ code: "KeyW" });
for (let i = 0; i < 36; i++) first.update(0.025);
window.onkeyup({ code: "KeyW" });
events.pagehide();
const saveKey = "nine.run.v1.auto";
assert(disk.has(saveKey));
const second = reboot();
assert(nodes.cover.innerHTML.includes('id="continue"'));
nodes.continue.onclick();
const reopened = second.state();
assert.equal(reopened.mode, "play");
assert.equal(reopened.X, first.state().X);
assert.equal(second.inspect().code, first.inspect().code);
assert.equal(reopened.gear.left, 47);
assert.equal(reopened.doors[0].f, 1);
const puzzle = reopened.levels[1].list.find((o) => o.id === "attic");
assert.equal(puzzle.count, 2);
assert.equal(puzzle.buttons[0].route, puzzle);
second.view();
second.keyboard({ code: "Escape" });
buttons["Збереження"].onclick();
actions.write1.onclick();
const manual = "nine.run.v1.1";
assert(disk.has(manual));
const saved = disk.get(manual);
second.state().gear.left = 28;
actions.write1.onclick();
assert.equal(saved, disk.get(manual));
nodes.yes.onclick();
assert.equal(JSON.parse(disk.get(manual)).run.gear.left, 28);
second.state().gear.left = 10;
actions.load1.onclick();
nodes.yes.onclick();
assert.equal(second.state().gear.left, 28);
second.keyboard({ code: "Escape" });
buttons["Збереження"].onclick();
actions.delete1.onclick();
assert(disk.has(manual));
nodes.yes.onclick();
assert(!disk.has(manual));
assert(disk.has(saveKey));
disk.set(saveKey, "{bad");
reboot();
assert(!nodes.cover.innerHTML.includes('id="continue"'));
nodes.saves.onclick();
assert(nodes.cover.innerHTML.includes("Пошкоджено"));
console.log(
  "Page close, fresh boot, stairs, gear, door, puzzle links, save, overwrite, load, delete and invalid data PASS",
);
disk.clear();
const third = reboot();
nodes.go.onclick();
nodes.start.onclick();
third.keyboard({ code: "KeyE" });
const live = third.state();
const lockerIndex = live.items.findIndex((o) => o.k === "box");
const openedDesk = live.items.findIndex((o) => o.k === "desk" && o.color);
const savedCode = third.inspect().code;
const color = live.items[openedDesk].color;
// Simulate an in-flight pickup and a locker entry with real object identities.
import { encode, decode } from "../src/game/saves.js";
const baseSave = decode(disk.get(saveKey), live.doors).run;
baseSave.hidden = baseSave.levels[0].list[lockerIndex];
baseSave.entry = { t: 1.23, a: 0, p: 0, out: 0 };
disk.set(saveKey, encode(baseSave, live.doors));
const fourth = reboot();
nodes.continue.onclick();
assert.equal(fourth.state().hidden, fourth.state().items[lockerIndex]);
fourth.view();
fourth.keyboard({ code: "KeyE" });
for (let i = 0; i < 20; i++) fourth.update(0.05);
assert.equal(fourth.state().hidden, null);
baseSave.hidden = null;
baseSave.entry = null;
baseSave.motion = {
  kind: "grab",
  obj: baseSave.levels[0].list[openedDesk],
  t: 0.25,
  duration: 0.52,
};
disk.set(saveKey, encode(baseSave, live.doors));
const fifth = reboot();
nodes.continue.onclick();
for (let i = 0; i < 12; i++) fifth.update(0.05);
assert.equal(fifth.state().hand, color);
assert.equal(fifth.state().items[openedDesk].color, null);
assert.equal(fifth.inspect().code, savedCode);
events.pagehide();
const sixth = reboot();
nodes.continue.onclick();
assert.equal(sixth.inspect().keys, 1);
assert.equal(sixth.state().hand, color);
assert.equal(sixth.state().items[openedDesk].color, null);
console.log(
  "Restored locker, exit and interrupted pickup without duplicate keys PASS",
);
const priorTime = JSON.parse(disk.get(saveKey)).run.time;
for (let n = 0; n < 66; n++) tick(100000 + n * 60);
assert(JSON.parse(disk.get(saveKey)).run.time >= priorTime + 2.99);
const originalWrite = localStorage.setItem;
localStorage.setItem = () => {
  throw new Error("quota");
};
sixth.keyboard({ code: "Escape" });
buttons["Збереження"].onclick();
actions.write2.onclick();
assert(nodes.cover.innerHTML.includes("Сховище недоступне"));
assert(!disk.has("nine.run.v1.2"));
localStorage.setItem = originalWrite;
console.log("Periodic autosave and storage failure feedback PASS");
const previous = JSON.parse(disk.get(saveKey));
delete previous.run.story;
previous.run.screen = "retry";
disk.set(saveKey, JSON.stringify(previous));
const legacy = reboot();
nodes.continue.onclick();
assert.equal(legacy.state().story.total, 2);
assert.equal(legacy.state().story.codes[0], savedCode);
for (let i = 0; i < 32; i++) tick(122000 + i * 60);
for (let i = 0; i < 7; i++) nodes.struggle.onclick();
events.pagehide();
const prisoner = reboot();
nodes.continue.onclick();
assert.equal(prisoner.state().story.taps, 7);
assert.equal(prisoner.state().mode, "retry");
for (let i = 0; i < 32; i++) tick(133000 + i * 60);
for (let i = 7; i < 10 * (prisoner.state().diff + 1); i++)
  nodes.struggle.onclick();
for (let i = 0; i < 26; i++) tick(138000 + i * 60);
assert.equal(prisoner.state().mode, "play");
assert.equal(prisoner.inspect().night, 2);
assert.equal(prisoner.state().level, 0);
assert(Math.abs(prisoner.state().Y - 5.483) < 0.001);
assert.equal(prisoner.state().hand, color);
console.log("Legacy locks and restored escape progress PASS");
