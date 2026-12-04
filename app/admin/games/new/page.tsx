import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { Title } from "@/components/ui/common";
import { GameEditor } from "@/components/admin/game-editor";
export default async function New() {
  await requireAdmin();
  return (
    <>
      <Title title="Add new game" />
      <GameEditor
        categories={await db.gameCategory.findMany({
          orderBy: { name: "asc" },
        })}
      />
    </>
  );
}
