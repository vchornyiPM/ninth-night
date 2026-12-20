import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const data = readFileSync("index.html");
if (
  createHash("sha256").update(data).digest("hex") !==
  "0e05b8bf9ca25c730e7d0d8b13ef8c0fdfc514e83b0dee597a47b63bc72adbe8"
)
  throw Error("v1.0.0 baseline changed");
mkdirSync("src/public", { recursive: true });
writeFileSync("src/public/classic.html", data);
