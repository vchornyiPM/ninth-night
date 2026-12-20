import { routes } from "./routes.js";
const prefix = "nine.run.v1.";
export const slots = ["auto", "1", "2", "3"];
export function doorData({ shut, locked, sign, f }) {
  return { shut, locked, sign, f };
}

// Store links as indices. A puzzle and its buttons reference one another,
// and an animation must mutate the live door/item again after restoration.
export function encode(run, doors) {
  const { level, levels, hidden, motion } = run;
  const items = levels[level].list;
  const snapshot = {
    ...run,
    hidden: items.indexOf(hidden),
    levels: levels.map((floor, i) => ({
      state: i === level ? doors.map(doorData) : floor.state.map(doorData),
      list: floor.list.map((o) => {
        if (o.k === "switch")
          return {
            k: o.k,
            i: o.i,
            label: o.label,
            parent: floor.list.indexOf(o.route),
          };
        if (o.k === "route") {
          const { buttons, ...puzzle } = o;
          return puzzle;
        }
        return o;
      }),
    })),
  };
  if (motion) {
    const { obj, ...action } = motion;
    snapshot.motion = {
      ...action,
      door: doors.indexOf(obj),
      item: items.indexOf(obj),
    };
  }
  return JSON.stringify({ version: 1, date: Date.now(), run: snapshot });
}
function check(ok) {
  if (!ok) throw new Error("Invalid save");
}
export function decode(raw, doors) {
  const { version, date, run: r } = JSON.parse(raw);
  check(version === 1 && Number.isFinite(date) && r.levels.length === 2);
  if (r.story) {
    const { total, codes, done, taps, page } = r.story;
    check(
      [2, 3, 5].includes(total) &&
        codes.length === (total === 5 ? 2 : 1) &&
        codes[0] === r.code &&
        codes.every((x) => /^\d{4}$/.test(x)) &&
        Number.isInteger(done) &&
        done >= 0 &&
        done <= codes.length &&
        r.unlocked === (done === codes.length) &&
        Number.isInteger(taps) &&
        taps >= 0 &&
        taps <= 10 * (r.diff + 1) &&
        codes[page],
    );
  }
  check(["intro", "play", "pad", "note", "retry"].includes(r.screen));
  check(
    [0, 1].includes(r.level) &&
      [0, 1, 2].includes(r.diff) &&
      [1, 2, 3, 4, 5].includes(r.night),
  );
  check(
    /^\d{4}$/.test(r.code) &&
      Array.isArray(r.opened) &&
      Array.isArray(r.m.checks),
  );
  check(
    [
      r.X,
      r.Y,
      r.A,
      r.pitch,
      r.time,
      r.stamina,
      r.m.x,
      r.m.y,
      r.m.a,
      r.gear.left,
    ].every(Number.isFinite),
  );
  check(
    [0, 1].includes(r.m.level) &&
      r.keys === Number(!!r.hand) &&
      r.locks === r.opened.length,
  );
  for (const [l, floor] of r.levels.entries()) {
    check(floor.state.length === doors.length && Array.isArray(floor.list));
    floor.state = floor.state.map((d) => {
      check(
        typeof d.locked === "boolean" &&
          typeof d.shut === "boolean" &&
          Number.isFinite(d.f) &&
          d.f >= 0 &&
          d.f <= 1,
      );
      return doorData(d);
    });
    for (const spec of routes.filter((o) => o.level === l)) {
      const obj = floor.list.find((o) => o.k === "route" && o.id === spec.id);
      check(obj?.order?.length === 4);
      Object.assign(obj, spec, { buttons: [] });
    }
    for (const o of floor.list) {
      if (o.k !== "switch") continue;
      o.route = floor.list[o.parent];
      check(o.route?.k === "route" && o.i === o.route.buttons.length);
      o.route.buttons.push(o);
    }
    check(
      floor.list
        .filter((o) => o.k === "route")
        .every((o) => o.buttons.length === 3),
    );
  }
  const items = r.levels[r.level].list;
  r.hidden = r.hidden === -1 ? null : items[r.hidden];
  check(
    r.hidden === null || (r.hidden?.k === "box" && Number.isFinite(r.entry?.t)),
  );
  if (r.motion) {
    const q = r.motion;
    q.obj = q.door >= 0 ? doors[q.door] : items[q.item];
    // A dropped key leaves the list halfway through its pickup.
    if (!q.obj && q.kind === "grab" && r.hand && q.t >= 0.44) r.motion = null;
    else check(q.obj && Number.isFinite(q.t) && q.duration > 0);
  }
  return { date, run: r };
}
export function archive(doors) {
  function read(slot) {
    let raw;
    try {
      raw = localStorage.getItem(prefix + slot);
    } catch {
      return { error: "Сховище недоступне" };
    }
    if (raw === null) return {};
    try {
      return decode(raw, doors);
    } catch {
      return { error: "Пошкоджено", broken: true };
    }
  }
  function write(slot, run) {
    try {
      const raw = encode(run, doors);
      decode(raw, doors);
      localStorage.setItem(prefix + slot, raw);
      return true;
    } catch {
      return false;
    }
  }
  function remove(slot) {
    try {
      localStorage.removeItem(prefix + slot);
      return true;
    } catch {
      return false;
    }
  }
  return { read, write, remove };
}
