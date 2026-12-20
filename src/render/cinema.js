import { cell } from "../game/chapter.js";
import * as T from "three";
import { oval, mesh, form } from "./model.js";
import { creature } from "./creature.js";

export function cinema(k, house) {
  const { box, group, mat, wood, floor } = k;
  const room = new T.Scene(),
    lens = new T.PerspectiveCamera(43, 1, 0.01, 8);
  room.background = new T.Color(0x040608);
  room.fog = new T.FogExp2(0x101923, 0.22);
  const moon = new T.PointLight(0x91ceff, 2.4, 4),
    lamp = new T.PointLight(0xff9a59, 1.3, 3);
  moon.position.set(-0.81, 0.94, -0.48);
  lamp.position.set(0.66, 0.86, 0.6);
  room.add(moon, lamp, new T.HemisphereLight(0xbcdffe, 0x775146, 0.58));
  box(room, floor, 0, -0.045, 0, 4, 0.09, 4);
  for (const side of [-1, 1]) {
    box(room, wood, side * 0.95, 0.68, -0.88, 1.2, 1.36, 0.06);
    box(room, 0x263031, side * 1.35, 0.67, 0, 0.06, 1.34, 2);
    box(room, 0x372520, side * 0.354, 0.53, -0.82, 0.05, 1.06, 0.08);
  }
  box(room, wood, 0, 1.15, -0.88, 0.71, 0.3, 0.06);
  box(room, mat(0x537487, true), 0, 0.5, -1.7, 0.9, 1.1, 0.04);
  const door = group(room, -0.33, 0, -0.83);
  box(door, k.oak, 0.33, 0.5, 0, 0.66, 1, 0.04);
  for (let i = 0; i < 4; i++) {
    const y = 0.19 + i * 0.21;
    box(door, 0x3e2418, 0.33, y, 0.025, 0.51, 0.17, 0.02);
    box(door, k.oak, 0.33, y, 0.035, 0.48, 0.145, 0.012);
  }
  oval(door, mat(0xe2bb76), 0.56, 0.52, 0.06, 0.029, 0.03, 0.03);
  const bed = group(room);
  box(bed, wood, 0, 0.095, 0, 0.69, 0.19, 1.15);
  box(bed, 0xd4c3a2, 0, 0.215, 0, 0.68, 0.07, 1.13);
  oval(bed, mat(0xe1d2c2), 0, 0.27, -0.36, 0.26, 0.055, 0.145);
  box(bed, 0x476367, 0, 0.263, 0.2, 0.696, 0.05, 0.74);
  const boy = group(room),
    skin = mat(0xb98164),
    shirt = mat(0x2d6872),
    denim = mat(0x293345),
    hair = mat(0x221814);
  form(boy, shirt, [
    [-0.12, 0.084, 0.06],
    [0.045, 0.102, 0.065],
    [0.081, 0.065, 0.044],
  ]);
  const head = group(boy, 0, 0.146, 0);
  oval(head, skin, 0, 0, 0, 0.069, 0.086, 0.073);
  oval(head, hair, 0, 0.043, -0.014, 0.078, 0.061, 0.084);
  oval(head, skin, 0, -0.013, 0.071, 0.011, 0.014, 0.012);
  const stage = group(house, cell.x, 0, cell.z);
  const wall = group(stage);
  const fill = new T.PointLight(0xffdbb5, 1.1, 2.4);
  fill.position.set(0.35, 0.8, 0.24);
  stage.add(fill);
  fill.visible = false;
  box(wall, wood, 0, 0.68, -0.819, 1.1, 1.36, 0.06);
  for (const height of [0.25, 0.85, 1.18])
    box(wall, 0x2d2825, 0, height, -0.781, 1.1, 0.07, 0.022);
  const limbs = [];
  const hoop = new T.TorusGeometry(0.031, 0.005, 7, 24);
  for (const d of [-1, 1]) {
    oval(head, hair, d * 0.029, 0.002, 0.067, 0.006, 0.008, 0.004);
    oval(head, skin, d * 0.07, -0.009, 0, 0.011, 0.019, 0.012);
    const leg = group(boy, d * 0.047, -0.1, 0),
      arm = group(boy, d * 0.096, 0.045, 0);
    oval(leg, denim, 0, -0.122, 0, 0.044, 0.154, 0.047);
    oval(leg, hair, 0, -0.27, 0.018, 0.042, 0.032, 0.069);
    oval(arm, shirt, 0, -0.096, 0, 0.034, 0.127, 0.039);
    oval(arm, skin, 0, -0.226, 0, 0.024, 0.044, 0.023);
    const rope = group(arm, 0, -0.2, 0);
    for (let j = -1; j <= 1; j++)
      mesh(rope, mat(0xc8a578), hoop, 0, j * 0.011, 0).rotation.x = Math.PI / 2;
    const anchor = new T.Vector3(d * 0.37, 0.85, -0.75);
    mesh(wall, mat(0x95816b), hoop, anchor.x, anchor.y, anchor.z);
    const line = box(wall, 0xbf9464, 0, 0, 0, 0.015, 0.015, 1);
    line.visible = false;
    limbs.push({ arm, leg, rope, d, anchor, line, end: new T.Vector3() });
  }
  const beast = creature(k);
  room.add(beast.root);
  const ease = (x) => T.MathUtils.smoothstep(x, 0, 1);
  return (renderer, s, aspect) => {
    const intro = s.mode === "intro",
      t = s.sceneTime,
      wake = intro && t > 3.5;
    const run = ease((t - 0.35) / 1.8),
      grab = ease((t - 1.94) / 0.75);
    const free = ease(s.releaseTime / 0.88),
      strain = s.story.taps / (10 * (s.diff + 1));
    const step = Math.sin(t * 9) * (1 - grab);
    lens.aspect = aspect;
    lens.updateProjectionMatrix();
    bed.visible = wake;

    door.rotation.y = intro && !wake ? -1.49 * ease(t / 0.68) : 0;
    beast.root.visible = intro && !wake && t > 1.3;
    beast.root.position.set(0.89 - 0.8 * grab, 0, -0.19 + 0.23 * grab);
    beast.root.rotation.y = -1.38 + grab * 0.9;
    beast.pose(t * 6, 0.8, t, null, -10, { grab, bite: 0 });
    boy.position.set(
      0,
      0.401 + 0.009 * Math.abs(step) + 0.105 * grab,
      -1.19 + 1.49 * run - 0.17 * grab,
    );
    boy.rotation.set(-0.26 * grab, 0, 0.12 * grab);
    head.rotation.y = 0.72 * ease((t - 1.73) / 0.42);
    const sit = ease((t - 4.6) / 0.83),
      turn = ease((t - 5.3) / 0.72),
      stand = ease((t - 5.98) / 0.55);
    if (wake) {
      boy.position.set(
        0.49 * turn + 0.1 * stand,
        0.365 + 0.128 * sit - 0.095 * stand,
        -0.04,
      );
      boy.rotation.set(-1.48 * (1 - sit), turn * 1.52, 0, "YXZ");
    } else if (!intro) {
      boy.position.set(
        0,
        0.56 - 0.16 * free + 0.016 * s.tug,
        -0.717 + (cell.landing + 0.717) * free + 0.022 * s.tug,
      );
      boy.rotation.set(
        0.13 + s.tug * 0.19 + 0.35 * Math.sin(free * Math.PI),
        0,
        0.046 * s.tug,
      );
      head.rotation.set(0.27 - 0.18 * free, 0.12 * Math.sin(t * 2), 0);
    }
    for (const { arm, leg, rope, d, anchor, line, end } of limbs) {
      leg.rotation.x = intro
        ? wake
          ? -1.48 * sit * (1 - stand)
          : d * step * 0.58
        : -0.28 * (1 - free);
      arm.rotation.x = intro
        ? wake
          ? -0.47
          : -d * step * 0.42 - grab
        : -0.15 - 0.36 * s.tug;
      arm.rotation.z =
        d *
        (intro
          ? wake
            ? 0.21
            : 0.14 + 0.9 * grab
          : (2.23 - 0.23 * strain - 0.13 * s.tug) * (1 - free) + 0.1);
      rope.visible = !intro && free < 0.6;
      rope.scale.setScalar(1 + strain * 0.31 + free);
      rope.position.y = -0.2 - free * 0.21;
      line.visible = rope.visible;
      if (line.visible) {
        rope.getWorldPosition(end);
        line.position.lerpVectors(anchor, end, 0.5);
        line.scale.z = anchor.distanceTo(end);
        line.lookAt(end.add(stage.position));
      }
    }
    if (wake) lens.position.set(1.19, 0.77, 1.08);
    else if (intro)
      lens.position.set(-0.63 + 0.44 * grab, 0.57, 1.68 - 0.45 * run);
    else
      lens.position.set(
        0.16 * Math.sin(t * 0.65),
        0.61 + 0.012 * s.tug,
        0.45 - 0.1 * strain,
      );
    lens.lookAt(
      wake ? boy.position.x : 0,
      wake ? 0.42 : intro ? 0.46 : 0.54,
      boy.position.z,
    );
    if (intro) return renderer.render(room, lens);
    stage.add(boy);
    lens.position.add(stage.position);
    fill.visible = true;
    try {
      renderer.render(house, lens);
    } finally {
      room.add(boy);
      fill.visible = false;
      for (const { line } of limbs) line.visible = false;
    }
  };
}
