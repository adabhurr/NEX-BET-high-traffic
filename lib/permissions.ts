import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { cache } from "react";
import { authOptions } from "./auth";
import { db } from "./prisma";
import { FormError } from "./validation";
export const current = cache(async () => {
  const session = await getServerSession(authOptions);

  if (!session?.sid || !session.user.id) return null;

  return db.user.findFirst({
    where: {
      id: session.user.id,
      suspended: false,
      sessions: { some: { id: session.sid, expires: { gt: new Date() } } },
    },
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      role: true,
      image: true,
      publicProfile: true,
      notifyGames: true,
      emailUpdates: true,
      termsAt: true,
      createdAt: true,
      deletionRequestedAt: true,
      wallet: { select: { balance: true } },
      _count: { select: { notifications: { where: { readAt: null } } } },
    },
  });
});
export async function requireUser() {
  const u = await current();
  if (!u) redirect("/login");
  return u;
}
export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "ADMIN") redirect("/dashboard");
  return u;
}
export async function actor(admin = false) {
  const u = await current();
  if (!u || (admin && u.role !== "ADMIN"))
    throw new FormError("Access denied.");
  if (
    u.role !== "ADMIN" &&
    (
      await db.websiteSettings.findUnique({
        where: { id: "site" },
        select: { maintenance: true },
      })
    )?.maintenance
  )
    throw new FormError("Maintenance in progress.");
  return u;
}
