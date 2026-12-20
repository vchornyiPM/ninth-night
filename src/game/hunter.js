// The hall has one landing per floor. Only the stair link crosses floors.
const landing = (level) => ({ x: level ? 10.5 : 6.5, y: 6.5, level });
const room = (x, y, level) => ({ x, y, level });
const circuit = [
  [13.5, 2.5],
  [13.5, 6.5],
  [19.5, 7.5, 0],
  [8.5, 5.5],
  [8.5, 9.5],
  [9.5, 15.5, 1],
  [13.5, 10.5],
  [3.5, 10.5],
  [3.5, 15.5, 0],
  [3.5, 6.5],
  [3.5, 2.5],
  [8.5, 2.5],
];
const stops = [0, 1].flatMap((level) =>
  circuit
    .filter(([, , only]) => only === undefined || only === level)
    .map(([x, y]) => room(x, y, level)),
);
export function spawnHunter() {
  return {
    x: 15.5,
    y: 1.5,
    level: 0,
    k: "cat",
    a: 1.57,
    stride: 0,
    phase: 0,
    behavior: "patrol",
    index: 0,
    checks: [],
    scan: 0,
  };
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function nextRoom(m, locked) {
  for (let i = 0; i < stops.length; i++) {
    const point = stops[m.index++ % stops.length];
    if (point.level === 0 && point.x === 13.5 && point.y === 10.5 && locked)
      continue;
    return point;
  }
}
// After losing contact, inspect nearby clear spots, never the player's live position.
function investigate(point, open) {
  const checks = [];
  for (const [dx, dy] of [
    [2, 0],
    [0, 2],
    [-2, 0],
    [0, -2],
    [1, 1],
    [-1, -1],
  ]) {
    const x = Math.floor(point.x) + dx + 0.5,
      y = Math.floor(point.y) + dy + 0.5;
    if (open(x, y, point.level)) checks.push(room(x, y, point.level));
    if (checks.length === 3) break;
  }
  return checks;
}
export function decide(m, dt, visible, sound, locked, open) {
  m.tracking = !!visible;
  if (visible || sound) {
    m.behavior = visible ? "chase" : "listen";
    m.goal = visible || sound;
    m.scan = 0;
    m.checks = [];
    m.alert = visible ? 2.8 : 0;
  } else {
    m.alert = Math.max(0, (m.alert || 0) - dt);
    if (m.behavior === "chase" || m.behavior === "listen") {
      m.behavior = "search";
      m.checks = investigate(m.goal, open);
    }
    if (m.scan > 0) {
      m.scan = Math.max(0, m.scan - dt);
      m.a = m.bearing + 1.48 * Math.sin((2 * Math.PI * m.scan) / m.duration);
      return null;
    }
    if (m.goal && m.level === m.goal.level && distance(m, m.goal) < 0.16) {
      m.duration = m.scan = m.behavior === "search" ? 1.65 : 1.05;
      m.bearing = m.a;
      m.goal = null;
      return null;
    }
    if (!m.goal) {
      m.goal = m.checks.shift();
      if (!m.goal) {
        m.behavior = "patrol";
        m.goal = nextRoom(m, locked);
      }
    }
  }
  return m.goal;
}

// Grid navigation uses the hunter's floor, including its own door states.
function route(m, target, open) {
  const queue = [[Math.floor(m.x), Math.floor(m.y), null]],
    visited = new Set();
  for (const [x, y, first] of queue) {
    const id = x + 32 * y;
    if (visited.has(id)) continue;
    visited.add(id);
    if (x === Math.floor(target.x) && y === Math.floor(target.y))
      return first || target;
    for (const [a, b] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (open(a + 0.5, b + 0.5, m.level))
        queue.push([a, b, first || room(a + 0.5, b + 0.5, m.level)]);
    }
  }
}
export function waypoint(m, target, open, flight, direct) {
  const stairs = flight(m.x, m.y);
  const end = landing(target.level);
  if (stairs) {
    if (flight(target.x, target.y)) return target;
    return end;
  }
  const start = landing(m.level);
  if (target.level !== m.level || flight(target.x, target.y)) {
    if (
      distance(m, start) < 0.07 ||
      (Math.abs(m.y - 6.5) < 0.08 &&
        (m.level ? m.x <= 10.5 : m.x >= 6.5) &&
        (m.level ? m.x >= 10 : m.x < 7))
    )
      return flight(target.x, target.y) ? target : end;
    target = start;
  }
  if (direct(target)) return target;
  const next = route(m, target, open);
  if (!next) return null;
  // Center before rounding a corner to keep diagonal steps out of walls.
  if (!direct(next))
    return room(Math.floor(m.x) + 0.5, Math.floor(m.y) + 0.5, m.level);
  return next;
}
