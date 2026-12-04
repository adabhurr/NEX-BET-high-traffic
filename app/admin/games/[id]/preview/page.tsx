import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { Title, Panel, Badge } from "@/components/ui/common";
export default async function Preview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const g = await db.game.findUnique({
    where: { id: (await params).id },
    include: { category: true, provider: true },
  });
  if (!g) notFound();
  return (
    <>
      <Badge>Listing preview · {g.status}</Badge>
      <Title
        title={g.name}
        description={g.category.name + " · " + g.provider.name}
      />
      {(g.banner || g.thumbnail) && (
        <img
          className="game-banner"
          src={g.banner || g.thumbnail || ""}
          alt={g.name}
        />
      )}
      <Panel title="About this game">
        <p>{g.description}</p>
        <h3>How to play</h3>
        <p>{g.instructions}</p>
      </Panel>
      <Link href={"/admin/games/" + g.id} className="button secondary">
        Edit listing
      </Link>
    </>
  );
}
