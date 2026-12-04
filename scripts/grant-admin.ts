import "dotenv/config";
import { db } from "../lib/prisma";
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();

  if (!email)
    throw Error("Usage: npm run admin:grant -- verified-account@example.com");

  await db.$transaction(async (tx) => {
    const u = await tx.user.findUniqueOrThrow({ where: { email } });

    if (!u.emailVerified || u.suspended)
      throw Error("The account must be verified and active.");

    await tx.user.update({ where: { id: u.id }, data: { role: "ADMIN" } });

    await tx.adminAuditLog.create({
      data: {
        actorId: u.id,
        action: "admin.bootstrap",
        target: u.id,
        detail: "Role granted by database operator using local setup script.",
      },
    });
  });

  console.log("Administrator access granted.");
}
main()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
