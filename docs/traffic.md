# Running NEX BET under load

## What changes on the request path

The public lobby and footer reuse one tagged editorial snapshot. Publication windows are checked against the current time on every render. Sport lists, category lists and the first five pages of the three standard catalog sorts use the Next.js Data Cache. Arbitrary searches bypass the cache to bound key growth. Saving a listing or changing site content invalidates the corresponding tags.

HTML and user APIs remain private and dynamic. Wallets, inbox counts, private tickets and role checks read current user records. Game detail and launch routes independently verify publication and maintenance state. On Vercel the standard Data Cache handles shared data. Self-hosted replicas need a shared Next.js cache handler with coordinated tag invalidation for immediate cross-replica updates.

The public-order and recent-game indexes match the browsing sorts. Admin game management retrieves up to 60 rows per page. A trigram index supports case-insensitive catalog substring searches. Migrations require PostgreSQL's pg_trgm extension.

## Connections and rate limits

For Supabase, keep the NEX BET tables and database routines in a private schema outside the public Data API. Give database credentials only to server processes. Use the database provider's pooled URL for DATABASE_URL and its migration-capable URL for DIRECT_URL. Keep functions close to PostgreSQL. In Vercel, Prisma starts with three connections per application instance and a ten-second pool timeout unless the connection string already defines them. DATABASE_POOL_LIMIT overrides the application default. Budget for all concurrently active web instances, worker processes and other database clients. Observe pool waits, DB CPU, memory and available connections before increasing the value.

UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN enable a shared fixed-window rate limiter. One atomic Redis operation increments the counter and sets its expiry. With both variables absent, the existing PostgreSQL limiter is used. A configured Redis outage fails the protected request so switching stores cannot grant a fresh allowance. Self-hosted proxies should overwrite TRUSTED_IP_HEADER before forwarding traffic. Vercel uses its own client IP header.

## Wallet writes and broadcasts

The production wallet service calls one PostgreSQL routine per adjustment. The routine checks admin authority for manual adjustments, serializes writers on the target wallet, checks reference reuse, and commits the balance, ledger, notification and audit row atomically. Failed writes do not leave a partial balance.

Publishing a game or sending an all-player announcement enqueues one durable broadcast job inside the originating transaction. A worker delivers up to 400 eligible accounts per batch. Each batch commits its notifications and cursor together. PostgreSQL row locks let multiple workers take different jobs. Eligible accounts must have been registered when the job was queued and active when processed. New-game delivery also respects the player's notification preference. Personal wallet notices and selected-recipient messages are written directly.

**Local development** starts a worker with `npm run dev`. **Vercel** uses the included one-minute cron and a separate random `CRON_SECRET`. Configure it in project environment settings before deploying. The schedule requires a Vercel plan that supports one-minute cron. **Self-hosting** can run `npm run notifications:work` as a supervised process. The admin Notifications page displays progress for recent broadcasts. A worker interrupted midway resumes the last committed checkpoint.

## Measuring the deployed configuration

Use a disposable, seeded database. Run `npm run build` and `npm start`. In another terminal, run `npm run test:load`. The test warms the lobby, games page and catalog API, then reports request counts, throughput, HTTP errors and successful-response p50/p95/p99 latency. It uses bounded, read-only requests to a loopback origin. It verifies expected response contents so an error page cannot count as a successful lobby response.

```powershell
$env:LOAD_BASE_URL="http://127.0.0.1:3000"
$env:LOAD_CONCURRENCY="8"
$env:LOAD_REQUESTS="90"
npm run test:load
```

The default workload is a smoke benchmark. Increase concurrency gradually and review 429 responses separately from timeouts or server failures. The same-IP API limit is intentionally active during tests. Record the dataset size, cache state, database plan, region and test duration alongside any throughput claim.

`npm run test:sql` executes the production SQL migrations and wallet/broadcast functions in embedded PostgreSQL. It includes a rollback and retry across 2,500 broadcast recipients. `npm run test:integration` checks the Prisma path against a disposable database, including true concurrent wallet writes. These checks measure different things from end-to-end HTTP capacity.
