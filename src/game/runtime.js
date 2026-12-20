import { cell, chapter, populate, fall } from "./chapter.js";
import { presence } from "./online.js";
import { attachTouch } from "./touch.js";
import { archive, slots } from "./saves.js";
import { routes, routeAt, createRoute, press, status } from "./routes.js";
import { ambience } from "./atmosphere.js";
import { spawnHunter, decide, waypoint } from "./hunter.js";
import lex from "./words.json" with { type: "json" };
export function startGame(world, assets) {
  const c = document.getElementById("c"),
    msg = document.getElementById("msg"),
    hud = document.getElementById("hud"),
    cover = document.getElementById("cover");
  const frames = [new Image()];
  frames[0].src = assets.face;
  let level = 0,
    levels = [],
    lang = 0;
  try {
    lang = Math.max(
      0,
      lex.findIndex((a) => a[0] == localStorage.getItem("ix.language")),
    );
  } catch {}
  const dict = new Map(lex[0].map((s, i) => [s, i])),
    matcher = new RegExp(
      [...dict.keys()]
        .slice(2)
        .sort((a, b) => b.length - a.length)
        .join("|"),
      "g",
    );
  function L(s) {
    return String(s).replace(matcher, (k) => lex[lang][dict.get(k)]);
  }
  let onlineCount = null;
  const onlineLabel = () => L("Онлайн") + " · " + (onlineCount ?? "—");
  const syncOnline = presence(assets.onlineUrl, (count) => {
    onlineCount = count;
    const label = document.getElementById("onlineHome");
    if (label) label.textContent = onlineLabel();
  });
  function languages() {
    panel(
      "Мова",
      '<nav><button id="vid">Графіка</button><button id="gam">Гра</button><button aria-pressed="true">🌐 Мова</button></nav><div class="langs">' +
        lex
          .map(
            ([id, n], i) =>
              '<button data-idx="' +
              i +
              '" aria-pressed="' +
              (lang === i) +
              '">' +
              n +
              "</button>",
          )
          .join("") +
        '</div><button id="back">Назад</button>',
    );
    by("vid").onclick = () => settings(false);
    by("gam").onclick = () => settings(true);
    by("back").onclick = back;
    for (let b of cover.querySelectorAll("[data-idx]"))
      b.onclick = () => choose(+b.dataset.idx);
  }
  function choose(i) {
    lang = i;
    try {
      localStorage.setItem("ix.language", lex[i][0]);
    } catch {}
    document.title = L("Дев’ята ніч • Тіні дому") + " · 3D";
    document.documentElement.lang = lex[i][0];
    skins[0] = lockerSkin(0);
    view();
    languages();
  }
  const gearNames = {
    torch: "Ліхтарик",
    battery: "Батарейки",
    hammer: "Молоток",
    pick: "Відмички",
  };
  let gear, impact;
  const charge = 90;
  let story,
    sceneTime = 0,
    releaseTime = 0,
    tug = 0;
  function floors() {
    let first = items;
    let second = first
      .filter((o) => o.k != "exit")
      .map((o) => ({ ...o, cache: null, images: null }));
    first = first.filter((o) => o.k != "note");
    for (let o of first) if (o.color == "#36baff") o.color = null;
    for (let o of second) if (o.color != "#36baff") o.color = null;
    let alt = second.filter((o) => o.k == "desk");
    alt[0].x = 3.5;
    alt[1].y = 1.5;
    alt[2].x = 14.5;
    alt[4].x = 7.5;
    alt[5].y = 6.5;
    alt[7].x = 14.5;
    levels = [first, second].map((list, i) => ({
      list,
      state: doors.map((o) => ({
        shut: true,
        locked: !i && o === study,
        sign: 1,
        f: 0,
      })),
    }));
    for (const [l, type, x, y, height] of [
      [0, "torch", 6.5, 5.5, 0.066],
      [0, "hammer", 14.42, 7.5, 0.31],
      [0, "battery", 2.5, 11.6, 0.305],
      [1, "battery", 14.42, 7.5, 0.304],
      [1, "pick", 3.5, 11.5, 0.283],
    ])
      levels[l].list.push({ k: "gear", type, x, y, height });
    for (const spec of routes) {
      const route = createRoute(spec, Number(code));
      route.buttons = route.labels.map((label, i) => ({
        k: "switch",
        label,
        i,
        route,
      }));
      levels[spec.level].list.push(route, ...route.buttons);
    }
    populate(levels, story);
    loadFloor(0);
  }
  function loadFloor(i) {
    level = i;
    items = levels[i].list;
    desks = items.filter((o) => o.k == "desk");
    lockers = items.filter((o) => o.k == "box");
    furniture = desks.concat(lockers);
    doors.forEach((o, j) => {
      Object.assign(o, levels[i].state[j]);
      setAngle(o, o.f);
    });
  }
  function switchFloor(next) {
    levels[level].state = doors.map(({ shut, locked, sign, f }) => ({
      shut,
      locked,
      sign,
      f,
    }));
    loadFloor(next);
    target = null;
    ttl = 0;
    sound(115, 210, 0.35);
  }
  const g = c.getContext("2d"),
    M = Array.from({ length: 13 }, (_, y) =>
      Array.from({ length: 17 }, (_, x) => {
        if (!x || !y || x == 16 || y == 12 || (x == 11 && y == 10)) return "#";
        if ((x == 5 || x == 11) && ![2, 6, 10].includes(y)) return "#";
        if ((y == 4 || y == 8) && ![3, 8, 13].includes(x)) return "#";
        return ".";
      }).join(""),
    );
  const rooms = [
    "Кухня",
    "Їдальня",
    "Ванна кімната",
    "Комора",
    "Передпокій",
    "Майстерня",
    "Спальня",
    "Вітальня",
    "Кабінет",
  ];
  let night = 1,
    noise = 0,
    stamina = 1,
    running = false;
  let X,
    Y,
    A,
    m,
    items,
    code,
    locks,
    keys,
    hidden,
    seen,
    mode = "menu",
    time,
    tip,
    ttl,
    target,
    input,
    ac,
    audio,
    last = 0,
    held = {},
    scare,
    read;
  const D = Math.hypot,
    C = Math.cos,
    S = Math.sin,
    wall = (x, y) => flight(x, y) || base(x, y) || blocked(x, y),
    dist = (o) => D(o.x - X, o.y - Y);
  function reset() {
    motion = null;
    entry = null;
    gear = {
      torch: false,
      on: false,
      left: 0,
      battery: 0,
      hammer: false,
      pick: false,
    };
    impact = null;
    night = 1;
    noise = 0;
    stamina = 1;

    unlocked = false;

    m = spawnHunter();
    items = [
      ["exit", 8, 5],
      ["key", 1, 1],
      ["key", 15, 11],
      ["note", 13, 3],
      ["box", 4, 7],
      ["box", 6, 9],
      ["box", 10, 1],
      ["box", 4, 11],
      ["box", 6, 3],
      ["box", 15, 5],
    ].map(([k, x, y]) => ({ k, x: x + 0.5, y: y + 0.5 }));
    furnish();
    code = String(1000 + Math.floor(Math.random() * 9000));
    story = chapter(diff, code);
    if (diff === 2)
      Object.assign(gear, { torch: true, on: true, left: charge, battery: 1 });
    floors();
    bedside();
    locks = 0;
    keys = 0;
    hidden = null;
    seen = read = false;
    time = ttl = scare = 0;
    held = {};
    input = "";
  }
  let names = {
    exit: "Вихід",
    box: "Сховатися",
    key: "Взяти ключ",
    note: "Прочитати записку",
  };
  let cryBuffer;
  function cry() {
    if (!ac || !pref.volume) return;
    if (!cryBuffer) {
      const data = atob(assets.cry.split(",")[1]);
      cryBuffer = ac.createBuffer(1, data.length / 2, 32000);
      const out = cryBuffer.getChannelData(0);
      for (let i = 0; i < out.length; i++)
        out[i] =
          (((data.charCodeAt(2 * i) | (data.charCodeAt(2 * i + 1) << 8)) <<
            16) >>
            16) /
          32768;
    }
    const src = ac.createBufferSource(),
      gain = ac.createGain();
    gain.gain.value = pref.volume / 100;
    src.buffer = cryBuffer;
    src.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }
  function sound(f, end, d, v = 0.06, type = "sine") {
    if (!ac || !pref.volume) return;
    v *= pref.volume / 100;
    let a = ac.createOscillator(),
      b = ac.createGain(),
      t = ac.currentTime;
    a.type = type;
    a.frequency.value = f;
    a.frequency.exponentialRampToValueAtTime(end, t + d);
    b.gain.value = v;
    b.gain.exponentialRampToValueAtTime(0.0001, t + d);
    a.connect(b).connect(ac.destination);
    a.start();
    a.stop(t + d);
  }
  document.addEventListener("visibilitychange", () =>
    audio?.volume(document.hidden || mode !== "play" ? 0 : pref.volume),
  );
  function menu(title, body, label) {
    syncTouch();
    audio?.volume(0);
    if (mode == "pause") {
      held = {};
    }
    document.exitPointerLock?.();
    cover.style.display = "grid";
    cover.innerHTML = L(
      shortcuts(
        "<b>09　 /　 Тіні дому</b><h1>" +
          title +
          "</h1>" +
          body +
          (["menu", "win", "lost"].includes(mode)
            ? '<select style="margin:auto;padding:8px;font-size:17px"><option>Легка</option><option>Середня</option><option>Важка</option></select>'
            : "") +
          "<button>" +
          label +
          (pref.touch
            ? "</button><small>◉ Рух　 •　 Огляд ☝　 •　 Ⅱ Пауза</small>"
            : "</button><small>W/S/A/D — Рух • 🖱 — Огляд • F — Двері • Ctrl — Присідання • Space — Кинути ключ • E — Дія • Esc — Пауза</small>"),
      ),
    );
    let sel = cover.querySelector("select");
    if (sel) sel.selectedIndex = diff;
    cover.querySelector("button").onclick = () => {
      if (sel) diff = sel.selectedIndex;
      if (mode === "pause") return resume();
      reset();
      resume("intro");
    };
    let extra = document.createElement("button");
    extra.textContent = L("Налаштування");
    extra.onclick = () => settings(false);
    if (mode == "pause") {
      cover.appendChild(extra);
      for (const [name, fn] of [
        ["Збереження", () => manager()],
        ["Головне меню", () => home()],
      ]) {
        const button = document.createElement("button");
        button.textContent = L(name);
        button.onclick = fn;
        cover.appendChild(button);
      }
    }
    if (["win", "lost"].includes(mode)) {
      saves.remove("auto");
      const button = document.createElement("button");
      button.textContent = L("Головне меню");
      button.onclick = home;
      cover.appendChild(button);
    }
  }
  function bedside() {
    const bed = desks.find((o) => o.name === "Ліжко");
    X = bed.x;
    Y = bed.y - 1;
    A = Math.atan2(8.5 - Y, 3.5 - X);
  }
  function nextNight() {
    pitch = 0;
    low = false;
    entry = hidden = motion = null;
    if (level) switchFloor(0);
    gear.on = false;
    impact = null;
    night++;
    X = cell.x;
    Y = cell.z + cell.landing;
    A = Math.PI / 2;
    m = spawnHunter();
    time = noise = scare = 0;
    seen = false;
    held = {};
    stamina = 1;

    story.taps = 0;
    if (story.total === 5) {
      gear.left = Math.max(gear.left, charge / 2);
      gear.on = true;
    }
    resume();
  }
  function say(s, t = 2) {
    tip = s;
    ttl = t;
  }
  function clearLine(x, y, u, v) {
    let n = D(u - x, v - y) * 15;
    for (let i = 1; i < n; i++)
      if (wall(x + ((u - x) * i) / n, y + ((v - y) * i) / n)) return false;
    return true;
  }
  function connected() {
    const a = flight(m.x, m.y),
      b = flight(X, Y);
    if (!a && !b) return m.level === level && clearLine(m.x, m.y, X, Y);
    if (!a && (m.level === 0 ? m.x >= 7 : m.x < 10)) return false;
    if (!b && (level === 0 ? X >= 7 : X < 10)) return false;
    if (Math.abs(m.y - 6.5) > 0.49 || Math.abs(Y - 6.5) > 0.49) return false;
    return (a || (m.x > 6 && m.x < 11)) && (b || (X > 6 && X < 11));
  }
  function sees() {
    let d = dist(m);
    return (
      d < (low ? 4 : 7) &&
      connected() &&
      (d < 1.6 || (X - m.x) * C(m.a) + (Y - m.y) * S(m.a) > d * 0.35)
    );
  }
  function act() {
    if (motion) return;
    if (hidden) {
      if (entry.t < 1.22) return;
      gesture("out", hidden, 0.85);
      sound(85, 240, 0.3);
      return;
    }
    let o = pick();
    if (!o) return;
    sound(450, 130, 0.2);
    if (o.k === "switch" || o.k === "route") {
      const route = o.route || o;
      if (o.k === "switch") {
        press(route, o.i);
        sound(route.solved ? 780 : 215, route.solved ? 1100 : 85, 0.22);
        return say(status(route), 0.65);
      }
      if (!route.solved) return say(status(route));
      if (route.id === "garage" && !gear.hammer)
        return say("Потрібно 🔨 • Майстерня");
      if (route.id === "cellar" && !gear.torch)
        return say("Потрібно 🔦 • Передпокій");
      if (
        route.id === "attic" &&
        hand !== "#36baff" &&
        !opened.includes("#36baff")
      )
        return say("Потрібно 🔵 • Ⅱ");
      gesture("escape", route, 1.35);
      sound(180, 42, 0.75);
      return;
    }
    if (o.k === "gear") {
      if (!o.taken) gesture("collect", o, 0.5);
      return;
    }
    if (o.k == "desk" || o.k == "key") {
      if (o.k == "desk" && !o.open) {
        gesture("drawer", o, 0.58);
        ttl = 0;
        sound(90, 190, 0.46, 0.045, "triangle");
        return;
      }
      if (o.fall) return;
      if (!o.color) return say("Порожньо", 0.8);
      if (hand) return say("Space • Кинути ключ");
      gesture("grab", o, 0.52);
      return;
    }
    if (o.k == "box") {
      enterLocker(o);
      return;
    }
    if (o.k == "note") {
      story.page = o.page || 0;
      read = true;
      mode = "note";
      return;
    }
    if (o.k == "exit") {
      if (hand === gold && !study.locked) return say("Space • Кинути ключ");
      if (hand === gold) return say("Золотий ключ → Кабінет");
      if (keys) {
        gesture("unlock", o, 0.47);
        opened.push(hand);
        hand = null;
        locks += keys;
        keys = 0;
        say("Замки " + locks + "/" + story.total);
        return;
      }
      if (!unlocked) {
        mode = "pad";
        input = "";
        return;
      }
      if (locks === story.total) {
        gesture("escape", o, 1.05);
        sound(170, 40, 0.75);
      } else say("Замки " + locks + "/" + story.total);
      return;
    }
    items.splice(items.indexOf(o), 1);
    ttl = 0;
  }
  let unlocked = false;
  const labels = {
    KeyW: "↑ Рух",
    KeyS: "↓ Рух",
    KeyA: "← Рух",
    KeyD: "→ Рух",
    ShiftLeft: "Біг",
    ControlLeft: "Присідання",
    KeyE: "⊙ Дія",
    KeyF: "Двері",
    KeyT: "Ліхтарик",
    KeyG: "Молоток",
    Space: "Кинути ключ",
    Escape: "Пауза",
    Enter: "Підтвердити",
  };
  const stock = Object.fromEntries(Object.keys(labels).map((k) => [k, k]));
  let binds = { ...stock },
    waitingKey = null;
  try {
    Object.assign(binds, JSON.parse(localStorage.getItem("ix.keys.1") || "{}"));
  } catch {}
  // Keep old custom layouts intact when introducing new actions.
  for (const action of ["KeyT", "KeyG"]) {
    if (
      Object.keys(binds).some((k) => k !== action && binds[k] === binds[action])
    )
      binds[action] = Array.from(
        "TGHLBQRUIOPJKZXCVNMASDFWEY",
        (c) => "Key" + c,
      ).find((c) => !Object.values(binds).includes(c));
  }
  function physical(code) {
    return code
      .replace(/^Key|^Digit/, "")
      .replace("Control", "Ctrl ")
      .replace("Shift", "Shift ")
      .replace("Escape", "Esc");
  }
  function cap(action) {
    if (pref.touch && ["KeyT", "KeyF", "KeyG"].includes(action)) return "";
    return physical(binds[action]);
  }
  function savedKeys() {
    try {
      localStorage.setItem("ix.keys.1", JSON.stringify(binds));
    } catch {}
  }
  function bindKey(action, code) {
    const conflict = Object.keys(binds).find((k) => binds[k] === code);
    if (conflict) binds[conflict] = binds[action];
    binds[action] = code;
    held = {};
    savedKeys();
  }
  function logical(e) {
    let k = Object.keys(binds).find((k) => binds[k] === e.code);
    if (k) return k;
    if ((e.key == "є" || e.key == "Є") && binds.KeyE == "KeyE") return "KeyE";
    if (e.code == "ShiftRight" && binds.ShiftLeft == "ShiftLeft")
      return "ShiftLeft";
    if (e.code == "ControlRight" && binds.ControlLeft == "ControlLeft")
      return "ControlLeft";
    if (e.code == "Escape") return "Escape";
    return "";
  }
  function mobileHints(s) {
    return s
      .replaceAll("W / S", "↕")
      .replace(/(🔦|🔨) [TG] — /gu, "$1 ")
      .replace("F — Відмички", "🔓 Відмички")
      .replace(
        /\b(W \/ S|E|F|T|G|Space|Shift|Ctrl|Esc|Enter)\b/g,
        (k) =>
          ({
            "W / S": "↕",
            E: "⊙",
            F: "🚪",
            G: "🔨",
            T: "🔦",
            Space: "🔑↓",
            Shift: "Біг",
            Ctrl: "Присідання",
            Esc: "✕",
            Enter: "✓",
          })[k],
      );
  }
  function shortcuts(s) {
    if (pref.touch)
      return mobileHints(
        s
          .replaceAll("W / S", "↕")
          .replaceAll("🔦 T", "T")
          .replaceAll("🔨 G", "G"),
      );
    return s.replace(/\b(W|S|A|D|E|F|T|G|Space|Shift|Ctrl|Esc|Enter)\b/g, (k) =>
      cap(
        {
          Shift: "ShiftLeft",
          Ctrl: "ControlLeft",
          Esc: "Escape",
          Enter: "Enter",
          Space: "Space",
        }[k] || "Key" + k,
      ),
    );
  }
  function bindingsPage() {
    waitingKey = null;
    panel(
      "Керування",
      '<small>🖱　Огляд　 •　 ESC ✕</small><article class="binds">' +
        Object.keys(labels)
          .map(
            (k) =>
              "<div>" +
              labels[k] +
              '<button data-bind="' +
              k +
              '">' +
              cap(k) +
              "</button></div>",
          )
          .join("") +
        '</article><button id="resetkeys">Відновити стандартні</button><button id="back">Назад</button>',
    );
    for (let b of cover.querySelectorAll("[data-bind]"))
      b.onclick = () => {
        for (let item of cover.querySelectorAll("[data-bind]"))
          item.textContent = cap(item.dataset.bind);
        waitingKey = b.dataset.bind;
        b.textContent = "⌨ …";
        b.blur();
      };
    by("resetkeys").onclick = () => {
      binds = { ...stock };
      savedKeys();
      bindingsPage();
    };
    by("back").onclick = () => {
      waitingKey = null;
      settings(true);
    };
  }
  function keyboard(e) {
    if (waitingKey) {
      e.preventDefault();
      if (e.repeat) return;
      if (e.code != "Escape") {
        if (
          !/^(Key[A-Z]|Digit[0-9]|Space|Enter|Shift(Left|Right)|Control(Left|Right)|Arrow(Left|Right|Up|Down)|Numpad[0-9]|Quote|Period|Comma|Slash|Semicolon|BracketLeft|BracketRight|Minus|Equal)$/.test(
            e.code,
          )
        )
          return;
        if (waitingKey == "Enter" && /Digit|Numpad/.test(e.code)) return;
        if (binds.Enter === e.code && /Digit|Numpad/.test(binds[waitingKey]))
          return;
        bindKey(waitingKey, e.code);
      }
      bindingsPage();
      return;
    }
    if (e.repeat) return;
    if (e.code == "Escape" && by("back")) {
      by("back").onclick();
      return;
    }
    dispatch(logical(e), e);
  }
  // Native back is independent of the player's keyboard bindings.
  window.ninthBack = () => {
    if (waitingKey) {
      waitingKey = null;
      bindingsPage();
    } else if (by("back")) by("back").onclick();
    else if (mode === "pause") resume();
    else if (mode === "menu") return false;
    else if (mode === "lost" || mode === "win" || mode === "retry") home();
    else if (mode !== "caught") {
      dispatch("Escape", { code: "Escape", touch: true });
      syncTouch();
      if (mode === "play") lockView();
    }
    return true;
  };
  function dispatch(k, e) {
    if (mode === "intro" || mode === "retry") {
      if (k === "Escape") {
        checkpoint();
        home();
        return;
      }
      if (k === "KeyE") {
        e.preventDefault?.();
        sceneAction();
      }
      return;
    }
    if (mode == "note") {
      mode = "play";
      return;
    }
    if (mode == "pad") {
      if (e.code == "Escape") mode = "play";
      else if (e.code == "Backspace") input = input.slice(0, -1);
      else if (/^\d$/.test(e.key) && input.length < 4) input += e.key;
      else if (k == "Enter") {
        const ok = input === story.codes[story.done];
        if (ok) story.done++;
        unlocked = story.done === story.codes.length;
        mode = "play";
        say(ok ? "Код ✓ • E" : "Неправильний код");
        sound(ok ? 650 : 90, 150, 0.4);
      }
      return;
    }
    if (mode != "play" || !k || e.metaKey || e.altKey) return;
    e.preventDefault?.();
    if (!e.touch) held[k] = true;
    if (k == "Escape") {
      mode = "pause";
      checkpoint();
      menu("Пауза", "", "Продовжити");
      return;
    }
    if (motion) return;
    if (k == "KeyE") act();
    if (!hidden) {
      if (k === "KeyT") {
        if (!gear.torch) return say("Ліхтарик ✕");
        if (!gear.left) return say("Батарейки ✕");
        gear.on = !gear.on;
        sound(610, 220, 0.065);
      }
      if (k === "KeyG" && !flight(X, Y)) {
        if (!gear.hammer) return say("Молоток ✕");
        const door = doorway();
        if (!door?.shut || door.f !== 0) return say("Молоток → Двері");
        gesture("hammer", door, 0.72);
      }
      if (k == "KeyF" && !flight(X, Y)) toggle();
      if (k == "Space") drop();
      if (k == "ControlLeft") low = !low;
    }
  }
  window.onkeydown = keyboard;
  window.onkeyup = (e) => (held[logical(e)] = false);
  window.onblur = () => (held = {});

  let motion = null;
  function gesture(kind, obj, duration) {
    motion = { kind, obj, t: 0, duration, start: hand };
  }
  function animateAction(dt) {
    if (!motion) return;
    const q = motion;
    q.t = Math.min(1, q.t + dt / q.duration);
    if (q.kind === "collect" && !q.obj.taken && q.t >= 0.44) {
      const o = q.obj;
      o.taken = true;
      if (o.type === "battery") {
        if (gear.torch && !gear.left) gear.left = charge;
        else gear.battery++;
      } else gear[o.type] = true;
      if (o.type === "torch") gear.left = charge;
      sound(520, 890, 0.14);
      say(
        gearNames[o.type] +
          " ✓" +
          ({
            torch: " • T",
            hammer: " • G → Двері • ШУМ",
            pick: " • F → Кабінет",
          }[o.type] || ""),
      );
    }
    if (
      (q.kind === "hammer" || q.kind === "pick") &&
      !q.used &&
      q.t >= (q.kind === "pick" ? 0.87 : 0.5)
    ) {
      q.used = true;
      const door = q.obj;
      if (door.shut && door.f === 0) {
        if (q.kind === "hammer") {
          sound(210, 30, 0.4, 0.14, "square");
          impact = { x: X, y: Y, level };
          say("Молоток • ШУМ");
        } else {
          sound(390, 710, 0.09, 0.03);
          gear.pick = false;
          say("Кабінет ✓");
        }
        if (door.locked) {
          door.locked = false;
          away(door, X, Y);
          door.shut = false;
        }
      }
    }
    if (q.kind == "drawer") {
      q.obj.slide = progress(q.t, 0.24, 0.89);
      if (q.t >= 0.89 && !q.obj.open) {
        q.obj.open = true;
        if (!q.obj.color) say("Порожньо", 0.8);
      }
    }
    if (q.kind == "grab" && q.t >= 0.44 && q.obj.color) {
      hand = q.obj.color;
      keys = 1;
      q.obj.color = null;
      if (q.obj.k == "key") items.splice(items.indexOf(q.obj), 1);
      sound(860, 410, 0.14, 0.045);
      say(hand === gold ? "Золотий ключ • Кабінет" : "Ключ від виходу");
    }
    if (q.kind == "out" && q.t >= 1) {
      A = entry.out;
      pitch = 0;
      entry = null;
      hidden = null;
      seen = false;
      ttl = 0;
      sound(120, 50, 0.18);
    }
    if (q.t >= 1) {
      motion = null;
      if (q.kind == "escape") {
        mode = "win";
        menu("Втеча вдалася", "✓ " + (q.obj.name || "Вихід"), "Ще раз");
        sound(250, 900, 1);
      }
    }
  }
  function exitOverlay() {
    let p = motion.t,
      k = progress(p, 0.23, 0.95);
    g.save();
    g.globalAlpha = k;
    let sky = g.createLinearGradient(0, 0, 0, 450);
    sky.addColorStop(0, "#7596ab");
    sky.addColorStop(0.6, "#ffe9b0");
    sky.addColorStop(1, "#595648");
    rect(0, 0, 800, 450, sky);
    for (let i = 0; i < 14; i++) {
      let x = i * 66;
      tri(x, 90 + 65 * S(i * 4), x - 72, 360, x + 65, 360, "#344542");
    }
    tri(400, 305, 130, 450, 690, 450, "#a39175");

    g.restore();
  }
  let beat = 0;
  function doorState(o, l) {
    return l === level ? o : levels[l].state[doors.indexOf(o)];
  }
  function openCell(x, y, l) {
    if (base(x, y, l) || flight(x, y)) return false;
    const door = doorAt(x, y);
    if (door && doorState(door, l).locked) return false;
    return !levels[l].list.some(
      (o) =>
        (o.k === "box" || o.k === "desk") &&
        Math.abs(x - o.x) < o.rx &&
        Math.abs(y - o.y) < o.ry,
    );
  }
  function direct(target) {
    const n = Math.ceil(D(target.x - m.x, target.y - m.y) * 18);
    for (let i = 1; i <= n; i++) {
      const x = m.x + ((target.x - m.x) * i) / n,
        y = m.y + ((target.y - m.y) * i) / n;
      if (!openCell(x, y, m.level)) return false;
      const o = doorAt(x, y);
      if (o && doorState(o, m.level).f === 1) {
        const panel = { ...o, ...doorState(o, m.level) };
        setAngle(panel, 1);
        if (touches(panel, x, y, 0.06)) return false;
      }
    }
    return true;
  }
  function hunt(dt, target) {
    if (!target) return;
    const step = waypoint(m, target, openCell, flight, direct);
    if (!step) {
      m.behavior = "patrol";
      m.goal = null;
      return;
    }
    const dx = step.x - m.x,
      dy = step.y - m.y,
      d = D(dx, dy);
    if (d < 0.001) return;
    m.a = Math.atan2(dy, dx);
    const pace =
      m.tracking || m.alert > 0
        ? speed[diff]
        : Math.min(speed[diff], m.behavior === "search" ? 1.65 : 1.12);
    const travel = Math.min(d, dt * pace);
    const x = m.x + C(m.a) * travel,
      y = m.y + S(m.a) * travel;
    const o = doorAt(x, y);
    if (o) {
      const door = doorState(o, m.level);
      if (door.locked) return;
      if (door.shut && door.f === 0) {
        away(door, m.x, m.y);
        m.pushAt = time;
        door.shut = false;
        if (m.level === level) sound(115, 40, 0.35);
      }
      if (door.f < 1 || door.shut) return;
    }
    if (flight(m.x, m.y) && !flight(x, y)) m.level = Number(x >= 10);
    m.stride = travel / dt;
    const before = m.phase;
    m.phase = (m.phase + travel / (m.stride > 2 ? 2.45 : 1.55)) % 1;
    m.x = x;
    m.y = y;
    if (
      Math.floor(before * 2 + 0.5) !==
      Math.floor((m.phase + (m.phase < before ? 1 : 0)) * 2 + 0.5)
    )
      audio?.foot(m, X, Y, A, level, hidden);
  }
  function update(dt) {
    for (const o of items)
      if (o.fall)
        fall(o, dt, (v) => {
          sound(1650, 880, 0.13, 0.025 * v, "triangle");
          sound(2800, 1850, 0.075, 0.012 * v);
        });
    animateAction(dt);
    if (mode != "play" || motion?.kind == "escape") return;
    if (motion?.kind == "out" && sees()) seen = true;
    if (hidden && entry && entry.t < 1.22) {
      entry.t += dt;
      if (entry.t < 0.85 && sees()) seen = true;
      if (entry.t >= 1.22) sound(115, 38, 0.22, 0.09);
    }
    m.stride = 0;
    swing(dt);
    time += dt;
    if (gear.on && !hidden) {
      gear.left = Math.max(0, gear.left - dt);
      if (!gear.left) {
        if (gear.battery) {
          gear.battery--;
          gear.left = charge;
        } else {
          gear.on = false;
          say("Батарейки ✕");
        }
      }
    }
    ttl -= dt;
    const h = (k) => +!!held[k];
    const u = h("KeyW") - h("KeyS") + (touch?.y || 0);
    const v = h("KeyD") - h("KeyA") + (touch?.x || 0);
    running =
      !low &&
      !hidden &&
      stamina > 0.02 &&
      !!(h("ShiftLeft") || h("ShiftRight") || touch?.sprint) &&
      D(u, v) > 0.01;
    stamina = Math.min(1, Math.max(0, stamina + dt * (running ? -0.35 : 0.15)));
    const oldX = X,
      oldY = Y;
    noise -= dt;
    if (!hidden && (!motion || motion.kind == "door")) {
      armTurn += (turnKick - armTurn) * (1 - Math.exp(-19 * dt));
      turnKick *= Math.exp(-8 * dt);
      let s = (dt * (running ? 3.9 : low ? 1.05 : 2.05)) / Math.max(1, D(u, v)),
        dx = (C(A) * u - S(A) * v) * s,
        dy = (S(A) * u + C(A) * v) * s;
      movePlayer(dx, dy);
    }
    const walk = flight(X, Y) ? 0 : D(X - oldX, Y - oldY);
    audio?.advance(time, dt, walk, low, running);
    let heard = null;
    const stairs = flight(X, Y);
    const point = { x: X, y: Y, level: stairs ? Number(X > 8.5) : level };
    if (running && noise <= 0) {
      noise = 0.36;
      sound(115, 38, 0.13, 0.09);
      if (
        time >= 4 &&
        dist(m) < 10 &&
        (stairs || flight(m.x, m.y) || level === m.level)
      )
        heard = point;
    }
    if (time < 4) return;
    if (impact) {
      heard = impact;
      impact = null;
    }
    const visible = (hidden ? seen : sees()) ? point : null;
    if (!visible && !heard && m.goal && flight(m.goal.x, m.goal.y)) {
      m.goal = { x: m.goal.level ? 10.5 : 6.5, y: 6.5, level: m.goal.level };
    }
    hunt(
      dt,
      decide(m, dt, visible, heard, doorState(study, 0).locked, openCell),
    );
    if (
      (m.level === level || stairs || flight(m.x, m.y)) &&
      dist(m) < 5 &&
      (beat -= dt) < 0
    ) {
      sound(82, 34, 0.24, 0.14);
      beat = 0.18 + dist(m) * 0.15;
    }
    if (dist(m) < 0.67 && (!hidden || seen) && connected()) {
      mode = "caught";
      motion = null;
      seen = !!hidden && seen;
      hidden = null;
      cue = 0;
      if (seen) {
        scare = 0;
        sound(350, 48, 0.5, 0.075, "triangle");
        return;
      }
      scare = 0;
      cry();
    }
  }
  function rect(x, y, w, h, col) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  }
  function oval(x, y, w, h, col) {
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, 7);
    g.fill();
  }
  function tri(x, y, a, b, u, v, col) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(a, b);
    g.lineTo(u, v);
    g.fill();
  }
  function baseCell(x, y) {
    return M[y][x] == "#";
  }
  const doors = [],
    doorAt = (x, y) =>
      doors.find((o) => o.x == Math.floor(x) && o.y == Math.floor(y));
  for (let y of [2, 6, 10])
    for (let x of [5, 11]) if (!baseCell(x, y)) doors.push({ x, y });
  for (let y of [4, 8])
    for (let x of [3, 8, 13]) if (!baseCell(x, y)) doors.push({ x, y });
  let diff = 1,
    hand = null,
    low = false,
    pitch = 0,
    near,
    opened = [],
    speed = [1, 3.55, 4.55],
    base = (x, y, l = level) =>
      M[Math.floor(y)]?.[Math.floor(x)] !== "." && !routeAt(x, y, l);
  let lockers = [];
  function lockerSkin(face) {
    let cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    let t = cv.getContext("2d");
    function block(x, y, w, h, color) {
      t.fillStyle = color;
      t.fillRect(x, y, w, h);
    }
    block(0, 0, 256, 256, ["#386064", "#253d42", "#192e34"][face]);
    for (let x of [3, 245]) {
      block(x, 0, 7, 256, "#101e23");
      block(x + 1, 0, 2, 256, "#829691");
    }
    for (let y of [2, 246]) block(0, y, 256, 6, "#162a2e");
    if (!face) {
      block(14, 9, 228, 235, "#0b171b");
      block(18, 11, 220, 231, "#427174");
      for (let j = 0; j < 6; j++) {
        block(52, 47 + 6 * j, 150, 3, "#102326");
        block(52, 50 + 6 * j, 150, 1, "#709493");
      }
      block(83, 22, 90, 17, "#d7cba8");
      t.fillStyle = "#19282a";
      t.font = "bold 14px sans-serif";
      t.fillText(L("Шафа"), 88, 35, 78);
      block(189, 116, 29, 44, "#1b3338");
      block(194, 118, 15, 37, "#d7b97e");
      for (let j of [27, 190]) block(12, j, 12, 25, "#98a499");
    } else for (let x of [36, 209]) block(x, 7, 9, 238, "#101d2244");
    for (let i = 0; i < 5000; i++)
      block(
        256 * Math.random(),
        256 * Math.random(),
        1,
        4 * Math.random(),
        Math.random() < 0.5 ? "#0002" : "#fff1",
      );
    return cv;
  }
  const skins = [0, 1, 2].map(lockerSkin);
  function solid(x, y) {
    return (
      wall(x, y) ||
      furniture.some(
        (o) => Math.abs(x - o.x) < o.rx && Math.abs(y - o.y) < o.ry,
      )
    );
  }
  function hitLocker(o, x, y, a, b) {
    let u = x - o.x,
      v = y - o.y;
    if ((!a && Math.abs(u) >= o.rx) || (!b && Math.abs(v) >= o.ry)) return;
    let tx = a ? (-Math.sign(a) * o.rx - u) / a : -Infinity,
      ty = b ? (-Math.sign(b) * o.ry - v) / b : -Infinity;
    let d = Math.max(tx, ty);
    if (
      d <= 0 ||
      d >
        Math.min(
          a ? (Math.sign(a) * o.rx - u) / a : Infinity,
          b ? (Math.sign(b) * o.ry - v) / b : Infinity,
        )
    )
      return;
    let nx = tx > ty ? -Math.sign(a) : 0,
      ny = tx > ty ? 0 : -Math.sign(b),
      dot = nx * o.fx + ny * o.fy;
    return {
      d,
      far: Math.min(
        a ? (Math.sign(a) * o.rx - u) / a : Infinity,
        b ? (Math.sign(b) * o.ry - v) / b : Infinity,
      ),
      face: dot > 0 ? 0 : dot < 0 ? 2 : 1,
      p: 0.5 + ((nx * (v + d * b)) / o.ry - (ny * (u + d * a)) / o.rx) * 0.5,
    };
  }
  function furnish() {
    lockers = items.filter((o) => o.k == "box");
    lockers.forEach((o, j) => {
      let [fx, fy] = [
        [-1, 0],
        [1, 0],
        [0, 1],
        [-1, 0],
        [1, 0],
        [-1, 0],
      ][j];
      Object.assign(o, { fx, fy, rx: fx ? 0.29 : 0.38, ry: fy ? 0.29 : 0.38 });
    });

    doors.forEach((o) => {
      o.shut = true;
      o.locked = o === study;
      setAngle(o, 0);
    });

    hand = null;
    opened = [];
    pitch = 0;
    low = false;
    items = items.filter((o) => o.k != "key");
    let amber = Math.floor(Math.random() * 2),
      red = 2,
      blue = 3 + Math.floor(Math.random() * 3);
    let list = [
      ["Тумбочка", 1, 11],
      ["Шухляда", 1, 3],
      ["Шухляда", 14, 9],
      ["Ванна", 15, 3],
      ["Шухляда", 9, 3],
      ["Полиця", 1, 7],
      ["Ліжко", 2, 11],
      ["Полиця", 14, 7],
    ];
    list.forEach(([name, x, y], i) =>
      items.push({
        k: "desk",
        name,
        x: x + 0.5,
        y: y + 0.5,
        color:
          i === amber
            ? gold
            : i === red
              ? "#ff4337"
              : i === blue
                ? "#36baff"
                : null,
        open: !["Шухляда", "Тумбочка"].includes(name),
      }),
    );
    desks = items.filter((o) => o.k == "desk");
    desks.forEach((o, j) => {
      let [fx, fy] = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
        [1, 0],
        [0, -1],
        [0, -1],
      ][j];
      Object.assign(o, {
        fx,
        fy,
        rx: fx ? 0.32 : 0.43,
        ry: fy ? 0.32 : 0.43,
        height: j == 6 ? 0.21 : 0.27,
      });
    });
    furniture = lockers.concat(desks);
    items[0].y = 1.001;
  }
  const gold = "#ffd238",
    study = doors.find((o) => o.x == 13 && o.y == 8);

  function setAngle(o, f) {
    o.f = f;
    let a = (f * f * (3 - 2 * f) * Math.PI) / 2;
    let h = o.y == 4 || o.y == 8,
      k = o.sign || 1;
    o.u = h ? C(a) : k * S(a);
    o.v = h ? k * S(a) : C(a);
    o.cx = o.x + (h ? 0.045 : 0.5) + 0.472 * o.u;
    o.cy = o.y + (h ? 0.5 : 0.045) + 0.472 * o.v;
  }
  function away(o, x, y) {
    o.sign = (o.y == 4 || o.y == 8 ? y - o.y : x - o.x) > 0.5 ? -1 : 1;
  }
  function touches(o, x, y, r) {
    let dx = x - o.cx,
      dy = y - o.cy;
    if (Math.abs(dx) > 0.5 + r || Math.abs(dy) > 0.5 + r) return false;
    let along = Math.max(0, Math.abs(dx * o.u + dy * o.v) - plank.rx),
      across = Math.max(0, Math.abs(dy * o.u - dx * o.v) - plank.ry);
    return along * along + across * across <= r * r;
  }
  function flight(x, y) {
    return x >= 7 && x < 10 && y >= 6 && y < 7;
  }
  function rise(x) {
    return Math.max(0, Math.min(1, (x - 7) / 3));
  }

  function walkable(x, y) {
    if (x > 6.86 && x < 10.14 && y > 5.86 && y < 7.14) {
      if (y < 6.15 || y > 6.85) return false;
      if (!flight(X, Y) && ((level === 0 && X >= 10) || (level === 1 && X < 7)))
        return false;
    }

    let r = 0.15;
    for (let a of [-r, r])
      for (let b of [-r, r]) if (base(x + a, y + b)) return false;
    return (
      !doors.some((o) => touches(o, x, y, r)) &&
      !furniture.some(
        (o) => Math.abs(x - o.x) < o.rx + r && Math.abs(y - o.y) < o.ry + r,
      )
    );
  }
  function movePlayer(dx, dy) {
    let n = Math.max(1, Math.ceil(D(dx, dy) / 0.035));
    for (let i = 0; i < n; i++) {
      let was = flight(X, Y),
        old = X;
      if (walkable(X + dx / n, Y)) X += dx / n;
      if (was && Math.floor((old - 7) * 5) != Math.floor((X - 7) * 5))
        sound(95, 40, 0.1, 0.032);
      if (was && !flight(X, Y) && level !== Number(X >= 10))
        switchFloor(1 - level);
      if (walkable(X, Y + dy / n)) Y += dy / n;
    }
  }
  function swing(dt) {
    for (let o of doors) {
      const other = doorState(o, 1 - level);
      other.f = Math.max(
        0,
        Math.min(1, other.f + (other.shut ? -1 : 1) * dt * 3),
      );
      if (motion?.kind == "door" && motion.obj === o && motion.t < 0.31)
        continue;
      let before = o.f,
        next = Math.max(0, Math.min(1, before + (o.shut ? -1 : 1) * dt * 3));
      if (next === before) continue;
      setAngle(o, next);
      if (touches(o, X, Y, 0.149)) {
        setAngle(o, before);
        if (o.shut) o.shut = false;
      }
    }
  }
  const plank = { x: 0, y: 0, rx: 0.484, ry: 0.043, fx: 0, fy: 1 };
  function doorRay(o, a, b) {
    let x = X - o.cx,
      y = Y - o.cy;
    if (x * a + y * b > 1) return;
    return hitLocker(
      plank,
      x * o.u + y * o.v,
      y * o.u - x * o.v,
      a * o.u + b * o.v,
      b * o.u - a * o.v,
    );
  }
  function blocked(x, y) {
    return doors.some((o) => touches(o, x, y, 0));
  }
  function doorway() {
    return doors.find((o) => {
      let dx = o.x + 0.5 - X,
        dy = o.y + 0.5 - Y;
      return (
        D(dx, dy) < 1.86 &&
        ((dx * C(A) + dy * S(A) > 0.04 &&
          Math.abs(dx * S(A) - dy * C(A)) < 0.84) ||
          !!doorRay(o, C(A), S(A)))
      );
    });
  }
  function toggle() {
    let o = doorway();
    if (!o || (o.f > 0 && o.f < 1)) return;
    if (o.shut) away(o, X, Y);
    if (!o.shut) {
      for (let f = 0; f <= 1; f += 0.04) {
        setAngle(o, f);
        if (
          touches(o, X, Y, 0.155) ||
          (m.level === level && touches(o, m.x, m.y, 0.1))
        ) {
          setAngle(o, 1);
          return say("Відійди від дверей");
        }
      }
      setAngle(o, 1);
    }
    if (o.locked) {
      if (hand !== gold && gear.pick) {
        gesture("pick", o, 1.65);
        return;
      }
      if (hand !== gold) return say("Кабінет • Золотий ключ");
      o.locked = false;
      keys = 0;
      hand = null;
      say("Кабінет ✓");
    }
    gesture("door", o, 0.53);
    o.shut = !o.shut;
    sound(180, 42, 0.35);
    if (o !== study) ttl = 0;
  }
  function drop() {
    if (flight(X, Y)) return say("↑ 2 / ↓ 1");
    if (!hand) return;
    let r = 0,
      rest = 0;
    for (let i = 1; i <= 20; i++) {
      const d = i * 0.04,
        x = X + d * C(A),
        y = Y + d * S(A);
      if (flight(x, y) || doorAt(x, y) || !clearLine(X, Y, x, y)) break;
      const desk = desks.find(
        (o) => Math.abs(x - o.x) < o.rx && Math.abs(y - o.y) < o.ry,
      );
      if (desk) {
        if (
          !low &&
          !desk.color &&
          ["Шухляда", "Тумбочка", "Полиця"].includes(desk.name)
        ) {
          const along = (desk.x - X) * C(A) + (desk.y - Y) * S(A);
          if (
            along <= 1.05 &&
            D(desk.x - X - along * C(A), desk.y - Y - along * S(A)) < 0.13
          ) {
            r = along;
            rest = 0.27;
          }
        }
        break;
      }
      if (items.some((o) => o.k === "note" && D(x - o.x, y - o.y) < 0.31))
        break;
      if (walkable(x, y) && !solid(x, y)) r = d;
      else if (
        lockers.some(
          (o) =>
            Math.abs(x - o.x) < o.rx + 0.1 && Math.abs(y - o.y) < o.ry + 0.1,
        )
      )
        break;
    }
    if (doorAt(X + r * C(A), Y + r * S(A))) return say("Двері");
    items.push({
      k: "key",
      x: X,
      y: Y,
      color: hand,
      rest,
      fall: {
        x: X,
        y: Y,
        endX: X + r * C(A),
        endY: Y + r * S(A),
        age: 0,
        h: low ? 0.21 : 0.42,
        v: 0.19,
      },
    });
    keys = 0;
    hand = null;

    if (!rest) say("Ключ на підлозі", 0.7);
  }
  let turnKick = 0,
    armTurn = 0;
  function lockView() {
    if (pref.touch || mode != "play" || document.pointerLockElement === c)
      return;
    try {
      c.requestPointerLock?.()?.catch?.(() => {});
    } catch {}
  }
  c.onclick = lockView;
  function rotateView(delta) {
    A += delta;
    turnKick = Math.max(-1, Math.min(1, turnKick + delta * 2.7));
  }
  function mouseLook(e) {
    if (
      hidden ||
      (motion && motion.kind != "door") ||
      mode != "play" ||
      (document.pointerLockElement !== c && e.target !== c)
    )
      return;
    aimDelta((e.movementX || 0) * 0.003, ((e.movementY || 0) * 0.65) / 465);
  }
  function aimDelta(dx, dy) {
    if (hidden || (motion && motion.kind !== "door") || mode !== "play") return;
    rotateView((dx * pref.sense) / 100);
    pitch = Math.max(
      -655,
      Math.min(
        615,
        pitch - ((dy * 465 * pref.sense) / 100) * (pref.invert ? -1 : 1),
      ),
    );
  }
  document.addEventListener("mousemove", mouseLook);
  function cat() {
    if (frames[0].naturalWidth) g.drawImage(frames[0], -35, -50, 70, 100);
  }
  let cue = 0;
  let stainScreen;
  function stains() {
    if (stainScreen) return stainScreen;
    let cv = document.createElement("canvas");
    cv.width = 800;
    cv.height = 450;
    let ctx = cv.getContext("2d"),
      im = ctx.createImageData(800, 450),
      p = im.data;
    let seed = 3819,
      noise = Array.from(
        { length: 65536 },
        () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
      );
    function n(x, y) {
      let a = Math.floor(x),
        b = Math.floor(y),
        u = x - a,
        v = y - b,
        k = (a + 256 * b) & 65535;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      return (
        (1 - v) * (noise[k] * (1 - u) + noise[(k + 1) & 65535] * u) +
        v * (noise[(k + 256) & 65535] * (1 - u) + noise[(k + 257) & 65535] * u)
      );
    }
    for (let y = 0; y < 450; y++)
      for (let x = 0; x < 800; x++) {
        let i = (y * 800 + x) * 4,
          r = ((x - 400) / 490) ** 2 + ((y - 225) / 300) ** 2;
        let f =
          0.56 * n(x / 86, y / 80) +
          0.27 * n(x / 33, y / 31) +
          0.12 * n(x / 11, y / 10) +
          0.05 * n(x / 4, y / 4);
        let l = Math.max(0, Math.min(1, (f - 0.29) * 3.1)) * (1 - 0.73 * r);
        p[i] = 7 + 126 * l + noise[i & 65535] * 4;
        p[i + 1] = 1 + 3 * l;
        p[i + 2] = 4 + 8 * l;
        p[i + 3] = 255;
      }
    ctx.putImageData(im, 0, 0);
    return (stainScreen = cv);
  }
  function abduction() {
    const t = scare,
      ease = (a, b) => {
        let f = Math.max(0, Math.min(1, (t - a) / (b - a)));
        return f * f * (3 - 2 * f);
      };
    let open = ease(0.08, 0.58),
      grab = ease(0.45, 1.04),
      pull = ease(1, 1.56),
      bite = ease(1.75, 2.13);
    if (t > 0.5 && cue == 0) {
      sound(92, 35, 0.6, 0.17);
      cue++;
    }
    if (t > 1.02 && cue == 1) {
      sound(200, 45, 0.4, 0.09, "triangle");
      cue++;
    }
    if (t > 1.78 && cue == 2) {
      cry();
      cue++;
    }
    if (t > 2.12 && cue == 3) {
      sound(112, 25, 0.22, 0.14, "square");
      cue++;
    }
    hud.textContent = msg.textContent = "";
    g.save();
    g.translate(400 + pull * 9 * S(39 * t), 225 + 15 * S(6 * t) * pull);
    g.rotate(-0.08 * pull + 0.04 * bite);
    if (world.attack) world.attack(t, grab, pull, bite);
    else {
      rect(-520, -320, 1040, 640, "#110f13");
      let size = 5.1 + 3.8 * pull + 23 * bite;
      g.save();
      g.translate(0, size * (30 - 7 * bite) - 52 + 46 * pull);
      g.scale(size, size);
      cat();
      g.restore();
      for (let j of [-1, 1]) {
        g.save();
        g.scale(j, 1);
        let x = 108 + 112 * grab - 84 * pull,
          y = 91 + 83 * grab + 69 * pull;
        g.strokeStyle = "#322b2a";
        g.lineCap = "round";
        g.lineWidth = 28 + grab * 57;
        g.beginPath();
        g.moveTo(70, 62);
        g.lineTo(x + 55, y - 24);
        g.lineTo(x, y);
        g.stroke();
        g.translate(x, y);
        g.scale(1 + grab * 2, 1 + grab * 2);
        oval(0, 0, 20, 23, "#655049");
        for (let f = 0; f < 4; f++) {
          g.save();
          g.translate(-8, -15 + f * 10);
          g.rotate(0.38 - 0.19 * f - 0.8 * pull);
          oval(-16, 0, 21, 5, "#937568");
          tri(-33, -4, -33, 4, -47, 5, "#d7c6a9");
          g.restore();
        }
        g.restore();
      }
    }
    for (let j of [-1, 1]) {
      g.save();
      g.scale(j, 1);
      let x = 380 * open + 180 * pull;
      g.drawImage(skins[0], x, -320, 520, 640);
      rect(x, -320, 10, 640, "#122022");
      g.restore();
    }
    if (bite > 0) {
      oval(0, 0, 380 * bite, 230 * bite, "#100507");
      for (let j of [-1, 1])
        for (let i = -6; i <= 6; i++) {
          let x = i * 59 * bite,
            y = j * (215 - 110 * bite);
          tri(
            x - 28,
            y,
            x + 28,
            y,
            x,
            y - j * (65 + 35 * (Math.abs(i) == 4)) * bite,
            "#cfbda0",
          );
        }
    }
    g.restore();
    g.globalAlpha = ease(2.07, 2.19);
    g.drawImage(stains(), 0, 0);
    g.globalAlpha = 1;
  }

  let desks = [],
    furniture = [],
    entry = null;
  function state() {
    return {
      hand,
      gear,
      diff,
      story,
      sceneTime,
      releaseTime,
      tug,
      armTurn,
      running,
      held,
      walking: !!(touch?.x || touch?.y),
      X,
      Y,
      A,
      pitch,
      low,
      mode,
      level,
      levels,
      M,
      doors,
      m,
      items,
      hidden,
      entry,
      motion,
      pref,
      lang,
      L,
      opened,
      unlocked,
      time,
    };
  }
  function pick() {
    return mode === "play" && !motion && !hidden && !flight(X, Y)
      ? world.pick(state())
      : null;
  }
  function enterLocker(o) {
    entry = { t: 0, a: A, p: pitch, out: Math.atan2(o.fy, o.fx) };
    hidden = o;
    seen = sees();
    ttl = 0;
    sound(290, 85, 0.42, 0.045, "triangle");
  }
  function progress(t, a, b) {
    let f = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return f * f * (3 - 2 * f);
  }
  function lockerFrame() {
    if (motion?.kind == "out") {
      let save = [X, Y, A, pitch],
        k = progress(motion.t, 0.2, 0.91);
      X = hidden.x + (X - hidden.x) * k;
      Y = hidden.y + (Y - hidden.y) * k;
      A = entry.out;
      pitch = -24 * S(k * Math.PI);
      renderView();
      [X, Y, A, pitch] = save;
      return;
    }
    let t = entry.t,
      k = progress(t, 0.22, 0.85),
      open = progress(t, 0, 0.38),
      close = progress(t, 0.88, 1.22);
    let o = hidden,
      save = [X, Y, A, pitch];
    X += (o.x - X) * k;
    Y += (o.y - Y) * k;
    let turn = entry.out - entry.a;
    A = entry.a + Math.atan2(S(turn), C(turn)) * progress(t, 0.4, 0.87);
    pitch = entry.p * (1 - k) + S(Math.PI * k) * 26;
    renderView();
    [X, Y, A, pitch] = save;
  }
  function lockerOverlay() {
    if (motion?.kind == "out") {
      let t = motion.t,
        k = progress(t, 0, 0.49),
        f = progress(t, 0.24, 0.82);
      g.save();
      g.globalAlpha = 1 - f;
      rect(0, 0, 145 * (1 - f), 450, "#070d10");
      rect(655 + 145 * f, 0, 145 * (1 - f), 450, "#070d10");
      g.translate(145 * (1 - f), 0);
      g.scale(Math.max(0.001, 1 - k), 1);
      for (let j = 0; j < 450; j += 55) {
        rect(0, j, 510, 38, "#050a0c");
        rect(0, j + 36, 510, 2, "#233034");
      }
      g.restore();
      return;
    }
    let t = entry.t,
      k = progress(t, 0.18, 0.7),
      open = progress(t, 0, 0.37),
      close = progress(t, 0.87, 1.22);
    if (t < 0.75) {
      let w = 360 + 560 * k,
        h = w * 1.14,
        x = 400 - w / 2,
        y = 225 - h / 2;
      g.save();
      g.globalAlpha = 1 - progress(t, 0.56, 0.75);
      rect(x, y, w, h, "#071114");
      rect(x + 14, y + 16, w - 28, h - 32, "#020407");
      g.drawImage(
        skins[0],
        x,
        y - open * 35,
        Math.max(2, w * (1 - open)),
        h + open * 70,
      );
      g.restore();
    }
    g.save();
    g.globalAlpha = progress(t, 0.62, 0.92);
    rect(0, 0, 145, 450, "#070d10");
    rect(655, 0, 145, 450, "#070d10");
    g.translate(145, 0);
    g.scale(Math.max(0.001, close), 1);
    for (let j = 0; j < 450; j += 55) {
      rect(0, j, 510, 38, "#050a0c");
      rect(0, j + 36, 510, 2, "#233034");
    }
    g.restore();
  }
  function view() {
    if (hidden && entry && mode == "play") lockerFrame();
    else renderView();
    syncTouch();
    if (mode == "play" && !hidden && !motion) {
      g.save();
      if (pref.touch) {
        g.translate(400, 225);
        const unit = Math.min(1.7, 800 / Math.max(1, c.clientWidth));
        g.scale(
          unit,
          (unit * 450 * c.clientWidth) / (800 * Math.max(1, c.clientHeight)),
        );
        g.translate(-400, -225);
      }
      oval(400, 225, 4, 4, "#0009");
      oval(400, 225, 2.7, 2.7, "white");
      if (target) {
        g.strokeStyle = "#ffdd98";
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(400, 225, 7, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }
  }

  function renderView() {
    g.clearRect(0, 0, 800, 450);
    world.draw(state());
    target = pick();
    if (hidden && entry && mode !== "caught") lockerOverlay();
    hud.textContent =
      (level ? "Ⅱ　" : "Ⅰ　") +
      (routeAt(X, Y, level)?.name ||
        rooms[Math.floor(Y / 4) * 3 + (X < 5 ? 0 : X < 11 ? 1 : 2)]) +
      "　 •　 Ніч " +
      night +
      "/5　　Ключі " +
      keys +
      "　　Замки " +
      locks +
      "/" +
      story.total +
      " · Код " +
      story.done +
      "/" +
      story.codes.length +
      "  " +
      (read ? "📜 ✓" : "");
    const belt = [
      gear.torch &&
        "🔦 " +
          cap("KeyT") +
          " " +
          (gear.on ? "●" : "○") +
          " " +
          Math.ceil((gear.left / charge) * 100) +
          "%",
      gear.battery && "🔋 ×" + gear.battery,
      gear.hammer && "🔨 " + cap("KeyG"),
      gear.pick && "🔓 " + cap("KeyF"),
    ].filter(Boolean);
    if (pref.touch) {
      if (belt.length) hud.textContent += " · " + belt.join(" ");
      if (running) hud.textContent += " · ШУМ";
    } else if (belt.length) {
      g.save();
      g.font = "bold 14px sans-serif";
      g.textAlign = "right";
      g.fillStyle = "#ffdfaa";
      g.shadowColor = "black";
      g.shadowBlur = 5;
      g.fillText(belt.join("    "), 778, 422);
      g.restore();
    }
    if (pref.touch) {
      rect(295, 431, 210, 4, "#182729");
      rect(295, 431, 210 * stamina, 4, running ? "#ff8752" : "#ade6cd");
    } else {
      rect(25, 417, 125, 5, "#182729");
      rect(25, 417, 125 * stamina, 5, running ? "#ff8752" : "#ade6cd");
      if (running) {
        g.fillStyle = "#ffae73";
        g.font = "13px sans-serif";
        g.textAlign = "left";
        g.fillText(L("ШУМ"), 25, 407);
      }
    }
    msg.textContent = hidden
      ? seen
        ? "Тебе помітили! E — Вийти"
        : "Шафа • E — Вийти"
      : ttl > 0
        ? tip
        : target
          ? "E — " +
            (target.k === "switch"
              ? target.label + "  •  " + status(target.route)
              : target.k === "route"
                ? target.name + " → " + "Вихід"
                : target.k === "gear"
                  ? gearNames[target.type]
                  : target.k == "desk"
                    ? !target.open
                      ? "Відчинити • Шухляда"
                      : target.color
                        ? "Взяти ключ"
                        : target.name
                    : target.k == "stairs"
                      ? level
                        ? "↓ 1"
                        : "↑ 2"
                      : names[target.k])
          : "";
    if (!hidden && mode == "play") {
      const area = routeAt(X, Y, level);
      if (area && !target && ttl <= 0) {
        const route = items.find((o) => o.k === "route" && o.id === area.id);
        msg.textContent =
          status(route) +
          "   •   " +
          { garage: "🔨", cellar: "🔦", attic: "🔵" }[area.id];
      }
      near = flight(X, Y) ? null : doorway();
      if (near)
        msg.textContent +=
          "  F — " +
          (near.locked
            ? hand !== gold && gear.pick
              ? "Відмички • Кабінет"
              : "Кабінет • Золотий ключ"
            : near.shut
              ? "Відчинити"
              : "Зачинити");
      if (near?.shut && gear.hammer) msg.textContent += "  G — Молоток • ШУМ";
      if (low) hud.textContent += " • Присідання";
      if (motion?.kind == "escape") exitOverlay();
    }
    if (saveError && mode === "play")
      hud.textContent += "  ⚠ Сховище недоступне";
    if (mode == "pad" || mode == "note") {
      rect(0, 0, 800, 450, "#04080cdd");
      g.textAlign = "center";
      g.fillStyle = "#ffdcac";
      g.font = "bold 54px monospace";
      g.fillText(
        (story.codes.length > 1
          ? (mode === "note" ? story.page : story.done) + 1 + " / 2   "
          : "") +
          (mode == "note" ? story.codes[story.page] : input.padEnd(4, "_")),
        400,
        230,
      );
      msg.textContent =
        mode == "note"
          ? "Запам’ятай код • Esc — Назад"
          : "Введи код • Enter — Підтвердити • Esc — Назад";
    }
    if (mode == "play" && flight(X, Y)) {
      hud.textContent =
        "Ⅰ  " +
        "▰".repeat(Math.floor(15 * rise(X))) +
        "▱".repeat(15 - Math.floor(15 * rise(X))) +
        "  Ⅱ";
      msg.textContent = "W / S";
    }
    hud.textContent = L(hud.textContent) + "  •  " + onlineLabel();
    msg.textContent = L(
      pref.touch ? mobileHints(msg.textContent) : shortcuts(msg.textContent),
    );
    if (mode == "caught" && seen) {
      abduction();
      return;
    }
    if (mode == "caught") {
      msg.textContent = seen ? "Він витягнув тебе з шафки!" : "";
      if (world.attack) {
        const lunge = progress(scare, 0, 0.24);
        world.attack(scare, lunge, lunge, 0.65 * lunge);
        return;
      }
      rect(0, 0, 800, 450, "#380712");
      g.save();
      let s = 5 + Math.min(1, scare * 5) * 8;
      g.translate(400 + 12 * S(scare * 85), 225 + s * 24);
      g.scale(s, s);
      cat();
      g.restore();
    }
  }
  const needed = () => 10 * (diff + 1);
  function sceneAction() {
    if (mode === "intro") {
      resume();
      return;
    }
    if (mode !== "retry" || sceneTime < 1.3 || story.taps >= needed()) return;
    story.taps++;
    tug = 1;
    sound(110 + story.taps * 2, 53, 0.13, 0.065, "triangle");
    checkpoint();
  }
  by("struggle").onclick = sceneAction;
  let breathBuffer;
  function breathe() {
    if (!pref.volume || !ac?.sampleRate) return;
    if (!breathBuffer) {
      const size = Math.floor(ac.sampleRate * 1.35);
      breathBuffer = ac.createBuffer(1, size, ac.sampleRate);
      const data = breathBuffer.getChannelData(0);
      let air = 0;
      for (let i = 0; i < size; i++) {
        const f = i / size;
        air = 0.89 * air + 0.11 * (Math.random() * 2 - 1);
        data[i] = air * Math.sin(Math.PI * 2 * f) ** 2 * (f < 0.5 ? 0.6 : 1);
      }
    }
    const source = ac.createBufferSource(),
      gain = ac.createGain();
    gain.gain.value = 0.003 * pref.volume;
    source.buffer = breathBuffer;
    source.connect(gain);
    gain.connect(ac.destination);
    source.start();
  }
  function cinema(dt) {
    if (document.hidden) return;
    const intro = mode === "intro";
    const before = sceneTime;
    sceneTime += dt;
    tug = Math.max(0, tug - dt * 4);
    if (intro && before < 2.1 && sceneTime >= 2.1)
      sound(164, 32, 0.65, 0.11, "sawtooth");
    if (intro && sceneTime >= 6.8) return resume();
    if (!intro && story.taps >= needed()) {
      releaseTime += dt;
      if (releaseTime >= 1.15) return nextNight();
    }
    world.draw(state());
    g.clearRect(0, 0, 800, 450);
    hud.textContent = msg.textContent = "";
    const alpha = intro
      ? Math.min(
          progress(sceneTime, 2.7, 3),
          1 - progress(sceneTime, 4.5, 4.95),
        )
      : 1 - progress(sceneTime, 1, 1.3);
    rect(0, 0, 800, 450, "rgba(0,0,0," + alpha + ")");
    const btn = by("struggle");
    btn.hidden = (!intro && sceneTime < 1.3) || releaseTime > 0;
    if (btn.hidden) return;
    const text = L(intro ? "Пропустити" : "Звільнитися");
    btn.textContent =
      (pref.touch ? "" : cap("KeyE") + " · ") +
      text +
      (intro ? "" : "  " + story.taps + " / " + needed());
    if (!intro) {
      rect(260, 315, 280, 6, "#161416");
      rect(260, 315, (280 * story.taps) / needed(), 6, "#efbe81");
      if (Math.floor(before / 1.5) !== Math.floor(sceneTime / 1.5)) breathe();
    }
  }
  function frame(t) {
    syncOnline(mode, document.hidden);
    let dt = Math.max(0, Math.min(0.05, (t - last) / 1000));
    last = t;
    if (mode === "intro" || mode === "retry") cinema(dt);
    if (mode == "play") {
      update(dt);
      if (mode === "caught" || time >= nextSave) checkpoint();
    }
    if (mode == "caught" && (scare += dt) > (seen ? 3.5 : 1)) {
      if (night < 5) {
        resume("retry");
      } else {
        mode = "lost";
        menu(
          "Тебе спіймали",
          seen ? "Тебе помітили" : "Шафа • E → Сховатися",
          "Ще раз",
        );
      }
    }
    audio?.volume(mode === "play" && !document.hidden ? pref.volume : 0);
    if (["play", "note", "pad", "caught"].includes(mode)) view();
    requestAnimationFrame(frame);
  }
  const coarse = !!globalThis.matchMedia?.("(pointer: coarse)").matches;
  const defaults = {
    // Phones and tablets: primary pointer is a finger. Touch laptops keep the mouse.
    touch: coarse,
    controlSize: 100,
    controlLift: 0,
    leftHand: false,
    quality: coarse ? 4 : 2,
    light: 100,
    sense: 100,
    turn: 100,
    volume: 75,
    flashes: !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches,
    invert: false,
  };
  let pref = { ...defaults };
  try {
    Object.assign(pref, JSON.parse(localStorage.getItem("nine.ui.v1") || "{}"));
  } catch {}
  const touch = attachTouch(
    by("touch"),
    (action) => {
      dispatch(action, { code: action, key: action, touch: true });
      syncTouch();
    },
    aimDelta,
  );
  function syncTouch() {
    touch?.sync({
      mode,
      enabled: pref.touch,
      lang,
      L,
      labels,
      low,
      hidden,
      gear,
      hand,
      target,
      code: story.codes[story.page],
      codePrefix:
        story.codes.length === 2
          ? (mode === "note" ? story.page : story.done) + 1 + "/2 · "
          : "",
      input,
    });
  }
  function applyPrefs() {
    document.body?.classList.toggle("mobile", pref.touch);
    const overlay = by("touch");
    if (overlay?.style?.setProperty) {
      overlay.style.setProperty("--scale", String(pref.controlSize / 100));
      overlay.style.setProperty("--lift", String(pref.controlLift / 100));
      overlay.classList.toggle("leftHand", pref.leftHand);
    }
    if (pref.touch) document.exitPointerLock?.();
    syncTouch();
    document.getElementById("world").style.filter = c.style.filter =
      "brightness(" + pref.light + "%)";
    try {
      localStorage.setItem("nine.ui.v1", JSON.stringify(pref));
    } catch {}
  }
  function panel(title, body) {
    waitingKey = null;
    cover.style.display = "grid";
    cover.innerHTML = L(
      "<section><b>IX　 /　 Тіні дому　 •　 3D</b><h1>" +
        title +
        "</h1>" +
        body +
        "</section>",
    );
  }
  const saves = archive(doors);
  let nextSave = 0,
    saveError = false;
  function snapshot() {
    return {
      level,
      levels,
      X,
      Y,
      A,
      pitch,
      low,
      m,
      gear,
      impact,
      hidden,
      seen,
      entry,
      motion,
      night,
      diff,
      time,
      noise,
      stamina,
      beat,
      story,
      code,
      read,
      locks,
      keys,
      hand,
      opened,
      unlocked,
      input,
      screen: mode === "pause" ? "play" : mode === "caught" ? "retry" : mode,
    };
  }
  function checkpoint() {
    if (
      !["intro", "play", "pad", "note", "pause", "caught", "retry"].includes(
        mode,
      )
    )
      return;
    nextSave = time + 3;
    if ((mode === "caught" || mode === "retry") && night >= 5)
      saveError = !saves.remove("auto");
    else saveError = !saves.write("auto", snapshot());
    if (saveError && mode === "play") say("Сховище недоступне", 3);
  }
  function onLeave() {
    syncOnline(mode, true);
    if (mode === "intro" || mode === "retry") checkpoint();
    held = {};
    touch?.reset();
    audio?.volume(0);
    if (mode === "play") dispatch("Escape", { code: "Escape", touch: true });
    else if (["pad", "note", "caught"].includes(mode)) checkpoint();
  }
  window.ninthSuspend = onLeave;
  window.addEventListener?.("pagehide", onLeave);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) onLeave();
  });
  function landscape() {
    // Best effort: fullscreen and orientation lock need a user gesture and are missing on iPhone.
    const root = document.documentElement;
    if (!pref.touch || document.fullscreenElement || !root.requestFullscreen)
      return;
    try {
      root
        .requestFullscreen({ navigationUI: "hide" })
        .then(() => screen.orientation?.lock?.("landscape"))
        .catch(() => {});
    } catch {}
  }
  function resume(screen = "play") {
    if (mode === "intro" && screen === "play") bedside();
    const cinematic = mode === "intro" || mode === "retry";
    mode = screen;
    sceneTime = releaseTime = tug = 0;
    by("struggle").hidden = true;
    if (mode === "intro" || mode === "retry") document.exitPointerLock?.();
    if (!cinematic) landscape();
    syncTouch();
    cover.style.display = "none";
    cover.innerHTML = "";
    held = {};
    armTurn = turnKick = 0;
    lockView();
    ac ??= new AudioContext();
    ac.resume();
    audio ??= ambience(ac);
    if (!time) audio.reset();
    audio.volume(pref.volume);
    checkpoint();
    say(
      saveError
        ? "Сховище недоступне"
        : "Ніч " + night + " • Shift • Кіт чує біг",
      3,
    );
  }
  function restore(slot) {
    const { run: r, error } = saves.read(slot);
    if (!r) return manager(error || "Порожньо");
    ({
      levels,
      X,
      Y,
      A,
      pitch,
      low,
      m,
      gear,
      impact,
      hidden,
      seen,
      entry,
      motion,
      night,
      diff,
      time,
      noise,
      stamina,
      beat,
      code,
      read,
      locks,
      keys,
      hand,
      opened,
      unlocked,
      input,
    } = r);
    story = r.story || { ...chapter(0, code), done: Number(unlocked) };
    loadFloor(r.level);
    running = false;
    target = near = null;
    scare = cue = 0;
    audio?.reset();
    resume(r.screen);
  }
  function confirmChange(text, yes, no) {
    panel(
      text,
      '<button id="yes">Підтвердити</button><button id="back">Назад</button>',
    );
    by("yes").onclick = yes;
    by("back").onclick = no;
  }
  function manager(message = "") {
    const rows = slots.map((slot) => {
      const { run, date, error, broken } = saves.read(slot);
      const title = slot === "auto" ? "Автозбереження" : "№ " + slot;
      const summary = run
        ? "Ніч " +
          (run.night + Number(run.screen === "retry")) +
          " / 5 · " +
          ["Легка", "Середня", "Важка"][run.diff] +
          " · " +
          new Date(date).toLocaleString(lex[lang][0])
        : error || "Порожньо";
      const button = (action, label) =>
        '<button data-slot="' +
        slot +
        '" data-action="' +
        action +
        '">' +
        label +
        "</button>";
      return (
        '<div class="slot"><strong>' +
        title +
        "</strong><small>" +
        summary +
        "</small><nav>" +
        (run ? button("load", "Завантажити") : "") +
        (mode === "pause" && slot !== "auto"
          ? button("write", "Зберегти")
          : "") +
        (run || broken ? button("delete", "Видалити") : "") +
        "</nav></div>"
      );
    });
    panel(
      "Збереження",
      '<small role="status">' +
        message +
        "</small>" +
        rows.join("") +
        '<button id="back">Назад</button>',
    );
    by("back").onclick = back;
    for (const button of cover.querySelectorAll("[data-slot]")) {
      const { slot, action } = button.dataset;
      button.onclick = () => {
        const prev = saves.read(slot);
        const cancel = () => manager();
        if (action === "delete")
          return confirmChange(
            "Видалити?",
            () =>
              manager(saves.remove(slot) ? "Видалено" : "Сховище недоступне"),
            cancel,
          );
        if (action === "load") {
          if (slot === "auto" && mode === "menu") return restore(slot);
          return confirmChange(
            "Завантажити? · Автозбереження ↻",
            () => restore(slot),
            cancel,
          );
        }
        const write = () =>
          manager(
            saves.write(slot, snapshot())
              ? "Збережено ✓"
              : "Сховище недоступне",
          );
        if (prev.run || prev.broken)
          confirmChange("Перезаписати?", write, cancel);
        else write();
      };
    }
  }

  function home() {
    by("struggle").hidden = true;
    const auto = saves.read("auto");
    mode = "menu";
    hud.textContent = msg.textContent = "";
    panel(
      "Дев’ята ніч",
      (auto.run
        ? '<button id="continue">Продовжити · Ніч ' +
          (auto.run.night + Number(auto.run.screen === "retry")) +
          "</button>"
        : "") +
        '<button id="go">Грати</button><button id="saves">Збереження</button><button id="opts">Налаштування 🌐</button><button id="help">Керування</button><small>Скрімер зі звуком · <span id="onlineHome">Онлайн · ' +
        (onlineCount ?? "—") +
        "</span></small>",
    );
    if (auto.run) by("continue").onclick = () => restore("auto");
    by("saves").onclick = () => manager(auto.error);
    by("go").onclick = () =>
      auto.run || auto.broken
        ? confirmChange("Автозбереження · Перезаписати?", startScreen, home)
        : startScreen();
    by("opts").onclick = () => settings(false);
    by("help").onclick = helpScreen;
  }
  function by(id) {
    return document.getElementById(id);
  }
  function back() {
    if (mode == "pause") menu("Пауза", "", "Продовжити");
    else home();
  }
  function helpScreen() {
    if (pref.touch) {
      panel(
        "Керування",
        '<article>◉ Рух　 •　 Огляд ☝<br>⊙ Дія　 •　 Двері　 •　 Ⅱ Пауза<br>🔦 Ліхтарик　 •　 🔨 Молоток<br>🔑↓ Кинути ключ　 •　 🔓 Відмички → Двері<br>Біг / Присідання　↔　● / ○</article><button id="back">Назад</button>',
      );
      by("back").onclick = home;
      return;
    }
    bindingsPage();
    by("back").onclick = () => {
      waitingKey = null;
      home();
    };
  }
  function slider(key, title, min, max) {
    return (
      "<label>" +
      title +
      "<output>" +
      pref[key] +
      '%</output><input type="range" min="' +
      min +
      '" max="' +
      max +
      '" step="5" data-key="' +
      key +
      '" value="' +
      pref[key] +
      '"></label>'
    );
  }
  function settings(game) {
    panel(
      "Налаштування",
      '<nav><button id="video" aria-pressed="' +
        !game +
        '">Графіка</button><button id="game" aria-pressed="' +
        game +
        '">Гра</button><button id="lng">🌐 Мова</button></nav><article>' +
        (game
          ? '<label><input id="touchToggle" type="checkbox"> Сенсорне керування</label>' +
            slider(
              "sense",
              pref.touch ? "Чутливість огляду" : "Чутливість миші",
              20,
              250,
            ) +
            slider("volume", "Гучність", 0, 100) +
            '<label><input id="flip" type="checkbox"> ' +
            (pref.touch ? "Інверсія ↕" : "Інвертувати рух миші по вертикалі") +
            "</label>" +
            (pref.touch
              ? slider("controlSize", "Розмір кнопок", 85, 130) +
                slider("controlLift", "Висота кнопок", 0, 100) +
                '<label><input id="swap" type="checkbox"> Джойстик праворуч</label>'
              : "")
          : '<label>Деталізація стін <select id="quality"><option value="4">Низька</option><option value="2">Середня</option><option value="1">Висока</option></select></label>' +
            slider("light", "Яскравість", 60, 180) +
            '<label><input id="flashes" type="checkbox"> Спалахи й мерехтіння</label>') +
        '</article><button id="back">Назад</button><button id="keys">' +
        (pref.touch ? "" : "⌨ ") +
        'Керування</button><button id="restore">Відновити стандартні</button>',
    );
    by("lng").onclick = languages;
    by("video").onclick = () => settings(false);
    by("game").onclick = () => settings(true);
    by("back").onclick = back;
    by("keys").onclick = pref.touch
      ? () => {
          helpScreen();
          by("back").onclick = () => settings(game);
        }
      : bindingsPage;
    by("restore").onclick = () => {
      pref = { ...defaults };
      applyPrefs();
      view();
      settings(game);
    };
    if (game) {
      by("touchToggle").checked = pref.touch;
      by("touchToggle").onchange = (e) => {
        pref.touch = e.target.checked;
        applyPrefs();
        settings(true);
      };
      if (pref.touch) {
        by("swap").checked = pref.leftHand;
        by("swap").onchange = (e) => {
          pref.leftHand = e.target.checked;
          applyPrefs();
        };
      }
      by("flip").checked = pref.invert;
      by("flip").onchange = (e) => {
        pref.invert = e.target.checked;
        applyPrefs();
      };
    } else {
      by("flashes").checked = pref.flashes;
      by("flashes").onchange = (e) => {
        pref.flashes = e.target.checked;
        applyPrefs();
        view();
      };
      by("quality").value = pref.quality;
      by("quality").onchange = (e) => {
        pref.quality = +e.target.value;
        applyPrefs();
        view();
      };
    }
    for (let el of cover.querySelectorAll("[data-key]"))
      el.oninput = () => {
        pref[el.dataset.key] = +el.value;
        el.previousElementSibling.textContent = el.value + "%";
        applyPrefs();
      };
  }
  function startScreen() {
    menu(
      "Складність",
      "🔑 2 / 3 / 5　 •　 Код 1 / 1 / 2<br>Ⅰ　Золотий ключ → Кабінет (F) → 🔴 Червоний<br>Ⅱ　🔵 Синій + 📜 Код　 •　 Передпокій ↑ 2 / ↓ 1 (W / S)<br>Ⅰ　Вихід → Їдальня · Північ　 •　 🔑 + Код<br>Ⅰ Майстерня → Гараж 🔨　 •　 Ⅰ Спальня → Підвал 🔦<br>Ⅱ Вітальня → Горище 🔵<br>Кіт чує біг (Shift)　 •　 Шафа (E)<br><small>🔦 T — Ліхтарик　 •　 🔨 G — Молоток　 •　 F — Відмички</small><br><small>⚠ Скрімер зі звуком</small>",
      "Грати",
    );
    let btn = document.createElement("button");
    btn.id = "back";
    btn.textContent = L("Назад");
    btn.onclick = home;
    cover.appendChild(btn);
  }
  document.title = L("Дев’ята ніч • Тіні дому") + " · 3D";
  document.documentElement.lang = lex[lang][0];
  reset();
  applyPrefs();
  view();
  home();
  requestAnimationFrame(frame);

  return {
    state,
    act,
    update,
    view,
    reset,
    keyboard,
    inspect: () => ({
      night,
      keys,
      code,
      read,
      locks,
      hand,
      seen,
      stamina,
      diff,
      binds,
      target,
    }),
  };
}
