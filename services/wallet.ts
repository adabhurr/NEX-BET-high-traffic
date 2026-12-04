import { Prisma, type EntryType, type WalletTransaction } from "@prisma/client";
import { validAmount } from "@/lib/domain.mjs";
import { FormError } from "@/lib/validation";
export async function changeBalance(
  tx: Prisma.TransactionClient,
  userId: string,
  amount: number,
  type: EntryType,
  reason: string,
  reference: string,
  actorId?: string,
) {
  if (!validAmount(amount) || !reason.trim())
    throw new FormError("Enter a non-zero amount and a reason.");
  try {
    const [entry] = await tx.$queryRaw<
      WalletTransaction[]
    >`SELECT * FROM nex_change_balance(${userId}::text,${amount}::int,${type}::"EntryType",${reason}::text,${reference}::text,${actorId ?? null}::text)`;
    return entry;
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2010"
    ) {
      const errors: Record<string, string> = {
        NB001: "Invalid adjustment.",
        NB002: "Adjustment exceeds balance limits.",
        NB003: "Unauthorized adjustment.",
        NB004: "Reference already in use.",
      };
      const message = errors[String(e.meta?.code)];
      if (message) throw new FormError(message);
    }
    throw e;
  }
}
export async function provision(tx: Prisma.TransactionClient, userId: string) {
  await tx.wallet.create({ data: { userId } });

  await changeBalance(
    tx,
    userId,
    1000,
    "WELCOME",
    "Welcome credits",
    "welcome-" + userId,
  );

  const achievement = await tx.achievement.upsert({
    where: { name: "Founding Player" },
    update: {},
    create: {
      name: "Founding Player",
      description: "Joined the NEX BET arena.",
    },
  });

  await tx.userAchievement.create({
    data: { userId, achievementId: achievement.id },
  });
}
