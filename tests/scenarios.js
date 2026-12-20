const assert = require("node:assert");
function finish() {
  for (let i = 0; motion && i < 32; i++) {
    update(0.05);
    if (i % 4 == 0 && mode == "play" && testDraw) view();
  }
  assert(!motion);
}
let testDraw = false;
nodes.back = {};
for (let i = 0; i < 16; i++) {
  choose(i);
  home();
  for (let fn of [
    home,
    helpScreen,
    () => settings(true),
    () => settings(false),
    startScreen,
  ]) {
    fn();
    if (i) assert(!/[А-Яа-яІі]/.test(cover.innerHTML), cover.innerHTML);
  }
}
for (let n = 0; n < 16; n++) {
  reset();
  testDraw = n === 0;
  mode = "play";
  choose(n);
  mode = "play";
  function take(col) {
    let o = desks.find((d) => d.color == col);
    assert(o);
    assert(route(o.x, o.y));
    X = o.x + o.fx * 0.9;
    Y = o.y + o.fy * 0.9;
    A = Math.atan2(-o.fy, -o.fx);
    pitch = 90;
    act();
    assert(!hand);
    if (!o.open) {
      pitch = (510 * 0.27 * (1 - 57 / 256) - 255) / 0.58;
      view();
      assert.equal(target, o);
      act();
      assert(!hand);
      finish();
    }
    pitch = (510 * 0.305 - 255) / (0.9 - (o.slide || 0) * 0.46);
    view();
    assert.equal(target, o);
    act();
    finish();
    assert.equal(hand, col);
  }
  function stairs() {
    X = level ? 10.6 : 6.4;
    Y = 6.5;
    A = level ? Math.PI : 0;
    let start = level;
    held = { KeyW: true };
    for (let k = 0; k < 38; k++) {
      update(0.05);
      if (n == 0 && k % 6 == 0) view();
    }
    held = {};
    assert.equal(level, 1 - start);
  }
  function exit() {
    pitch = 0;
    X = 8.5;
    Y = 1.8;
    A = -Math.PI / 2;
    view();
    assert(target, mode);
    assert.equal(target.k, "exit");
    act();
    finish();
  }
  assert(!items.some((o) => o.k == "fuse"));
  assert(!items.some((o) => o.k == "note"));
  take(gold);
  X = 13.5;
  Y = 7.5;
  A = Math.PI / 2;
  toggle();
  finish();
  assert(!study.locked);
  take("#ff4337");
  exit();
  stairs();
  assert.equal(level, 1);
  take("#36baff");
  let note = items.find((o) => o.k == "note");
  assert(note && route(note.x, note.y));
  X = note.x;
  Y = note.y - 0.8;
  A = Math.PI / 2;
  pitch = -66;
  view();
  assert.equal(target, note);
  act();
  assert(read && mode == "note");
  let recorded = code;
  onkeydown({ code: "KeyQ" });
  assert.equal(hand, "#36baff");
  stairs();
  assert.equal(code, recorded);
  assert(!study.locked);
  exit();
  exit();
  input = code;
  onkeydown({ code: "Enter" });
  exit();
  assert.equal(mode, "win");
}
console.log("16 languages + both floors + all keys + code only PASS");
reset();
mode = "play";
for (let o of lockers) {
  X = o.x + o.fx * 1.1;
  Y = o.y + o.fy * 1.1;
  A = Math.atan2(-o.fy, -o.fx);
  pitch = 0;
  assert(!pick());
  act();
  assert(!hidden);
  let dx = o.x - X + 0.29 * o.fx - 0.22 * o.fy,
    dy = o.y - Y + 0.29 * o.fy + 0.22 * o.fx;
  A = Math.atan2(dy, dx);
  pitch = (510 * (1 - 135 / 256) - 255) / D(dx, dy);
  assert.equal(pick(), o);
  onkeydown({ code: "Quote", key: "є" });
  assert(hidden);
  for (let t = 0; t < 27; t++) {
    update(0.05);
    if (t % 6 == 0) view();
  }
  assert(entry.t >= 1.22);
  act();
  finish();
  assert(!hidden);
}
console.log("LOCKER ENTRY PASS");
reset();
mode = "play";
X = 2.5;
Y = 2.5;
A = 0;
pitch = 0;
hand = gold;
keys = 1;
drop();
act();
assert(!hand);
pitch = (510 * 0.039 - 255) / 0.8;
view();
assert(target && target.k == "key");
act();
finish();
assert.equal(hand, gold);
let o = desks[2];
X = o.x + o.fx;
Y = o.y + o.fy;
A = -Math.PI / 2;
pitch = (510 * 0.27 * (1 - 57 / 256) - 255) / 0.68;
assert.equal(pick(), o);
A += 0.3;
act();
assert(!o.open);
console.log("DROP AND MISS PASS");

reset();
mode = "play";
X = 2.5;
Y = 2.5;
A = 0;
keyboard({ code: "KeyD" });
update(0.05);
assert(Y > 2.5 && A === 0);
onkeyup({ code: "KeyD" });
keyboard({ code: "KeyA" });
update(0.05);
assert(Math.abs(Y - 2.5) < 0.001 && A === 0);
bindKey("KeyA", "KeyD");
assert.equal(binds.KeyD, "KeyA");
keyboard({ code: "KeyD" });
update(0.05);
assert(Y < 2.5 && A === 0);
bindKey("KeyE", "KeyQ");
assert.equal(logical({ code: "KeyQ" }), "KeyE");
assert.equal(logical({ code: "KeyE" }), "");
assert.equal(shortcuts("E — F"), "Q — F");
console.log("ST​RAFE + BIND PASS");
reset();
mode = "play";
testDraw = true;
let box = lockers[0];
X = box.x - 1;
Y = box.y;
enterLocker(box);
entry.t = 1.3;
act();
assert(motion.kind == "out");
update(0.25);
assert(hidden);
view();
finish();
assert(!hidden);
assert.equal(A, Math.atan2(box.fy, box.fx));
console.log("OUT ANIMATION PASS");
