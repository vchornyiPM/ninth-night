import { routeAt } from "../game/routes.js";
import * as T from "three";
import { stairs } from "../game/stairs.ts";
export const H = 1.16;
export function house(scene, grid, k) {
  const { group, box, mat, wood, sky, floor, unit } = k;
  const shell = group(scene),
    trim = 0x39251d,
    brass = 0xb38552;
  const plaster = [0x868273, 0x697b75, 0x72828c, 0x97766a];
  const lamp = mat(0xffde9d, true);
  const panes = [];
  function windowFrame(parent, x, z, dir) {
    panes.push(
      new T.Vector3(
        x + 0.18 * Math.sin(dir),
        parent.position.y + 0.59,
        z + 0.18 * Math.cos(dir),
      ),
    );
    const p = group(parent, x, 0.59, z, dir);
    box(p, sky, 0, 0, 0.012, 0.76, 0.62, 0.012);
    for (let s of [-1, 1]) {
      box(p, trim, 0.394 * s, 0, 0.04, 0.04, 0.7, 0.07);
      box(p, wood, 0, 0.33 * s, 0.045, 0.82, 0.04, 0.08);
    }
    box(p, trim, 0, 0.024, 0.044, 0.026, 0.566, 0.04);
    box(p, wood, 0, 0.036, 0.047, 0.76, 0.029, 0.045);
    box(p, 0xb5a98b, 0, -0.268, 0.065, 0.762, 0.031, 0.047);
    box(p, 0x0e1e2a, 0, -0.299, 0.03, 0.76, 0.027, 0.02);
    box(p, trim, 0, -0.352, 0.068, 0.88, 0.036, 0.14);
  }
  for (let l = 0; l < 2; l++) {
    const p = group(shell, 0, l * H, 0);
    grid.forEach((row, z) =>
      [...row].forEach((v, x) => {
        if (routeAt(x + 0.5, z + 0.5, l)) return;
        if (v == "#") {
          const tile = group(p, x + 0.5, 0, z + 0.5);
          box(tile, plaster[(x + z + l) % 4], 0, H / 2, 0, 1, H, 1);
          box(tile, wood, 0, 0.17, 0, 1.008, 0.34, 1.008);
          for (let y of [0.028, 0.343, H - 0.03])
            box(tile, trim, 0, y, 0, 1.018, 0.034, 1.018);
          if ((z == 0 || z == 12) && [2, 7, 14].includes(x))
            windowFrame(p, x + 0.5, z == 0 ? 1 : 12, z == 0 ? 0 : Math.PI);
          if ((x == 0 || x == 16) && [2, 6, 10].includes(z))
            windowFrame(
              p,
              x == 0 ? 1 : 16,
              z + 0.5,
              x == 0 ? Math.PI / 2 : -Math.PI / 2,
            );
        } else {
          let shaft = z == 6 && x >= 7 && x < 10;
          if (!shaft || !l)
            box(p, floor, x + 0.5, -0.016, z + 0.5, 1, 0.032, 1);
          if (!shaft || l)
            box(p, 0x635b56, x + 0.5, H - 0.025, z + 0.5, 1, 0.05, 1);
        }
      }),
    );
    for (let z of [2.5, 6.5, 10.5])
      for (let x of [3, 8.5, 14]) {
        if (x === 8.5 && z === 6.5) continue;
        box(p, brass, x, 1.045, z, 0.018, 0.13, 0.018);
        box(p, trim, x, 0.996, z, 0.26, 0.055, 0.26);
        box(p, lamp, x, 0.959, z, 0.175, 0.038, 0.175);
        box(p, l ? 0x284346 : 0x682f26, x, 0.003, z, 1.86, 0.006, 1.29);
        for (let s of [-1, 1]) {
          box(p, brass, x, 0.007, z + s * 0.58, 1.72, 0.002, 0.013);
          box(p, brass, x + s * 0.86, 0.007, z, 0.013, 0.002, 1.16);
        }
      }
  }
  const count = stairs.count,
    run = stairs.run / count;
  for (let j = 0; j < count; j++) {
    let top = (H * (j + 1)) / count;
    box(shell, wood, 7 + run * (j + 0.5), top / 2, 6.5, run, top, 1);
    box(
      shell,
      0xc79962,
      7 + run * j + 0.009,
      top + 0.001,
      6.5,
      0.018,
      0.006,
      0.985,
    );
  }
  for (let z of [6.012, 6.988]) {
    box(shell, 0x425557, 8.5, H, z, 3, H * 2, 0.024);
    for (let side of [-1, 1]) {
      const rail = box(
        shell,
        brass,
        8.5,
        H / 2 + 0.39,
        z + side * 0.035,
        Math.hypot(H, 3),
        0.028,
        0.028,
      );
      rail.rotation.z = Math.atan2(H, 3);
    }
  }
  for (const [x, y] of [
    [9.986, 0.5],
    [7.014, 1.5],
  ])
    box(shell, wood, x, H * y, 6.5, 0.027, H, 1);
  // Batch static geometry by material, keeping only interactive parts separate.
  shell.updateMatrixWorld(true);
  const packs = new Map();
  shell.traverse((o) => {
    if (o.isMesh) {
      if (!packs.has(o.material)) packs.set(o.material, []);
      packs.get(o.material).push(o.matrixWorld.clone());
    }
  });
  scene.remove(shell);
  for (const [material, matrices] of packs) {
    const batch = new T.InstancedMesh(unit, material, matrices.length);
    matrices.forEach((m, i) => batch.setMatrixAt(i, m));
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
  }
  return panes;
}
