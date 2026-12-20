import * as T from "three";
import { H } from "./house.js";
const brass = 0xd9a969,
  ink = 0x171719;
export function props(scene, s, k) {
  const { box, mat, group, wood, sign, paper } = k;
  const roots = [],
    events = [],
    keys = new Map(),
    ring = new T.TorusGeometry(0.064, 0.017, 8, 24);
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
    const label = box(
      leaf,
      sign(s.L("Шафа")),
      0,
      0.879,
      0.018,
      0.315,
      0.08,
      0.008,
    );
    box(leaf, ink, 0.218, 0.476, 0.026, 0.084, 0.195, 0.026);
    box(leaf, brass, 0.218, 0.476, 0.064, 0.043, 0.15, 0.043, o);
    for (let j of [-1, 1])
      box(leaf, brass, 0.218, 0.476 + j * 0.07, 0.047, 0.043, 0.026, 0.06, o);
    events.push((st) => {
      label.material = sign(st.L("Шафа"));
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
      box(p, 0x69787c, 0, 0.112, 0, 0.78, 0.224, 0.58);
      for (let j of [-1, 1]) {
        box(p, 0xc0cfcb, 0, 0.24, 0.286 * j, 0.86, 0.06, 0.068);
        box(p, 0xc0cfcb, 0.396 * j, 0.24, 0, 0.068, 0.06, 0.56);
      }
      box(p, brass, -0.31, 0.31, -0.26, 0.033, 0.15, 0.033);
      box(p, brass, -0.31, 0.38, -0.2, 0.033, 0.03, 0.15);
    } else if (bed) {
      box(p, wood, 0, 0.068, 0, 0.86, 0.136, 0.64);
      box(p, 0x607b7a, 0, 0.177, 0, 0.84, 0.082, 0.64);
      box(p, 0xc3b9a2, 0, 0.247, -0.186, 0.54, 0.07, 0.195);
      box(p, wood, 0, 0.19, -0.306, 0.86, 0.38, 0.034);
    } else {
      box(p, wood, 0, 0.127, -0.017, 0.85, 0.25, 0.59);
      box(p, 0x976441, 0, 0.26, 0, 0.86, 0.02, 0.64);
      if (isDrawer) {
        box(p, ink, 0, 0.146, 0.29, 0.8, 0.197, 0.032);
        tray = group(p);
        box(tray, wood, 0, 0.162, 0.185, 0.75, 0.03, 0.26);
        for (let j of [-1, 1])
          box(tray, wood, 0.37 * j, 0.151, 0.185, 0.024, 0.135, 0.26);
        box(tray, wood, 0, 0.157, 0.316, 0.79, 0.162, 0.024);
        box(tray, brass, 0, 0.157, 0.35, 0.23, 0.043, 0.046, o);
        events.push(() => (tray.position.z = (o.slide || 0) * 0.26));
      } else {
        for (let j = 0; j < 5; j++)
          box(
            p,
            j % 2 ? 0x8c4231 : 0x365957,
            0.3,
            0.31,
            -0.21 + j * 0.083,
            0.19,
            0.085,
            0.075,
          );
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
    box(door, wood, 0, 0.51, 0, 0.94, 1.02, 0.04, o);
    const label = box(
      door,
      sign(s.L("Вихід")),
      0,
      0.81,
      0.032,
      0.64,
      0.15,
      0.021,
      o,
    );
    box(door, ink, -0.22, 0.51, 0.04, 0.22, 0.328, 0.04, o);
    let pad = [];
    for (let j = 0; j < 9; j++)
      pad.push(
        box(
          door,
          brass,
          -0.282 + (j % 3) * 0.06,
          0.432 + Math.floor(j / 3) * 0.078,
          0.068,
          0.043,
          0.043,
          0.017,
          o,
        ),
      );
    const locks = ["#ff4337", "#36baff"].map((col, i) => {
      const b = box(
        door,
        mat(col, true),
        0.245,
        0.43 + 0.195 * i,
        0.044,
        0.138,
        0.133,
        0.034,
        o,
      );
      box(door, ink, 0.245, 0.43 + 0.195 * i, 0.07, 0.021, 0.047, 0.02, o);
      return { b, col };
    });
    events.push((st) => {
      label.material = sign(st.L("Вихід"));
      for (let { b, col } of locks)
        b.material = mat(st.opened.includes(col) ? "#72ffb5" : col, true);
      for (let b of pad) b.material = mat(st.unlocked ? 0x6cd58a : brass, true);
      leaf.rotation.y = st.motion?.kind == "escape" ? -st.motion.t * 1.46 : 0;
    });
  }
  for (let l = 0; l < 2; l++) {
    let root = group(scene, 0, l * H);
    roots.push(root);
    for (const o of s.levels[l].list) {
      const p = group(root, o.x, 0, o.y, Math.atan2(o.fx || 0, o.fy || 0));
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
      box(leaf, wood, 0, 0.49, 0, 0.966, 0.98, 0.08);
      const plates = [];
      for (let f of [-1, 1]) {
        for (let y of [0.23, 0.76])
          box(leaf, 0x543321, 0, y, 0.045 * f, 0.758, 0.34, 0.019);
        box(leaf, brass, 0.298, 0.49, 0.078 * f, 0.152, 0.036, 0.05);
        plates.push(
          box(
            leaf,
            sign(s.L("Кабінет")),
            0,
            0.75,
            0.062 * f,
            0.61,
            0.138,
            0.011,
          ),
        );
        if (f < 0) plates.at(-1).rotation.y = Math.PI;
      }
      box(
        root,
        wood,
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
        for (const plate of plates) {
          plate.visible = v.locked;
          plate.material = sign(st.L("Кабінет"));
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
        if (o.k === "key" && !keys.has(o)) {
          let p = key(o, roots[st.level]);
          p.position.set(o.x, 0.024, o.y);
          p.rotation.y = 0.25;
        }
    },
  };
}
