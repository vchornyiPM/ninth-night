const key = "nine.active.v1";
function token() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export function presence(
  endpoint,
  show,
  { request = fetch, now = Date.now, generate = token } = {},
) {
  let state = "",
    session = "",
    player = "",
    serial = 0,
    revision = 0,
    due = 0;
  function identity() {
    const t = now();
    try {
      const [id, expiry] = (localStorage.getItem(key) || "").split(":");
      if (/^[a-f0-9]{32}$/.test(id) && Number(expiry) > t) player = id;
      else player = generate();
      localStorage.setItem(key, player + ":" + (t + 60000));
    } catch {
      player ||= generate();
    }
    return player;
  }
  async function publish(action) {
    const own = ++revision;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const options = {
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: controller.signal,
      };
      if (action) {
        session ||= generate();
        options.method = "POST";
        options.body =
          action +
          (action === "+" ? identity() : player) +
          ":" +
          session +
          ":" +
          ++serial;
        options.keepalive = true;
      }
      const reply = await request(endpoint, options);
      const { count } = await reply.json();
      if (!reply.ok || !Number.isSafeInteger(count) || count < 0) throw Error();
      if (own === revision) show(count);
    } catch {
      if (own === revision) show(null);
    } finally {
      clearTimeout(timer);
    }
  }
  function sync(mode, hidden = false, force = false) {
    const next = hidden ? "away" : mode === "play" ? "active" : "viewer";
    if (next === state && !force && now() < due) return;
    const leave = state === "active" && next !== "active";
    state = next;
    due = now() + 15000;
    if (!endpoint) {
      show(null);
      return;
    }
    if (leave) return publish("-");
    if (next !== "away") return publish(next === "active" ? "+" : "");
  }
  return sync;
}
