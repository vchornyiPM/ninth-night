// Local depth runs from the old outer wall to the new exit at five units.
export const routes = [
  {
    id: "garage",
    name: "Гараж",
    level: 0,
    x: 16,
    y: 7.5,
    east: true,
    rise: 0,
    labels: ["I", "II", "III"],
    clue: "⚡  ○ ○ ○  →  ● ● ●",
  },
  {
    id: "cellar",
    name: "Підвал",
    level: 0,
    x: 3.5,
    y: 12,
    rise: -0.83,
    labels: ["2", "3", "5"],
    clue: "Σ = 7",
  },
  {
    id: "attic",
    name: "Горище",
    level: 1,
    x: 9.5,
    y: 12,
    rise: 0.83,
    labels: ["☾", "★", "☀"],
    clue: "I → II → III → IV",
  },
];
export function routeAt(x, y, level) {
  return routes.find((r) => {
    if (r.level !== level) return false;
    const d = r.east ? x - r.x : y - r.y;
    const u = r.east ? r.y - y : x - r.x;
    const width = d < 2 ? 0.5 : 1.5;
    return d >= 0 && d < 5 && u >= -width && u < width;
  });
}
export function elevation(x, y, level) {
  const r = routeAt(x, y, level);
  return r ? r.rise * Math.min(1, (y - r.y) / 2) : 0;
}
export function createRoute(r, seed) {
  const order = [0, 1, 2];
  if (seed % 2) order.reverse();
  order.push(order.shift());
  order.push(order[seed % 3]);
  return {
    ...r,
    k: "route",
    bits: r.id === "garage" ? 3 : 0,
    count: 0,
    order,
    solved: false,
  };
}
export const sum = (r) =>
  [2, 3, 5].reduce((n, value, i) => n + ((r.bits >> i) & 1) * value, 0);
export function press(r, i) {
  if (r.solved) return;
  if (r.id === "garage") {
    r.bits ^= [3, 7, 6][i];
    r.solved = r.bits === 7;
  } else if (r.id === "cellar") {
    r.bits ^= 1 << i;
    r.solved = sum(r) === 7;
  } else {
    r.count = r.order[r.count] === i ? r.count + 1 : 0;
    r.solved = r.count === r.order.length;
  }
}
export function status(r) {
  if (r.solved) return "✓  →  " + r.name;
  if (r.id === "attic")
    return r.clue + "   " + "◆".repeat(r.count) + "◇".repeat(4 - r.count);
  if (r.id === "cellar") return "Σ  " + sum(r) + " / 7";
  return (
    [0, 1, 2].map((i) => (r.bits & (1 << i) ? "●" : "○")).join("  ") +
    "  →  ● ● ●"
  );
}
