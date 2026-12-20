import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Mesh,
  MeshStandardMaterial,
  BoxGeometry,
  HemisphereLight,
  DirectionalLight,
  Color,
  REVISION,
} from "three";
import { stairs } from "../game/stairs";
export function probe(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new Scene(),
    camera = new PerspectiveCamera(43, 1, 0.05, 40);
  scene.background = new Color(0x102326);
  scene.add(new HemisphereLight(0xcfe8ff, 0x44332a, 1.3));
  const sun = new DirectionalLight(0xffdbac, 3);
  sun.position.set(1, 4, -3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    const item = new Mesh(
      new BoxGeometry(w, h, d),
      new MeshStandardMaterial({ color }),
    );
    item.position.set(x, y, z);
    item.castShadow = item.receiveShadow = true;
    scene.add(item);
  }
  block(0, -0.06, 0, 9, 0.12, 7, 0x385053);
  const step = stairs.run / stairs.count;
  for (let i = 0; i < stairs.count; i++) {
    const h = ((i + 1) * stairs.rise) / stairs.count;
    block(
      (i + 0.5) * step - stairs.run / 2,
      h / 2,
      0,
      step - 0.004,
      h,
      stairs.width,
      0xa96841,
    );
  }
  function render() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.position
      .set(-2.6, 2.1, 3.8)
      .multiplyScalar(Math.max(1, 1.2 / camera.aspect));
    camera.lookAt(0, 0.52, 0);
    renderer.render(scene, camera);
  }
  render();
  new ResizeObserver(render).observe(canvas);
  return REVISION;
}
