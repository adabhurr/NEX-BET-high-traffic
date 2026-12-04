import { apiRead } from "@/lib/api";
import { db } from "@/lib/prisma";
import { pageNumber } from "@/lib/domain.mjs";
export function GET(req: Request) {
  return apiRead(req, "user", async (u) => ({
    unread: u!._count.notifications,
    items: await db.notification.findMany({
      where: { userId: u!.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      skip: (pageNumber(new URL(req.url).searchParams.get("page")) - 1) * 30,
    }),
  }));
}
