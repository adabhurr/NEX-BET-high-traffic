import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
if (!existsSync(".env")) {
  const example = readFileSync(".env.example", "utf8");
  const content = example.replace(
    'AUTH_SECRET=""',
    'AUTH_SECRET="' + randomBytes(48).toString("base64url") + '"',
  );
  writeFileSync(
    ".env",
    content.replace(
      'CRON_SECRET=""',
      'CRON_SECRET="' + randomBytes(36).toString("base64url") + '"',
    ),
    { flag: "wx", mode: 0o600 },
  );
  console.log(
    "Created .env with a random authentication secret. Set DATABASE_URL and DIRECT_URL.",
  );
} else console.log("Using existing .env.");
