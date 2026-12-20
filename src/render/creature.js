import { form, oval, mesh, fiber } from "./model.js";
import * as T from "three";
export function creature({ group, mat }) {
  const root = new T.Group(),
    torso = group(root, 0, 0.38, 0),
    head = group(torso, 0, 0.35, 0.066);
  const fur = fiber(0x514139, 0.006),
    hide = fiber(0x825c50, 0.003),
    muzzle = mat(0xac8870),
    dark = mat(0x120910),
    bone = mat(0xe9d2a9),
    amber = mat(0xffad22, true);
  const round = new T.SphereGeometry(1, 16, 12),
    cone = new T.ConeGeometry(1, 1, 12);
  function part(p, m, x, y, z, w, h, d, tip = false) {
    const a = new T.Mesh(tip ? cone : round, m);
    a.scale.set(w, h, d);
    a.position.set(x, y, z);
    a.castShadow = true;
    a.receiveShadow = true;
    p.add(a);
    return a;
  }

  const jaw = group(head, 0, -0.046, 0.043);
  form(torso, fur, [
    [-0.055, 0, 0],
    [-0.029, 0.087, 0.063],
    [0.024, 0.1, 0.07],
    [0.081, 0.077, 0.055],
    [0.143, 0.119, 0.078],
    [0.198, 0.149, 0.091, -0.009],
    [0.224, 0.134, 0.078],
    [0.26, 0.072, 0.062, 0.015],
    [0.31, 0.064, 0.068, 0.046],
    [0.345, 0, 0, 0.056],
  ]);
  for (let i = 0; i < 8; i++)
    oval(
      torso,
      hide,
      0,
      0.08 + 0.021 * i,
      -0.053 - 0.041 * Math.sin(i * 0.26),
      0.012,
      0.013,
      0.012,
    );
  form(head, fur, [
    [-0.093, 0, 0],
    [-0.073, 0.081, 0.072],
    [-0.026, 0.129, 0.102],
    [0.012, 0.125, 0.11],
    [0.065, 0.104, 0.094],
    [0.098, 0.068, 0.061],
    [0.116, 0, 0],
  ]);
  oval(head, dark, 0, -0.069, 0.093, 0.069, 0.043, 0.027);
  oval(jaw, hide, 0, -0.044, 0.053, 0.066, 0.021, 0.047);
  oval(jaw, dark, 0, -0.032, 0.053, 0.059, 0.013, 0.045);
  for (const i of [-3, -2, -1, 1, 2, 3])
    part(
      jaw,
      bone,
      0.015 * i,
      -0.023,
      0.085,
      0.006,
      Math.abs(i) === 3 ? 0.036 : 0.021,
      0.006,
      true,
    );
  const limbs = [];
  for (const s of [-1, 1]) {
    const leg = group(root, 0.051 * s, 0.381, 0),
      arm = group(torso, 0.127 * s, 0.19, 0),
      shin = group(leg, 0, -0.173, 0),
      fore = group(arm, 0, -0.17, 0);
    arm.rotation.z = 0.16 * s;

    const foot = group(shin, 0, -0.174, 0);
    form(leg, fur, [
      [-0.2, 0, 0],
      [-0.175, 0.033, 0.036],
      [-0.116, 0.041, 0.045],
      [-0.055, 0.052, 0.059],
      [0, 0.049, 0.048],
      [0.034, 0, 0],
    ]);
    form(shin, fur, [
      [-0.19, 0, 0],
      [-0.164, 0.021, 0.023],
      [-0.111, 0.025, 0.028, -0.008],
      [-0.066, 0.037, 0.04, -0.015],
      [0, 0.032, 0.034],
      [0.023, 0, 0],
    ]);
    oval(foot, hide, 0, -0.009, 0.024, 0.038, 0.025, 0.061);
    for (let i = -1; i <= 1; i++)
      oval(foot, dark, i * 0.022, -0.016, 0.071, 0.013, 0.015, 0.029);
    form(arm, fur, [
      [-0.197, 0, 0],
      [-0.167, 0.029, 0.031],
      [-0.09, 0.043, 0.042],
      [0, 0.048, 0.053],
      [0.035, 0.034, 0.035],
      [0.049, 0, 0],
    ]);
    form(fore, fur, [
      [-0.187, 0, 0],
      [-0.16, 0.021, 0.021],
      [-0.067, 0.037, 0.043],
      [0, 0.031, 0.034],
      [0.023, 0, 0],
    ]);
    oval(fore, hide, 0, -0.186, 0.003, 0.04, 0.055, 0.028);
    oval(fore, hide, -0.034 * s, -0.2, 0.018, 0.012, 0.042, 0.013).rotation.z =
      -s * 0.41;
    for (let i = 0; i < 4; i++)
      oval(fore, hide, (i - 1.5) * 0.017, -0.231, 0.005, 0.01, 0.037, 0.012);
    for (let i = 0; i < 4; i++)
      part(
        fore,
        bone,
        (i - 1.5) * 0.017,
        -0.252,
        0.012,
        0.008,
        0.075,
        0.009,
        true,
      ).rotation.x = Math.PI - 0.29;
    for (let i = 0; i < 4; i++)
      part(
        torso,
        hide,
        0.044 * s,
        0.129 - i * 0.033,
        0.067,
        0.05,
        0.011,
        0.014,
      ).rotation.z = s * 0.28;
    part(
      head,
      fur,
      s * 0.089,
      0.121,
      -0.01,
      0.058,
      0.143,
      0.044,
      true,
    ).rotation.z = -s * 0.22;
    part(
      head,
      hide,
      s * 0.089,
      0.132,
      0.013,
      0.036,
      0.091,
      0.022,
      true,
    ).rotation.z = -s * 0.22;
    part(head, dark, s * 0.055, 0.004, 0.094, 0.049, 0.031, 0.023);

    const eye = group(head, s * 0.055, 0.005, 0.112);
    eye.rotation.z = s * 0.28;
    oval(eye, amber, 0, 0, 0, 0.031, 0.015, 0.01);
    oval(eye, dark, 0, 0, 0.01, 0.004, 0.014, 0.003);
    oval(eye, mat(0xfffee1, true), -0.007, 0.005, 0.01, 0.003, 0.003, 0.002);
    oval(head, fur, s * 0.054, 0.032, 0.098, 0.059, 0.015, 0.02).rotation.z =
      s * 0.33;
    for (let i = 0; i < 3; i++) {
      const path = new T.CatmullRomCurve3([
        new T.Vector3(s * 0.039, -0.03 - 0.006 * i, 0.13),
        new T.Vector3(s * 0.105, -0.027 - 0.011 * i, 0.144),
        new T.Vector3(s * 0.18, -0.034 - 0.021 * i, 0.135),
      ]);
      mesh(head, muzzle, new T.TubeGeometry(path, 8, 0.00085, 4, false));
    }
    part(head, muzzle, s * 0.028, -0.035, 0.111, 0.038, 0.024, 0.024);
    for (let i = 0; i < 4; i++)
      part(
        head,
        bone,
        s * (0.009 + i * 0.014),
        -0.069,
        0.117,
        0.008,
        i === 3 ? 0.048 : 0.024,
        0.008,
        true,
      ).rotation.x = Math.PI;
    limbs.push({ eye, foot, leg, arm, shin, fore, s });
  }
  part(head, dark, 0, -0.024, 0.134, 0.021, 0.014, 0.014);

  let last = 0,
    gait = 0,
    run = 0;
  return {
    root,
    pose(phase, speed, t, look = null, pushAt = -10, attack = null) {
      const dt = T.MathUtils.clamp(t - last, 0, 0.12);
      last = t;
      gait = T.MathUtils.damp(gait, speed > 0 ? 1 : 0, 16, dt);
      run = T.MathUtils.damp(run, speed > 2 ? 1 : 0, 9, dt);
      const cycle = phase * Math.PI * 2,
        breath = Math.sin(t * 3.1);
      const push = Math.sin(
        Math.PI * T.MathUtils.clamp((t - pushAt) / 0.49, 0, 1),
      );
      torso.rotation.x = 0.07 + run * 0.26 + 0.016 * breath;
      torso.rotation.y = 0.146 * gait * Math.sin(cycle);
      torso.position.y =
        0.38 + 0.004 * breath + 0.017 * gait * Math.sin(cycle) ** 2;
      head.rotation.x = -torso.rotation.x + 0.045 * breath + 0.12 * run;
      const yaw =
        look === null
          ? 0.33 * Math.sin(t * 1.6)
          : -T.MathUtils.clamp(
              Math.atan2(Math.sin(look), Math.cos(look)),
              -0.71,
              0.71,
            );
      head.rotation.y = T.MathUtils.damp(
        head.rotation.y,
        yaw - torso.rotation.y,
        11,
        dt,
      );
      jaw.rotation.x =
        0.03 + 0.062 * breath + run * (0.31 + 0.095 * Math.sin(cycle * 2));
      if (attack) {
        head.rotation.set(0.08, 0, 0.07 * Math.sin(t * 21));
        torso.rotation.set(0.08, 0, 0);
        torso.position.y = 0.38;
        jaw.rotation.x = 0.21 + 0.71 * attack.bite + 0.09 * Math.sin(t * 31);
      }
      for (const { eye, foot, leg, arm, shin, fore, s } of limbs) {
        eye.scale.y = attack
          ? 1
          : 0.08 + 0.92 * Math.min(1, Math.abs((t % 4.17) - 2) * 15);
        const a = s * Math.sin(cycle) * gait,
          lift = gait * Math.max(0, s * Math.cos(cycle));
        leg.rotation.x = -0.075 - a * (0.47 + 0.38 * run) - lift * 0.2;
        shin.rotation.x = 0.14 + lift * (0.54 + 0.62 * run);
        foot.rotation.x = -leg.rotation.x - shin.rotation.x + lift * 0.48;
        arm.rotation.x = a * (0.44 + 0.54 * run) - (s === 1 ? push * 1.45 : 0);
        fore.rotation.x = -0.23 - 0.8 * run + 0.13 * a - 0.04 * breath;
        if (attack) {
          arm.rotation.set(-0.56 - attack.grab * 0.86, 0, s * 0.14);
          fore.rotation.set(-0.41, -s * 0.35, 0);
        }
      }
    },
  };
}
