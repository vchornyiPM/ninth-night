export const colors = ["#ff4337", "#36baff", "#54dd86", "#bd79ff", "#ff9032"];
export const required = [2, 3, 5];
export function chapter(diff, code) {
  const codes = [code];
  if (diff === 2)
    codes.push(
      String(
        1000 +
          ((Number(code) - 1000 + 1 + Math.floor(Math.random() * 8999)) % 9000),
      ),
    );
  return { total: required[diff], codes, done: 0, page: 0, taps: 0 };
}
export function populate(levels, story) {
  const desks = levels.map((l) => l.list.filter((o) => o.k === "desk"));
  if (story.total >= 3) desks[0][4].color = colors[2];
  if (story.total === 5) {
    desks[1][0].color = colors[3];
    desks[1][2].color = colors[4];
    levels[0].list.push({ k: "note", page: 1, x: 2.5, y: 1.55 });
    levels[0].list.find((o) => o.type === "torch").taken = true;
  }
}
// One world unit is roughly three metres. Keep the final resting point
// outside doors and the stairwell even when the player drops at a threshold.
export function fall(o, dt, hit) {
  const f = o.fall;
  if (!f) return;
  f.age += dt;
  const floor = o.rest || 0;
  const t = Math.min(1, f.age / (floor ? 0.32 : 0.46));
  o.x = f.x + (f.endX - f.x) * t;
  o.y = f.y + (f.endY - f.y) * t;
  f.v -= 3.4 * dt;
  f.h += f.v * dt;
  if (f.h <= floor) {
    f.h = floor;
    if (f.v < -0.45) hit(-f.v);
    f.v *= -0.32;
    if (f.v < 0.16 && t === 1) delete o.fall;
  }
}

// The cutscene uses local coordinates relative to the storage room's north wall.
export const cell = { x: 2.5, z: 5.87, landing: -0.387 };
