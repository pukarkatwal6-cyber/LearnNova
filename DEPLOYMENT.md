# V8 deployment and operations

## Release candidate

Use Node 24 and the committed lockfile. The release target is one HTTPS origin for the React app and API. Use [staging](STAGING.md) first. Test consent, privacy, retention and distribution rights for bundled past papers before any public launch.

```
npm ci
npm audit
npm test
npm run test:browser
npm run test:portals
npm run build
```

The browser tests need installed Chrome. For Edge use `$env:BROWSER_CHANNEL='msedge'` in a separate PowerShell session. The local portal suite uses intercepted Auth and REST calls backed by in-memory PostgreSQL. Real Auth, JWT refresh, email delivery, direct API policies, Storage and generated answers need hosted acceptance.

## Production database gate

Obtain explicit approval before any production SQL. Verify the target project reference independently. Capture fresh database and file backups, prior revision, migration history, grants, RLS and counts. Freeze client writes and gate direct API access with the project operator. Never deploy the staging bundle or synthetic identities to production.

Confirm Supabase provides auth.users, auth.uid(), auth.jwt(), anon, authenticated, storage.objects with RLS and storage.buckets. Confirm the migration owner can create policies and functions. Check for existing ln_ tables, functions, policies, the ln-v8 bucket and conflicting storage policies. Investigate partial migrations, legacy object paths and custom grants before proceeding. A pre-V8 archive does not prove today's schema.

| Order | File under database | Dependency and effect |
| --- | --- | --- |
| Baseline | schema.sql | Only if student_progress is absent on a clean install. Existing installations must verify its owner-only policy. |
| 1 | v8.sql | Auth and Storage. Creates campus tables, base grants, private bucket and passage retrieval. |
| 2 | v8-admin.sql | Base keys, default constraint names, role and staff functions, policies and resource paths. Creates scoped institutions, audit and usage. Check old institution names are nonblank and within 100 characters. |
| 3 | v8-portals.sql | Admin scope, settings, account guard and audit trigger. Restricts appointments and provides directory, report, enrollment and announcement features. |
| 4 | v8-controls.sql | Existing roster policy, settings, usage, ln_reserve and scoped staff helpers. Restricts previous memberships and adds shared AI limit. |
| Conditional | first-platform-admin.sql | Only after verification and separate approval when no owner exists. Follow [ADMIN.md](ADMIN.md). |

Execute only missing files one at a time in the approved project's owner SQL Editor. Check each commit. Stop on the first failure. Verify all public LearnNova tables have RLS, ln-v8 remains private, ln_reserve_account cannot be invoked by authenticated or anon, and ln_settings.platform_daily_limit exists. Compare Auth and progress counts and recheck account isolation and storage before reopening. Keep AI off during rollout.

## Frontend and backend hosting

1. Use an approved Node host. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the same project both at build time and runtime. These are the only client configuration names. Use the public HTTPS project URL and publishable key. Set `NODE_ENV=production` at runtime. Install build tools with `npm ci --include=dev` and run `npm run build`.
2. Serve the project with `npm start` from the project root. The deployable entry is `backend/web.js`. Include dist, backend modules, src/curriculum.js and runtime dependencies. The default listener is 127.0.0.1 on port 4000. Configure PORT to match the host. Set HOST to 0.0.0.0 only on a managed private network behind HTTPS ingress. Do not publish the repository root, dev server, local API, .env files, staging artifacts, database archives or source maps.
3. Configure TLS, HTTPS redirects, request throttling, a 32 KiB API body limit and an upstream timeout above 60 seconds. Exclude Authorization, request bodies, queries, file contents and credentials from logs. Use no caching for /api. Set Supabase Auth Site URL and approved redirects to the exact deployed HTTPS origin and path. Disable unnecessary providers. Verify `GET /api/health` returns 200, both GET and PUT /api/progress return 404 and an unsigned report returns 401. Run the hosted checklist on the approved target.
4. GitHub Pages can serve static study content only. The current workflow publishes on main changes or manual dispatch. Review this before release. After separate approval, push the reviewed feature branch with `git push -u origin learnnova-v8`, inspect the pull request and checks, and obtain approval before merging. Do not publish a Pages build expecting same-origin Node routes without an appropriate gateway.

## SUK AI activation

Use a dedicated Gemini project only after authorization for provider processing and any costs. Restrict its key to the intended API and set the available provider spending limit, usage quotas and alerts. Check [provider billing](https://ai.google.dev/gemini-api/docs/billing). Request limits do not guarantee a currency ceiling.

Set runtime secrets `GEMINI_API_KEY` and `SUK_MODEL` using the host's secret manager. Use a bare available model ID supporting JSON, PDF and image input. In staging use `STAGING_GEMINI_API_KEY` and `STAGING_SUK_MODEL` in .env.staging.local. For the local development API only, use .env.server. Never prefix private settings with VITE_. Restart the service. No service role key is needed.

In System & AI begin with one request per account per feature and a small platform allowance. Enable Tutor then Scanner separately. Verify short English, Nepali and Hindi answers, formula rendering, document citations and PDF, PNG and JPEG handling. Test a denied account, disabled features and exhausted limits. Only synthetic material may be sent during staging. The API limits each account to six attempts per minute per process. The database counts authorized attempts across instances in UTC. Direct reservations also consume allowance. Output limits are 2048 tokens for Tutor and 8192 for Scanner. Truncated output is rejected. A failed provider attempt can count. File signatures are only a basic check. Add malware inspection before untrusted uploads. Disable both controls immediately on anomalies and rotate affected keys.

## Recovery, external media and maintenance

- `npm run test:backup` checks the specific pre-V8 archive fingerprint, decodes it without executing archive SQL and restores only account IDs and progress in memory. It excludes credentials and session restoration. `npm run test:recovery` uses local PostgreSQL 19 for Windows, initializes a password-protected loopback cluster in a new temporary directory, restores its synthetic dump to a second database, compares checks and shuts down. Synthetic directories remain in the temporary folder. Neither command targets a supplied database URL.
- Keep database backups outside the repository. [Supabase database backups](https://supabase.com/docs/guides/platform/backups) exclude Storage file contents. Independently copy authorized bucket objects and their paths to encrypted storage. Preserve configuration, grants, provider settings and a secret recovery plan separately.
- For external media, unlock an encrypted drive, verify the drive letter, free space and recipient authorization. Replace X below with that drive. The copy refuses an existing destination. Store a separate trusted checksum, verify copied objects and safely eject. Repeat with a fresh pre-release archive, keeping prior copies.

```
$source = 'D:\LearnNova_Backups\LearnNova_Pre_V8.backup'
$destination = 'X:\LearnNova_Pre_V8.backup'
[System.IO.File]::Copy($source, $destination, $false)
if ((Get-FileHash $source).Hash -ne (Get-FileHash $destination).Hash) { throw 'Backup checksum mismatch' }
```

- For full recovery use an isolated compatible Supabase target with outbound integrations disabled and authorized access. Match extension versions, roles, Auth, Storage and Vault requirements. Have the operator review the archive catalog and managed schemas before an approved restore. Test sign-in, account IDs, progress, representative files, grants, policies and audit scope. Reconcile writes since the backup before switching traffic. Never restore the archive over production for a rehearsal.
- On failure, keep traffic gated, disable AI, retain diagnostics and roll back any open failed transaction. A rollback cannot undo earlier commits. Restore the previous compatible build for a client-only regression. For database regressions review a forward correction or recover separately, reconcile writes and request cutover approval. No destructive down script is provided.
- Every release, repeat the tests and dependency audit. Weekly, review privileges, access revocations, error rates, AI usage and backup freshness. Rehearse recovery after schema changes and periodically verify file recovery and key rotation.
