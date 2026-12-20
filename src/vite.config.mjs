import { live, memoryStore } from "../presence/service.mjs";
function local(server) {
  const store = memoryStore();
  server.middlewares.use("/live", async (req, res) => {
    try {
      let body = "";
      for await (const part of req) {
        body += part;
        if (body.length > 100) {
          res.writeHead(413);
          res.end();
          return;
        }
      }
      const reply = await live(
        new Request("http://localhost/live", {
          method: req.method,
          body: body || undefined,
          headers: req.headers,
        }),
        store,
      );
      res.writeHead(reply.status, Object.fromEntries(reply.headers));
      res.end(await reply.text());
    } catch {
      res.writeHead(503);
      res.end();
    }
  });
}
export default {
  plugins: [
    {
      name: "local-player-count",
      configureServer: local,
      configurePreviewServer: local,
    },
  ],
};
