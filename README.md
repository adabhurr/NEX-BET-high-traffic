# NEX BET

A Next.js App Router application for a virtual-credit gaming arena. The starter catalog contains **zero games**. The seed adds five sports, game categories, homepage content, one welcome-credit promotion and FAQs. Seeded content can be edited from the admin workspace. There are no generated fixtures or scores.

## Windows quick start

1. Install Node.js 22.12 or newer with npm. Use a supported PostgreSQL installation, a Neon project or a Supabase database.
2. Extract the entire project into a folder. Double-click `INSTALL.bat`. It generates a random `AUTH_SECRET` in a new `.env` file and installs dependencies. Existing configuration is preserved.
3. Open `.env` in VS Code. Set `DATABASE_URL` and `DIRECT_URL` to your database connections. For a local database both can be the same URL. For hosted PostgreSQL use the provider's application/pool URL and its direct or migration-compatible connection. Copy the SSL settings from the provider.
4. Double-click `START.bat`. It applies migrations, seeds editable content and starts Next.js. Open [localhost:3000](http://localhost:3000).
5. Choose **Register**, enter your details and submit. In development, `MAIL_TRANSPORT=local` writes the verification message to a JSON file in `.local-mail/` inside the project. Open the URL from that file and click **Verify email**. Log in to reach your dashboard and 1,000-credit wallet. Reset links use the same local mailbox. Treat those files as private, single-use messages. The local transport is disabled in production.
6. To give an existing verified account admin access, open PowerShell in the folder, run the command below and visit `/admin`.

```powershell
npm run admin:grant -- your-verified-email@example.com
```

The setup command requires database operator access. It records a bootstrap audit entry. There is no default administrator or shared password.

## Command-line development

```powershell
node scripts/init-env.mjs
npm install
# Set both database connections in .env before continuing.
npm run db:validate
npm run db:deploy
npm run db:seed
npm run dev
```

The first successful installation resolves stable dependency ranges and generates `package-lock.json`. Commit the generated lockfile with the project and use `npm ci` for repeatable installs. Prisma 6, Next.js 15, React 19 and NextAuth 4 are used together.

### Local PostgreSQL

With PostgreSQL installed, connect using the database operator account, for example `psql -U postgres`. Create a dedicated local role and database.

```sql
CREATE ROLE nex_app LOGIN;
\password nex_app
CREATE DATABASE nex_bet OWNER nex_app;
```

Use `postgresql://nex_app:YOUR_URL_ENCODED_PASSWORD@localhost:5432/nex_bet` for both connections. The migration creates the tables, foreign keys, unique indexes, balance constraints and append-only history triggers. Run the optional test suite against a separate disposable database. For a production environment, use a migration role with DDL privileges and an application role restricted to the needed data operations. Use the provider's dashboard to configure backups and restore points.

## Service configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Application PostgreSQL connection. Use a serverless-compatible pool for Vercel. |
| `DIRECT_URL` | Migration connection to the same database. |
| `AUTH_SECRET` | High-entropy NextAuth signing and encryption secret. |
| `NEXTAUTH_URL` | Exact public origin, e.g. `http://localhost:3000` locally or the production HTTPS domain. |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google OAuth web-client credentials. Both enable the Google button. |
| `MAIL_TRANSPORT` | `local` for private development messages or `resend` for delivered email. |
| `RESEND_API_KEY`, `MAIL_FROM` | Resend API key and a sender on a verified domain. Required for production verification and recovery. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Signed uploads. Support images use authenticated delivery. |
| `GAME_ORIGINS` | Exact HTTPS origins of reviewed game providers, separated by commas, without paths, wildcards or trailing slashes. |
| `TRUSTED_IP_HEADER` | Optional self-hosted proxy header, valid only if the trusted proxy overwrites it. Without one, anonymous clients share a rate-limit bucket. |

Keep service secrets in server environment variables. On Vercel set variables for each deployment environment separately. Use distinct staging and production databases and OAuth origins. The admin Security page shows configured service presence, not connectivity.

### Google OAuth

Create an OAuth web application in Google Cloud, configure the consent screen, and add authorized test users while the app is in testing. Set the JavaScript origin and the exact redirect URI for each environment.

| Environment | Redirect URI |
| --- | --- |
| Windows development | `http://localhost:3000/api/auth/callback/google` |
| Production | `https://YOUR-DOMAIN/api/auth/callback/google` |

Set the two Google variables and restart. **Continue with Google** opens Google's account selector. Google handles the password and consent. A verified new Google identity receives a user, wallet and welcome grant. A player accepts the platform terms on the dashboard before launching a game. Existing provider accounts are not linked by an unverified email match. Google sign-in for an email already registered using a different method directs the user back to that original method.

### Image uploads

Configure Cloudinary before uploading. File inputs accept single-frame JPG, PNG or WebP up to 3 MB and 16 megapixels. The server decodes, resizes and re-encodes images as WebP, strips metadata and signs the request. The app stores the Cloudinary media reference. Private ticket attachments require ownership, ticket access or an administrator session before the server issues a short-lived signed download. Confirm authenticated asset delivery is supported in your Cloudinary account.

### Publishing the first game

1. Review the integration and its license, instructions and non-cash behavior. Add the provider's exact HTTPS origin to `GAME_ORIGINS` and restart or redeploy. The provider must permit embedding and support an opaque-origin iframe with scripts and pointer lock. The platform does not require provider scripts to run in its own page.
2. Open **Admin → Game Management → Add New Game**. Choose the category, enter the provider, details, slug, approved URL and instructions, then upload a thumbnail or banner.
3. Save as **Draft**, then use **Preview** to review the listing. Edit it, select **Published** and confirm review. The public library and new-game notifications update on save.
4. Use **Disable**, **Maintenance** or **Archive** to stop new launches. Reordering works in the unfiltered list by dragging or with keyboard-accessible move buttons, then **Save display order**. For a larger catalog, use each listing's numeric display order.
5. Duplicate creates a draft. Deletion asks for confirmation. Activity history retains the game name after a listing is removed. Runtime safeguards check publication, maintenance and the allowlist again before every new launch.

## Player and admin features

| Area | Implementation |
| --- | --- |
| Authentication | Email registration and verification, bcrypt password hashes, expiring single-use password reset tokens, Google OAuth, logout, expiring JWT sessions backed by revocable database records, live suspension checks. |
| Player dashboard | Backend-derived balances, game session counts, rewards, achievements, activity charts and announcements. |
| Wallet | A transaction locks the wallet row, checks the idempotency reference and available funds, writes the balance, immutable entry, notification and applicable audit record. Only authorized staff can make adjustments. |
| Notifications | Personal inbox, unread count, read/unread changes, broadcasts to all or selected players, game release preferences. |
| Support | Ticket creation, owner-scoped threads, private image attachments, staff replies and status changes. |
| Admin | User search, role and suspension controls, game categories and publishing, sports and fixtures, scheduled banners, promotions, editorial content, site branding, contact channels and audit logs. |
| Analytics | Date-filtered sign-ups, active users, game inventory, positive credit issuance, pending tickets and registration trends. Active users have signed in during the selected period. |
| Privacy | Optional leaderboard, notification preferences, password changes, session revocation and account-deletion requests for staff review. |
| Mobile | Responsive navigation, mobile bottom bar, self-hosted fonts, optimized original art, manifest and service worker that caches public art only. |

Credit amounts are integer entertainment units. Players cannot purchase, transfer, sell, withdraw or redeem credits. The platform includes no payment gateway or real-money wagering.

## Project map

```text
app/             Public routes, member routes, admin workspace, server actions and JSON APIs
components/      shadcn-style primitives, account forms, shell, charts, catalog and CMS
lib/             Authentication, permissions, validation, public policies and Prisma client
services/        Wallet, email, notifications, analytics, uploads and database operations
prisma/          PostgreSQL schema, initial SQL migration and idempotent content seed
public/          Original optimized artwork, app icons and asset-only service worker
scripts/         Environment initialization, admin bootstrap and CI fixture setup
tests/           Node unit tests, isolated PostgreSQL integration tests and Playwright workflows
```

Read APIs include `/api/games`, `/api/users/me`, `/api/wallet`, `/api/notifications`, `/api/support` and `/api/admin`. Member responses require an active session. Writes use validated server actions, NextAuth's CSRF-protected authentication endpoints or the same-origin upload route. Wallet, ticket and administrative operations are checked on the server. Private pages and API responses are not cached by the service worker.

## Verification

```powershell
npm run lint
npm run typecheck
npm run db:validate
npm test
npm run test:sql
npm run build
```

For integration tests, set `TEST_DATABASE_URL` to a disposable PostgreSQL database on which the testing role can create and drop schemas. The suite creates a uniquely named schema, migrates it, tests concurrent spending, idempotent retries, history immutability and game visibility, and drops only that generated schema.

```powershell
npm run test:integration
npx playwright install chromium
npm run test:e2e
```

Playwright expects the seeded app running at `E2E_BASE_URL` (default `http://localhost:3000`). Guest access and mobile/desktop checks run by default. For write workflows, start a separate development instance connected to a disposable database. Set `E2E_WRITE_TESTS=yes`, `E2E_DATABASE_URL` equal to that app's database, and `MAIL_TRANSPORT=local`. Tests read the actual private development mailbox links and leave test accounts and ledger history in that disposable database.

For game administration tests also set `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD` and `E2E_GAME_URL` to a reviewed test integration on an approved origin. Cloudinary variables enable the live image-upload step. The Google test checks the redirect to the real account selector with configured credentials. Complete consent in a browser and check the resulting dashboard, welcome balance and logout to verify a real Google account end to end. Do the same with a real delivered email and a private support attachment before launch.

The GitHub Actions workflow provisions PostgreSQL, migrates and seeds it, checks lint/types/schema, runs unit and concurrency tests, builds Next.js and exercises browser flows on a disposable development instance. It is ready to run after pushing the source to your repository.

## Vercel deployment

1. Create a Neon or Supabase PostgreSQL database. Configure the pooled runtime URL and migration connection to that same database.
2. Install dependencies on a network-enabled machine, review the generated lockfile and run the verification commands. Push the source and lockfile to your repository.
3. Import the repository into Vercel using the Next.js preset, project root containing `package.json` and Node.js 22.x or newer. The build command is `npm run build`.
4. Add production database connections, `AUTH_SECRET`, the canonical HTTPS `NEXTAUTH_URL`, Google credentials, Resend, Cloudinary and approved origins in Vercel's environment settings. Add the production callback in Google Cloud.
5. With the target database connections set in a trusted release environment, run `npm run db:deploy` and `npm run db:seed` once for the release. The build does not run migrations against an arbitrary preview database.
6. Deploy. Register and verify the owner's account, grant the administrator role with the local operator command pointed at the production database, and verify the documented sign-in, upload, ticket and game-publishing workflows.

References: [NextAuth Google provider](https://next-auth.js.org/providers/google), [Prisma transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions), [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs), [Cloudinary authenticated assets](https://cloudinary.com/documentation/control_access_to_media).

## Traffic and scaling

The public pages use tagged data caches. Wallet adjustments run in one database call. Broadcasts are queued and delivered in batches. For Vercel, set a random CRON_SECRET and enable the scheduled delivery worker. Configuration, pooling, optional Redis and load testing are documented in [the traffic runbook](docs/traffic.md).
