import { probe } from "../render/probe";
const status = document.querySelector<HTMLElement>("#status")!;
try {
  const revision = probe(document.querySelector("canvas")!);
  status.textContent =
    "Three.js r" +
    revision +
    " · Сцену побудовано. Перевірте, чи видно 15 сходинок.";
} catch (error) {
  status.textContent =
    "Не вдалося показати 3D-сцену. Перевірте підтримку WebGL 2. Версія 1.0 доступна нижче.";
  console.error(error);
}
