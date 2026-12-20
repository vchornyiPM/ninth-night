import * as T from "three";
export function creature({ group, mat }) {
  const root = new T.Group(),
    torso = group(root, 0, 0.38, 0),
    head = group(torso, 0, 0.35, 0.066);
  const fur = mat(0x392f2d),
    hide = mat(0x825c50),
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
  part(torso, fur, 0, 0.097, 0, 0.103, 0.188, 0.075);
  part(torso, fur, 0, 0.174, 0, 0.142, 0.094, 0.084);
  part(torso, fur, 0, 0.258, 0.025, 0.076, 0.1, 0.066);
  part(head, fur, 0, 0, 0, 0.126, 0.118, 0.112);
  part(head, dark, 0, -0.068, 0.089, 0.073, 0.047, 0.029);
  const limbs = [];
  for (const s of [-1, 1]) {
    const leg = group(root, 0.051 * s, 0.381, 0),
      arm = group(torso, 0.127 * s, 0.19, 0),
      shin = group(leg, 0, -0.173, 0),
      fore = group(arm, 0, -0.17, 0);
    arm.rotation.z = 0.16 * s;
    part(leg, fur, 0, -0.08, 0, 0.049, 0.119, 0.052);
    part(shin, fur, 0, -0.079, 0, 0.032, 0.105, 0.034);
    part(shin, hide, 0, -0.18, 0.025, 0.038, 0.03, 0.067);
    part(arm, fur, 0, -0.074, 0, 0.047, 0.115, 0.045);
    part(fore, fur, 0, -0.08, 0, 0.034, 0.106, 0.037);
    part(fore, hide, 0, -0.186, 0.003, 0.04, 0.055, 0.033);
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
    part(head, amber, s * 0.055, 0.005, 0.112, 0.031, 0.015, 0.01).rotation.z =
      s * 0.28;
    part(head, dark, s * 0.055, 0.005, 0.122, 0.004, 0.014, 0.003);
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
    limbs.push({ leg, arm, shin, fore, s });
  }
  part(head, dark, 0, -0.024, 0.134, 0.021, 0.014, 0.014);
  return {
    root,
    pose(phase, speed, t) {
      const run = speed > 2;
      torso.rotation.x = run ? 0.27 : 0.055;
      head.rotation.x = -torso.rotation.x + 0.045 * Math.sin(t * 2);
      head.rotation.y = speed ? 0 : 0.33 * Math.sin(t * 1.6);
      torso.position.y =
        0.38 +
        0.006 * Math.sin(t * 4) +
        (speed ? 0.018 * Math.abs(Math.sin(phase * 6.28)) : 0);
      for (const { leg, arm, shin, fore, s } of limbs) {
        const a = speed ? s * Math.sin(phase * 2 * Math.PI) : 0;
        leg.rotation.x = -a * (run ? 0.85 : 0.47);
        shin.rotation.x =
          0.09 +
          (speed
            ? Math.max(0, s * Math.cos(phase * 2 * Math.PI)) *
              (run ? 1.06 : 0.45)
            : 0);
        arm.rotation.x = a * (run ? 0.98 : 0.44);
        fore.rotation.x = run ? -1.05 : -0.19;
      }
    },
  };
}
