import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { PrismaClient } from "@prisma/client";
import { changeBalance, provision } from "../services/wallet";
const requireFromRoot = createRequire(process.cwd() + "/package.json");
test("real PostgreSQL migrations, wallet invariants and listing publication", async (t) => {
  const input = process.env.TEST_DATABASE_URL;
  if (!input)
    throw Error(
      "Set TEST_DATABASE_URL to a disposable PostgreSQL database with permission to create schemas.",
    );

  const schema = "nex_test_" + randomUUID().replaceAll("-", ""),
    url = new URL(input);
  url.searchParams.set("schema", schema);

  const client = new PrismaClient({ datasourceUrl: url.href });

  try {
    execFileSync(
      process.execPath,
      [requireFromRoot.resolve("prisma/build/index.js"), "migrate", "deploy"],
      {
        env: { ...process.env, DATABASE_URL: url.href, DIRECT_URL: url.href },
        stdio: "pipe",
      },
    );

    const user = await client.$transaction(async (tx) => {
      const u = await tx.user.create({
        data: {
          email: "player@example.test",
          username: "testplayer",
          role: "ADMIN",
        },
      });
      await provision(tx, u.id);
      return u;
    });

    await t.test(
      "new users receive one welcome entry, badge and notification",
      async () => {
        assert.equal(
          (
            await client.wallet.findUniqueOrThrow({
              where: { userId: user.id },
            })
          ).balance,
          1000,
        );

        assert.equal(await client.walletTransaction.count(), 1);
        assert.equal(await client.notification.count(), 1);
        assert.equal(await client.userAchievement.count(), 1);
      },
    );

    await t.test(
      "concurrent retries with one reference apply only once",
      async () => {
        await Promise.all(
          Array.from({ length: 3 }, () =>
            client.$transaction((tx) =>
              changeBalance(
                tx,
                user.id,
                -250,
                "ADJUSTMENT",
                "Correction",
                "retry-test",
                user.id,
              ),
            ),
          ),
        );

        assert.equal(
          (
            await client.wallet.findUniqueOrThrow({
              where: { userId: user.id },
            })
          ).balance,
          750,
        );

        assert.equal(await client.adminAuditLog.count(), 1);
      },
    );

    await t.test("competing debits cannot spend the same balance", async () => {
      const attempts = await Promise.allSettled(
        ["debit-a", "debit-b"].map((ref) =>
          client.$transaction((tx) =>
            changeBalance(
              tx,
              user.id,
              -500,
              "ADJUSTMENT",
              "Correction",
              ref,
              user.id,
            ),
          ),
        ),
      );

      assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal((await client.wallet.findFirstOrThrow()).balance, 250);
    });

    await t.test("ledger cannot be edited or removed", async () => {
      const before = await client.walletTransaction.count();
      await assert.rejects(
        client.walletTransaction.updateMany({ data: { reason: "Changed" } }),
      );
      await assert.rejects(client.walletTransaction.deleteMany());
      assert.equal(await client.walletTransaction.count(), before);
    });

    await t.test(
      "unpublished or maintained listings stay out of the public catalog",
      async () => {
        assert.equal(await client.game.count(), 0);

        const g = await client.game.create({
          data: {
            name: "Integration-only listing",
            slug: "integration",
            description: "Temporary database fixture",
            url: "https://games.example/test",
            instructions: "Test fixture",
            provider: { create: { name: "Test provider" } },
            category: { create: { name: "Arcade" } },
          },
        });

        const visible = { status: "PUBLISHED" as const, maintenance: false };

        assert.equal(await client.game.count({ where: visible }), 0);
        await client.game.update({
          where: { id: g.id },
          data: { status: "PUBLISHED" },
        });
        assert.equal(await client.game.count({ where: visible }), 1);

        await client.game.update({
          where: { id: g.id },
          data: { maintenance: true },
        });
        assert.equal(await client.game.count({ where: visible }), 0);
      },
    );
  } finally {
    // The identifier is created above from a UUID, never from a supplied schema name.

    if (/^nex_test_[0-9a-f]{32}$/.test(schema))
      await client.$executeRawUnsafe(
        'DROP SCHEMA IF EXISTS "' + schema + '" CASCADE',
      );

    await client.$disconnect();
  }
});
