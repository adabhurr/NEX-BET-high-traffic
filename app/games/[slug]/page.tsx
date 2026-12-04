import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/prisma";
import { current } from "@/lib/permissions";
import { visibleGames } from "@/services/public";
import { gameUrl } from "@/lib/validation";
import { ActionForm } from "@/components/ui/forms";
import { playAction } from "@/app/actions/play";
import { Badge, Panel, Title } from "@/components/ui/common";
export default async function Game({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [g, u] = await Promise.all([
    db.game.findFirst({
      where: { slug, ...visibleGames },
      include: { category: true, provider: true },
    }),
    current(),
  ]);
  if (!g) notFound();

  return (
    <main className="container page">
      <Badge>
        {g.category.name} · {g.provider.name}
      </Badge>
      <Title title={g.name} description={g.description} />
      {g.banner && <img className="game-banner" alt="" src={g.banner} />}
      <Panel title="How to play">
        <p className="preserve">{g.instructions}</p>
        {gameUrl.safeParse(g.url).success ? (
          u ? (
            <ActionForm
              action={playAction}
              hidden={{ id: g.id }}
              submit="Play game"
            />
          ) : (
            <Link className="button primary" href="/login">
              Log in to play
            </Link>
          )
        ) : (
          <p>This integration is currently unavailable.</p>
        )}
      </Panel>
    </main>
  );
}
