import { requireAdmin } from "@/lib/permissions";
import { db } from "@/lib/prisma";
import { gameAction } from "@/app/actions/games";
import { Title, Panel } from "@/components/ui/common";
import { Field, ActionForm } from "@/components/ui/forms";
export default async function Categories() {
  await requireAdmin();
  const rows = await db.gameCategory.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { games: true } } },
  });
  return (
    <>
      <Title title="Game categories" />
      <Panel title="Add category">
        <ActionForm
          action={gameAction}
          hidden={{ op: "category" }}
          submit="Add category"
        >
          <Field name="name" label="Category name" />
        </ActionForm>
      </Panel>
      <Panel title="Categories">
        {rows.map((r) => (
          <details className="faq" key={r.id}>
            <summary>
              {r.name} · {r._count.games} games
            </summary>
            <ActionForm
              action={gameAction}
              hidden={{ id: r.id, op: "category" }}
            >
              <Field name="name" label="Name" value={r.name} />
            </ActionForm>
            {r._count.games === 0 && (
              <ActionForm
                action={gameAction}
                hidden={{ id: r.id, op: "deleteCategory" }}
                variant="danger"
                submit="Delete empty category"
              />
            )}
          </details>
        ))}
      </Panel>
    </>
  );
}
