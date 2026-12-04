import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
export const localMail = () =>
  process.env.NODE_ENV === "development" &&
  process.env.MAIL_TRANSPORT === "local";
export async function deliverLocal(to: string, subject: string, url: string) {
  if (!localMail()) throw Error("Local mail is limited to development.");

  const dir = path.join(process.cwd(), ".local-mail");

  await mkdir(dir, { recursive: true, mode: 0o700 });

  await writeFile(
    path.join(dir, Date.now() + "-" + randomUUID() + ".json"),
    JSON.stringify({ to, subject, url }, null, 2),
    { flag: "wx", mode: 0o600 },
  );
}
