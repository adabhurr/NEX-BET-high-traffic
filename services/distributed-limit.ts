const fixedWindow = `
  local hits = redis.call('INCR', KEYS[1])
  if hits == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
  return hits
`;

// Null means PostgreSQL was explicitly selected by leaving Redis unconfigured.
// A configured backend outage must not grant a second independent allowance.
export async function distributedHits(
  key: string,
  seconds: number,
): Promise<number | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url && !token) return null;
  if (!url || !token || new URL(url).protocol !== "https:")
    throw Error("Rate-limit service configuration is incomplete.");
  const response = await fetch(url, {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      "EVAL",
      fixedWindow,
      "1",
      "nex:rate:" + key,
      String(seconds),
    ]),
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw Error("Rate-limit service unavailable.");
  const body = await response.json();
  if (!Number.isSafeInteger(body.result) || body.result < 1)
    throw Error("Invalid rate-limit response.");
  return body.result;
}
