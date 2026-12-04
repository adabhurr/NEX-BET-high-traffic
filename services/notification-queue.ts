import type { Prisma } from "@prisma/client";
import { db } from "@/lib/prisma";
export function enqueueBroadcast(
  tx: Prisma.TransactionClient,
  title: string,
  body: string,
  kind: "ANNOUNCEMENT" | "GAME",
) {
  return tx.broadcastJob.create({
    data: { title, body, kind },
    select: { id: true },
  });
}
// The checkpoint and all notifications commit together, including after a worker retry.
export async function deliverBatch(client = db, batchSize = 400) {
  const [result] = await client.$queryRaw<
    { worked: boolean; delivered: number }[]
  >`SELECT * FROM nex_deliver_broadcast_batch(${batchSize}::integer)`;
  return result;
}
export async function drainBroadcasts(maxBatches = 10, budgetMs = 20000) {
  const end = Date.now() + budgetMs;
  let delivered = 0;
  for (let i = 0; i < maxBatches && Date.now() < end; i++) {
    const batch = await deliverBatch();
    if (!batch.worked) break;
    delivered += batch.delivered;
  }
  return delivered;
}
