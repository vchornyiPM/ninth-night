// Touch layer: runs the real game with touch controls on and a scripted #touch overlay.
import { axes, attachTouch } from "../src/game/touch.js";
import { createWorld } from "../src/render/world.js";
import { startGame } from "../src/game/runtime.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

let seed = 913;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

// Joystick maths: dead zone, full deflection, screen Y up = forward.
assert.deepEqual(axes(3, 3, 60), [0, 0]);
const [fx, fy] = axes(0, -60, 60);
assert(Math.abs(fx) < 1e-9 && Math.abs(fy - 1) < 1e-9);
assert(Math.hypot(...axes(200, 200, 60)) <= 1 + 1e-9);

const listeners = {};
function on(map, type, fn) {
  (map[type] ??= []).push(fn);
}
function element(props = {}) {
  const attrs = {};
  return {
    style: {},
    dataset: {},
    hidden: false,
    disabled: false,
    textContent: "",
    setAttribute: (k, v) => (attrs[k] = String(v)),
    getAttribute: (k) => attrs[k] ?? null,
    querySelector: () => null,
    closest(sel) {
      if (sel === "button") return this.tag === "button" ? this : null;
      if (sel === "#stick")
        return this.id === "stick" || this.id === "knob" ? stick : null;
      return null;
    },
    ...props,
  };
}
const button = (action, name) => {
  const span = name ? element() : null;
  return element({
    tag: "button",
    dataset: { action, ...(name ? { name } : {}) },
    querySelector: (s) => (s === "span" ? span : null),
    span,
  });
};
const knob = element({ id: "knob" });
const stick = element({
  id: "stick",
  firstElementChild: knob,
  getBoundingClientRect: () => ({
    left: 20,
    top: 240,
    width: 120,
    height: 120,
  }),
});
const buttons = [
  button("Escape"),
  button("ShiftLeft", "Біг"),
  button("ControlLeft", "Присідання"),
  button("KeyT"),
  button("KeyG"),
  button("Space"),
  button("KeyF", "Двері"),
  button("KeyE", "Дія"),
  ..."123456789".split("").map((d) => button(d)),
  button("Backspace", "Стерти"),
  button("0"),
  button("Enter"),
  button("Escape", "Назад"),
];
const byAction = (a) => buttons.find((b) => b.dataset.action === a);
const digits = element(),
  pin = element();
const root = element({
  id: "touch",
  hidden: true,
  clientWidth: 844,
  clientHeight: 390,
  querySelector: (s) =>
    ({ "#stick": stick, "#digits": digits, "#pin": pin })[s] ?? null,
  querySelectorAll: (s) => (s === "[data-action]" ? buttons : []),
  addEventListener: (type, fn) => on(listeners, type, fn),
  setPointerCapture() {},
});
let prevented = 0;
function fire(type, target, x = 0, y = 0, pointerId = 1) {
  for (const fn of listeners[type] ?? [])
    fn({
      type,
      button: 0,
      pointerId,
      clientX: x,
      clientY: y,
      target,
      preventDefault: () => prevented++,
    });
}
const tap = (action) => fire("click", byAction(action));

// A phone: coarse primary pointer and no saved preferences except volume.
const store = { "nine.ui.v1": JSON.stringify({ volume: 0 }) };
globalThis.matchMedia = (q) => ({ matches: q === "(pointer: coarse)" });
let fullscreen = 0,
  locked = "";
globalThis.screen = { orientation: { lock: async (o) => (locked = o) } };
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => (store[k] = String(v)),
    removeItem: (k) => delete store[k],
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
  clientWidth: 844,
  clientHeight: 390,
  getContext: () => ctx,
});
const nodes = {
  world: canvas(),
  c: canvas(),
  touch: root,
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
const bodyClasses = new Set();
globalThis.document = {
  createElement: canvas,
  getElementById: (id) =>
    id === "back" ? null : (nodes[id] ?? (nodes[id] = {})),
  documentElement: { requestFullscreen: async () => fullscreen++ },
  body: {
    classList: {
      toggle: (c, v) => (v ? bodyClasses.add(c) : bodyClasses.delete(c)),
    },
  },
  addEventListener: () => {},
};
globalThis.Image = class {
  naturalWidth = 560;
};
globalThis.window = globalThis;
globalThis.addEventListener ??= () => {};
globalThis.requestAnimationFrame = () => {};
globalThis.AudioContext = class {
  resume() {}
  createGain() {
    return { gain: { exponentialRampToValueAtTime() {} }, connect() {} };
  }
  createOscillator() {
    return {
      frequency: { exponentialRampToValueAtTime() {} },
      connect: (n) => n,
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
const { state, update, view } = game;
const frames = (n) => {
  for (let i = 0; i < n; i++) update(0.025);
  view();
};

assert(bodyClasses.has("mobile"), "coarse pointer turns touch on by default");
assert.equal(state().pref.quality, 4, "phones start on low quality");
assert.equal(root.hidden, true, "overlay stays hidden in menus");
nodes.go.onclick();
nodes.start.onclick();
assert.equal(state().mode, "intro");
nodes.struggle.onclick();
view();
assert.equal(state().mode, "play");
assert.equal(root.hidden, false);
assert.equal(root.dataset.screen, "play");
assert.equal(fullscreen, 1, "start requests fullscreen");
await Promise.resolve();
await Promise.resolve();
assert.equal(locked, "landscape");
assert.equal(byAction("ShiftLeft").getAttribute("aria-label"), "Біг");
assert.equal(byAction("Space").disabled, !state().hand);
console.log("Touch overlay boot and labels PASS");

// Joystick: full forward deflection walks, release stops.
let { X, Y } = state();
fire("pointerdown", stick, 80, 240);
assert(knob.style.transform.includes("translate"));
frames(20);
const walked = Math.hypot(state().X - X, state().Y - Y);
assert(walked > 0.6, "stick moves the player: " + walked);
fire("pointerup", stick, 80, 240);
assert.equal(knob.style.transform, "");
({ X, Y } = state());
frames(10);
assert.equal(Math.hypot(state().X - X, state().Y - Y), 0);
console.log("Joystick walk and release PASS");

// Look: a second finger on the free area turns the camera.
const { A, pitch } = state();
fire("pointerdown", root, 600, 200, 2);
fire("pointermove", root, 680, 170, 2);
fire("pointerup", root, 680, 170, 2);
assert(state().A > A, "drag right turns right");
assert(state().pitch !== pitch, "drag up tilts");
console.log("Finger look PASS");

// Sprint toggle with stick drains stamina; crouch cancels sprint.
tap("ShiftLeft");
view();
assert.equal(byAction("ShiftLeft").getAttribute("aria-pressed"), "true");
fire("pointerdown", stick, 80, 240);
frames(30);
fire("pointerup", stick, 80, 240);
assert(game.inspect().stamina < 0.95, "running uses stamina");
tap("ControlLeft");
view();
assert.equal(state().low, true);
assert.equal(byAction("ControlLeft").getAttribute("aria-pressed"), "true");
assert.equal(byAction("ShiftLeft").getAttribute("aria-pressed"), "false");
tap("ControlLeft");
view();
assert.equal(state().low, false);
console.log("Sprint and crouch buttons PASS");

// Buttons never fall through to the look/stick handlers.
const before = prevented;
fire("pointerdown", byAction("KeyE"), 800, 350, 3);
assert.equal(prevented, before);

// Pause button opens the menu and hides the overlay.
tap("Escape");
view();
assert.equal(state().mode, "pause");
assert.equal(root.hidden, true);
console.log("Pause button PASS");

// Code pad: digits, erase and confirm go through the same dispatch as the keyboard.
const sent = [];
const padRoot = { ...root, hidden: false };
const padListeners = {};
padRoot.addEventListener = (t, f) => on(padListeners, t, f);
const pad = attachTouch(
  padRoot,
  (a) => sent.push(a),
  () => {},
);
pad.sync({
  mode: "pad",
  enabled: true,
  lang: 0,
  L: (s) => s,
  labels: {},
  low: false,
  hidden: false,
  gear: {},
  hand: null,
  target: null,
  code: "4821",
  input: "48",
});
assert.equal(padRoot.dataset.screen, "pad");
assert.equal(digits.textContent, "48__");
assert.equal(pin.hidden, false);
for (const a of ["7", "Backspace", "Enter", "Escape"])
  for (const f of padListeners.click) f({ target: byAction(a) });
assert.deepEqual(sent, ["7", "Backspace", "Enter", "Escape"]);
pad.sync({
  mode: "note",
  enabled: true,
  lang: 0,
  L: (s) => s,
  labels: {},
  low: false,
  hidden: false,
  gear: {},
  hand: null,
  target: null,
  code: "4821",
  input: "",
});
assert.equal(digits.textContent, "4821");
assert.equal(pin.hidden, true);
pad.sync({
  mode: "play",
  enabled: false,
  lang: 0,
  L: (s) => s,
  labels: {},
  low: false,
  hidden: false,
  gear: {},
  hand: null,
  target: null,
  code: "",
  input: "",
});
assert.equal(padRoot.hidden, true, "disabled touch hides overlay");
console.log("Code pad and note screen PASS");

// Native Back must resume without reinitializing the run. App backgrounding
// resets all active pointers before saving and remains paused on return.
assert.equal(window.ninthBack(), true);
assert.equal(state().mode, "play");
fire("pointerdown", stick, 80, 240);
fire("pointerdown", root, 640, 220, 4);
fire("pointermove", root, 660, 210, 4);
frames(2);
const frozen = state();
window.ninthSuspend();
window.ninthSuspend();
frames(12);
assert.equal(state().mode, "pause");
assert.equal(state().time, frozen.time);
assert.equal(root.hidden, true);
window.ninthBack();
fire("pointermove", root, 760, 190, 4);
frames(2);
assert.equal(state().X, frozen.X);
assert.equal(state().A, frozen.A);
assert.equal(state().mode, "play");
window.ninthBack();
assert.equal(state().mode, "pause");
console.log(
  "Native Back, simultaneous pointers, background pause and reset PASS",
);
