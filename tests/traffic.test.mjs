import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cacheCatalog,
  normalizeCatalog,
  percentile,
  pooledDatabaseUrl,
} from "../lib/load-policy.mjs";
test("equivalent default catalog requests share one cache key", () => {
  assert.deepEqual(
    normalizeCatalog({ sort: "x", page: "0", q: "  " }),
    normalizeCatalog({}),
  );
});
test("free text, invalid category types and deep pages do not create unlimited keys", () => {
  for (let i = 0; i < 500; i++)
    assert.equal(cacheCatalog(normalizeCatalog({ q: "find-" + i })), false);
  assert.equal(cacheCatalog(normalizeCatalog({ category: "Other" })), false);
  assert.equal(cacheCatalog(normalizeCatalog({ page: "6" })), false);
  assert.equal(normalizeCatalog({ category: ["x"], page: "Infinity" }).page, 1);
  assert.equal(normalizeCatalog({ q: "x".repeat(256) }).q.length, 120);
});
test("only first five pages of three sort modes qualify for the shared catalog cache", () => {
  const keys = new Set();
  for (let page = 1; page < 100; page++)
    for (const sort of ["", "recent", "featured", "nonsense"]) {
      const filters = normalizeCatalog({ page, sort });
      if (cacheCatalog(filters)) keys.add(JSON.stringify(filters));
    }
  assert.equal(keys.size, 15);
});
test("load percentiles reflect successful samples without mutating their order", () => {
  const values = [100, 4, 20, 7];
  assert.equal(percentile(values, 0.5), 7);
  assert.equal(percentile(values, 0.95), 100);
  assert.equal(percentile([], 0.99), null);
  assert.deepEqual(values, [100, 4, 20, 7]);
});

test("serverless pool limits preserve SSL and explicit connection budgets", () => {
  const url = "postgresql://local@localhost/db?sslmode=require";
  assert.equal(pooledDatabaseUrl(url, undefined, false), url);
  const result = new URL(pooledDatabaseUrl(url, undefined, true));
  assert.equal(result.searchParams.get("connection_limit"), "3");
  assert.equal(result.searchParams.get("sslmode"), "require");
  assert.equal(
    new URL(
      pooledDatabaseUrl(url + "&connection_limit=6&pool_timeout=5", "2", true),
    ).searchParams.get("connection_limit"),
    "6",
  );
  assert.throws(() => pooledDatabaseUrl(url, "abc", true));
  assert.equal(pooledDatabaseUrl(undefined, undefined, true), undefined);
});
