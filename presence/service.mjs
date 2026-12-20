// Keep short-lived leave markers so a
// delayed heartbeat cannot undo a newer pause or pagehide notification.
export const TTL = 45000;
export async function live(request, store, clock = Date.now) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
  const reply = (value, status = 200) =>
    Response.json(value, { status, headers });
  const origin = request.headers.get("origin");
  let update;
  if (request.method === "POST") {
    if (
      origin &&
      !/^(null|file:\/\/|https:\/\/vchornyipm\.github\.io|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/.test(
        origin,
      )
    )
      return reply({}, 403);
    if (Number(request.headers.get("content-length")) > 100)
      return reply({}, 413);
    update = /^([+-])([a-f0-9]{32}):([a-f0-9]{32}):(\d{1,12})$/.exec(
      await request.text(),
    );
    if (!update) return reply({}, 400);
  } else if (request.method !== "GET") return reply({}, 405);
  // No awaits after parsing. One room processes each mutation atomically.
  const rows = store;
  const now = clock();
  for (const [id, row] of rows) if (now - row.at >= TTL) rows.delete(id);
  if (update) {
    const [, op, player, id, serial] = update;
    if (!rows.has(id) || rows.get(id).seq < Number(serial)) {
      if (!rows.has(id) && rows.size >= 4096) return reply({}, 503);
      rows.set(id, {
        player,
        seq: Number(serial),
        active: op === "+",
        at: now,
      });
    }
  }
  const count = new Set(
    [...rows.values()].filter((r) => r.active).map((r) => r.player),
  ).size;
  return reply({ count });
}
export function memoryStore() {
  return new Map();
}
