import { apiRead } from "@/lib/api";
import { db } from "@/lib/prisma";
import { pageNumber } from "@/lib/domain.mjs";
export function GET(req: Request) {
  return apiRead(req, "user", async (u) =>
    db.supportTicket.findMany({
      where: { userId: u!.id },
      select: {
        id: true,
        subject: true,
        category: true,
        status: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 30,
      skip: (pageNumber(new URL(req.url).searchParams.get("page")) - 1) * 30,
    }),
  );
}
