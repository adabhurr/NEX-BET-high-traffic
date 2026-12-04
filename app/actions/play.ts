"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/prisma";
import { actor } from "@/lib/permissions";
import { limit } from "@/services/limits";
import { guarded } from "@/services/mutate";
import { gameUrl, id, FormError, type Feedback } from "@/lib/validation";
export async function playAction(_: Feedback, f: FormData): Promise<Feedback> {
  const result = await guarded(async () => {
    const user = await actor();
    if (!user.termsAt)
      throw new FormError("Accept the terms on your dashboard first.");

    await limit("launch:" + user.id, 30, 60);

    const gameId = id.parse(f.get("id"));

    return db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Game" WHERE id=${gameId} FOR SHARE`;

      const g = await tx.game.findFirst({
        where: { id: gameId, status: "PUBLISHED", maintenance: false },
      });
      if (!g) throw new FormError("This game is unavailable.");

      gameUrl.parse(g.url);

      const a = await tx.gameActivity.create({
        data: { userId: user.id, gameId: g.id, gameName: g.name },
      });

      return {
        ok: true,
        message: "Opening game…",
        href: "/games/" + g.slug + "/play?activity=" + a.id,
      };
    });
  });
  if (result.ok && result.href) redirect(result.href);
  return result;
}
