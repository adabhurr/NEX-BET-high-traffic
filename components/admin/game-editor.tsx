import type { Game, GameCategory, GameProvider } from "@prisma/client";
import { gameAction } from "@/app/actions/games";
import { ActionForm, Field, Check, ImageUpload } from "@/components/ui/forms";
import { Panel } from "@/components/ui/common";
export function GameEditor({
  game,
  categories,
}: {
  game?: Game & { provider: GameProvider };
  categories: GameCategory[];
}) {
  return (
    <Panel title="Listing details">
      <ActionForm
        action={gameAction}
        hidden={{ op: "save", id: game?.id || "" }}
        submit={game ? "Save listing" : "Create game listing"}
      >
        <div className="form-grid">
          <Field name="name" label="Game name" value={game?.name} />
          <Field
            name="slug"
            label="URL slug"
            placeholder="my-game"
            value={game?.slug}
          />
          <Field
            name="categoryId"
            label="Category"
            options={categories.map((c) => ({ label: c.name, value: c.id }))}
            value={game?.categoryId}
          />
          <Field
            name="provider"
            label="Game provider"
            value={game?.provider.name}
          />
        </div>
        <Field
          name="description"
          label="Description"
          type="textarea"
          value={game?.description}
        />
        <div className="form-grid">
          <ImageUpload
            name="thumbnail"
            purpose="game"
            label="Thumbnail"
            value={game?.thumbnail}
          />
          <ImageUpload
            name="banner"
            purpose="game"
            label="Game banner"
            value={game?.banner}
          />
        </div>
        <Field
          name="url"
          label="Approved HTML5 game URL"
          type="url"
          placeholder="https://approved-provider.example/game/"
          value={game?.url}
        />
        <Field
          name="instructions"
          label="Player instructions"
          type="textarea"
          value={game?.instructions}
        />
        <div className="form-grid">
          <Field
            name="order"
            label="Display order"
            type="number"
            min={0}
            max={100000}
            value={game?.order ?? 0}
          />
          <Field
            name="status"
            label="Publication status"
            value={game?.status ?? "DRAFT"}
            options={[
              "DRAFT",
              "PUBLISHED",
              "DISABLED",
              "MAINTENANCE",
              "ARCHIVED",
            ]}
          />
        </div>
        <div className="checks">
          <Check name="featured" value={game?.featured}>
            Featured
          </Check>
          <Check name="isNew" value={game?.isNew ?? true}>
            New game
          </Check>
          <Check name="maintenance" value={game?.maintenance}>
            Maintenance mode
          </Check>
        </div>
        <Check name="approved">
          I have reviewed this game. It uses no cash wagering, purchases or
          payouts.
        </Check>
      </ActionForm>
    </Panel>
  );
}
