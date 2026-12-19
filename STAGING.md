# LearnNova V8 staging

## Create the isolated project

1. With a Supabase organization owner, open [New project](https://supabase.com/dashboard/new). Create **learnnova-v8-staging** on a no-charge allocation. Stop before accepting any charge. Use a unique database password in your password manager. Do not clone production, import the real backup, reuse production keys or invite real users.
2. Confirm the project name and project reference in the dashboard. Keep the Data API enabled for the public schema, Storage enabled with RLS and email/password login enabled. In Authentication disable new public signups and anonymous logins. Set Site URL to `http://127.0.0.1:4178/`. Keep outbound mail, OAuth and production integrations disconnected.
3. In **Authentication > Users > Add user > Create new user**, create exactly the four identities below. Use a different random password for each, save in the password manager, and select Auto Confirm User. Do not send invitations. None of these addresses should receive mail.

| Email | Expected view |
| --- | --- |
| lnv8-owner@example.com | Super Admin sees Alpha, Gamma and Beta |
| lnv8-admin@example.com | Demo North admin sees Alpha and Gamma |
| lnv8-teacher@example.com | Assigned teacher sees Alpha |
| lnv8-student@example.com | All group names, Alpha verified, Beta pending, Gamma open for application |

## Initialize once

From the repository root in PowerShell with Node 24 and installed dependencies, run the following. A fresh checkout also needs `npm ci` first.

```
npm run stage:prepare
```

Recheck that SQL Editor is in the **new staging project**, using the project owner without impersonation. Run the entire generated [.v8-check/staging-setup.sql](.v8-check/staging-setup.sql) in a single submission. It guards against existing public tables, Storage data and unexpected accounts. It wraps the baseline, four V8 migrations, guarded synthetic owner bootstrap and seed in one transaction. A failure should leave the four independently created Auth identities intact. Stop on errors and inspect the cause. Never remove the guard or run individual seed files. Do not replay after success.

Run [staging/verify.sql](staging/verify.sql) in that same project before changing any fixtures. Expect `PASS - four staging policy scopes`. It uses transaction-local claims and rolls back. This checks database permissions separately from network login. The remaining files under staging include synthetic Auth and Storage definitions for local testing only.

The current bundle also includes V9 campus photos and a pre-commit access check for all 14 tables. Use **Run query** as written. The editor may miss RLS enabled by SQL loops. Extra automatic RLS statements are redundant. If a guard fails, stop and inspect the staging configuration. Keep all protections enabled.

## Connect and launch

The ignored `.env.staging.local` is separate from `.env.local`. A blank template is prepared locally. On another machine create it once with the following command.

```
if (-not (Test-Path .env.staging.local)) { Copy-Item staging/env.example .env.staging.local }
```

Fill `STAGING_PROJECT_REF` with only the project ID from the staging URL. Set `STAGING_PUBLISHABLE_KEY` to that project's publishable key from the [Connect panel](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs). Leave both optional AI fields blank initially. Never enter a database password or privileged Supabase key here. Keep all credentials out of chat.

```
npm run stage
```

The launcher checks the existing .env.local URL and key for exclusion, rejects missing configuration and builds into a new ignored directory. It uses an isolated browser build, a local Node API and no development backup routes. On a fresh checkout without an existing .env.local for comparison, use the original configured workspace. Stop with Ctrl+C. Restart after edits.

## Hosted acceptance record

Use separate private browser profiles at `http://127.0.0.1:4178/`. Use Account & backup to sign in, test an incorrect password, sign out, reload and sign back in. Check the route after each role change. Record the build revision, time, role and pass/fail without identifiers or tokens.

1. Owner at `/#/super-admin` checks three groups, directory search, enrollment setting, audit events, daily controls and CSV. Both AI switches start off. Record current settings before changes.
2. Admin at `/#/admin` checks two groups, Academics and Alpha assignments. Confirm Beta is absent and the owner route is denied. Teacher uses the same admin route with one group and no role or academic setup controls.
3. Student opens BIT campus. Verify Alpha announcements, read status, Demo calculus and no South only content. Both management routes must deny access. Request Gamma verification with a synthetic registration. Admin verifies it, then tests suspension. Disable enrollment and verify a fresh request is refused.
4. Teacher uploads a harmless synthetic PDF or image to Alpha. Check download as the verified student. Suspend that membership and check a new download, transcript read and question request are refused. Refresh after role changes. Restore the test membership if needed.
5. Follow [deployment and AI controls](DEPLOYMENT.md) only when authorized. Run the same checks in a second browser. Save results separately from automated tests. Never use production accounts for this checklist.

## V9 staging sign-in and guides

Use npm run stage to build and serve the local staging application. The hosted check uses the existing four staging accounts above. Keep passwords out of .env.local, .env.staging.local, chat and command history. The dedicated file .env.staging.roles.local is ignored by Git. Restrict it to your Windows account and fill STAGING_STUDENT_PASSWORD, STAGING_TEACHER_PASSWORD, STAGING_ADMIN_PASSWORD and STAGING_OWNER_PASSWORD using an editor. Leave unavailable entries empty.

Run npm.cmd run test:hosted. This builds the current V10 branch on its own temporary loopback port, checks health and closes its server after verification. This uses separate temporary browser contexts, checks the verified server role and authorized UI, then tests a forbidden portal. No account creation, data edits, AI calls or screenshot collection are part of that check. Missing fields yield a nonzero result. Delete the local credentials file when you no longer need it.

The synthetic browser suites remain separate. Run npm run test:visual and npm run test:portals before npm run manuals. The manuals are public static files with synthetic data. Do not substitute screenshots of real accounts. Rebuild staging after regenerating manuals. Run node tests/gallery.mjs to refresh the local screenshot index.

## Final staging checks

Run `node tests/manuals.mjs --compare` after `npm run test:visual` to compare the embedded guide images with fresh local captures. Use synthetic data for published guides.

### Rotate compromised staging passwords immediately

1. Verify the Supabase dashboard project reference against the local staging URL and confirm each test account and role. Stop if the project or identity is uncertain. Review Auth logs for unexpected activity.
2. Use a trusted administrator session and the staging Auth password reset flow for each test identity, starting with the owner. Generate independent random passwords in a password manager. Revoke all sessions for each affected identity. [Supabase sign-out guidance](https://supabase.com/docs/guides/auth/signout) explains why issued access tokens can remain valid until expiry. Monitor through that window.
3. Verify `git check-ignore .env.staging.roles.local` and the file's user-only ACL before editing locally. Update STAGING_OWNER_PASSWORD, STAGING_ADMIN_PASSWORD, STAGING_TEACHER_PASSWORD and STAGING_STUDENT_PASSWORD for the matching identities. Keep secrets out of commands, logs, screenshots and commits.
4. Run `npm run test:hosted` with staging running. Confirm all four positive and negative access checks and review Auth logs again. Record only the rotation time, role and result.

### Recovery history and future incident reference

The operator has completed all four recoveries. The December 19 hosted suite passed. Do not repeat recovery as a routine verification step. Use npm.cmd run test:hosted for read-only access checks and test-session sign-out. See V10-RELEASE.md for results.

### Resume after Owner recovery

Keep the verified Owner password unchanged. Before any further privileged staging action, confirm in the staging dashboard that the compromised secret has been retired. A replacement alone is insufficient. Consult [Supabase key rotation guidance](https://supabase.com/docs/guides/security/rotate-leaked-api-keys) if it is still listed or its type is uncertain.

After incident clearance, use the single-role option of staging/recover-accounts.mjs for one account at a time. The allowed role arguments are student, teacher and admin. Each selected run validates the identity before any change and stops after that role. The Owner role is excluded. Complete the separate four-role hosted suite only after all three remaining accounts have been secured.

### Recover four exposed staging passwords

Use a trusted private Windows terminal. Close the role file in every editor first to prevent stale saves. Restrict any leaked screenshots, review staging Auth logs and confirm the project, user IDs and expected test identities. Use the existing administrator session with MFA where available. Never post values, private logs or screenshots.

Use a Windows Terminal PowerShell tab in the repository root, without redirection, a transcript or a debugger. A local rehearsal is available with node tests/recovery-terminal.mjs. Use only the displayed synthetic values in that rehearsal. It cannot contact Supabase, edit the real role file or run hosted tests.

For authorized recovery, run node staging/recover-accounts.mjs. The reference, mode and final confirmation are visible. The UUID, server key and passwords show asterisks. Paste one field at a time using Ctrl+Shift+V or right-click in Windows Terminal. Press Enter once. If the terminal reports a literal Ctrl+V, re-enter only the current field. Ctrl+C cancels entry. Do not paste a key into a visible prompt.

The project prompt accepts the exact lowercase 20-character reference or its HTTPS Supabase base URL. Surrounding spaces are ignored for references, modes and UUIDs. Passwords are never trimmed. Do not use a dashboard link, connection string, quotes or an assignment. The helper compares the extracted reference to the configured target before any account request. Compare the staging reference with the dashboard before entering it. The helper excludes the configured production project. It uses only the four fixed test identities. It does not create or delete accounts, change claims, grant permissions or execute migrations.

1. For each role, beginning with owner, choose rotate. Paste the matching UUID first. Use only the existing staging server secret in the masked local prompt. Do not enter it in a browser, chat, dotenv file, command argument or frontend build. If an authorized staging secret is unavailable, stop and use your organization’s approved administrator recovery process.
2. Copy that existing user’s UUID from Authentication → Users. Generate a new random password in a password manager for that role. Use 32 random characters from uppercase, lowercase, digits and supported punctuation such as ! or +. Enter it twice. Check the role before typing the per-account confirmation. The update changes only the password. See [Supabase admin update](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid).
3. The helper checks a fresh login and the server-reported role, requests global logout, then replaces just the matching field in the restricted local file. The server update and local write are separate. If interrupted, inspect the audit events before doing anything else. Keep the new value in your manager. If the remote update succeeded but the local file did not change, use verify with that new value. Verify never changes a hosted password but performs sign-in and global logout. Use skip only for previously completed accounts.
4. A full run invokes the hosted verification script. After a partial run, finish all four accounts before running npm.cmd run test:hosted. Verify the resulting authorization checks and sign-out status. The hosted test itself revokes only the temporary sessions it creates.
5. Check the staging Auth audit logs for password updates and logout events for each user. Investigate unfamiliar activity and monitor through the configured access-token expiry window. A successful global logout invalidates refresh sessions, but existing access tokens may be usable until expiry. Record only role, UTC time and pass/fail in a private incident log.

### Owner recovery after a protected local save failure

In this workflow the protected local save stage follows a successful sign-in, expected UUID and super_admin role, and accepted global logout. A failed save does not reverse a hosted change. Check the staging Auth log for user_updated_password and logout at the time of the attempt. Keep the newly accepted password in your manager. Do not repeat rotate.

1. Close the role file without saving stale editor contents. Stop any other recovery utility. Run node staging/recover-accounts.mjs --check-save from a private Windows PowerShell terminal. This checks local permissions, file sharing and replacement of two synthetic siblings only. It does not access the network or replace the real role file.
2. Run node staging/recover-accounts.mjs --verify-owner. Enter the existing staging reference, owner UUID and the same newly accepted password twice. This path cannot request an administrator update. It validates a fresh sign-in, identity and super_admin role, calls global logout, then updates the owner field and checks the protected local file. It exits before other roles or hosted suite execution. Never provide a server key in this mode.
3. If the new password is already present, cancel and check the entry with node staging/compare-local.mjs owner. Do not choose a different password to force a retry. For access or lock errors, close applications holding handles and rerun --check-save. Never grant wider access or delete the original.
4. Only after owner recovery succeeds, use the normal recovery mode and skip owner when completing other authorized rotations. Run npm.cmd run test:hosted only after all four compromised passwords have been replaced.

Windows regression test: node tests/protected-save-windows.mjs runs with synthetic credentials under .v8-check. It checks lock denial, stale-file refusal and same-directory replacement followed by ACL and content verification.

### Troubleshoot a failed sign-in

An HTTP 400 invalid-credentials result comes from staging authentication before the role check. A health, browser, account navigation or form failure happens before authentication. A role, dashboard, help or route failure after authentication is separate. The hosted test signs out only its own test session. Never infer global revocation from it.

Use the verified staging project in Authentication → Users. Compare the intended account with the role mapping in staging/bundle.mjs privately. Inspect [Auth audit logs](https://supabase.com/docs/guides/auth/audit-logs) for user_updated_password at the time of the change. A submitted form alone cannot prove acceptance. Use node staging/compare-local.mjs student in a trusted interactive terminal to compare your saved entry with the parsed field without contacting Supabase. Replace student with the relevant role. Never pass a password as an argument. A match proves only local agreement. Correct a mismatched local field from the password manager. If the hosted change is unconfirmed and the user cannot sign in, involve the authorized project administrator. Do not repeatedly try different passwords.

For a deliberate password update use the staging form, confirm both entries and wait for Password updated. Review the audit event and independently confirm global sign-out. Run powershell.exe -NoProfile -File .\staging\check-local.ps1 and repeat npm.cmd run test:hosted once after resolving the account mismatch.

### Offline learning in staging

The local staging command uses the bundled study library. Restart the staging process after updating the source. Check SUK Study Assistant with a course topic and use Compare your solution for self-review. The browser test enforces zero tutor requests during this search. The local health route does not verify a provider connection.

### AI release hold

Keep live tutor and scanner disabled. [Google's age requirements](https://ai.google.dev/gemini-api/terms) restrict API users and applications likely to be accessed by minors. Configuration checks do not establish eligibility. Keep secrets out of browser environments, logs and source control. Use offline fixtures for regression testing.

The authenticated burst limit is six attempts per user per 60 seconds per Node process. Restarting the process resets it. Database reservations enforce separate daily user and platform limits. A multi-instance deployment needs shared burst enforcement to guarantee the same aggregate cap.

### Recovery evidence

- Run npm run test:backup for the local archive and npm run test:recovery for the isolated synthetic PostgreSQL rehearsal. Neither establishes hosted recoverability.
- Record the latest successful staging backup time in UTC, retention window and recovery objectives. Compare the backup age to the tolerated loss window. Check the separate Storage object inventory and backup timestamps because [Supabase database backups](https://supabase.com/docs/guides/platform/backups) exclude file contents.
- Require explicit approval for a separate isolated restore target. Never restore over staging or production. Keep outbound integrations disabled. Compare row counts, membership and progress digests, RLS policies, grants and audit coverage. Verify private object checksums and access with scoped test identities. Record elapsed recovery time and deviations from the objectives without saving sensitive data.
