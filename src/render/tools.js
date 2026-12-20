import * as T from "three";
import { mesh } from "./model.js";
const cylinder = new T.CylinderGeometry(1, 1, 1, 20);
const steel = new T.MeshStandardMaterial({
  color: 0xc9d2d7,
  metalness: 0.45,
  roughness: 0.31,
});
export function toolModel(parent, type, { group, box, mat }, target) {
  const root = group(parent);
  const dark = mat(0x243138),
    gold = mat(0xf1af32);
  function tube(material, x, y, z, r, len) {
    const part = mesh(root, material, cylinder, x, y, z);
    part.rotation.z = Math.PI / 2;
    part.scale.set(r, len, r);
  }
  if (type === "torch") {
    tube(dark, 0, 0, 0, 0.044, 0.33);
    for (let i = 0; i < 5; i++)
      tube(gold, -0.136 + 0.028 * i, 0, 0, 0.046, 0.009);
    tube(gold, 0.116, 0, 0, 0.061, 0.084);
    tube(dark, 0.163, 0, 0, 0.066, 0.025);
    tube(mat(0xfff0b4, true), 0.177, 0, 0, 0.055, 0.006);
    box(root, gold, 0.024, 0.044, 0, 0.044, 0.014, 0.028);
  } else if (type === "battery") {
    for (const z of [-0.034, 0.034]) {
      tube(dark, 0, 0, z, 0.033, 0.184);
      tube(gold, 0.061, 0, z, 0.034, 0.057);
      tube(steel, 0.097, 0, z, 0.015, 0.013);
      box(root, mat(0xffffff), 0.062, 0.034, z, 0.032, 0.002, 0.006);
      box(root, mat(0xffffff), 0.062, 0.034, z, 0.006, 0.002, 0.032);
    }
  } else if (type === "hammer") {
    box(root, mat(0xb66e40), 0, 0, 0, 0.39, 0.042, 0.049);
    box(root, gold, -0.114, 0, 0, 0.166, 0.048, 0.052);
    for (let i = 0; i < 4; i++)
      box(root, dark, -0.17 + i * 0.035, 0, 0, 0.009, 0.05, 0.054);
    box(root, steel, 0.155, 0, 0, 0.076, 0.073, 0.202);
    box(root, dark, 0.155, 0, 0.092, 0.084, 0.08, 0.04);
  } else {
    box(root, mat(0x653c2a), 0, 0, 0, 0.32, 0.022, 0.151);
    for (const z of [-0.034, 0.034]) {
      box(root, gold, -0.074, 0.022, z, 0.134, 0.021, 0.036);
      box(root, steel, 0.063, 0.022, z, 0.149, 0.012, 0.014);
      box(root, steel, 0.13, 0.022, z + 0.009, 0.012, 0.012, 0.028);
    }
  }
  if (target)
    root.traverse((o) => {
      if (o.isMesh) o.userData.target = target;
    });
  return root;
}
