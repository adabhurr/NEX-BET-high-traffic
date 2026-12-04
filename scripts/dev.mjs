import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const run = (file, args) =>
  spawn(process.execPath, [file, ...args], {
    stdio: "inherit",
    windowsHide: true,
  });
const children = [
  run(require.resolve("next/dist/bin/next"), ["dev", ...process.argv.slice(2)]),
  run(require.resolve("tsx/cli"), ["scripts/notification-worker.ts"]),
];
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children)
    if (child.exitCode === null) child.kill("SIGTERM");
}
for (const child of children) {
  child.on("error", () => stop(1));
  child.on("exit", (code) => stop(code ?? 1));
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
