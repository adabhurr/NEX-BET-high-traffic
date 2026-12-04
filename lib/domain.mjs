export function trustedOrigins(value = "") {
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
        .map((item) => {
          try {
            const parsed = new URL(item);
            if (
              parsed.protocol === "https:" &&
              !parsed.username &&
              !parsed.password &&
              parsed.origin === item
            )
              return parsed.origin;
          } catch {
            /* Ignore malformed configuration entries. */
          }
          return "";
        })
        .filter(Boolean),
    ),
  ];
}
export function approvedGameUrl(value, origins) {
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password &&
      origins.includes(parsed.origin)
    );
  } catch {
    return false;
  }
}
export function safeLink(value) {
  if (typeof value !== "string" || /[\\\x00-\x20]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}
export function pageNumber(value) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0
    ? Math.min(parsed, 100000)
    : 1;
}
export function playable(game) {
  return !!game && game.status === "PUBLISHED" && !game.maintenance;
}
export function validAmount(value) {
  return (
    Number.isSafeInteger(value) && value !== 0 && Math.abs(value) <= 1000000
  );
}
export function windowOpen(start, end, now) {
  return (!start || start <= now) && (!end || end > now);
}
