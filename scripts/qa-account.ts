import "dotenv/config";
import { randomBytes } from "node:crypto";
import { appendFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { db } from "../lib/prisma";
import { provision } from "../services/wallet";
async function main() {
  if (
    process.env.CI !== "true" ||
    process.env.E2E_WRITE_TESTS !== "yes" ||
    process.env.E2E_DATABASE_URL !== process.env.DATABASE_URL ||
    !process.env.GITHUB_ENV
  )
    throw Error("This fixture is only for the isolated CI database.");

  const suffix = randomBytes(6).toString("hex"),
    email = "qa-" + suffix + "@example.test",
    password = randomBytes(32).toString("base64url");

  const hash = await bcrypt.hash(password, 12);

  await db.$transaction(async (tx) => {
    const u = await tx.user.create({
      data: {
        name: "QA operator",
        email,
        username: "qa_" + suffix,
        passwordHash: hash,
        emailVerified: new Date(),
        termsAt: new Date(),
        role: "ADMIN",
      },
    });
    await provision(tx, u.id);
  });

  await appendFile(
    process.env.GITHUB_ENV,
    "E2E_ADMIN_EMAIL=" + email + "\nE2E_ADMIN_PASSWORD=" + password + "\n",
  );
}
main()
  .catch(() => {
    console.error("QA account setup failed.");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
