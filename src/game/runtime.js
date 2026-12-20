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
    goal = step = null;
    time = pathTimer = 0;
    m.x = 15.5;
    m.y = 1.5;
    m.a = 1.57;
    m.stride = 0;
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
    running = false,
    heard = false;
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
    last = 0,
    held = {},
    pathTimer,
    goal,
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
    night = 1;
    noise = 0;
    stamina = 1;
    heard = false;
    unlocked = false;
    X = 6.45;
    Y = 6.5;
    A = 0;
    m = { x: 15.5, y: 1.5, k: "cat", a: 1.57 };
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
    floors();
    code = String(1000 + Math.floor(Math.random() * 9000));
    locks = 0;
    keys = 0;
    hidden = null;
    seen = read = false;
    time = ttl = pathTimer = scare = 0;
    goal = null;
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
  function menu(title, body, label) {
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
          "</button><small>W/S/A/D — Рух • 🖱 — Огляд • F — Двері • Ctrl — Присідання • Space — Кинути ключ • E — Дія • Esc — Пауза</small>",
      ),
    );
    let sel = cover.querySelector("select");
    if (sel) sel.selectedIndex = diff;
    cover.querySelector("button").onclick = () => {
      if (sel) diff = sel.selectedIndex;
      pitch = 0;
      low = false;
      if (mode == "retry") {
        if (level) switchFloor(0);
        night++;
        X = 6.45;
        Y = 6.5;
        A = 0;
        m.x = 15.5;
        m.y = 1.5;
        m.a = 1.57;
        m.stride = 0;
        time = pathTimer = noise = scare = 0;
        goal = step = null;
        seen = heard = false;
        held = {};
        stamina = 1;
      } else if (mode != "pause") reset();
      mode = "play";
      cover.style.display = "none";
      armTurn = turnKick = 0;
      lockView();
      ac ??= new AudioContext();
      ac.resume();
      say("Ніч " + night + " • Shift • Кіт чує біг", 3);
    };
    let extra = document.createElement("button");
    extra.textContent = L("Налаштування");
    extra.onclick = () => settings(false);
    if (mode == "pause") cover.appendChild(extra);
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
  function sees() {
    let d = dist(m);
    return (
      d < (low ? 4 : 7) &&
      clearLine(m.x, m.y, X, Y) &&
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
    if (o.k == "desk" || o.k == "key") {
      if (o.k == "desk" && !o.open) {
        gesture("drawer", o, 0.58);
        ttl = 0;
        sound(90, 190, 0.46, 0.045, "triangle");
        return;
      }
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
      read = true;
      mode = "note";
      return;
    }
    if (o.k == "exit") {
      if (hand === gold) return say("Золотий ключ → Кабінет");
      if (keys) {
        gesture("unlock", o, 0.47);
        opened.push(hand);
        hand = null;
        locks += keys;
        keys = 0;
        say("Замки " + locks + "/2");
        return;
      }
      if (!unlocked) {
        mode = "pad";
        input = "";
        return;
      }
      if (locks == 2) {
        gesture("escape", o, 1.05);
        sound(170, 40, 0.75);
      } else say("Потрібно 🔴 + 🔵 + Код");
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
  function physical(code) {
    return code
      .replace(/^Key|^Digit/, "")
      .replace("Control", "Ctrl ")
      .replace("Shift", "Shift ")
      .replace("Escape", "Esc");
  }
  function cap(action) {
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
  function shortcuts(s) {
    return s.replace(/\b(W|S|A|D|E|F|Space|Shift|Ctrl|Esc|Enter)\b/g, (k) =>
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
      back();
      return;
    }
    let k = logical(e);
    if (mode == "note") {
      mode = "play";
      return;
    }
    if (mode == "pad") {
      if (e.code == "Escape") mode = "play";
      else if (e.code == "Backspace") input = input.slice(0, -1);
      else if (/^\d$/.test(e.key) && input.length < 4) input += e.key;
      else if (k == "Enter") {
        unlocked = input == code;
        mode = "play";
        say(unlocked ? "Код ✓ • E" : "Неправильний код");
        sound(unlocked ? 650 : 90, 150, 0.4);
      }
      return;
    }
    if (mode != "play" || !k || e.metaKey || e.altKey) return;
    e.preventDefault?.();
    held[k] = true;
    if (k == "Escape") {
      mode = "pause";
      menu("Пауза", "", "Продовжити");
      return;
    }
    if (motion) return;
    if (k == "KeyE") act();
    if (!hidden) {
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
        menu("Втеча вдалася", "✓", "Ще раз");
        sound(250, 900, 1);
      }
    }
  }
  function drawHand() {
    const q = motion;
    if (!q || q.kind == "out") return showGrip();
    let reach = progress(q.t, 0, 0.42) * (1 - progress(q.t, 0.48, 1));
    let x = 400,
      y = 225;
    if (q.kind == "door") {
      let o = q.obj,
        dx = o.cx + 0.34 * o.u - X,
        dy = o.cy + 0.34 * o.v - Y,
        d = Math.max(0.15, dx * C(A) + dy * S(A));
      x = Math.max(
        140,
        Math.min(670, 400 + (455 * (dy * C(A) - dx * S(A))) / d),
      );
      y = Math.max(80, Math.min(365, 225 + pitch + (low ? -105 : 0) / d));
    }
    if (q.kind == "drawer") y += 54 * q.obj.slide;
    let color = q.kind == "grab" ? hand : q.kind == "unlock" ? q.start : null;
    let scale = 0.96 - 0.29 * reach;
    modelGrip(color, 0.22 - 0.6 * reach, -0.04 - 0.18 * reach);
    let px = (492 + (hand ? 0 : 14)) * (1 - reach) + (x - 139 * scale) * reach;
    let py =
      (224 + (hand ? 0 : 89) + pitch * 0.065) * (1 - reach) +
      (y - 92 * scale) * reach;
    g.save();
    g.strokeStyle = "#243338";
    g.lineCap = "round";
    g.lineWidth = 86 * scale;
    g.beginPath();
    g.moveTo(px + 304 * scale, py + 230 * scale);
    g.lineTo(802, 520);
    g.stroke();
    g.drawImage(gripCanvas, px, py, 360 * scale, 280 * scale);
    g.restore();
    gripColor = "refresh";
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
  function freePath(x, y, u, v) {
    const count = Math.ceil(D(u - x, v - y) * 16);
    for (let i = 1; i <= count; i++)
      if (solid(x + ((u - x) * i) / count, y + ((v - y) * i) / count))
        return false;
    return true;
  }
  function route(x, y) {
    let start = [m.x | 0, m.y | 0],
      q = [[...start, null]],
      v = new Set();
    for (let [i, j, first] of q) {
      let id = i + 32 * j;
      if (v.has(id)) continue;
      v.add(id);
      if (i == (x | 0) && j == (y | 0)) return first || [x, y];
      for (let [a, b] of [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ])
        if (
          !flight(a, b) &&
          !base(a, b) &&
          !doorAt(a, b)?.locked &&
          (!furniture.some((o) => o.x === a + 0.5 && o.y === b + 0.5) ||
            (a === (x | 0) && b === (y | 0)))
        )
          q.push([a, b, first || [a + 0.5, b + 0.5]]);
    }
  }
  let step,
    beat = 0;
  function update(dt) {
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
    ttl -= dt;
    let h = (k) => +!!held[k];
    running =
      !low &&
      !hidden &&
      stamina > 0.02 &&
      (h("ShiftLeft") || h("ShiftRight")) &&
      ["KeyW", "KeyS", "KeyA", "KeyD"].some(h);
    stamina = Math.min(1, Math.max(0, stamina + dt * (running ? -0.35 : 0.15)));
    noise -= dt;
    if (!hidden && (!motion || motion.kind == "door")) {
      armTurn += (turnKick - armTurn) * (1 - Math.exp(-19 * dt));
      turnKick *= Math.exp(-8 * dt);
      let u = h("KeyW") - h("KeyS"),
        v = h("KeyD") - h("KeyA"),
        s = (dt * (running ? 3.9 : low ? 1.05 : 2.05)) / Math.max(1, D(u, v)),
        dx = (C(A) * u - S(A) * v) * s,
        dy = (S(A) * u + C(A) * v) * s;
      movePlayer(dx, dy);
    }
    if (running && noise <= 0) {
      noise = 0.36;
      sound(115, 38, 0.13, 0.09);
      if (dist(m) < 10 && time > 4) {
        goal = [X, Y];
        heard = true;
      }
    }
    if (time < 4 || flight(X, Y)) return;
    let chase = hidden ? seen : sees();
    if (chase) {
      goal = [X, Y];
      heard = false;
    } else if (!goal || D(m.x - goal[0], m.y - goal[1]) < 0.25) {
      heard = false;
      do {
        goal = [
          0.5 + Math.floor(Math.random() * 17),
          0.5 + Math.floor(Math.random() * 13),
        ];
      } while (solid(...goal) || (study.locked && goal[0] > 11 && goal[1] > 8));
    }
    if ((pathTimer -= dt) <= 0) {
      step = freePath(m.x, m.y, ...goal) ? goal : route(...goal);
      if (!step) goal = null;
      pathTimer = 0.12;
    }
    if (step) {
      let dx = step[0] - m.x,
        dy = step[1] - m.y,
        d = D(dx, dy);
      if (d > 0.01) {
        m.a = Math.atan2(dy, dx);
        let s = Math.min(
          d,
          dt *
            (chase ? speed[diff] : Math.min(speed[diff], heard ? 1.65 : 1.12)),
        );
        let nx = m.x + C(m.a) * s,
          ny = m.y + S(m.a) * s,
          door = doorAt(nx, ny);
        if (
          door?.locked ||
          (door && !door.shut && door.f === 0) ||
          (door && door.f > 0 && door.f < 1)
        ) {
          goal = null;
          pathTimer = 0;
        } else if (door?.shut) {
          away(door, m.x, m.y);
          door.shut = false;
          sound(115, 40, 0.35);
          pathTimer = 0;
        } else if (!solid(nx, ny)) {
          m.stride = s / dt;
          m.phase = ((m.phase || 0) + s / (m.stride > 2 ? 2.45 : 1.55)) % 1;
          m.x = nx;
          m.y = ny;
        } else {
          goal = null;
          pathTimer = 0;
        }
      }
    }
    if (dist(m) < 5 && (beat -= dt) < 0) {
      sound(82, 34, 0.24, 0.14);
      beat = 0.18 + dist(m) * 0.15;
    }
    if (dist(m) < 0.67 && (!hidden || seen) && clearLine(m.x, m.y, X, Y)) {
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
    base = (x, y) => M[Math.floor(y)]?.[Math.floor(x)] != ".";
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
        if (touches(o, X, Y, 0.155) || touches(o, m.x, m.y, 0.1)) {
          setAngle(o, 1);
          return say("Відійди від дверей");
        }
      }
      setAngle(o, 1);
    }
    if (o.locked) {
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
    let r = 0.8;
    while (
      r > 0 &&
      (solid(X + r * C(A), Y + r * S(A)) ||
        doorAt(X + r * C(A), Y + r * S(A)) ||
        !clearLine(X, Y, X + r * C(A), Y + r * S(A)))
    )
      r = Math.max(0, r - 0.1);
    items.push({ k: "key", x: X + r * C(A), y: Y + r * S(A), color: hand });
    keys = 0;
    hand = null;
    sound(1200, 180, 0.3);
    say("Ключ на підлозі", 0.7);
  }
  let turnKick = 0,
    armTurn = 0;
  function lockView() {
    if (mode != "play" || document.pointerLockElement === c) return;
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
    rotateView(((e.movementX || 0) * 0.003 * pref.sense) / 100);
    pitch = Math.max(
      -655,
      Math.min(
        615,
        pitch -
          (((e.movementY || 0) * 0.65 * pref.sense) / 100) *
            (pref.invert ? -1 : 1),
      ),
    );
  }
  document.addEventListener("mousemove", mouseLook);
  const gripCanvas = document.createElement("canvas"),
    gw = 360,
    gh = 280;
  gripCanvas.width = gw;
  gripCanvas.height = gh;
  const gripCtx = gripCanvas.getContext("2d"),
    gripImage = gripCtx.createImageData(gw, gh),
    depthGrip = new Float32Array(gw * gh);
  let gripTime = 0,
    gripColor = "",
    strideGrip = 0,
    tiltGrip = 0;
  function modelGrip(color, yaw, roll) {
    let pixels = gripImage.data;
    pixels.fill(0);
    depthGrip.fill(-999);
    let cy = C(yaw),
      sy = S(yaw),
      cr = C(roll),
      sr = S(roll);
    const metal = [1, 3, 5].map((i) =>
      parseInt((color || "#cccaaa").slice(i, i + 2), 16),
    );
    function vertex(x, y, z, nx, ny, nz) {
      x -= 168;
      y -= 120;
      let u = x * cy + z * sy,
        v = z * cy - x * sy,
        k = 690 / (690 - v);
      let a = nx * cy + nz * sy,
        b = nz * cy - nx * sy;
      let diffuse = Math.max(0, -0.46 * a - 0.71 * ny + 0.53 * b);
      return [
        168 + (u * cr - y * sr) * k,
        120 + (u * sr + y * cr) * k,
        v,
        0.32 + 0.77 * diffuse + 0.09 * Math.max(0, a),
        Math.pow(Math.max(0, -0.27 * a - 0.4 * ny + 0.875 * b), 24),
      ];
    }
    function tri3(a, b, c, col) {
      let x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
        x1 = Math.min(gw - 1, Math.ceil(Math.max(a[0], b[0], c[0]))),
        y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
        y1 = Math.min(gh - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      let bx = b[0] - a[0],
        by = b[1] - a[1],
        cx = c[0] - a[0],
        dy = c[1] - a[1],
        den = bx * dy - cx * by;
      if (Math.abs(den) < 0.001) return;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          let u = ((x - a[0]) * dy - (y - a[1]) * cx) / den,
            v = ((y - a[1]) * bx - (x - a[0]) * by) / den,
            w = 1 - u - v;
          if (u < -0.00001 || v < -0.00001 || w < -0.00001) continue;
          let j = y * gw + x,
            d = w * a[2] + u * b[2] + v * c[2];
          if (d <= depthGrip[j]) continue;
          depthGrip[j] = d;
          let l =
              (w * a[3] + u * b[3] + v * c[3]) *
              (0.98 + 0.04 * (((j * 137) % 89) / 89)),
            spec =
              (w * a[4] + u * b[4] + v * c[4]) * (col === metal ? 175 : 13);
          for (let t = 0; t < 3; t++) pixels[4 * j + t] = col[t] * l + spec;
          pixels[4 * j + 3] = 255;
        }
    }
    function loft(rows, col) {
      let prev;
      for (let ring of rows) {
        if (prev)
          for (let i = 1; i < ring.length; i++) {
            tri3(prev[i - 1], prev[i], ring[i], col);
            tri3(prev[i - 1], ring[i], ring[i - 1], col);
          }
        prev = ring;
      }
    }
    function sweep(path, col) {
      let rows = [];
      for (let i = 0; i < path.length; i++) {
        let [x, y, z, r, h = r] = path[i],
          a = path[Math.max(0, i - 1)],
          b = path[Math.min(i + 1, path.length - 1)];
        let t = Math.atan2(b[1] - a[1], b[0] - a[0]),
          dr = Math.atan2(a[3] - b[3], D(b[1] - a[1], b[0] - a[0])),
          row = [];
        for (let j = 0; j <= 16; j++) {
          let p = (j * Math.PI) / 8,
            ux = -S(t) * C(p),
            uy = C(t) * C(p);
          row.push(
            vertex(
              x + r * ux,
              y + r * uy,
              z + h * S(p),
              ux * C(dr) + C(t) * S(dr),
              uy * C(dr) + S(t) * S(dr),
              S(p) * C(dr),
            ),
          );
        }
        rows.push(row);
      }
      loft(rows, col);
    }
    let skin = [193, 126, 91],
      pink = [202, 133, 103],
      nail = [227, 167, 143],
      coat = [42, 56, 61];
    sweep(
      [
        [185, 110, -12, 1],
        [190, 114, -12, 29, 18],
        [208, 124, -9, 48, 31],
        [228, 146, -6, 51, 34],
        [255, 168, -3, 44, 33],
        [275, 189, 0, 37, 32],
        [322, 235, 5, 43, 37],
      ],
      skin,
    );
    sweep(
      [
        [269, 186, 0, 41, 38],
        [274, 191, 0, 49, 42],
        [291, 208, 2, 49, 43],
        [296, 213, 3, 46, 41],
        [305, 222, 4, 54, 46],
        [380, 297, 7, 67, 60],
      ],
      coat,
    );
    for (let j = 0; j < 4; j++)
      sweep(
        [
          [275 + 5 * j, 192 + 5 * j, 2, 49.5, 43.5],
          [277 + 5 * j, 194 + 5 * j, 2, 50, 44],
        ],
        [68, 80, 81],
      );
    for (let i = 2; i >= 0; i--) {
      let x = 159 + i * 17,
        y = 121 + i * 21,
        r = 14 - i;
      sweep(
        [
          [x + 58, y + 10, -15, 17],
          [x + 29, y - 4, -23, r + 2],
          [x + 6, y - 2, -20, r],
          [x - 8, y + 7, -9, r + 1],
          [x - 9, y + 19, 3, r],
          [x + 1, y + 26, 12, r - 1],
          [x + 17, y + 24, 14, r - 2],
          [x + 24, y + 22, 14, 7],
          [x + 27, y + 21, 13, 1],
        ],
        pink,
      );
      sweep(
        [
          [x + 5, y + 26, 24, 1, 1],
          [x + 9, y + 25, 25, 6, 1],
          [x + 18, y + 23, 24, 6, 1],
          [x + 20, y + 22, 23, 1, 1],
        ],
        nail,
      );
    }
    sweep(
      [
        [219, 111, -11, 25],
        [197, 90, -19, 20],
        [173, 78, -22, 16],
        [148, 75, -19, 15],
        [128, 81, -17, 13],
        [117, 91, -12, 12],
        [115, 98, -9, 8],
        [116, 102, -8, 1],
      ],
      pink,
    );
    if (color) {
      let ring = [];
      for (let j = 0; j <= 48; j++) {
        let t = (j * Math.PI) / 24;
        ring.push([127 + 26 * C(t), 98 + 26 * S(t), 0, 5.5]);
      }
      sweep(ring, metal);
      sweep(
        [
          [106, 84, 0, 7, 4],
          [97, 78, 0, 7, 4],
          [27, 29, 0, 6, 4],
          [23, 26, 0, 3, 2],
        ],
        metal,
      );
      for (let i of [0, 1])
        sweep(
          [
            [32 + i * 17, 34 + i * 12, 0, 6, 4],
            [20 + i * 17, 52 + i * 12, 0, 6, 4],
            [19 + i * 17, 54 + i * 12, 0, 4, 3],
          ],
          metal,
        );
    }
    sweep(
      [
        [244, 160, 6, 30, 24],
        [226, 146, 14, 35, 27],
        [206, 130, 21, 30, 24],
        [185, 117, 24, 22, 18],
        [168, 105, 22, 18, 16],
        [151, 94, 19, 17, 15],
        [136, 88, 17, 15, 14],
        [125, 87, 16, 10, 10],
        [121, 88, 15, 1],
      ],
      skin,
    );
    sweep(
      [
        [125, 87, 26, 1, 1],
        [130, 88, 29, 8, 2],
        [141, 92, 32, 10, 2],
        [150, 96, 33, 8, 2],
        [153, 98, 33, 2, 1],
      ],
      nail,
    );
    gripCtx.putImageData(gripImage, 0, 0);
  }
  function showGrip() {
    let moving = held.KeyW || held.KeyS || held.KeyA || held.KeyD,
      dt = Math.min(0.07, time - gripTime);
    if (dt < 0 || dt >= 0.032 || gripColor !== hand) {
      gripTime = time;
      gripColor = hand;
      if (moving) strideGrip += Math.max(0, dt) * (running ? 12 : 7);
      tiltGrip += ((moving ? 0.15 * S(strideGrip) : 0) - tiltGrip) * 0.25;
      modelGrip(
        hand,
        0.18 + 0.48 * armTurn + tiltGrip + 0.08 * S(time * 1.6),
        -0.08 +
          0.22 * armTurn +
          tiltGrip * 0.38 +
          0.04 * S(time * 1.4) +
          pitch * 0.0007,
      );
    }
    g.drawImage(
      gripCanvas,
      492 + tiltGrip * 37 + armTurn * 52 + (hand ? 0 : 14),
      224 +
        (hand ? 0 : 89) +
        pitch * 0.065 +
        S(time * 2) * 2 +
        Math.abs(tiltGrip) * 50,
      340,
      265,
    );
  }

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
    if (mode == "play" && !hidden && !motion) {
      oval(400, 225, 4, 4, "#0009");
      oval(400, 225, 2.7, 2.7, "white");
      if (target) {
        g.strokeStyle = "#ffdd98";
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(400, 225, 7, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }

  function renderView() {
    g.clearRect(0, 0, 800, 450);
    world.draw(state());
    target = pick();
    if (hidden && entry) lockerOverlay();
    hud.textContent =
      (level ? "Ⅱ　" : "Ⅰ　") +
      rooms[Math.floor(Y / 4) * 3 + (X < 5 ? 0 : X < 11 ? 1 : 2)] +
      "　 •　 Ніч " +
      night +
      "/5　　Ключі " +
      keys +
      "　　Замки " +
      (locks + Number(unlocked)) +
      "/3　　" +
      (read ? "📜 ✓" : "");
    rect(25, 417, 125, 5, "#182729");
    rect(25, 417, 125 * stamina, 5, running ? "#ff8752" : "#ade6cd");
    if (running) {
      g.fillStyle = "#ffae73";
      g.font = "13px sans-serif";
      g.textAlign = "left";
      g.fillText(L("ШУМ"), 25, 407);
    }
    msg.textContent = hidden
      ? seen
        ? "Тебе помітили! E — Вийти"
        : "Шафа • E — Вийти"
      : ttl > 0
        ? tip
        : target
          ? "E — " +
            (target.k == "desk"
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
      near = flight(X, Y) ? null : doorway();
      if (near)
        msg.textContent +=
          "  F — " +
          (near.locked
            ? "Кабінет • Золотий ключ"
            : near.shut
              ? "Відчинити"
              : "Зачинити");
      if (low) hud.textContent += " • Присідання";
      if (motion?.kind == "escape") exitOverlay();
      drawHand();
    }
    if (mode == "pad" || mode == "note") {
      rect(0, 0, 800, 450, "#04080cdd");
      g.textAlign = "center";
      g.fillStyle = "#ffdcac";
      g.font = "bold 54px monospace";
      g.fillText(mode == "note" ? code : input.padEnd(4, "_"), 400, 230);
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
    hud.textContent = L(hud.textContent);
    msg.textContent = L(shortcuts(msg.textContent));
    if (mode == "caught" && seen) {
      abduction();
      return;
    }
    if (mode == "caught") {
      msg.textContent = seen ? "Він витягнув тебе з шафки!" : "";
      rect(0, 0, 800, 450, "#380712");
      g.save();
      let s = 5 + Math.min(1, scare * 5) * 8;
      g.translate(400 + 12 * S(scare * 85), 225 + s * 24);
      g.scale(s, s);
      cat();
      g.restore();
    }
  }
  function frame(t) {
    let dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (mode == "play") update(dt);
    if (mode == "caught" && (scare += dt) > (seen ? 3.5 : 1)) {
      if (night < 5) {
        mode = "retry";
        menu(
          "Ніч " + (night + 1),
          (seen ? "Шафа • " : "Тебе спіймали • ") + "Збережено ✓",
          "Продовжити",
        );
      } else {
        mode = "lost";
        menu(
          "Тебе спіймали",
          seen ? "Тебе помітили" : "Шафа • E → Сховатися",
          "Ще раз",
        );
      }
    }
    if (["play", "note", "pad", "caught"].includes(mode)) view();
    requestAnimationFrame(frame);
  }
  const defaults = {
    quality: 2,
    light: 100,
    sense: 100,
    turn: 100,
    volume: 75,
    invert: false,
  };
  let pref = { ...defaults };
  try {
    Object.assign(pref, JSON.parse(localStorage.getItem("nine.ui.v1") || "{}"));
  } catch {}
  function applyPrefs() {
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
  function home() {
    mode = "menu";
    hud.textContent = msg.textContent = "";
    panel(
      "Дев’ята ніч",
      '<button id="go">Грати</button><button id="opts">Налаштування 🌐</button><button id="help">Керування</button><small>Скрімер зі звуком</small>',
    );
    by("go").onclick = startScreen;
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
          ? slider("sense", "Чутливість миші", 20, 250) +
            slider("volume", "Гучність", 0, 100) +
            '<label><input id="flip" type="checkbox"> Інвертувати рух миші по вертикалі</label>'
          : '<label>Деталізація стін <select id="quality"><option value="4">Низька</option><option value="2">Середня</option><option value="1">Висока</option></select></label>' +
            slider("light", "Яскравість", 60, 180)) +
        '</article><button id="back">Назад</button><button id="keys">⌨ Керування</button><button id="restore">Відновити стандартні</button>',
    );
    by("lng").onclick = languages;
    by("video").onclick = () => settings(false);
    by("game").onclick = () => settings(true);
    by("back").onclick = back;
    by("keys").onclick = bindingsPage;
    by("restore").onclick = () => {
      pref = { ...defaults };
      applyPrefs();
      view();
      settings(game);
    };
    if (game) {
      by("flip").checked = pref.invert;
      by("flip").onchange = (e) => {
        pref.invert = e.target.checked;
        applyPrefs();
      };
    } else {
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
      "Ⅰ　Золотий ключ → Кабінет (F) → 🔴 Червоний<br>Ⅱ　🔵 Синій + 📜 Код　 •　 Передпокій ↑ 2 / ↓ 1 (W / S)<br>Ⅰ　Вихід → Їдальня · Північ　 •　 🔴 + 🔵 + Код<br>Кіт чує біг (Shift)　 •　 Шафа (E)<br><small>⚠ Скрімер зі звуком</small>",
      "Грати",
    );
    let btn = document.createElement("button");
    btn.textContent = L("Назад");
    btn.onclick = home;
    cover.appendChild(btn);
  }
  document.title = L("Дев’ята ніч • Тіні дому") + " · 3D";
  document.documentElement.lang = lex[lang][0];
  applyPrefs();
  reset();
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
