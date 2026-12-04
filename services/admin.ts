import type { Prisma } from "@prisma/client";
import { db } from "@/lib/prisma";
import { actor } from "@/lib/permissions";
import { FormError } from "@/lib/validation";
import { limit } from "./limits";
export async function adminWrite<T>(
  operation: (tx: Prisma.TransactionClient, adminId: string) => Promise<T>,
) {
  const u = await actor(true);
  await limit("admin:" + u.id, 300, 600);

  return db.$transaction(
    async (tx) => {
      const rows = await tx.$queryRaw<
        { role: string; suspended: boolean }[]
      >`SELECT role, suspended FROM "User" WHERE id=${u.id} FOR SHARE`;

      if (!rows[0] || rows[0].role !== "ADMIN" || rows[0].suspended)
        throw new FormError("Administrator access required.");

      return operation(tx, u.id);
    },
    { timeout: 15000 },
  );
}
export function audit(
  tx: Prisma.TransactionClient,
  actorId: string,
  action: string,
  target: string,
  detail: string,
) {
  return tx.adminAuditLog.create({ data: { actorId, action, target, detail } });
}
export { enqueueBroadcast as broadcast } from "./notification-queue";
