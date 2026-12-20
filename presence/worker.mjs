import { live, memoryStore } from "./service.mjs";
export class Room {
  store = memoryStore();
  fetch(request) {
    return live(request, this.store);
  }
}
export default {
  fetch(request, env) {
    if (new URL(request.url).pathname !== "/live")
      return new Response(null, { status: 404 });
    return env.ROOM.get(env.ROOM.idFromName("ninth-night")).fetch(request);
  },
};
