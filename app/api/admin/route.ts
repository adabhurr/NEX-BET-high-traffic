import { apiRead } from "@/lib/api";
import { db } from "@/lib/prisma";
export function GET(req: Request) {
  return apiRead(req, "admin", async () => ({
    registeredUsers: await db.user.count(),
    listings: await db.game.count(),
    pendingTickets: await db.supportTicket.count({
      where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
    }),
  }));
}
