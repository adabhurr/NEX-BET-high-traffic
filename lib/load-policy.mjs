export function normalizeCatalog(filters = {}) {
  const clean = (value, length) =>
    typeof value === "string" ? value.trim().slice(0, length) : "";
  const sort =
    filters.sort === "featured" || filters.sort === "recent"
      ? filters.sort
      : "";
  const page = Number(filters.page);
  return {
    q: clean(filters.q, 120),
    category: clean(filters.category, 64),
    sort,
    page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100000) : 1,
  };
}
export function cacheCatalog(f) {
  return !f.q && !f.category && f.page <= 5;
}
export function percentile(values, fraction) {
  if (!values.length) return null;
  const order = [...values].sort((a, b) => a - b);
  return order[Math.max(0, Math.ceil(order.length * fraction) - 1)];
}

export function pooledDatabaseUrl(input, limit, serverless) {
  if (!input) return undefined;
  if (!limit && !serverless) return input;
  const url = new URL(input);
  if (!["postgres:", "postgresql:"].includes(url.protocol)) return input;
  if (!url.searchParams.has("connection_limit")) {
    const count = Number(limit || 3);
    if (!Number.isInteger(count) || count < 1 || count > 100)
      throw Error("DATABASE_POOL_LIMIT must be an integer from 1 to 100.");
    url.searchParams.set("connection_limit", String(count));
  }
  if (!url.searchParams.has("pool_timeout"))
    url.searchParams.set("pool_timeout", "10");
  return url.toString();
}
