import { colors } from "../game/chapter.js";
import { buildRoute } from "./routes.js";
import { elevation } from "../game/routes.js";
import { toolModel } from "./tools.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { oval, fiber } from "./model.js";
const profiles = new Map();
const bronze = new T.MeshStandardMaterial({
  color: 0xd9a969,
  metalness: 0.49,
  roughness: 0.35,
});
const linen = fiber(0x567b79, 0.003);
import * as T from "three";
import { H } from "./house.js";
const brass = 0xd9a969,
  ink = 0x171719;
export function props(scene, s, k) {
  const { box, mat, group, wood, oak, plaque, paper } = k;
  const roots = [],
    events = [],
    keys = new Map(),
    ring = new T.TorusGeometry(0.064, 0.017, 8, 24);
  function bevel(parent, m, x, y, z, w, h, d, target, r = 0.009) {
    const id = [w, h, d, r].join("/");
    if (!profiles.has(id))
      profiles.set(id, new RoundedBoxGeometry(w, h, d, 1, r));
    const b = box(parent, m === brass ? bronze : m, x, y, z, w, h, d, target);
    b.geometry = profiles.get(id);
    b.scale.setScalar(1);
    return b;
  }
  function key(o, base) {
    const p = group(base),
      metal = new T.MeshStandardMaterial({
        color: o.color,
        roughness: 0.27,
        metalness: 0.28,
        emissive: o.color,
        emissiveIntensity: 0.23,
      });
    const rim = new T.Mesh(ring, metal);
    rim.rotation.x = Math.PI / 2;
    rim.position.x = -0.114;
    rim.userData.target = o;
    rim.castShadow = true;
    p.add(rim);
    box(p, metal, 0.064, 0, 0, 0.224, 0.03, 0.042, o);
    box(p, metal, 0.155, 0, 0.037, 0.036, 0.03, 0.078, o);
    box(p, metal, 0.094, 0, 0.03, 0.028, 0.03, 0.059, o);
    p.userData.key = o;
    keys.set(o, p);
    return p;
  }
  function locker(p, o) {
    const paint = 0x30595a;
    box(p, ink, 0, 0.48, -0.273, 0.76, 0.96, 0.034);
    for (let side of [-1, 1])
      box(p, paint, 0.366 * side, 0.48, 0, 0.028, 0.96, 0.58);
    box(p, paint, 0, 0.955, 0, 0.76, 0.02, 0.58);
    const hinge = group(p, -0.35, 0, 0.28);
    const leaf = group(hinge, 0.35);
    box(leaf, paint, 0, 0.477, 0, 0.704, 0.94, 0.024);
    for (let j = 0; j < 5; j++)
      box(leaf, ink, 0, 0.68 + j * 0.03, 0.016, 0.41, 0.014, 0.013);
    for (const j of [-1, 1]) {
      bevel(leaf, 0x456566, j * 0.318, 0.47, 0.014, 0.024, 0.9, 0.015);
      bevel(leaf, 0x456566, 0, 0.47 + j * 0.431, 0.014, 0.63, 0.024, 0.015);
      for (const f of [-1, 1])
        oval(
          leaf,
          bronze,
          j * 0.318,
          0.47 + f * 0.43,
          0.025,
          0.009,
          0.009,
          0.004,
        );
      bevel(leaf, 0x273c3e, -0.35, 0.47 + j * 0.28, 0.016, 0.026, 0.13, 0.035);
    }
    for (let i = 0; i < 5; i++)
      bevel(
        leaf,
        0x467273,
        0,
        0.69 + i * 0.03,
        0.026,
        0.432,
        0.014,
        0.029,
      ).rotation.x = 0.46;
    bevel(leaf, 0x231e19, 0, 0.865, 0.022, 0.365, 0.096, 0.018, null, 0.006);
    const label = box(
      leaf,
      plaque(s.L("Шафа")),
      0,
      0.865,
      0.034,
      0.35,
      0.086,
      0.008,
    );
    label.receiveShadow = label.castShadow = false;
    box(leaf, ink, 0.218, 0.476, 0.026, 0.084, 0.195, 0.026);
    bevel(leaf, brass, 0.218, 0.476, 0.064, 0.043, 0.15, 0.043, o);
    for (let j of [-1, 1])
      bevel(leaf, brass, 0.218, 0.476 + j * 0.07, 0.047, 0.043, 0.026, 0.06, o);
    events.push((st) => {
      label.material = plaque(st.L("Шафа"));
      let a = 0;
      if (st.hidden === o) {
        let t = st.entry.t;
        a =
          st.motion?.kind === "out"
            ? Math.sin(Math.PI * st.motion.t)
            : Math.max(0, Math.min(1, t / 0.35, (1.2 - t) / 0.33));
      }
      hinge.rotation.y = -a * 1.6;
      // Slatted first-person overlay replaces the near plane while inside.
      leaf.visible = st.hidden !== o || a > 0.05;
    });
  }
  function desk(p, o) {
    const isDrawer = ["Шухляда", "Тумбочка"].includes(o.name);
    const bath = o.name === "Ванна",
      bed = o.name === "Ліжко";
    let tray;
    if (bath) {
      bevel(p, 0x69787c, 0, 0.112, 0, 0.78, 0.224, 0.58);
      for (let j of [-1, 1]) {
        bevel(p, 0xc0cfcb, 0, 0.24, 0.286 * j, 0.86, 0.06, 0.068);
        bevel(p, 0xc0cfcb, 0.396 * j, 0.24, 0, 0.068, 0.06, 0.56);
      }
      bevel(p, 0xb8c3bf, 0, 0.219, 0, 0.72, 0.012, 0.51);
      for (const f of [-1, 1]) {
        oval(p, bronze, -0.31 + f * 0.064, 0.281, -0.26, 0.025, 0.029, 0.025);
        bevel(p, brass, -0.31 + f * 0.064, 0.314, -0.26, 0.067, 0.014, 0.014);
      }
      bevel(p, brass, -0.31, 0.362, -0.13, 0.032, 0.05, 0.033);
      bevel(p, brass, -0.31, 0.31, -0.26, 0.033, 0.15, 0.033);
      box(p, brass, -0.31, 0.38, -0.2, 0.033, 0.03, 0.15);
    } else if (bed) {
      bevel(p, wood, 0, 0.094, 0, 0.86, 0.084, 0.64);
      bevel(p, 0xaca694, 0, 0.177, 0, 0.84, 0.082, 0.64, null, 0.032);
      bevel(p, wood, 0, 0.19, -0.306, 0.86, 0.38, 0.034);
      bevel(p, wood, 0, 0.387, -0.306, 0.886, 0.027, 0.059);
      for (const f of [-1, 1]) {
        bevel(
          p,
          0xc3b9a2,
          0.178 * f,
          0.247,
          -0.186,
          0.335,
          0.072,
          0.191,
          null,
          0.035,
        ).rotation.y = f * 0.043;
        for (const z of [-0.27, 0.27])
          bevel(p, wood, f * 0.383, 0.036, z, 0.058, 0.072, 0.058);
      }
      bevel(p, linen, 0, 0.242, 0.118, 0.854, 0.056, 0.403, null, 0.027);
      bevel(p, linen, 0, 0.263, -0.053, 0.86, 0.042, 0.083, null, 0.019);
      for (const z of [0.21, 0.235])
        bevel(p, 0x9aa697, 0, 0.27, z, 0.835, 0.003, 0.009);
    } else {
      for (const x of [-0.38, 0.38]) {
        for (const z of [-0.26, 0.26])
          oval(p, wood, x, 0.035, z, 0.039, 0.037, 0.039);
        bevel(p, wood, x, 0.143, -0.016, 0.087, 0.211, 0.58);
      }
      bevel(p, wood, 0, 0.135, -0.017, 0.76, 0.192, 0.59);
      bevel(p, wood, 0, 0.049, 0, 0.847, 0.033, 0.617);
      bevel(p, 0x976441, 0, 0.255, 0, 0.86, 0.03, 0.64);
      bevel(p, 0x503122, 0, 0.235, 0, 0.851, 0.014, 0.616);
      if (isDrawer) {
        box(p, ink, 0, 0.146, 0.29, 0.8, 0.197, 0.032);
        tray = group(p);
        box(tray, wood, 0, 0.162, 0.185, 0.75, 0.03, 0.26);
        for (let j of [-1, 1])
          box(tray, wood, 0.37 * j, 0.151, 0.185, 0.024, 0.135, 0.26);
        box(tray, wood, 0, 0.157, 0.316, 0.79, 0.162, 0.024);
        bevel(tray, 0x76462b, 0, 0.157, 0.329, 0.721, 0.112, 0.014);
        for (const f of [-1, 1]) {
          oval(tray, bronze, 0.097 * f, 0.157, 0.338, 0.031, 0.033, 0.009);
          oval(
            tray,
            bronze,
            0.097 * f,
            0.157,
            0.345,
            0.013,
            0.013,
            0.017,
          ).userData.target = o;
        }
        bevel(tray, brass, 0, 0.157, 0.35, 0.23, 0.043, 0.046, o);
        events.push(() => (tray.position.z = (o.slide || 0) * 0.26));
      } else {
        for (let i = 0; i < 5; i++) {
          const h = 0.085 + 0.02 * (i % 3);
          bevel(
            p,
            0xc9b78c,
            0.285,
            0.27 + h / 2,
            -0.21 + i * 0.083,
            0.17,
            h - 0.008,
            0.066,
          );
          for (const y of [0.29, 0.333])
            box(p, brass, 0.397, y, -0.21 + i * 0.083, 0.004, 0.006, 0.075);
          bevel(
            p,
            i % 2 ? 0x8c4231 : 0x365957,
            0.3,
            0.27 + h / 2,
            -0.21 + i * 0.083,
            0.19,
            h,
            0.075,
          );
        }
      }
    }
    if (o.color) {
      const item = key(o, p);
      item.rotation.y = -0.22;
      events.push(() => {
        item.visible = !!o.color && (!isDrawer || o.open || o.slide > 0.72);
        item.position.set(
          0,
          isDrawer ? 0.195 : bath ? 0.242 : 0.289,
          isDrawer ? 0.185 + (o.slide || 0) * 0.26 : 0,
        );
      });
    }
  }
  function exit(p, o) {
    box(p, k.sky, 0, 0.51, 0.002, 0.94, 1.02, 0.002);
    const leaf = group(p, -0.47, 0, 0.025);
    const door = group(leaf, 0.47);
    box(door, oak, 0, 0.51, 0, 0.94, 1.02, 0.04, o);
    for (const side of [-1, 1])
      bevel(door, oak, 0.426 * side, 0.51, 0.034, 0.072, 0.99, 0.028, o);
    for (const y of [0.055, 0.78, 0.96])
      bevel(door, oak, 0, y, 0.031, 0.78, 0.071, 0.02, o);
    const label = box(
      door,
      plaque(s.L("Вихід")),
      0,
      0.824,
      0.046,
      0.64,
      0.15,
      0.021,
      o,
    );
    label.receiveShadow = label.castShadow = false;
    bevel(door, bronze, -0.22, 0.51, 0.04, 0.235, 0.355, 0.042, o);
    const pad = box(door, k.keypad, -0.22, 0.51, 0.064, 0.212, 0.33, 0.017, o);
    pad.castShadow = pad.receiveShadow = false;
    const led = box(
      door,
      mat(0xff9f40, true),
      -0.22,
      0.646,
      0.077,
      0.155,
      0.013,
      0.008,
      o,
    );
    const locks = colors.slice(0, s.story?.total ?? 2).map((col, i) => {
      const y = 0.43 + 0.132 * (i - ((s.story?.total ?? 2) - 1) / 2);
      bevel(door, bronze, 0.245, y, 0.04, 0.14, 0.12, 0.034, o);
      const b = bevel(door, mat(col), 0.245, y, 0.06, 0.12, 0.103, 0.015, o);
      oval(door, bronze, 0.245, y, 0.069, 0.036, 0.036, 0.009).userData.target =
        o;
      oval(
        door,
        ink,
        0.245,
        y + 0.008,
        0.079,
        0.011,
        0.011,
        0.004,
      ).userData.target = o;
      box(door, ink, 0.245, y - 0.008, 0.079, 0.011, 0.029, 0.008, o);
      return { b, col };
    });
    events.push((st) => {
      label.material = plaque(st.L("Вихід"));
      for (let { b, col } of locks)
        b.material = st.opened.includes(col) ? mat("#72ffb5", true) : mat(col);
      led.material = mat(st.unlocked ? 0x6cd58a : 0xff9f40, true);
      leaf.rotation.y = st.motion?.kind == "escape" ? -st.motion.t * 1.46 : 0;
    });
  }
  for (let l = 0; l < 2; l++) {
    let root = group(scene, 0, l * H);
    roots.push(root);
    for (const o of s.levels[l].list) {
      const p = group(root, o.x, 0, o.y, Math.atan2(o.fx || 0, o.fy || 0));
      if (o.k === "route") buildRoute(root, o, k, events);
      if (o.k === "gear") {
        const model = toolModel(p, o.type, k, o);
        model.position.y = o.height;
        events.push(() => (model.visible = !o.taken));
      }
      if (o.k === "box") locker(p, o);
      if (o.k === "desk") desk(p, o);
      if (o.k === "exit") exit(p, o);
      if (o.k === "note") {
        box(p, wood, 0, 0.158, 0, 0.33, 0.31, 0.32);
        box(p, wood, 0, 0.343, 0.016, 0.22, 0.058, 0.033);
        const page = box(p, paper, 0, 0.376, 0, 0.246, 0.014, 0.255, o);
        page.rotation.x = -0.43;
      }
    }
    s.doors.forEach((o, j) => {
      const leaf = group(root);
      box(leaf, oak, 0, 0.49, 0, 0.966, 0.98, 0.08);
      const plates = [],
        levers = [];
      for (const y of [0.185, 0.795])
        bevel(leaf, bronze, -0.469, y, 0, 0.028, 0.125, 0.095);
      for (let f of [-1, 1]) {
        for (const y of [0.232, 0.751]) {
          box(leaf, 0x301c13, 0, y, 0.044 * f, 0.737, 0.362, 0.014);
          bevel(leaf, 0xa36b42, 0, y, 0.051 * f, 0.714, 0.342, 0.019);
          bevel(leaf, 0x492618, 0, y, 0.057 * f, 0.677, 0.305, 0.017);
          for (const side of [-1, 1])
            bevel(leaf, oak, 0.163 * side, y, 0.061 * f, 0.306, 0.273, 0.018);
        }
        bevel(leaf, bronze, 0.404, 0.47, 0.049 * f, 0.076, 0.201, 0.019);
        bevel(leaf, 0x493729, 0.404, 0.47, 0.059 * f, 0.061, 0.18, 0.009);
        oval(leaf, ink, 0.404, 0.425, 0.066 * f, 0.011, 0.012, 0.005);
        box(leaf, ink, 0.404, 0.411, 0.066 * f, 0.012, 0.024, 0.005);
        oval(leaf, bronze, 0.404, 0.508, 0.071 * f, 0.029, 0.029, 0.024);
        const pivot = group(leaf, 0.404, 0.508, 0.095 * f);
        bevel(pivot, brass, -0.064, 0, 0, 0.156, 0.025, 0.032);
        oval(pivot, bronze, -0.133, 0, 0, 0.022, 0.017, 0.019);
        levers.push(pivot);
        plates.push(
          box(
            leaf,
            plaque(s.L("Кабінет")),
            0,
            0.75,
            0.075 * f,
            0.61,
            0.138,
            0.011,
          ),
        );
        plates.at(-1).castShadow = plates.at(-1).receiveShadow = false;
        if (f < 0) plates.at(-1).rotation.y = Math.PI;
      }
      const frame = group(
        root,
        o.x + 0.5,
        0,
        o.y + 0.5,
        o.y === 4 || o.y === 8 ? 0 : Math.PI / 2,
      );
      for (const side of [-1, 1])
        bevel(frame, oak, 0.501 * side, 0.49, 0, 0.043, 0.982, 0.174);
      box(
        root,
        oak,
        o.x + 0.5,
        1.057,
        o.y + 0.5,
        o.y == 4 || o.y == 8 ? 1 : 0.13,
        0.154,
        o.y == 4 || o.y == 8 ? 0.13 : 1,
      );
      events.push((st) => {
        const current = st.doors[j],
          v = l === st.level ? current : st.levels[l].state[j],
          h = current.y === 4 || current.y === 8;
        let a = (v.f * v.f * (3 - 2 * v.f) * Math.PI) / 2,
          sg = v.sign || 1;
        let u = h ? Math.cos(a) : sg * Math.sin(a),
          w = h ? sg * Math.sin(a) : Math.cos(a);
        leaf.position.set(
          current.x + (h ? 0.045 : 0.5) + 0.472 * u,
          0,
          current.y + (h ? 0.5 : 0.045) + 0.472 * w,
        );
        leaf.rotation.y = -Math.atan2(w, u);
        for (const lever of levers)
          lever.rotation.z =
            0.42 *
            Math.sin(Math.PI * Math.min(1, 2 * (v.shut ? 1 - v.f : v.f)));
        for (const plate of plates) {
          plate.visible = v.locked;
          plate.material = plaque(st.L("Кабінет"));
        }
      });
    });
  }
  return {
    dispose() {
      for (const p of roots) scene.remove(p);
      for (const v of keys.values()) v.children[0].material.dispose();
      ring.dispose();
    },
    sync(st) {
      for (const fn of events) fn(st);
      for (const [o, p] of keys)
        if (o.k === "key" && !o.color) {
          p.removeFromParent();
          p.children[0].material.dispose();
          keys.delete(o);
        }
      for (const o of st.items)
        if (o.k === "key") {
          let p = keys.get(o) ?? key(o, roots[st.level]);
          p.position.set(
            o.x,
            0.024 + (o.fall?.h ?? o.rest ?? 0) + elevation(o.x, o.y, st.level),
            o.y,
          );
          const a = o.fall ? Math.min(1, o.fall.age / 0.52) : 1;
          p.rotation.set(
            0.65 * Math.sin(a * Math.PI * 2),
            0.25 + Math.PI * 2 * a,
            0,
          );
        }
    },
  };
}
