# LearnNova V10 release readiness

## Production database complete - 20 December 2026

This section supersedes the older release gates. PR #1 remains open at 00bb8f0 against main d6a9f79. CI passed. The release notes are a separate documentation-only change. Do not rerun Base, V10, recovery or staging setup.

The protected ledger ended at V10_VERIFIED on 2026-12-20 at 05:18:56 UTC. Its 17 markers match the backup-bound rehearsal. Base committed the scoped progress grant correction, four V8 phases, V9 and campus policies. Two separate commits verified curriculum and practice. The final gates checked the original user, identity and progress fingerprints, progress privileges and owner policy, RLS on 20 application tables, scoped V10 grants, 15 Storage policies and unchanged policy definitions. Private ln-v8 is limited to 10 MiB for PDF, JPEG and PNG. Private ln-campus is limited to 5 MiB for JPEG, PNG and WebP. No administrator was assigned.

Production Auth returned 200 with email enabled. Anonymous zero-row reads were denied on all seven checked protected tables. The authenticated read and upsert contract passed on restored records. A real production user login, cross-device behavior and Storage transfers have not been exercised. Before promotion, sign in privately with the intended existing confirmed account on the current site, check its account ID and existing progress without saving changes, then sign out. Do not share credentials or screenshots.

### Separate decisions

1. One first-owner assignment is approved for the verified existing account only. The private launcher checks the dashboard UUID against a fresh production sign-in and a confirmed active email. It checks the existing role and initial report denial. The transaction locks role changes, rejects conflicting assignments, inserts one institution-free Super Admin and verifies other role rows remain unchanged. Use its post-commit access and progress checks before release. Do not use the older upsert procedure or repeat an uncertain commit.
2. VITE_V10_CURRICULUM and VITE_V10_PRACTICE were set to true and read back. Neither a workflow nor a deployment started. The production public variables match. Vite will bake the flags into the next approved Pages build. The local flags-on build passed all 74 artifact checks. Keep VITE_STATIC_PAGES=true, CSV off, offline SUK on and Gemini off. Do not upload the older flags-off ZIP.
3. Require explicit approval to merge PR #1 at the reviewed SHA and deploy Pages together. A main push triggers deployment. Recheck branch tips, CI and flags before merge. Smoke-test login, old progress, private access and sync after release. If needed disable flags and rebuild an approved PDF-free revision. Preserve committed data.

### Mathematics scan

Current Pages still served the unverified PDF with HTTP 200 at inspection. The PR removes it and its links. Only the four role manuals remain in the candidate. After deployment confirm the old path returns 404 or 410 and no cached page offers it. If launch is delayed, obtain separate approval for a narrowly scoped removal-only change and deployment from main.

The scan is also in public Git history starting at d6a9f79. Site removal does not remove earlier Git objects, copies, forks or caches. Preserve evidence privately, verify redistribution rights and assess host removal options. Any history rewrite, force push or external takedown request requires its own approval. No cleanup of public history has been performed.

## Earlier records

## Release candidate after hosted V10 verification

Current status supersedes the historical gates below. Staging passed. Production and remote Git changes remain on hold.

- Verified the protected post-campus recovery evidence, matching hashes, 51 tables, 217 rows, two private buckets, zero objects and both migration commit and verification markers. The isolated recovery remains a text data rehearsal.
- Student, teacher, institution admin and owner passed hosted sign-in, dashboard, role scope and logout. Five disallowed report and dashboard routes were denied. The synthetic publication passed teacher submission, separate admin approval, student reading, duplicate submission protection and retirement. Test records remain in staging.
- Two hosted learner sessions converged on practice history. The retry recommendation cleared after correction. Staff could not read learner events. Two isolated Chrome profiles on one machine also passed offline entry, reconnect and correction propagation. Separate physical devices were not exercised.
- Regression passed 65 of 65. npm audit reported zero vulnerabilities. Registry contained 285 entries. Both 74-file builds passed artifact, manual, five-course offline SUK and browser checks at root and /LearnNova/. Scans of tracked files and build output found no matching private configuration values. No external Gemini client was enabled.
- Local ZIPs and SHA256SUMS are in .v8-check/release-758b790c outside Git. Each ZIP entry was compared against its source. pages.zip is the static build. node-static.zip contains only assets for the Node host. Deploying the Node edition also requires the reviewed server code and dependencies. dist currently holds the Pages build.

### Deployment gates

First obtain approval to push learnnova-v10 and open a PR to main only. Verify remote Actions, the Pages source and both public Supabase variables. The repository is public. Earlier history retains the withheld scan. Neither a push nor a PR authorizes a merge. Merging main triggers Pages deployment.

The Pages workflow excludes the pinned staging origin. VITE_V10_CURRICULUM and VITE_V10_PRACTICE default to false. Keep both off until separate production approval, recovery, schema and permissions verification. Full hosted V10 requires confirmed production prerequisites. Pages cannot serve the private CSV backend. Verify an approved same-origin Node host before offering exports. Obtain separate explicit merge and deployment approval for the exact reviewed commit.

## Historical verification notes

Target 19 December 2026, 22:00 Nepal. Local release candidate 7972a06 on learnnova-v10. Production remains on hold. The staging operator reports all four account recoveries complete and the exposed secret retired. No additional rotation is required for this verification.

## Final staging verification on December 19

The local V10 build connected to the existing hosted staging Supabase project. Each role used a separate browser context. The test checked the server role, dashboard, role-specific navigation, onboarding, help manual and logout. Each disallowed portal was tested in the browser and with the authenticated read-only ln_report function. All five report denials returned HTTP 403 and PostgreSQL code 42501.

| Account | Allowed dashboard | Denied portals | Result |
|---|---|---|---|
| Student | Student study and campus | Admin and Super Admin | Passed and signed out |
| Teacher | Teacher dashboard on shared admin route | Super Admin | Passed and signed out |
| Institution Admin | Admin dashboard including Academics | Super Admin | Passed and signed out |
| Owner | Super Admin dashboard including Users & roles | Admin | Passed and signed out |

Teacher and Institution Admin intentionally share a route. The teacher had no Academics or platform role controls. These checks establish the tested permissions. They do not prove every tenant or private Storage policy in the hosted project. Hosted testing did not write coursework, change passwords or apply migrations.

### Local checks

- 60 automated tests passed both in the workspace and after a clean npm ci in an isolated copy without local environment files. The clean install reported an esbuild postinstall policy warning. Both builds succeeded.
- Browser, synthetic four-role and three-profile progress recovery suites passed. Visual tests passed at 390, 768, 1024 and 1440 pixels in both themes. All 28 illustrated manual pages passed comparison. The 285-record registry and academic matrix checks passed.
- Both production build smoke tests passed at / and /LearnNova/. Run node tests/production-smoke.mjs after npm.cmd run build. Checks cover all five offline course searches, four manuals, private route denials and the disabled online tutor endpoint. External provider calls remain disabled.
- The Windows protected-save test passed. Role fields were distinct, Git-ignored and user-only. The leftover ignored temporary sibling was empty. npm audit reported zero known vulnerabilities. The 75-file bundle check passed. The local exact-value and marker scan found no matches in 226 candidate source/build files or the outgoing text patch history checked against the local origin/main reference. Static scans cannot rule out every possible secret.
- The existing pre-V8 archive passed its checksum and partial in-memory restore. A separate synthetic PostgreSQL restore passed with the two proposed V10 scripts, policy checks, membership and progress. Synthetic file-copy comparison tests passed. Neither test establishes current hosted recovery.

### Release gates still open

1. Staging archive and isolated text recovery verified. See the December 19 evidence below for remaining limitations.
2. The two migration files still match the hashes below. Obtain staging approval before applying them. Keep V10 flags disabled until hosted publication, cross-tenant and cross-device tests pass. The browser-profile sync test used a local database and simulated transport.
3. The candidate excludes the unlicensed scan. Earlier snapshots may still distribute it. The academic outline remains provisional. See V10-MISSING.md.
4. GitHub reports a public, unarchived repository with main as default. The remote main Pages workflow matched the local blob and deploys on main pushes or manual dispatch. Local subpath checks passed. The remote Actions runner, deployment variables, Pages configuration and a same-origin Node host for reports have not been verified. The local build used Node 24 and Actions specifies Node 22. Run CI on the approved candidate before release. No push, merge, workflow dispatch or deployment was performed.

## Offline tutor in staging

Restart the existing local staging launcher after a code change. Stop only that launcher with Ctrl+C, run npm.cmd run stage, and reload the page. Open SUK Study Assistant, choose a course and search for a term such as diagonal matrix in Mathematics. The library ranks the bundled lesson titles, topics and teaching material on this device. It shows the closest lesson, worked steps, Nepali notes where available, a practice task and optional hints. No prompt is sent from this search. The app must already be loaded. This does not provide a fully offline installation.

The staging launcher deliberately disables live provider access. Scanned-document tutoring is unavailable. A successful health response only confirms the local web server. It does not verify any external provider. Keep the incident and backup gates below even if all four logins succeed.

## Incident reference for future use only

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

Courses → subject → Supplementary practice offers five families per course. C covers loops, division, arrays, pointer offsets and passing values. Mathematics covers determinants, dot products, derivatives, area and polar radius. IT covers storage, transfer time, addressing, bottlenecks and database keys. Society covers ethics, theoretical lenses, participation, inclusion and causal inference. Communication covers email, reading strategies, agreement, oral briefing and action minutes. Guided mode exposes examples. Study guidance opens offline SUK context. A reflection never earns an automatic grade. Templates can repeat. Use V10-MISSING.md for required evidence.

Materials → group → Curriculum draft studio accepts standard lessons. Leave exact answers empty for a reflection or separate alternatives with a vertical bar. Treat downloaded drafts as confidential because they can include answer keys. Validate, save a revision, refresh and submit for review. Students use Load assigned courses after publication. Repeated correct answers over time are practice evidence. A reviewed mastery model, full syllabus coverage, teacher progress reporting for new checks, complete cross-device testing, human accessibility validation and provider eligibility remain open.


## December 19 release candidate

**Hold hosted changes.** Earlier smoke checks covered the four recovered accounts on the existing schema. They do not establish V10 hosted permissions. Offline SUK remains local guidance. External generation stays disabled.

### Operator recovery gate

Download the staging database CA to Downloads as learnnova-staging.crt. In Windows PowerShell from the repository root run

~~~powershell
powershell.exe -NoProfile -File .\staging\backup.ps1 -Certificate "$env:USERPROFILE\Downloads\learnnova-staging.crt"
~~~

Confirm the direct staging hostname independently against Connect. Use only the masked database password prompt and, if required, the masked current staging secret key prompt. Never paste a URI. Retain the private recovery folder on encrypted storage. Its ACL limits access but does not encrypt it. Preserve the archive, inventory, isolated cluster evidence and object manifest together. Keep all recovery material outside Git. Record only UTC time, counts and pass/fail in shared evidence.

The read-only dump uses TLS hostname verification. The utility decodes the archive and rechecks its SHA-256. An isolated loopback cluster round-trips public, auth and storage COPY rows as text and compares bytes. This demonstrates data extraction and reinsertion only. It does not validate managed extensions, original constraints, grants, policies, sequences or service startup. The separate synthetic restore tests schema and policies on fixtures. Require a compatible isolated schema restore before claiming full recovery. Storage export reads each inventoried object twice and compares SHA-256 with numbered local files and restored copies. Zero objects means no file recovery was exercised. Quiesce uploads and repeat if objects change. A local copy does not prove a hosted re-upload.

Treat Auth rows as highly sensitive. Preserving IDs, password hashes where present and identity records does not recover provider credentials, signing keys, redirect configuration, SMTP, MFA operation or valid sessions. Do not replay sessions. Verify identity links and fresh authentication in an approved isolated recovery environment. See [Supabase backup scope](https://supabase.com/docs/guides/platform/backups).

### Migration decision

The unchanged scripts passed sequential synthetic application on PostgreSQL 19. Before approval compare the hosted schema with V9 campus, check helper signatures and existing grants, confirm no conflicting V10 tables or functions and preserve a fresh recovery point. Both scripts create new objects and use separate transactions. Neither is idempotent. The curriculum migration adds six RLS tables with scoped RPCs and can prevent deletion of referenced groups. Practice adds one RLS table and an invoker summary. Deleting an Auth user later would cascade to their new evidence and practice rows. Neither migration backfills or replaces existing progress. Stop on any failure. A failed second transaction leaves the first committed. Disable both flags and retain new data if rolling back the app.

After recovery evidence and preflight, request explicit approval for staging only, naming database/v10-curriculum.sql followed by database/v10-practice.sql and their recorded hashes. Compare before/after user IDs, memberships, progress and policy scope. Exercise each role and cross-institution denial. Use two separate devices on the same test learner, record a practice attempt and published lesson check, verify distinct sessions converge after reload and offline replay, and confirm no duplicate credit or other-user visibility.

### Commands for later approval only

Run from the verified candidate. Check GitHub Pages uses Actions and both public Supabase repository variables point to the intended approved target. The default branch workflow must contain the release checks before dispatch. Check the candidate SHA in the Actions run. Each remote action requires approval.

~~~powershell
git status -sb
git rev-parse HEAD
git push -u origin learnnova-v10
gh pr create --base main --head learnnova-v10 --title "LearnNova V10" --body "See V10-RELEASE.md for verification and recovery gates."
gh pr checks learnnova-v10 --watch
~~~

The verification workflow runs on pull requests to main. Confirm it passes before merge. A merge to main triggers Pages deployment, so require both merge and deployment approval before running

~~~powershell
gh pr merge learnnova-v10 --merge --match-head-commit (git rev-parse HEAD)
gh run list --workflow deploy.yml --branch main --limit 1
~~~

Pages builds hide CSV export and allow only the four role manual PDFs. The previous scan remains in Git history and the cached origin/main tree. Check the old public URL after authorized replacement. No history rewrite. For full reports use the same-origin Node configuration above. No such hosted target is verified. Do not advertise Pages as the full server edition.

## December 19 staging recovery evidence and approval gate

Archive inventory time 2026-12-19 15:14:57 UTC. PostgreSQL 17.12 archive, 469,303 bytes. The recomputed SHA-256 matched the private inventory, isolated rehearsal and Storage manifests. All 1,165 entries were owned by the current user with no foreign allow rules or reparse points. The root ACL was protected. No rehearsal PID file remained. Matching local hashes establish consistency, not independent authenticity or off-machine durability.

The archive lists 51 public, auth and storage table data entries, including Auth users and identities. The existing isolated text rehearsal reported 216 rows across 51 tables. One bucket contained zero objects. Storage inventory and export agree. No object bytes existed to restore. The schema decoded with 39 public policies, 15 public foreign keys and four extensions. The rehearsal did not restore typed tables, sequence state, constraints, extensions, functions, ownership, grants or RLS behavior from the hosted archive. Cluster-wide roles and Supabase service configuration require separate recovery. No Auth login or session recovery was proven. Keep the private archive and follow the Auth precautions above in the release runbook.

The snapshot contains the required user and group primary keys, group and membership columns, Auth UID and account, role, staff and admin helpers. No conflicting V10 table, function or explicit index names were found. The two reviewed script hashes are unchanged. Evidence supports consideration of these additive staging transactions only. Full disaster recovery and production readiness remain open.

Await explicit staging approval. Recheck target identity, schema drift, role grants and baseline counts before writing. Stop on drift or conflicts. Apply curriculum first with error-stop and bounded lock waits. Check new objects, RLS, grants and existing records before practice. Abort any failing open transaction. If curriculum commits and practice fails, leave curriculum in place with both flags off. After any committed failure, stop testing, disable exposure, retain all data and review a separately approved corrective migration. Flags alone do not revoke database grants. For unexpected access, contain affected RPC or table grants under explicit authorization. Do not drop tables, replay the archive over staging or reset Auth.

## Preflight stop after V10 approval

The earlier compatibility check missed the V9 campus prerequisite. This finding supersedes the earlier readiness assessment. The archive has ln-v8 but lacks ln-campus, campus_private and both photo RPCs. The live staging owner role control passed. Both photo RPCs returned HTTP 404 with PGRST202. The test session signed out. TLS passed but direct SQL requires a private password prompt. Neither approved V10 transaction began.

Next inspect the live group program constraint, institution photo constraint and data compatibility, program/semester foreign key, Storage policies and partial installation state using read-only SQL. Reconcile any differences with database/v9-campus.sql before seeking separate approval. Do not apply it blindly. It drops a group constraint, replaces a photo constraint and adds a private bucket, functions and Storage policies. Refresh recovery evidence after any prerequisite changes and repeat the live gate before V10. Local release smoke passed at root and Pages subpath, 74 artifacts passed checks and role file ACLs passed. Hosted V10 tests remain blocked.

## V9 campus inspection and proposed scope

Run node staging/inspect-campus.mjs locally in Windows Terminal. The target is pinned to staging, with the existing production exclusion, certificate validation and masked input. The 18 checks run in a read-only snapshot followed by rollback. Report only the aggregate count and failed labels. A failed check requires review. No write is authorized by this inspection.

The private archive confirms both named checks inline. Their absence from the archive table of contents as standalone constraints was misleading. The required semester foreign key and the V9 campus lookup exist. A fresh synthetic PostgreSQL fixture accepted the original migration. The inspection distinguished its before and after states. The fixture differs from staging in PostgreSQL version and Storage grants. Live results remain required.

Proposed scope is database/v9-campus.sql only, SHA-256 448A46505FFAB801A6680B2E471A451BF6ECC3069203B92BA914E0CE02C21676. Keep the institution/program/semester foreign key, remove only the BIT restriction, and replace the HTTPS photo check with one accepting existing HTTPS or private campus image paths. Create one private ln-campus bucket for JPEG, PNG and WebP up to 5 MiB, two invoker helpers with authenticated execution and eight Storage object policies. The scope permits future non-BIT groups and future owner-managed photo changes. It does not upload or delete files, edit existing rows or grant production access.

Verify the expected constraint definitions, ownership, RLS and data again under bounded locks before commit. Check role behavior and compare baseline records. Abort on errors or drift. Any partial previous install requires reconciliation instead of rerunning the original. Existing HTTPS paths and null values remain valid. After commit retain the bucket, policies, images and new academic data. Stop new campus writes if a problem occurs. Reinstating the old checks could reject newly valid academic programs or private image paths. Require a separately reviewed forward fix. Do not drop the bucket, remove policies or reset the database. Refresh recovery evidence before V10.

## V9 campus staging approval candidate

The focused live result resolves the earlier ddl_access flag. PostgreSQL owns the two application tables through the postgres role. Storage retains its managed owner. The configured supautils delegation covers storage.objects policy management. The old diagnostic incorrectly required Storage ownership. Delegation is documented at https://github.com/supabase/supautils and Storage guidance at https://supabase.com/docs/guides/storage/schema/design.

1. Await approval for the split operation only. Do not run database/v9-campus.sql on hosted staging. Use staging/v9-campus-policies.sql with SHA-256 8F3C19372C90E9976514B93CC2498A091E5569742E1DEFCA15B86782DBCF160F. Verify the approved bytes, pinned staging target, verified TLS and masked database prompt. Stop on any drift in prerequisite checks, policy delegation or baseline. Keep the prior recovery folder.
2. Run with psql error-stop in one transaction. Keep the semester foreign key. Replace the BIT-only restriction and HTTPS-only photo rule with the reviewed multi-program and campus image support. Install two invoker helpers and eight new policies. No existing privilege, ownership or account changes. Check the existing record digests, ACLs, RLS and policy behavior before proceeding. On SQL failure roll back. On uncertain commit inspect state before retry.
3. Only after verified commit create one private ln-campus bucket through the staging Storage Dashboard or official Storage API. Use createBucket with public false, fileSizeLimit 5242880 and allowedMimeTypes image/jpeg, image/png and image/webp. Never upsert or change an existing bucket. Check the returned configuration and verify ln-v8 remains unchanged. No upload or deletion is part of provisioning. See https://supabase.com/docs/guides/storage/buckets/creating-buckets.
4. If provisioning fails, leave the SQL intact and keep campus writes paused. Review partial state before retry. No automatic deletion or reversal. Test isolation, refresh backup evidence for the new two-bucket state and rerun V10 preflight before the separately approved V10 transactions.

## Approved staging execution status

The split V9 operation and subsequent gated V10 transactions are approved for staging only. Hosted execution remains unconfirmed pending the operator's masked local session. From the project root run node staging/apply-campus.mjs once. The first masked prompt takes the staging database password. After SQL commit and postchecks the second takes the current staging server secret for a single Storage API create request. Do not rerun after any error or unknown commit. Preserve sanitized stage output and inspect state before proceeding.

The runner compares the pinned URL, original backup hash and SQL hash, performs 18 live read-only checks, compares selected record, grant and policy fingerprints, checks eight policy definitions by name, mode, command and role, and evaluates the four test identities in database role contexts. It verifies the new private bucket settings after creation. These checks do not replace actual client upload, hosted UI or cross-device tests. Keep uploads paused operationally. The SQL and API operations cannot roll back together. After V9 success obtain a new protected two-bucket recovery snapshot. The V10 SQL plan has been tested locally only. Do not apply it before live V9 and recovery gates pass.

## Post-campus release gate

The operator reported V9 committed with all 18 preflight checks, eight policies, four role contexts, baseline records and private bucket settings verified. Do not reapply V9. The pre-campus recovery folder stays intact.

Run the approved operation once in a private PowerShell terminal from the project root. Keep staging idle until completion.

~~~powershell
powershell.exe -NoProfile -File .\staging\backup.ps1 -Certificate "$env:USERPROFILE\Downloads\learnnova-staging.crt" -ApplyV10
~~~

The explicit switch selects the hash-pinned staging origin and approved V10 files. Without that switch the original backup-only flow remains available. The masked database password is used in child processes and is never written to disk by the runner. Require two private buckets, an empty object inventory, verified text recovery and a stable baseline. Any new objects require separate recovery before proceeding. This rehearsal retains the managed-schema and Auth limitations described above.

On failure keep the private recovery folder and any status file. Never rerun an uncertain or partially committed migration. Check actual catalog state before proposing corrective work. Expect PREFLIGHT_OK followed by COMMITTED and VERIFIED for curriculum, then practice. Verify the protected recovery directory, hashes and status before hosted checks.

After verification run node tests/hosted-v10.mjs once. The test uses the seeded Alpha group with a single verified test learner. It creates a synthetic publication, retires it after a duplicate submission check, and retains test records and two practice events under an isolated subject. It compares two separate live sessions on the same machine. Two physical devices and real network interruption still require independent evidence. Run the four-dashboard suite with V10 staging flags enabled only after migration verification. Do not enable production flags.

Release remains on hold pending hosted V10 results, hosted backend and deployment configuration verification, and separate release authorization.
