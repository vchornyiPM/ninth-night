import assert from "node:assert/strict";
import { presence } from "../src/game/online.js";
import { Room } from "../presence/worker.mjs";
import { live, TTL } from "../presence/service.mjs";
const room = new Room();
let now = 1000,
  id = 0,
  saved = "",
  count,
  last;
globalThis.localStorage = {
  getItem: () => saved,
  setItem: (_, s) => (saved = s),
};
const url = "https://example.test/live";
const request = (url, options) =>
  live(new Request(url, options), room.store, () => now);
const tab = () =>
  presence(url, (n) => (count = n), {
    now: () => now,
    generate: () => String(++id).padStart(32, "0"),
    request: (u, o) => {
      last = o;
      return request(u, o);
    },
  });
const a = tab(),
  b = tab(),
  c = tab();
await a("menu");
assert.equal(count, 0);
await a("play");
assert.equal(count, 1);
await b("play");
assert.equal(count, 1);
saved = "";
await c("play");
assert.equal(count, 2);
const stale = last;
await c("pause");
assert.equal(count, 1);
assert.equal((await (await request(url, stale)).json()).count, 1);
await b("play", true);
assert.equal(count, 1);
now += TTL;
await c("menu");
assert.equal(count, 0);
assert.equal(
  (await room.fetch(new Request(url, { method: "POST", body: "invalid" })))
    .status,
  400,
);
await presence(url, (n) => (count = n), {
  request: async () => {
    throw Error();
  },
})("menu");
assert.equal(count, null);
console.log("Presence OK");
