"use server";
import { z } from "zod";
import { ContentKind, Role, TicketStatus } from "@prisma/client";
import { revalidateTag, revalidatePath } from "next/cache";
import { after } from "next/server";
import { drainBroadcasts } from "@/services/notification-queue";
import { adminWrite, audit, broadcast } from "@/services/admin";
import { changeBalance } from "@/services/wallet";
import { ownedImage } from "@/services/media";
import { guarded } from "@/services/mutate";
import {
  link,
  email,
  id,
  textField,
  formText,
  checked,
  FormError,
  type Feedback,
} from "@/lib/validation";
function date(f: FormData, key: string) {
  const s = formText(f, key);
  return s ? z.coerce.date().parse(s.endsWith("Z") ? s : s + "Z") : null;
}
export async function adminAction(_: Feedback, f: FormData): Promise<Feedback> {
  return guarded(async () => {
    const op = formText(f, "op"),
      key = formText(f, "id");

    await adminWrite(async (tx, aid) => {
      let target = key,
        detail = op;

      if (op === "role" || op === "accountStatus") {
        if (key === aid)
          throw new FormError(
            "Ask another administrator to change your own access.",
          );

        const role = z
            .nativeEnum(Role)
            .optional()
            .parse(op === "role" ? f.get("role") : undefined),
          suspended = f.get("suspended") === "true";

        await tx.user.update({
          where: { id: key },
          data: op === "role" ? { role } : { suspended },
        });

        await tx.session.deleteMany({ where: { userId: key } });
        detail =
          op === "role"
            ? String(role)
            : suspended
              ? "Suspended"
              : "Reactivated";
      } else if (op === "wallet") {
        const amount = z.coerce
            .number()
            .int()
            .min(-1000000)
            .max(1000000)
            .parse(f.get("amount")),
          reason = textField(300).parse(f.get("reason"));

        const type = z.enum(["ADJUSTMENT", "REWARD"]).parse(f.get("type"));

        if (type === "REWARD" && amount <= 0)
          throw new FormError("Rewards must be positive.");

        await changeBalance(
          tx,
          id.parse(f.get("userId")),
          amount,
          type,
          reason,
          z.string().uuid().parse(f.get("reference")),
          aid,
        );
        return;
      } else if (op === "notice") {
        const title = textField(120).parse(f.get("title")),
          body = textField(1600).parse(f.get("body"));

        const audience = z.enum(["all", "selected"]).parse(f.get("audience"));

        if (audience === "all") {
          await broadcast(tx, title, body, "ANNOUNCEMENT");
          target = "all";
        } else {
          const ids = [
            ...new Set(
              z
                .array(id)
                .min(1, "Select at least one recipient.")
                .max(100)
                .parse(f.getAll("recipient")),
            ),
          ];

          const approved = await tx.user.findMany({
            where: { id: { in: ids }, suspended: false },
            select: { id: true },
          });

          if (approved.length !== ids.length)
            throw new FormError("Some recipients are unavailable.");

          await tx.notification.createMany({
            data: approved.map((u) => ({
              userId: u.id,
              title,
              body,
              kind: "ANNOUNCEMENT",
            })),
          });
          target = ids.join(",");
        }

        detail = title;
      } else if (op === "ticketStatus") {
        const status = z.nativeEnum(TicketStatus).parse(f.get("status"));
        const t = await tx.supportTicket.update({
          where: { id: key },
          data: { status },
        });
        detail = status;
        await tx.notification.create({
          data: {
            userId: t.userId,
            kind: "ACCOUNT",
            title: "Ticket status updated",
            body: t.subject + " · " + status.replaceAll("_", " "),
          },
        });
      } else if (op === "settings") {
        const contact = formText(f, "supportEmail"),
          whatsapp = formText(f, "whatsapp"),
          logo = formText(f, "logo");

        if (whatsapp && !/^https:\/\/wa\.me\/\d{7,15}$/.test(whatsapp))
          throw new FormError(
            "Use an official https://wa.me/number contact link.",
          );

        const color = z.string().regex(/^#[0-9a-f]{6}$/i);

        const data = {
          tagline: textField(100).parse(f.get("tagline")),
          logo: logo ? await ownedImage(logo, "content", aid, tx) : null,
          accent: color.parse(f.get("accent")),
          secondaryAccent: color.parse(f.get("secondaryAccent")),
          supportEmail: contact ? email.parse(contact) : null,
          whatsapp: whatsapp || null,
          maintenance: checked(f, "maintenance"),
        };

        await tx.websiteSettings.upsert({
          where: { id: "site" },
          create: { id: "site", ...data },
          update: data,
        });
        target = "site";
      } else if (op === "sport" || op === "event") {
        if (op === "sport") {
          const raw = formText(f, "image");
          const original = key
            ? await tx.sport.findUnique({ where: { id: key } })
            : null;

          const data = {
            name: textField(80).parse(f.get("name")),
            slug: z
              .string()
              .regex(/^[a-z0-9-]+$/)
              .max(80)
              .parse(f.get("slug")),
            image:
              raw === original?.image
                ? raw
                : await ownedImage(raw, "content", aid, tx),
            enabled: checked(f, "enabled"),
            order: z.coerce.number().int().min(0).parse(f.get("order")),
          };

          const s = key
            ? await tx.sport.update({ where: { id: key }, data })
            : await tx.sport.create({ data });
          target = s.id;
        } else {
          const start = date(f, "startsAt");
          if (!start) throw new FormError("Choose an event time in UTC.");

          const source = formText(f, "source");
          const data = {
            sportId: id.parse(f.get("sportId")),
            title: textField().parse(f.get("title")),
            venue: formText(f, "venue").slice(0, 200) || null,
            startsAt: start,
            published: checked(f, "published"),
            source: source ? link.parse(source) : null,
          };

          const e = key
            ? await tx.sportsEvent.update({ where: { id: key }, data })
            : await tx.sportsEvent.create({ data });
          target = e.id;
        }
      } else if (op === "banner" || op === "promotion" || op === "content") {
        const startsAt = date(f, "startsAt"),
          endsAt = date(f, "endsAt");
        if (startsAt && endsAt && endsAt <= startsAt)
          throw new FormError("End must be after start.");

        const schedule = {
          startsAt,
          endsAt,
          published: checked(f, "published"),
        };

        const order = z.coerce
          .number()
          .int()
          .min(0)
          .max(99999)
          .parse(f.get("order") || 0);

        if (op === "content") {
          const href = formText(f, "href"),
            kind = z.nativeEnum(ContentKind).parse(f.get("kind"));
          if ((kind === "SOCIAL" || kind === "FOOTER") && !href)
            throw new FormError("Enter the destination URL.");

          const data = {
            ...schedule,
            kind,
            title: textField().parse(f.get("title")),
            body: formText(f, "body").slice(0, 4000),
            href: href ? link.parse(href) : null,
            order,
          };

          const c = key
            ? await tx.content.update({ where: { id: key }, data })
            : await tx.content.create({ data });
          target = c.id;
        } else {
          const raw = formText(f, "image");
          const image =
            raw === "/art/pilot.jpg" && op === "banner"
              ? raw
              : await ownedImage(raw, "content", aid, tx);

          const description = textField(2500).parse(f.get("description"));

          if (op === "banner") {
            const data = {
              ...schedule,
              image,
              description,
              order,
              label: textField(50).parse(f.get("label")),
              headline: textField(100).parse(f.get("headline")),
              primaryLabel: textField(45).parse(f.get("primaryLabel")),
              primaryHref: link.parse(f.get("primaryHref")),
              secondaryLabel: textField(45).parse(f.get("secondaryLabel")),
              secondaryHref: link.parse(f.get("secondaryHref")),
            };

            const b = key
              ? await tx.banner.update({ where: { id: key }, data })
              : await tx.banner.create({ data });
            target = b.id;
          } else {
            const data = {
              ...schedule,
              image,
              description,
              title: textField(150).parse(f.get("title")),
            };

            const p = key
              ? await tx.promotion.update({ where: { id: key }, data })
              : await tx.promotion.create({ data });
            target = p.id;
          }
        }
      } else if (op === "remove") {
        if (!checked(f, "confirm"))
          throw new FormError("Confirm deletion first.");

        const kind = z
          .enum(["banner", "promotion", "content", "event", "sport"])
          .parse(f.get("kind"));

        if (kind === "banner") await tx.banner.delete({ where: { id: key } });

        if (kind === "promotion")
          await tx.promotion.delete({ where: { id: key } });

        if (kind === "content") await tx.content.delete({ where: { id: key } });

        if (kind === "event")
          await tx.sportsEvent.delete({ where: { id: key } });

        if (kind === "sport") await tx.sport.delete({ where: { id: key } });

        detail = kind;
      } else throw new FormError("Unknown administrative action.");

      await audit(tx, aid, op, target, detail);
    });

    if (
      ["banner", "promotion", "content", "event", "sport", "remove"].includes(
        op,
      )
    )
      revalidateTag("editorial");
    if (op === "settings") revalidateTag("branding");
    if (op === "sport" || op === "remove") revalidateTag("sports");
    if (op === "notice")
      after(async () => {
        await drainBroadcasts(2, 3000);
      });
    revalidatePath("/admin");
    return { ok: true, message: "Changes saved." };
  });
}
