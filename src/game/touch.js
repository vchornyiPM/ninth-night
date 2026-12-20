// Normalized stick travel with a small dead zone and a circular speed limit.
export function axes(dx, dy, radius) {
  const length = Math.hypot(dx, dy);
  if (!radius || length <= radius * 0.13) return [0, 0];
  const scale = Math.min(1, (length / radius - 0.13) / 0.87) / length;
  return [dx * scale, -dy * scale];
}
export function attachTouch(root, send, look) {
  if (!root?.querySelector) return null;
  const stick = root.querySelector("#stick"),
    knob = stick.firstElementChild;
  const actions = [...root.querySelectorAll("[data-action]")];
  const byKey = (k) => actions.find((b) => b.dataset.action === k);
  const display = root.querySelector("#digits");
  const pad = root.querySelector("#pin");
  let moveId,
    viewId,
    lastX,
    lastY,
    previous = "",
    locale;
  const input = { x: 0, y: 0, sprint: false, reset, sync };
  function move(e) {
    const b = stick.getBoundingClientRect();
    const radius = b.width / 2;
    const [x, y] = axes(
      e.clientX - b.left - radius,
      e.clientY - b.top - radius,
      radius,
    );
    input.x = x;
    input.y = y;
    knob.style.transform =
      "translate(" + x * radius * 0.65 + "px," + -y * radius * 0.65 + "px)";
  }
  function release(id) {
    if (moveId === id) {
      moveId = null;
      input.x = input.y = 0;
      knob.style.transform = "";
    }
    if (viewId === id) viewId = null;
  }
  function reset() {
    release(moveId);
    release(viewId);
    input.sprint = false;
  }
  root.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || root.hidden) return;
    const b = e.target.closest("button");
    if (b) return;
    e.preventDefault();
    if (e.target.closest("#stick")) {
      if (moveId != null) return;
      moveId = e.pointerId;
      move(e);
    } else if (previous === "play" && viewId == null) {
      viewId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
    } else return;
    root.setPointerCapture(e.pointerId);
  });
  root.addEventListener("pointermove", (e) => {
    if (e.pointerId === moveId) move(e);
    if (e.pointerId === viewId) {
      const factor =
        2.35 / Math.max(300, Math.min(root.clientWidth, root.clientHeight));
      look((e.clientX - lastX) * factor, (e.clientY - lastY) * factor);
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });
  for (const name of ["pointerup", "lostpointercapture", "pointercancel"])
    root.addEventListener(name, (e) => release(e.pointerId));
  root.addEventListener("contextmenu", (e) => e.preventDefault());
  root.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button || root.hidden) return;
    const action = button.dataset.action;
    if (action === "ShiftLeft") input.sprint = !input.sprint;
    else {
      if (action === "ControlLeft") input.sprint = false;
      send(action);
    }
  });
  window.addEventListener("blur", reset);
  window.addEventListener("resize", reset);
  document.addEventListener("visibilitychange", reset);
  function sync({
    mode,
    enabled,
    lang,
    L,
    labels,
    low,
    hidden,
    gear,
    hand,
    target,
    code,
    codePrefix = "",
    input: pin,
  }) {
    const screen =
      enabled && ["play", "pad", "note"].includes(mode) ? mode : "";
    if (previous !== screen) {
      reset();
      previous = screen;
      root.dataset.screen = screen;
    }
    if (root.hidden !== !screen) root.hidden = !screen;
    if (!screen) return;
    if (locale !== lang) {
      locale = lang;
      for (const b of actions) {
        const key = b.dataset.action;
        const name = L(b.dataset.name || labels[key] || key);
        b.setAttribute("aria-label", name);
        if (b.querySelector("span")) b.querySelector("span").textContent = name;
      }
    }
    if (screen !== "play") {
      const text = codePrefix + (screen === "pad" ? pin.padEnd(4, "_") : code);
      if (display.textContent !== text) display.textContent = text;
      pad.hidden = screen !== "pad";
      return;
    }
    if (hidden) input.sprint = false;
    for (const [key, value] of [
      ["ShiftLeft", input.sprint],
      ["ControlLeft", low],
      ["KeyT", gear.on],
      ["KeyE", hidden || target],
    ]) {
      const b = byKey(key),
        pressed = String(!!value);
      if (b.getAttribute("aria-pressed") !== pressed)
        b.setAttribute("aria-pressed", pressed);
    }
    for (const [key, available] of [
      ["Space", hand],
      ["KeyT", gear.torch],
      ["KeyG", gear.hammer],
    ]) {
      const b = byKey(key);
      if (b.disabled !== !available) b.disabled = !available;
    }
  }
  return input;
}
