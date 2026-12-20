import { toolModel } from "./tools.js";
import * as T from "three";
import { form, oval, mesh, fiber } from "./model.js";
export function handModel({ group, mat, box }) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1, 0.01, 3);
  const light = new T.DirectionalLight(0xffd5ac, 2.1);
  light.position.set(-2, 3, 1);
  scene.add(light, new T.HemisphereLight(0xc0dcff, 0x855045, 1.3));
  const wrist = group(scene),
    skin = fiber(0xc58b71, 0.001),
    nail = mat(0xcb9783),
    cloth = fiber(0x30414a, 0.005);
  form(wrist, cloth, [
    [-0.55, 0, 0],
    [-0.54, 0.12, 0.1],
    [-0.19, 0.079, 0.075],
    [-0.145, 0.09, 0.071],
    [-0.12, 0.071, 0.06],
    [-0.11, 0.073, 0.06],
    [-0.065, 0.068, 0.054],
    [-0.055, 0.052, 0.044],
    [-0.055, 0, 0],
  ]);
  for (let i = 0; i < 4; i++)
    oval(
      wrist,
      mat(0x26343e),
      0,
      -0.077 - i * 0.01,
      0,
      0.071 + i * 0.001,
      0.004,
      0.058,
    );
  form(wrist, skin, [
    [-0.1, 0, 0],
    [-0.09, 0.049, 0.039],
    [0, 0.047, 0.032],
    [0.038, 0.064, 0.038],
    [0.096, 0.069, 0.032],
    [0.123, 0.059, 0.025],
    [0.13, 0, 0],
  ]);
  oval(wrist, skin, -0.041, 0.051, -0.013, 0.037, 0.054, 0.03).rotation.z =
    0.34;
  const fingers = [];
  for (let i = 0; i < 5; i++) {
    const thumb = i === 4;
    const base = group(
      wrist,
      thumb ? -0.052 : (i - 1.5) * 0.032,
      thumb ? 0.052 : 0.116 - 0.007 * Math.abs(i - 1),
      thumb ? -0.019 : 0,
    );
    const r = [0.016, 0.017, 0.016, 0.014, 0.021][i];
    const joints = [];
    let parent = base;
    for (const len of thumb
      ? [0.056, 0.05]
      : [0.052, 0.035, 0.03].map((v) => v * [0.97, 1.04, 0.97, 0.8][i])) {
      const joint = group(parent);
      joints.push(joint);
      form(
        joint,
        skin,
        [
          [-r, 0, 0],
          [-r * 0.62, r * 0.86, r * 0.8],
          [0, r, r],
          [len * 0.55, r * 0.87, r * 0.84],
          [len, r * 0.91, r * 0.92],
          [len + r * 0.65, r * 0.68, r * 0.66],
          [len + r * 0.94, 0, 0],
        ],
        14,
      );
      parent = group(joint, 0, len);
    }
    oval(parent, nail, 0, -0.005, r * 0.83, r * 0.63, r * 0.95, r * 0.15);
    fingers.push({ base, joints });
  }
  const tools = {};
  for (const name of ["hammer", "pick"]) {
    const model = toolModel(wrist, name, { group, box, mat });
    model.position.set(-0.065, 0.194, -0.042);
    model.scale.setScalar(0.68);
    tools[name] = model;
  }
  const key = group(wrist, -0.076, 0.174, -0.046);
  const metal = new T.MeshStandardMaterial({ roughness: 0.28, metalness: 0.4 });
  mesh(key, metal, new T.TorusGeometry(0.032, 0.006, 10, 36));
  box(key, metal, 0, 0.083, 0, 0.014, 0.106, 0.014);
  for (let j = 0; j < 2; j++)
    box(key, metal, -0.013, 0.105 + 0.024 * j, 0, 0.032, 0.013, 0.014);
  let phase = 0,
    last = 0,
    sway = 0;
  function pose(s, aspect, view) {
    if (camera.aspect !== aspect) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    const dt = T.MathUtils.clamp(s.time - last, 0, 0.1);
    last = s.time;
    const moving =
      s.walking || s.held?.KeyW || s.held?.KeyS || s.held?.KeyA || s.held?.KeyD;
    phase += dt * (s.running ? 12 : 7);
    sway = T.MathUtils.damp(sway, moving ? (s.running ? 1.6 : 1) : 0, 14, dt);
    const action = s.motion,
      q = action?.kind,
      t = action?.t || 0;
    const smooth = (a, b) => T.MathUtils.smoothstep(t, a, b);
    const reach = q === "out" ? 0 : smooth(0, 0.42) * (1 - smooth(0.48, 1));
    const turn = s.armTurn || 0;
    const color = q === "unlock" && t < 0.49 ? action.start : s.hand;
    for (const [name, model] of Object.entries(tools)) {
      model.visible = name === q;
      model.rotation.set(
        name === "hammer" ? 1.5 : 0,
        0,
        1.3 +
          (name === "hammer"
            ? 0.85 * Math.sin(t * 7)
            : 0.17 * Math.sin(t * 26)),
      );
    }
    key.visible = !!color && q !== "hammer" && q !== "pick";
    if (color) metal.color.set(color);
    key.rotation.set(
      0.18,
      0.28 + turn * 0.35,
      -0.3 + 0.06 * Math.sin(phase) * sway,
    );
    const grip = color ? 1 : reach;
    fingers.forEach(({ base, joints }, i) => {
      const thumb = i === 4;
      base.rotation.z = thumb
        ? 0.55 - 0.86 * grip
        : (1.5 - i) * 0.08 + (i === 0 ? 0.34 * grip : 0);
      joints.forEach(
        (j, k) =>
          (j.rotation.x = thumb
            ? [-0.82 + 0.58 * grip, 0.77 * grip][k]
            : -(
                (i === 0 ? [0.14, 0.65, 0.87] : [0.56, 0.95, 0.62])[k] *
                  (0.58 + 0.42 * grip) +
                0.06 * i
              )),
      );
    });
    let x = 0,
      y = q === "drawer" ? -0.08 * (action.obj.slide || 0) : 0;
    if (q === "door" || q === "pick" || q === "hammer") {
      const o = action.obj;
      const v = new T.Vector3(
        o.cx + 0.34 * o.u,
        view.position.y + (s.low ? 0.185 : -0.07),
        o.cy + 0.34 * o.v,
      ).project(view);
      if (Number.isFinite(v.x + v.y)) {
        x = 0.39 * aspect * T.MathUtils.clamp(v.x, -0.75, 0.75);
        y = 0.39 * T.MathUtils.clamp(v.y, -0.75, 0.75);
      }
    }
    const mix = T.MathUtils.lerp,
      bob = 0.014 * sway * Math.sin(phase);
    wrist.position.set(
      mix(0.222 * aspect + turn * 0.04 + bob, x + 0.153, reach),
      mix(
        (color ? -0.25 : -0.335) + 0.005 * Math.sin(s.time * 2) + Math.abs(bob),
        y - 0.088,
        reach,
      ),
      -0.72 - 0.16 * reach,
    );
    wrist.rotation.set(
      -0.27 - 0.32 * reach,
      0.26 + turn * 0.35,
      0.56 + reach * 0.22 + bob * 2 + (q === "unlock" ? reach * 0.52 : 0),
    );
  }
  return { scene, camera, pose };
}
