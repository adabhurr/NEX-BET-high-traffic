"use server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/prisma";
import { actor } from "@/lib/permissions";
import { authOptions } from "@/lib/auth";
import {
  password,
  username,
  id,
  textField,
  formText,
  checked,
  FormError,
  type Feedback,
} from "@/lib/validation";
import { ownedImage } from "@/services/media";
import { guarded } from "@/services/mutate";
import { limit } from "@/services/limits";
export async function memberAction(
  _: Feedback,
  f: FormData,
): Promise<Feedback> {
  return guarded(async () => {
    const u = await actor(),
      op = formText(f, "op");
    await limit("member:" + u.id, 120, 600);
    let href: string | undefined;

    if (op === "ticket" || op === "reply") {
      const message = textField(5000).parse(f.get("message")),
        attachment = await ownedImage(f.get("attachment"), "support", u.id);

      const data = { authorId: u.id, message, attachment };

      if (op === "ticket") {
        const subject = textField(150).parse(f.get("subject")),
          category = z
            .enum(["Account", "Games", "Wallet", "Technical", "Other"])
            .parse(f.get("category"));

        const ticket = await db.supportTicket.create({
          data: { userId: u.id, subject, category, messages: { create: data } },
        });
        href = "/support/" + ticket.id;
      } else {
        const ticketId = id.parse(f.get("id"));
        await db.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT id FROM "SupportTicket" WHERE id=${ticketId} FOR UPDATE`;

          const t = await tx.supportTicket.findUniqueOrThrow({
            where: { id: ticketId },
          });

          if (t.userId !== u.id && u.role !== "ADMIN")
            throw new FormError("Access denied.");

          if (t.status === "CLOSED")
            throw new FormError("This ticket is closed.");

          await tx.supportMessage.create({ data: { ...data, ticketId } });

          await tx.supportTicket.update({
            where: { id: ticketId },
            data: { updatedAt: new Date() },
          });

          if (u.role === "ADMIN") {
            await tx.notification.create({
              data: {
                userId: t.userId,
                kind: "ACCOUNT",
                title: "Support replied",
                body: t.subject,
              },
            });
            await tx.adminAuditLog.create({
              data: {
                actorId: u.id,
                action: "ticket.reply",
                target: t.id,
                detail: t.subject,
              },
            });
          }
        });
      }
    } else if (op === "read" || op === "unread" || op === "readAll") {
      await db.notification.updateMany({
        where: {
          userId: u.id,
          ...(op === "readAll"
            ? { readAt: null }
            : { id: id.parse(f.get("id")) }),
        },
        data: { readAt: op === "unread" ? null : new Date() },
      });
    } else if (op === "profile") {
      const rawImage = formText(f, "image");
      const image =
        rawImage === u.image
          ? u.image
          : await ownedImage(f.get("image"), "avatar", u.id);

      await db.user.update({
        where: { id: u.id },
        data: {
          name: textField(80).parse(f.get("name")),
          username: username.parse(f.get("username")),
          image,
        },
      });
    } else if (op === "preferences") {
      await db.user.update({
        where: { id: u.id },
        data: {
          notifyGames: checked(f, "notifyGames"),
          publicProfile: checked(f, "publicProfile"),
          emailUpdates: checked(f, "emailUpdates"),
        },
      });
    } else if (op === "password") {
      const current = await db.user.findUniqueOrThrow({ where: { id: u.id } });
      const old = String(f.get("oldPassword") ?? "").slice(0, 100);

      if (
        !current.passwordHash ||
        !(await bcrypt.compare(old, current.passwordHash))
      )
        throw new FormError("Current password is incorrect.");

      const pw = password.parse(f.get("password"));
      if (pw !== f.get("confirm"))
        throw new FormError("Passwords do not match.");

      const hash = await bcrypt.hash(pw, 12);

      await db.$transaction([
        db.user.update({ where: { id: u.id }, data: { passwordHash: hash } }),
        db.passwordResetToken.deleteMany({ where: { userId: u.id } }),
        db.session.deleteMany({ where: { userId: u.id } }),
      ]);
      href = "/login";
    } else if (op === "revoke") {
      await db.session.deleteMany({
        where: { id: id.parse(f.get("id")), userId: u.id },
      });
    } else if (op === "revokeOthers") {
      const session = await getServerSession(authOptions);
      await db.session.deleteMany({
        where: { userId: u.id, id: { not: session!.sid } },
      });
    } else if (op === "deletion") {
      if (!checked(f, "confirm"))
        throw new FormError("Confirm your deletion request.");
      await db.user.update({
        where: { id: u.id },
        data: { deletionRequestedAt: new Date() },
      });
    } else if (op === "terms") {
      if (!checked(f, "terms"))
        throw new FormError("Accept the terms to continue.");
      await db.user.update({
        where: { id: u.id },
        data: { termsAt: new Date() },
      });
      href = "/dashboard";
    } else throw new FormError("Unknown action.");

    revalidatePath("/dashboard");
    return { ok: true, message: "Changes saved.", href };
  });
}
