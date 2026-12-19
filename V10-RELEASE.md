# LearnNova V10 preview readiness

Target 19 December 2026, 22:00 Nepal. Base 4cbb4a3 on learnnova-v10. Hold production. Verify redistribution rights for the already tracked public/resources/bit-math-i-past-papers.pdf before any public build is released. Use git log -1 --oneline for the current local candidate. No hosted evidence has been collected in this continuation.

## Offline tutor in staging

Restart the existing local staging launcher after a code change. Stop only that launcher with Ctrl+C, run npm.cmd run stage, and reload the page. Open SUK Study Assistant, choose a course and search for a term such as diagonal matrix in Mathematics. The library ranks the bundled lesson titles, topics and teaching material on this device. It shows the closest lesson, worked steps, Nepali notes where available, a practice task and optional hints. No prompt is sent from this search. The app must already be loaded. This does not provide a fully offline installation.

The staging launcher deliberately disables live provider access. Scanned-document tutoring is unavailable. A successful health response only confirms the local web server. It does not verify any external provider. Keep the incident and backup gates below even if all four logins succeed.

## Staging incident checklist

1. Use a trusted device and private browser. Compare the project in the dashboard with STAGING_PROJECT_REF privately. Inspect Authentication users and Auth logs before changes. If an identity or recent activity is unexpected, involve the project owner immediately. Never use a production session. The synthetic addresses in staging/bundle.mjs use example.com and cannot receive normal reset mail.
2. Run npm.cmd run stage in the project folder. Visit http://127.0.0.1:4178/ in a fresh private profile. Use Account & backup. Confirm the signed-in email for each identity in order, owner, admin, teacher and student. If the previous password is unavailable, have the authorized project administrator use [Supabase's server-side recovery method](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid) against the verified staging user UUID. Never place an administrative key in the browser.
3. Generate a distinct long random password for each role in a password manager. Enter New password and Confirm password, then select Update password. Wait for Password updated, then select Revoke all staging sessions and Continue. The ordinary Sign out button affects only this browser. If already signed out, sign back in with the new password and perform global logout. Check Auth logs, record the UTC time, and monitor through the access token lifetime. [Supabase global logout](https://supabase.com/docs/guides/auth/signout) revokes refresh sessions. Already issued access tokens can remain valid until expiry.
4. Update the existing .env.staging.roles.local in place in a trusted local editor with syncing and history disabled. The matching keys are STAGING_OWNER_PASSWORD, STAGING_ADMIN_PASSWORD, STAGING_TEACHER_PASSWORD and STAGING_STUDENT_PASSWORD. Use long random alphanumeric values to avoid dotenv quoting mistakes. No secrets in shell commands, chat, screenshots or Git. Verify git check-ignore .env.staging.roles.local and user-only Windows security permissions after saving. Close each private profile before continuing.
5. After rotation and session verification, run npm.cmd run test:hosted in a private terminal using its own isolated staging build. It signs in with the four existing accounts. Review Auth logs and record only role, pass/fail, build and UTC time. Revoke residual test sessions after the checks. Production and hosted migrations remain out of scope.

## Current staging recovery evidence

Check the existing staging project's Backups screen for a successful timestamp, retention and acceptable loss window. Record recovery time and loss objectives before declaring readiness. Never restore over an existing project.

An authorized operator can use the following command from the repository root on a trusted Windows workstation with PostgreSQL 19 and encrypted local storage. Obtain the database CA certificate and direct hostname from the confirmed staging project. The helper requires direct network access to that host. Keep TLS verification on. Do not substitute the pooler, production host or another project's certificate. See [Supabase connection guidance](https://supabase.com/docs/guides/database/connecting-to-postgres).

```powershell
powershell.exe -NoProfile -File .\staging\backup.ps1 -Certificate "C:\private\staging-ca.crt"
```

Confirm the direct hostname when prompted. Enter only the staging database password at the masked PostgreSQL prompt. This differs from the four application passwords. No password is passed as an argument. Use a private interactive terminal without logging. A failed attempt can leave an incomplete private archive. Never use it as recovery evidence.

The helper creates a fresh user-only directory below LOCALAPPDATA, runs pg_dump in read-only mode and checks full archive decoding and selected tables. staging.backup.inventory.json records SHA-256, the UTC inspection time and bucket/object metadata with PostgreSQL text escaping. The inventory contains private paths. Keep both files encrypted, outside Git, and copy to approved secure backup storage. Record a separate start and completion time. A custom database dump can include sensitive authentication records and is not a full platform configuration backup. A separate copy of actual Storage bytes is required. See [Supabase backups](https://supabase.com/docs/guides/platform/backups).

For each bucket compare object counts, names, sizes and versions against an independently protected file copy. Verify byte checksums at source and recovery destination. Do not interpret ETags as guaranteed file hashes. With explicit approval only, restore into a separate isolated compatible target with outbound integrations disabled. Reconcile user IDs, membership, progress, evidence counts, policies, grants, audit and file access. Record elapsed time, discrepancies and sign-off. Synthetic recovery and the old pre-V8 archive do not satisfy this gate.

## Evidence and approval record

Run powershell.exe -NoProfile -File .\staging\check-local.ps1 after editing the role file. This confirms local structure only. Record successful global logout and log review for each account separately. Wait through the access-token expiry window before declaring containment.

Use the approved Storage export process to copy each private bucket and its original object names to an encrypted directory outside this repository. Do not make a bucket public. Include one subdirectory per bucket. Obtain separate permission for a clean restore target. After isolated recovery, export the restored objects into another fresh directory. Compare them locally with the following command, substituting private local paths.

~~~powershell
node staging/verify-files.mjs "C:\private\staging.backup" "C:\private\source" "C:\private\recovered"
~~~

It checks the archive digest and compares SHA-256 for every object listed in the adjacent inventory. It cannot prove source authenticity, detect extra objects, or verify hosted access controls. Review bucket counts, object versions, policies and additional objects separately. Unsupported paths or mismatches require private review. If there are zero objects, verify empty buckets and policies independently.

Record the approved staging project alias, PostgreSQL version, UTC backup and restore times, archive digest, verified object counts, elapsed recovery time, access checks and reviewer. Never include keys or user data. Check Get-FileHash database/v10-*.sql against the reviewed working files. Line-ending conversions change these digests.

- v10-curriculum.sql SHA-256 930A218112D7F2E824CDE5B9F7C344FD08CF5C5258F7185BFC206E8B59953A19
- v10-practice.sql SHA-256 671086C140D276D7B7BC171A1A5344FD75DBC07808A30D88D2B95DAD04A2A50D

Only after the evidence is verified, approval may be scoped as follows. “I approve applying the two reviewed V10 SQL files with the recorded hashes to the confirmed staging project only, curriculum first and practice second. Stop on any error. No production, deployment or Git operations.” A restore rehearsal needs its own explicit target approval. This text grants no permission by itself.

The optional verify-v10 workflow runs manually with read-only repository access. It never publishes. Run node tests/release-check.mjs after building. Review the existing main-triggered Pages deployment workflow separately before any merge.

## Migration and deployment sequence

- Confirm incident closure, backups, isolated recovery evidence, current schema, PostgreSQL 15+ and V9 campus prerequisites. Inventory existing tables first. Scripts are single-application transactions. Obtain explicit staging approval. Do not run the fresh-project installer on existing staging.
- database/v10-curriculum.sql adds immutable subject revisions, review events, a hierarchy projection, lesson content, exact and reflection checks, and private learner evidence. Staff use scoped transitions and students use assigned-content and submission functions. Active publication is per group and normalized subject name. Answer keys remain staff-only. A new group reference can block deletion of groups with revisions. Exact comparisons trim spaces and preserve case. Evidence is revision-specific. No automatic credit.
- database/v10-practice.sql adds a separate personal attempt ledger, account RLS and derived summaries. Personal practice is self-reported. Both new learner tables cascade on deletion of their Auth user. Neither script updates existing account, progress or Storage records. Apply separately, inspect each result and stop on errors.
- Only after successful staging migrations, set LN_STAGE_CURRICULUM and LN_STAGE_PRACTICE to true in the staging launcher process and restart it. Defaults are off. Production Vite equivalents are VITE_V10_CURRICULUM and VITE_V10_PRACTICE. Never put backend secrets into VITE variables.
- Rehearse one synthetic future subject. A teacher saves and submits, a different authorized administrator checks academic provenance and rights, records evidence, approves and publishes. Confirm cross-tenant denial, suspension, withdrawal, rollback and stale revision refusal. Check progress from two isolated browser profiles, offline retry, duplicate replay and sign-out. Never use actual student answers in diagnostics.
- GitHub origin is pukarkatwal6-cyber/LearnNova. The checked-in Pages workflow deploys dist on main pushes or manual dispatch. It only supplies public Supabase variables. Pages cannot run backend/web.js. For the complete app use an approved existing same-origin Node host serving dist and /api through npm start after npm ci, npm test and npm run build. Supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY at build time and at Node runtime. Keep the server on loopback behind the existing trusted HTTPS proxy where available. Verify /api/health and private report permissions. No compatible hosted Node target has been confirmed. Keep provider access disabled pending eligibility and security review. Do not push, dispatch, merge or deploy without approval.
- Rollback by disabling V10 flags, rebuilding the previous approved revision and retaining additive tables and events. If an edition is incorrect, a scoped administrator can republish the previous reviewed snapshot. Never drop tables or reset user data.

## Preview use and limitations

Courses → subject → Supplementary practice offers five families per course. C covers loops, division, arrays pointer offsets and passing values. Mathematics covers determinants, dot products, derivatives area and polar radius. IT covers storage, transfer time, addressing bottlenecks and database keys. Society covers ethics, theoretical lenses, participation inclusion and causal inference. Communication covers email, reading strategies, agreement oral briefing and action minutes. Guided mode exposes examples. Study guidance opens offline SUK context. A reflection never earns an automatic grade. Templates can repeat. Use V10-MISSING.md for required evidence.

Materials → group → Curriculum draft studio accepts standard lessons. Leave exact answers empty for a reflection or separate alternatives with a vertical bar. Treat downloaded drafts as confidential because they can include answer keys. Validate, save a revision, refresh and submit for review. Students use Load assigned courses after publication. Repeated correct answers over time are practice evidence. A reviewed mastery model, full syllabus coverage, teacher progress reporting for new checks, complete cross-device testing, human accessibility validation and provider eligibility remain open.

