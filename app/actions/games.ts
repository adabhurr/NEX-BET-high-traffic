"use server";
import { randomUUID } from "node:crypto";
import { GameStatus } from "@prisma/client";
import { z } from "zod";
import { revalidateTag, revalidatePath } from "next/cache";
import { after } from "next/server";
import { drainBroadcasts } from "@/services/notification-queue";
import { adminWrite, audit, broadcast } from "@/services/admin";
import { guarded } from "@/services/mutate";
import { ownedImage } from "@/services/media";
import { playable } from "@/lib/domain.mjs";
import {
  gameUrl,
  textField,
  checked,
  id,
  formText,
  FormError,
  type Feedback,
} from "@/lib/validation";
const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(100);
export async function gameAction(_: Feedback, f: FormData): Promise<Feedback> {
  return guarded(async () => {
    const op = z
      .enum([
        "save",
        "duplicate",
        "delete",
        "bulk",
        "order",
        "category",
        "deleteCategory",
      ])
      .parse(f.get("op"));

    let href = "/admin/games";

    await adminWrite(async (tx, adminId) => {
      const key = formText(f, "id");
      let target = key;

      if (op === "save") {
        const name = textField(100).parse(f.get("name")),
          provider = textField(100).parse(f.get("provider"));

        const source = key
          ? await tx.game.findUniqueOrThrow({ where: { id: key } })
          : null;

        const data = {
          name,
          slug: slug.parse(f.get("slug")),
          description: textField(5000).parse(f.get("description")),
          categoryId: id.parse(f.get("categoryId")),
          provider: {
            connectOrCreate: {
              where: { name: provider },
              create: { name: provider },
            },
          },
          url: gameUrl.parse(f.get("url")),
          instructions: textField(5000).parse(f.get("instructions")),
          order: z.coerce
            .number()
            .int()
            .min(0)
            .max(100000)
            .parse(f.get("order")),
          featured: checked(f, "featured"),
          isNew: checked(f, "isNew"),
          maintenance: checked(f, "maintenance"),
          status: z.nativeEnum(GameStatus).parse(f.get("status")),
          thumbnail: await ownedImage(f.get("thumbnail"), "game", adminId, tx),
          banner: await ownedImage(f.get("banner"), "game", adminId, tx),
        };

        if (data.status === "PUBLISHED" && !checked(f, "approved"))
          throw new FormError(
            "Confirm the game is approved for non-cash play.",
          );

        const { categoryId, ...rest } = data;
        const input = { ...rest, category: { connect: { id: categoryId } } };

        const g = key
          ? await tx.game.update({ where: { id: key }, data: input })
          : await tx.game.create({ data: input });
        target = g.id;

        if (playable(g) && !playable(source))
          await broadcast(
            tx,
            "New game · " + g.name,
            "Now available in the games library.",
            "GAME",
          );
      } else if (op === "duplicate") {
        const g = await tx.game.findUniqueOrThrow({ where: { id: key } });

        const copy = await tx.game.create({
          data: {
            name: g.name + " (copy)",
            slug: g.slug + "-" + randomUUID().slice(0, 8),
            description: g.description,
            url: g.url,
            categoryId: g.categoryId,
            providerId: g.providerId,
            thumbnail: g.thumbnail,
            banner: g.banner,
            instructions: g.instructions,
            order: g.order,
            status: "DRAFT",
            featured: false,
            isNew: g.isNew,
          },
        });
        target = copy.id;
      } else if (op === "delete") {
        if (f.get("confirm") !== "on")
          throw new FormError("Confirm deletion first.");
        await tx.game.delete({ where: { id: key } });
      } else if (op === "category") {
        const name = textField(64).parse(f.get("name"));
        const c = key
          ? await tx.gameCategory.update({ where: { id: key }, data: { name } })
          : await tx.gameCategory.create({ data: { name } });
        target = c.id;
        href = "/admin/categories";
      } else if (op === "deleteCategory") {
        await tx.gameCategory.delete({ where: { id: key } });
        href = "/admin/categories";
      } else {
        const ids = z.array(id).min(1).max(500).parse(f.getAll("ids"));
        target = ids.join(",");
        if (new Set(ids).size !== ids.length)
          throw new FormError("Duplicate listing selected.");

        if (op === "order") {
          for (const [order, item] of ids.entries())
            await tx.game.update({ where: { id: item }, data: { order } });
        } else {
          const status = z
            .enum(["PUBLISHED", "DISABLED"])
            .parse(f.get("status"));

          const games = await tx.game.findMany({ where: { id: { in: ids } } });

          if (status === "PUBLISHED") {
            if (!checked(f, "approved"))
              throw new FormError(
                "Confirm these titles are approved for non-cash play.",
              );

            games.forEach((g) => gameUrl.parse(g.url));
          }

          await tx.game.updateMany({
            where: { id: { in: ids } },
            data: { status },
          });

          if (
            status === "PUBLISHED" &&
            games.some((g) => !g.maintenance && g.status !== "PUBLISHED")
          )
            await broadcast(
              tx,
              "New releases",
              "New titles are available in the games library.",
              "GAME",
            );
        }
      }

      await audit(
        tx,
        adminId,
        "game." + op,
        target,
        formText(f, "name") || formText(f, "status") || op,
      );
    });

    revalidateTag("catalog");
    revalidatePath("/admin/games");
    if (op === "save" || op === "bulk")
      after(async () => {
        await drainBroadcasts(2, 3000);
      });
    return { ok: true, message: "Game library updated.", href };
  });
}
