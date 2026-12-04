import { apiRead } from "@/lib/api";
import { db } from "@/lib/prisma";
import { pageNumber } from "@/lib/domain.mjs";
export function GET(req: Request) {
  return apiRead(req, "user", async (u) => {
    const p = new URL(req.url).searchParams,
      page = pageNumber(p.get("page"));
    const entries = await db.walletTransaction.findMany({
      where: { wallet: { userId: u!.id } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * 20,
      take: 20,
      select: {
        reference: true,
        amount: true,
        reason: true,
        type: true,
        balanceAfter: true,
        createdAt: true,
      },
    });
    return { balance: u!.wallet?.balance ?? 0, entries, page };
  });
}
