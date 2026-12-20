import { readFileSync, writeFileSync } from "node:fs";
import { strict as assert } from "node:assert";
const html = readFileSync("dist/index.html", "utf8");
const moduleTag =
  /<script type="module"[^>]*src="\.\/(assets\/[\w-]+\.js)"[^>]*><\/script>/;
const path = html.match(moduleTag)?.[1];
assert(path, "Expected a single Vite entry point");
const js = readFileSync("dist/" + path, "utf8");
assert(
  js.includes("data:image/webp;base64,") &&
    js.includes("data:application/octet-stream;base64,"),
);
assert(!/<\/script/i.test(js));
const out = html
  .replace(moduleTag, "")
  .replace(
    'href="./classic.html"',
    'href="https://vchornyipm.github.io/ninth-night/"',
  );
writeFileSync(
  "dist/Ninth-Night-3D.html",
  out + '\n<script type="module">' + js + "</script>",
);
