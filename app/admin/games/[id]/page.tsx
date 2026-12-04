import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Title } from "@/components/ui/common";
import { GameEditor } from "@/components/admin/game-editor";
export default async function Edit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const [game, categories] = await Promise.all([
    db.game.findUnique({ where: { id }, include: { provider: true } }),
    db.gameCategory.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!game) notFound();
  return (
    <>
      <Title title="Edit game" />
      <GameEditor game={game} categories={categories} />
    </>
  );
}
