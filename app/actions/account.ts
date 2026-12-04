"use server";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/prisma";
import {
  email,
  username,
  password,
  textField,
  FormError,
  type Feedback,
} from "@/lib/validation";
import { provision } from "@/services/wallet";
import { limit, clientIp, digest } from "@/services/limits";
import { requireMailer, sendAccountLink } from "@/services/mail";
import { guarded } from "@/services/mutate";
export async function accountAction(
  _: Feedback,
  f: FormData,
): Promise<Feedback> {
  return guarded(async () => {
    const mode = z
      .enum(["register", "forgot", "resend", "reset", "verify"])
      .parse(f.get("mode"));

    await limit("account-" + mode + ":" + clientIp(await headers()), 30, 3600);

    if (mode === "verify" || mode === "reset") {
      const token = digest(
        z
          .string()
          .regex(/^[a-f0-9]{64}$/)
          .parse(f.get("token")),
      );

      if (mode === "verify") {
        await db.$transaction(async (tx) => {
          const record = await tx.verificationToken.findUnique({
            where: { token },
          });

          if (
            !record ||
            record.expires <= new Date() ||
            !(
              await tx.verificationToken.deleteMany({
                where: { token, expires: { gt: new Date() } },
              })
            ).count
          )
            throw new FormError("Link is invalid or expired.");

          await tx.user.update({
            where: { email: record.identifier },
            data: { emailVerified: new Date() },
          });
        });
      } else {
        const pw = password.parse(f.get("password"));
        if (pw !== f.get("confirm"))
          throw new FormError("Passwords do not match.");

        const hash = await bcrypt.hash(pw, 12);

        await db.$transaction(async (tx) => {
          const record = await tx.passwordResetToken.findUnique({
            where: { token },
          });

          if (
            !record ||
            record.expires <= new Date() ||
            !(
              await tx.passwordResetToken.deleteMany({
                where: { token, expires: { gt: new Date() } },
              })
            ).count
          )
            throw new FormError("Link is invalid or expired.");

          await tx.user.update({
            where: { id: record.userId },
            data: { passwordHash: hash },
          });

          await tx.passwordResetToken.deleteMany({
            where: { userId: record.userId },
          });
          await tx.session.deleteMany({ where: { userId: record.userId } });
        });
      }

      return {
        ok: true,
        message:
          mode === "verify"
            ? "Email verified. You can sign in."
            : "Password updated. Sign in with your new password.",
        href: "/login",
      };
    }

    const address = email.parse(f.get("email"));
    await limit("mail:" + address, 6, 3600);
    requireMailer();

    const found = await db.user.findUnique({ where: { email: address } });

    if (mode === "register") {
      const name = textField(80).parse(f.get("name")),
        handle = username.parse(f.get("username")),
        pw = password.parse(f.get("password"));

      if (pw !== f.get("confirm"))
        throw new FormError("Passwords do not match.");

      if (f.get("terms") !== "on")
        throw new FormError("Accept the terms to create your account.");

      if (!found) {
        const hash = await bcrypt.hash(pw, 12);

        const user = await db.$transaction(async (tx) => {
          const u = await tx.user.create({
            data: {
              name,
              email: address,
              username: handle,
              passwordHash: hash,
              termsAt: new Date(),
            },
          });
          await provision(tx, u.id);
          return u;
        });

        await sendAccountLink(user, "verify");
      } else if (!found.emailVerified && !found.suspended)
        await sendAccountLink(found, "verify");
    } else if (found && !found.suspended) {
      if (mode === "resend" && !found.emailVerified)
        await sendAccountLink(found, "verify");

      if (mode === "forgot" && found.passwordHash)
        await sendAccountLink(found, "reset");
    }

    return {
      ok: true,
      message:
        mode === "forgot"
          ? "If this email has a password account, a recovery link is on its way."
          : "Check your inbox for an account verification link if your address is eligible.",
    };
  });
}
