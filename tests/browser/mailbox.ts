import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { expect } from "@playwright/test";
export async function mailboxLink(address: string, route: string) {
  const folder = path.join(process.cwd(), ".local-mail");
  let link = "";

  await expect
    .poll(
      async () => {
        const files = await readdir(folder).catch(() => [] as string[]);

        for (const file of files
          .filter((s) => s.endsWith(".json"))
          .sort()
          .reverse()) {
          const item = JSON.parse(
            await readFile(path.join(folder, file), "utf8"),
          );

          if (item.to === address && new URL(item.url).pathname === route) {
            link = item.url;
            break;
          }
        }
        return Boolean(link);
      },
      { timeout: 15000 },
    )
    .toBe(true);

  const u = new URL(link);
  return u.pathname + u.search;
}
