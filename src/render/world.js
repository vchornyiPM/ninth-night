import { cinema } from "./cinema.js";
import { routeAt, elevation as routeHeight } from "../game/routes.js";
import { storm } from "./storm.js";
import { handModel } from "./hand.js";
import * as T from "three";
import { kit } from "./kit.js";
import { house, H } from "./house.js";
import { props } from "./props.js";
import { creature } from "./creature.js";
export function createWorld(
  canvas,
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  }),
) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(69, 1, 0.012, 32),
    ray = new T.Raycaster();
  const k = kit(),
    cat = creature(k),
    hand = handModel(k);
  scene.background = new T.Color(0x0c1820);
  scene.fog = new T.FogExp2(0x0a141b, 0.158);
  const ambient = new T.HemisphereLight(0xc0dcff, 0xd2997d, 1.05);
  const updateSky = storm(k.sky, k.mat(0xffde9d, true));
  scene.add(camera, cat.root, ambient);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const beam = new T.SpotLight(0xffe6bd, 3.8, 7.8, 0.87, 0.82, 1.46);
  beam.position.set(0.08, 0.09, 0.04);
  beam.target.position.set(0, -0.045, -1);
  beam.castShadow = true;
  beam.shadow.mapSize.set(768, 768);
  beam.shadow.camera.near = 0.04;
  beam.shadow.bias = -0.0002;
  beam.shadow.normalBias = 0.004;
  camera.add(beam, beam.target);
  const bulbs = [0, 1, 2].map(() => new T.PointLight(0xffb875, 1.3, 2.9, 1.2));
  const lightning = new T.PointLight(0xbadfff, 0, 4, 1.35);
  scene.add(...bulbs, lightning);
  const centers = [];
  for (const x of [3, 8.5, 14])
    for (const z of [2.5, 6.5, 10.5])
      if (x !== 8.5 || z !== 6.5) centers.push(new T.Vector3(x, 0.9, z));
  let current,
    objects,
    lastSize = "",
    panes;
  function sync(s) {
    if (!panes) {
      panes = house(scene, s.M, k);
    }
    if (current !== s.levels) {
      objects?.dispose();
      objects = props(scene, s, k);
      current = s.levels;
    }
    objects.sync(s);
    const { flash, power } = updateSky(s.time, s.pref.flashes !== false);
    const dark = s.story?.total === 5;
    ambient.intensity =
      (dark ? 0.034 : s.diff === 1 ? 0.79 : 1.05) + flash * 0.95;
    for (const light of bulbs) light.intensity = dark ? 0 : 1.3 * power;
    const lit = s.gear?.on && !s.hidden;
    beam.intensity = dark ? (lit ? 6 : 0) : lit ? 10 : 3.8;
    beam.distance = dark ? 4.7 : lit ? 12 : 7.8;
    beam.angle = dark ? 0.45 : lit ? 0.68 : 0.87;
    beam.color.setHex(lit ? 0xe4efff : 0xffe6bd);
    const climbing = s.X >= 7 && s.X < 10 && s.Y >= 6 && s.Y < 7;
    let floor = climbing ? (s.X - 7) / 3 : s.level;
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight),
      size = [w, h, s.pref.quality].join("/");
    if (size !== lastSize) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const scale = Math.min(
        1.5,
        globalThis.devicePixelRatio || 1,
        ({ 1: 2000, 2: 1366, 4: 850 }[s.pref.quality] || 1366) / w,
      );
      renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
      renderer.shadowMap.enabled = s.pref.quality !== 4;
      lastSize = size;
    }
    const lift = climbing ? 0.028 * Math.sin(Math.PI * floor * 15) ** 2 : 0;
    camera.position.set(
      s.X,
      H * floor +
        routeHeight(s.X, s.Y, s.level) +
        (s.low ? 0.305 : 0.56) +
        lift,
      s.Y,
    );
    lightning.intensity = flash * 4.6;
    if (flash > 0.001) {
      lightning.position.copy(
        panes.reduce((a, b) =>
          a.distanceToSquared(camera.position) <
          b.distanceToSquared(camera.position)
            ? a
            : b,
        ),
      );
    }
    camera.rotation.set(s.pitch / 465, -s.A - Math.PI / 2, 0, "YXZ");
    const elevation =
      s.m.x >= 7 && s.m.x < 10 && s.m.y >= 6 && s.m.y < 7
        ? (s.m.x - 7) / 3
        : s.m.level;
    cat.root.position.set(
      s.m.x,
      elevation * H + routeHeight(s.m.x, s.m.y, s.m.level),
      s.m.y,
    );
    cat.root.rotation.y = Math.PI / 2 - s.m.a;
    cat.pose(
      s.m.phase || 0,
      s.m.stride || 0,
      s.time,
      s.m.tracking ? Math.atan2(s.Y - s.m.y, s.X - s.m.x) - s.m.a : null,
      s.m.pushAt,
    );
    for (const p of centers) p.y = 0.906 + H * s.level;
    centers.sort(
      (a, b) =>
        a.distanceToSquared(camera.position) -
        b.distanceToSquared(camera.position),
    );
    bulbs.forEach((b, i) => b.position.copy(centers[i]));
    const room = routeAt(s.X, s.Y, s.level);
    if (room)
      bulbs[0].position.set(
        room.x + (room.east ? 3.5 : 0),
        s.level * H + room.rise + 0.96,
        room.y + (room.east ? 0 : 3.5),
      );
    scene.updateMatrixWorld(true);
  }
  let closeUp;
  const cut = cinema(k, scene);
  function attack(t, grab, pull, bite) {
    if (!closeUp) {
      const stage = new T.Scene(),
        lens = new T.PerspectiveCamera(54, 1, 0.01, 2);
      const beast = creature(k),
        rim = new T.DirectionalLight(0xff3526, 4);
      rim.position.set(1, 1, -1);
      const fill = new T.DirectionalLight(0xffd6ab, 1.9);
      fill.position.set(-1, 0.45, 1);
      stage.background = new T.Color(0x270713);
      stage.add(beast.root, rim, fill, new T.AmbientLight(0xff9985, 0.67));
      closeUp = { stage, lens, beast };
    }
    const { stage, lens, beast } = closeUp;
    lens.aspect = camera.aspect;
    lens.updateProjectionMatrix();
    lens.position.set(
      0.007 * Math.sin(t * 63),
      0.64 + 0.085 * pull - 0.048 * bite,
      0.93 - 0.41 * pull - 0.207 * bite,
    );
    lens.rotation.z = 0.034 * Math.sin(t * 28);
    beast.pose(0, 0, t, null, -10, { grab, bite });
    renderer.render(stage, lens);
  }
  function pick(s) {
    sync(s);
    ray.setFromCamera({ x: 0, y: 0 }, camera);
    ray.far = 1.72;
    const first = ray.intersectObjects(scene.children, true).find((hit) => {
      for (let p = hit.object; p; p = p.parent) if (!p.visible) return false;
      return true;
    });
    const o = first?.object.userData.target;
    if (!o || !s.items.includes(o) || (o.k === "desk" && o.open && !o.color))
      return null;
    if (o.k === "desk" && o.open && first.object.parent.userData.key !== o)
      return null;
    return o;
  }
  return {
    draw(s) {
      sync(s);
      if (s.mode === "intro" || s.mode === "retry") {
        cat.root.visible = false;
        beam.intensity = 0;
        try {
          return cut(renderer, s, camera.aspect);
        } finally {
          cat.root.visible = true;
        }
      }
      renderer.render(scene, camera);
      if (s.mode === "play" && !s.hidden) {
        hand.pose(s, camera.aspect, camera);
        const clear = renderer.autoClear;
        renderer.autoClear = false;
        try {
          renderer.clearDepth?.();
          renderer.render(hand.scene, hand.camera);
        } finally {
          renderer.autoClear = clear;
        }
      }
    },
    attack,
    pick,
    scene,
    camera,
  };
}
