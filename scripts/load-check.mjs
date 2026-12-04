import { performance } from "node:perf_hooks";
import { percentile } from "../lib/load-policy.mjs";
const origin = new URL(process.env.LOAD_BASE_URL || "http://127.0.0.1:3000");
if (
  !["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) ||
  !["http:", "https:"].includes(origin.protocol)
)
  throw Error("Use the local NEX BET instance.");
const clamp = (value, initial, max) => {
  const n = Number(value || initial);
  return Number.isInteger(n) && n > 0 ? Math.min(n, max) : initial;
};
const requests = clamp(process.env.LOAD_REQUESTS, 90, 3000);
const concurrency = clamp(process.env.LOAD_CONCURRENCY, 8, 40);
const routes = ["/", "/games", "/api/games"];
const stats = routes.map(() => ({ samples: [], errors: 0, statuses: {} }));
let next = 0;
async function visit(path) {
  const r = await fetch(new URL(path, origin), {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) {
    await r.arrayBuffer();
    return { ok: false, status: r.status };
  }
  if (path === "/api/games") {
    const body = await r.json();
    return {
      ok: Array.isArray(body.games) && typeof body.total === "number",
      status: r.status,
    };
  }
  const html = await r.text();
  return {
    ok: html.includes(path === "/games" ? "Games Library" : "Sports Arena"),
    status: r.status,
  };
}
for (const route of routes) {
  try {
    if (!(await visit(route)).ok) throw Error();
  } catch {
    console.error(
      "Warm-up failed for " +
        route +
        ". Start a seeded instance before benchmarking.",
    );
    process.exit(1);
  }
}
const start = performance.now();
async function worker() {
  while (next < requests) {
    const n = next++,
      index = n % routes.length,
      s = stats[index],
      t = performance.now();
    try {
      const r = await visit(routes[index]);
      s.statuses[r.status] = (s.statuses[r.status] || 0) + 1;
      if (r.ok) s.samples.push(performance.now() - t);
      else s.errors++;
    } catch {
      s.errors++;
      s.statuses.transport = (s.statuses.transport || 0) + 1;
    }
  }
}
await Promise.all(Array.from({ length: concurrency }, worker));
const seconds = (performance.now() - start) / 1000;
const report = {
  requests,
  concurrency,
  seconds: +seconds.toFixed(2),
  requestsPerSecond: +(requests / seconds).toFixed(2),
  routes: routes.map((path, i) => ({
    path,
    success: stats[i].samples.length,
    errors: stats[i].errors,
    statuses: stats[i].statuses,
    p50ms: percentile(stats[i].samples, 0.5),
    p95ms: percentile(stats[i].samples, 0.95),
    p99ms: percentile(stats[i].samples, 0.99),
  })),
};
console.log(JSON.stringify(report, null, 2));
if (stats.some((s) => s.errors > 0)) process.exitCode = 1;
