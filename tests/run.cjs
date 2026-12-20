const fs = require("node:fs"),
  vm = require("node:vm");
const script = fs
  .readFileSync("index.html", "utf8")
  .match(/<script>([\s\S]+?)<\/script>/)[1];
const tests = fs.readFileSync("tests/scenarios.js", "utf8");
const gradient = () => ({ addColorStop() {} });
const ctx = new Proxy(
  {
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (t, k) => t[k] ?? (() => {}) },
);
const canvas = () => ({ style: {}, getContext: () => ctx });
const nodes = {};
const document = {
  documentElement: {},
  getElementById: (id) => nodes[id] ?? (nodes[id] = {}),
  createElement: canvas,
  addEventListener() {},
};
const cover = {
  style: {},
  appendChild() {},
  querySelectorAll() {
    return [];
  },
  querySelector: () => ({}),
};
const localStorage = {
  getItem: (k) => localStorage[k] ?? null,
  setItem: (k, v) => (localStorage[k] = v),
};
let seed = 1987;
const math = Object.create(Math);
math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const env = {
  Math: math,
  console,
  require,
  document,
  cover,
  nodes,
  localStorage,
  c: canvas(),
  Image: class {
    naturalWidth = 560;
  },
  hud: {},
  msg: {},
  requestAnimationFrame() {},
};
vm.runInNewContext(script + "\n" + tests, env, {
  filename: "classic-scenarios.js",
});
vm.runInNewContext(
  script +
    "\nif(binds.KeyE!=='KeyQ'||binds.KeyD!=='KeyA')throw Error('Bindings not restored')",
  { ...env },
);
console.log("Binding persistence PASS");
