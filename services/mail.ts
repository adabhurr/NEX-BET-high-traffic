import { localMail, deliverLocal } from "./local-mail";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/prisma";
import { digest } from "./limits";
import { FormError } from "@/lib/validation";
export function requireMailer() {
  if (
    !process.env.NEXTAUTH_URL ||
    (!localMail() && (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM))
  )
    throw new FormError(
      "Email delivery is not configured. Contact the platform administrator.",
    );
}
export async function sendAccountLink(
  user: { id: string; email: string },
  mode: "verify" | "reset",
) {
  requireMailer();

  const token = randomBytes(32).toString("hex"),
    hash = digest(token),
    expires = new Date(Date.now() + (mode === "verify" ? 86400000 : 1800000));

  if (mode === "verify")
    await db.verificationToken.create({
      data: { identifier: user.email, token: hash, expires },
    });
  else
    await db.passwordResetToken.create({
      data: { userId: user.id, token: hash, expires },
    });

  const url = new URL(
    mode === "verify" ? "/verify-email" : "/reset-password",
    process.env.NEXTAUTH_URL,
  );

  url.searchParams.set("token", token);

  const subject =
    mode === "verify"
      ? "Verify your NEX BET email"
      : "Reset your NEX BET password";

  if (localMail()) {
    await deliverLocal(user.email, subject, url.href);
    return;
  }

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM,
      to: [user.email],
      subject,
      text:
        subject +
        "\n\n" +
        url.href +
        "\n\nIf you did not request this, you can ignore this message.",
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!r.ok)
    throw new FormError(
      "Email could not be delivered. Try requesting another link.",
    );
}
