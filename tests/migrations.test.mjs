import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { PGlite } from "@electric-sql/pglite";

let db;
before(async () => {
  db = new PGlite({ extensions: { pg_trgm } });
  const root = path.resolve("prisma/migrations");
  for (const entry of (await readdir(root, { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name))) {
    await db.exec(
      await readFile(path.join(root, entry.name, "migration.sql"), "utf8"),
    );
  }
});
after(async () => {
  if (db) await db.close();
});
test("both migrations apply to PostgreSQL with an empty games catalog", async () => {
  assert.equal(
    (await db.query('SELECT count(*)::int AS n FROM "Game"')).rows[0].n,
    0,
  );
  const indexes = await db.query(
    "SELECT indexname FROM pg_indexes WHERE indexname IN ('Game_public_order_idx','Game_public_recent_idx','BroadcastJob_pending_idx','Notification_inbox_idx','SportsEvent_public_idx')",
  );
  assert.equal(indexes.rows.length, 5);
});
test("ledger checks, immutability and retry references are enforced by PostgreSQL", async () => {
  await db.exec(`INSERT INTO "User" (id,email,username,"updatedAt","notifyGames") VALUES ('wallet-test','wallet@example.test','wallet-test',now(),false);
 INSERT INTO "Wallet" (id,"userId",balance,"updatedAt") VALUES ('wallet','wallet-test',1000,now());
 INSERT INTO "WalletTransaction" (id,"walletId",amount,"balanceAfter",type,reason,reference) VALUES ('entry','wallet',1000,1000,'WELCOME','Welcome','welcome-wallet-test');`);
  for (const command of [
    "UPDATE \"Wallet\" SET balance=-1 WHERE id='wallet'",
    'UPDATE "WalletTransaction" SET amount=2000',
    'DELETE FROM "WalletTransaction"',
    'TRUNCATE "WalletTransaction"',
  ]) {
    await assert.rejects(db.exec(command));
  }
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.exec(
        "UPDATE \"Wallet\" SET balance=balance+100 WHERE id='wallet'",
      );
      await tx.exec(
        `INSERT INTO "WalletTransaction" (id,"walletId",amount,"balanceAfter",type,reason,reference) VALUES ('retry','wallet',100,1100,'REWARD','Retry','welcome-wallet-test')`,
      );
    }),
  );
  assert.equal(
    (await db.query("SELECT balance FROM \"Wallet\" WHERE id='wallet'")).rows[0]
      .balance,
    1000,
  );
});
test("broadcast delivery rolls back a failed batch and resumes without duplicates across 2,500 recipients", async (t) => {
  await db.exec(`INSERT INTO "User" (id,email,username,"updatedAt")
 SELECT 'testing-'||i,'load-'||i||'@example.test','load-'||i,now() FROM generate_series(1,2500) i;
 INSERT INTO "User" (id,email,username,"updatedAt",suspended) VALUES ('suspended','suspend@example.test','suspended',now(),true);
 INSERT INTO "BroadcastJob" (id,title,body,kind) VALUES ('scale-test','Scale release','Published','GAME');`);
  await assert.rejects(
    db.transaction(async (tx) => {
      await tx.query("SELECT * FROM nex_deliver_broadcast_batch(400)");
      throw Error("roll back this attempt");
    }),
  );
  assert.equal(
    (await db.query('SELECT delivered FROM "BroadcastJob"')).rows[0].delivered,
    0,
  );
  const start = performance.now();
  let delivered = 0,
    batches = 0;
  while (batches < 12) {
    const r = (await db.query("SELECT * FROM nex_deliver_broadcast_batch(400)"))
      .rows[0];
    if (!r.worked) break;
    delivered += r.delivered;
    batches++;
  }
  const result = (
    await db.query(
      'SELECT count(*)::int AS n,count(DISTINCT "userId")::int AS unique_users FROM "Notification" WHERE title=\'Scale release\'',
    )
  ).rows[0];
  assert.equal(delivered, 2500);
  assert.equal(batches, 7);
  assert.equal(result.n, 2500);
  assert.equal(result.unique_users, 2500);
  const job = (
    await db.query(
      'SELECT delivered,"finishedAt" FROM "BroadcastJob" WHERE id=\'scale-test\'',
    )
  ).rows[0];
  assert.equal(job.delivered, 2500);
  assert.ok(job.finishedAt);
  assert.deepEqual(
    (await db.query("SELECT * FROM nex_deliver_broadcast_batch(400)")).rows[0],
    { worked: false, delivered: 0 },
  );
  t.diagnostic(
    "Embedded PostgreSQL batch run: " +
      batches +
      " committed batches, " +
      delivered +
      " recipients, " +
      Math.round(performance.now() - start) +
      " ms. This measures queue SQL only.",
  );
});

test("the production wallet routine authorizes staff and atomically applies idempotent grants and debits", async () => {
  await db.exec(`INSERT INTO "User"(id,email,username,"updatedAt","notifyGames",role) VALUES
 ('staff','staff@example.test','staff',now(),false,'ADMIN'),('player','player@example.test','player',now(),false,'USER');
 INSERT INTO "Wallet"(id,"userId","updatedAt") VALUES ('player-wallet','player',now());`);
  const post = (amount, type, reason, ref, actor) =>
    db.query(
      'SELECT * FROM nex_change_balance($1,$2::int,$3::"EntryType",$4,$5,$6)',
      ["player", amount, type, reason, ref, actor],
    );
  assert.equal(
    (await post(1000, "WELCOME", "Welcome", "welcome-player", null)).rows[0]
      .balanceAfter,
    1000,
  );
  const first = (
    await post(-600, "ADJUSTMENT", "Correction", "staff-ref", "staff")
  ).rows[0];
  assert.equal(first.balanceAfter, 400);
  assert.equal(
    (await post(-600, "ADJUSTMENT", "Correction", "staff-ref", "staff")).rows[0]
      .id,
    first.id,
  );
  await assert.rejects(
    post(-401, "ADJUSTMENT", "Correction", "overdraft", "staff"),
    (e) => e.code === "NB002",
  );
  await assert.rejects(
    post(30, "REWARD", "Reward", "user-ref", "player"),
    (e) => e.code === "NB003",
  );
  await assert.rejects(
    post(-20, "ADJUSTMENT", "Changed", "staff-ref", "staff"),
    (e) => e.code === "NB004",
  );
  assert.equal(
    (await db.query("SELECT balance FROM \"Wallet\" WHERE id='player-wallet'"))
      .rows[0].balance,
    400,
  );
  assert.equal(
    (
      await db.query(
        'SELECT count(*)::int AS n FROM "Notification" WHERE "userId"=\'player\'',
      )
    ).rows[0].n,
    2,
  );
  assert.equal(
    (
      await db.query(
        "SELECT count(*)::int AS n FROM \"AdminAuditLog\" WHERE target='player'",
      )
    ).rows[0].n,
    1,
  );
});
