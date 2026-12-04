import { notFound } from "next/navigation";
import { requireUser } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { gameUrl } from "@/lib/validation";
import { visibleGames } from "@/services/public";
import { Title } from "@/components/ui/common";
export default async function Play({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ activity?: string }>;
}) {
  const u = await requireUser();
  const [{ slug }, { activity }] = await Promise.all([params, searchParams]);
  if (!activity) notFound();

  const entry = await db.gameActivity.findFirst({
    where: { id: activity, userId: u.id, game: { slug, ...visibleGames } },
    include: { game: true },
  });

  const g = entry?.game;
  if (!g || !gameUrl.safeParse(g.url).success) notFound();

  return (
    <main className="container page">
      <Title title={g.name} />
      <iframe
        className="game-frame"
        title={g.name}
        sandbox="allow-scripts allow-pointer-lock"
        referrerPolicy="no-referrer"
        allow="fullscreen"
        src={g.url}
      />
    </main>
  );
}
