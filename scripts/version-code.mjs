import { readFileSync, writeFileSync, renameSync } from "node:fs";
// One release number per APK/AAB pair, including consecutive builds in the same second.
const file = "android/.version-code";
let previous = 26122011;
try {
  previous = Number(readFileSync(file, "utf8"));
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
const code = Math.max(previous + 1, Math.floor(Date.now() / 1000) - 1577836800);
if (!Number.isSafeInteger(code) || code > 2100000000)
  throw Error("Invalid Android versionCode");
writeFileSync(file + ".tmp", String(code));
renameSync(file + ".tmp", file);
console.log(code);
