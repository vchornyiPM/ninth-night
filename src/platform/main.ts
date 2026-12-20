import { startGame } from "../game/runtime.js";
import { createWorld } from "../render/world.js";
import face from "../game/face.webp?inline";
import cry from "../game/cry.pcm?url&inline";
try {
  const canvas = document.querySelector<HTMLCanvasElement>("#world")!;
  const world = createWorld(canvas);
  const local = import.meta.env.DEV;
  const onlineUrl = local
    ? "/live"
    : import.meta.env.VITE_PRESENCE_URL ||
      "https://ninth-night-presence.vchornyy12.workers.dev/live";
  startGame(world, { face, cry, onlineUrl });
} catch (e) {
  console.error(e);
  document.getElementById("fallback")!.hidden = false;
}
