CREATE TABLE "BroadcastJob" (
  "id" TEXT PRIMARY KEY, "title" TEXT NOT NULL, "body" TEXT NOT NULL, "kind" "NoticeKind" NOT NULL,
  "cursor" TEXT NOT NULL DEFAULT '', "delivered" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "finishedAt" TIMESTAMP(3)
);
CREATE INDEX "BroadcastJob_pending_idx" ON "BroadcastJob" ("createdAt",id) WHERE "finishedAt" IS NULL;
CREATE INDEX "Game_public_order_idx" ON "Game" ("featured" DESC,"order",id) WHERE status='PUBLISHED' AND maintenance=false;
CREATE INDEX "Game_public_recent_idx" ON "Game" ("createdAt" DESC,id) WHERE status='PUBLISHED' AND maintenance=false;
CREATE INDEX "Notification_inbox_idx" ON "Notification" ("userId","createdAt" DESC,id);
CREATE INDEX "SportsEvent_public_idx" ON "SportsEvent" ("sportId","startsAt") WHERE published=true;

CREATE FUNCTION nex_deliver_broadcast_batch(batch_size integer)
RETURNS TABLE(worked boolean, delivered integer)
LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
  job "BroadcastJob"%ROWTYPE;
  recipients_written integer;
  last_user text;
  batch_limit integer := LEAST(1000, GREATEST(1, batch_size));
BEGIN
  SELECT b.* INTO job FROM "BroadcastJob" b
  WHERE b."finishedAt" IS NULL ORDER BY b."createdAt", b.id
  LIMIT 1 FOR UPDATE SKIP LOCKED;
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0;
    RETURN;
  END IF;
  WITH audience AS (
    SELECT u.id FROM "User" u
    WHERE u.id > job.cursor AND u."createdAt" <= job."createdAt" AND NOT u.suspended
      AND (job.kind <> 'GAME' OR u."notifyGames")
    ORDER BY u.id LIMIT batch_limit
  ), inserted AS (
    INSERT INTO "Notification" (id, "userId", title, body, kind, "createdAt")
    SELECT gen_random_uuid()::text, id, job.title, job.body, job.kind, CURRENT_TIMESTAMP FROM audience
    RETURNING "userId"
  )
  SELECT count(*)::integer, max("userId") INTO recipients_written, last_user FROM inserted;
  UPDATE "BroadcastJob" b SET cursor = COALESCE(last_user, job.cursor),
    delivered = b.delivered + recipients_written,
    "finishedAt" = CASE WHEN recipients_written < batch_limit THEN CURRENT_TIMESTAMP END
  WHERE b.id = job.id;
  RETURN QUERY SELECT true, recipients_written;
END;
$$;

CREATE FUNCTION nex_change_balance(
  player text, delta integer, entry_type "EntryType", explanation text, ref text, staff text
) RETURNS SETOF "WalletTransaction" LANGUAGE plpgsql SECURITY INVOKER AS $$
DECLARE
  wallet_row "Wallet"%ROWTYPE;
  entry "WalletTransaction"%ROWTYPE;
  remaining bigint;
BEGIN
  IF delta IS NULL OR delta = 0 OR delta NOT BETWEEN -1000000 AND 1000000
     OR NULLIF(trim(explanation),'') IS NULL OR NULLIF(trim(ref),'') IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='NB001', MESSAGE='Invalid adjustment';
  END IF;
  IF entry_type='WELCOME' THEN
    IF staff IS NOT NULL OR delta<>1000 OR ref<>'welcome-'||player THEN
      RAISE EXCEPTION USING ERRCODE='NB003', MESSAGE='Invalid welcome grant';
    END IF;
  ELSE
    PERFORM id FROM "User" WHERE id=staff AND role='ADMIN' AND NOT suspended FOR SHARE;
    IF NOT FOUND OR (entry_type='REWARD' AND delta<=0) THEN
      RAISE EXCEPTION USING ERRCODE='NB003', MESSAGE='Unauthorized adjustment';
    END IF;
  END IF;
  SELECT w.* INTO STRICT wallet_row FROM "Wallet" w WHERE w."userId"=player FOR UPDATE;
  SELECT t.* INTO entry FROM "WalletTransaction" t WHERE t.reference=ref;
  IF FOUND THEN
    IF entry."walletId"<>wallet_row.id OR entry.amount<>delta OR entry.type<>entry_type
      OR entry.reason<>explanation OR entry."actorId" IS DISTINCT FROM staff THEN
      RAISE EXCEPTION USING ERRCODE='NB004', MESSAGE='Conflicting reference';
    END IF;
    RETURN NEXT entry;
    RETURN;
  END IF;
  remaining := wallet_row.balance::bigint + delta;
  IF remaining NOT BETWEEN 0 AND 2147483647 THEN
    RAISE EXCEPTION USING ERRCODE='NB002', MESSAGE='Balance limit exceeded';
  END IF;
  UPDATE "Wallet" SET balance=remaining::int,"updatedAt"=CURRENT_TIMESTAMP WHERE id=wallet_row.id;
  INSERT INTO "WalletTransaction" (id,"walletId",amount,"balanceAfter",type,reason,reference,"actorId")
    VALUES(gen_random_uuid()::text,wallet_row.id,delta,remaining::int,entry_type,explanation,ref,staff)
    RETURNING * INTO entry;
  INSERT INTO "Notification" (id,"userId",kind,title,body) VALUES
    (gen_random_uuid()::text,player,'WALLET','Wallet updated',
     (CASE WHEN delta>0 THEN '+' ELSE '' END)||delta::text||' virtual credits · '||explanation);
  IF staff IS NOT NULL THEN
    INSERT INTO "AdminAuditLog" (id,"actorId",action,target,detail)
      VALUES(gen_random_uuid()::text,staff,'wallet.adjust',player,ref||' · '||delta::text||' · '||explanation);
  END IF;
  RETURN NEXT entry;
END;
$$;

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;
DO $$
DECLARE extension_schema text;
BEGIN
  SELECT n.nspname INTO STRICT extension_schema FROM pg_extension e
  JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='pg_trgm';
  EXECUTE format('CREATE INDEX "Game_name_search_idx" ON "Game" USING gin (name %I.gin_trgm_ops)',extension_schema);
END;
$$;
