# Verification results

| Check | Result in this workspace |
| --- | --- |
| Node unit suite | 21 passed. Includes catalog cache-key bounds, connection budgets, URL policies, credit amounts, pagination and publication rules. |
| PostgreSQL SQL suite | 4 passed using PGlite. Both production migrations ran, including the trigram search index and queue functions. |
| Wallet database routine | Verified welcome grant, authorized debit, duplicate retry, conflicting reference, insufficient funds, unauthorized adjustment, notifications, audit record and append-only ledger protection. |
| Bulk notifications | Rolled back a delivery attempt, resumed processing and verified 2,500 distinct eligible recipients across seven committed batches. Re-running the worker produced no extra notices. |
| Initial games library | The migrated database had zero game listings. The content seed contains no game inserts. |
| Source syntax and imports | TypeScript parser and local-module resolution check completed. This check is separate from dependency-aware type checking. |
| ESLint, Prisma CLI validation, full TypeScript check and production build | Blocked before compilation. The npm registry could not be resolved and the complete pinned-major dependency set was unavailable locally. |
| Multi-connection Prisma integration tests | Included. The required Prisma/tsx dependencies and a configured PostgreSQL instance were unavailable. |
| Registration, email verification, login, recovery and logout | Browser scenarios included. Execution pending on a seeded development instance. Local mail delivery allows these tests without a production mail provider. |
| Google OAuth | Provider and callback configured in source. Real selector, consent and account creation remain unverified without credentials and a running instance. |
| Unauthorized admin access, no-code creation, publish/disable and public listing | Browser scenarios included. Execution pending on the configured instance. |
| Image uploads | Parser, server upload route and an opt-in Cloudinary browser test are included. No live Cloudinary credentials were configured. |
| Support, inbox and mobile widths | Browser tests included for ticket creation, notifications and widths of 360, 390, 768 and 1366 pixels. The actual Next.js browser suite has not run here. |
| End-to-end HTTP load | Load runner executed. Warm-up could not connect to a running app, so no requests-per-second or concurrent-user rating is available. |
| Deployment | Source and Vercel configuration are included. No live deployment was made. |

The 2,500-recipient result measures durable batch delivery in embedded PostgreSQL. It does not measure simultaneous players or production web capacity. The commands in README.md and docs/traffic.md reproduce the checks on the target installation.
