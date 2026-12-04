import { test } from "node:test";
import assert from "node:assert/strict";
import {
  trustedOrigins,
  approvedGameUrl,
  safeLink,
  pageNumber,
  playable,
  validAmount,
  windowOpen,
} from "../lib/domain.mjs";
test("origins are exact HTTPS origins and remove duplicates", () => {
  assert.deepEqual(
    trustedOrigins(
      " https://games.example ,https://games.example,http://other.example,https://bad.example/path",
    ),
    ["https://games.example"],
  );
  assert.deepEqual(trustedOrigins(), []);
});
test("approved game subpaths preserve a trusted provider", () =>
  assert.equal(
    approvedGameUrl("https://games.example/embed/game?lang=en", [
      "https://games.example",
    ]),
    true,
  ));
for (const url of [
  "http://games.example/play",
  "https://other.example/",
  "https://games.example.evil.example/play",
  "https://u:p@games.example/play",
  "javascript:void(0)",
  "file:///game",
  "/local-game",
]) {
  test(
    "origin policy rejects " +
      url.split(":")[0] +
      " unapproved address " +
      url.length,
    () => assert.equal(approvedGameUrl(url, ["https://games.example"]), false),
  );
}
test("an empty allowlist disables every integration", () =>
  assert.equal(approvedGameUrl("https://games.example/", []), false));
test("CMS accepts internal paths and HTTPS", () => {
  for (const u of [
    "/games",
    "/sports/cricket?tab=events",
    "https://support.example/help",
  ])
    assert.ok(safeLink(u));
});
test("CMS rejects executable and ambiguous destinations", () => {
  for (const u of [
    "//outside.example",
    "/\\outside.example",
    "javascript:void(0)",
    "data:text/html,test",
    "https://a:b@elsewhere.example/",
    "https://example.com/\nabc",
    null,
  ])
    assert.equal(safeLink(u), false);
});
test("only published listings outside maintenance are playable", () => {
  for (const status of [
    "DRAFT",
    "DISABLED",
    "ARCHIVED",
    "MAINTENANCE",
    "PUBLISHED",
  ])
    for (const maintenance of [true, false])
      assert.equal(
        playable({ status, maintenance }),
        status === "PUBLISHED" && !maintenance,
      );
  assert.equal(playable(null), false);
});
test("pagination handles missing, fractional and extreme inputs", () => {
  for (const n of [undefined, null, "bad", Infinity, -2, 1.5])
    assert.equal(pageNumber(n), 1);
  assert.equal(pageNumber("3"), 3);
  assert.equal(pageNumber(100001), 100000);
});
test("ledger amounts are non-zero bounded integers", () => {
  for (const n of [-1000000, -1, 1, 1000000]) assert.ok(validAmount(n));
  for (const n of [0, 0.01, 1000001, "20", NaN, Infinity])
    assert.equal(validAmount(n), false);
});
test("publishing windows have an inclusive start and exclusive end", () => {
  const now = new Date("2026-01-02Z"),
    past = new Date("2026-01-01Z"),
    future = new Date("2026-01-03Z");
  assert.ok(windowOpen(null, null, now));
  assert.ok(windowOpen(now, future, now));
  assert.equal(windowOpen(past, now, now), false);
  assert.equal(windowOpen(future, null, now), false);
});
