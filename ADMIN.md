# LearnNova V8 administration

## Deployment order

No live changes are included in the local build. Use a staging Supabase project first. Keep production .env.local unchanged. Take a backup and verify the project reference before any approved rollout. Use a trusted project owner session in SQL Editor with role impersonation off.

1. Check for public.ln_roles, public.ln_institutions and the private ln-v8 bucket. Run only missing migrations, in order, with the app offline until all four succeed. Start with database/v8.sql, then database/v8-admin.sql, then database/v8-portals.sql and finally database/v8-controls.sql. If all three earlier migrations are installed, run only database/v8-controls.sql. Verify the final version has public.ln_portal_role(), public.ln_announcements, public.ln_settings.enrollment_open, public.ln_settings.platform_daily_limit and the super_admin-only management policy on public.ln_roles. These are one-time transactions. The intermediate admin migration permits teacher appointments by institution admins, so do not stop there. If installations differ, reconcile them first. Never reset the database or rerun database/schema.sql.
2. The reviewed base uses subject UUID/resource UUID object paths and includes ln_passages. Older path formats need a separately reviewed file migration. Confirm storage.objects has RLS and ln-v8 stays private. Keep any privileged Supabase keys outside the browser.
3. Check the original roles before granting access. Existing super_admin rows retain platform authority. Legacy admin and teacher rows from the base migration have no institution and remain inactive for staff work until the platform owner revokes and grants them again. Existing groups appear under Legacy semesters. The new migration replaces two check constraints and the group uniqueness constraint, scopes existing policies and adds new tables, functions and triggers. It leaves authentication, progress, memberships and resource records in place.
4. With no existing super_admin, open Authentication > Users. Locate the existing confirmed account using its email. Compare its UUID with the account ID shown after signing into LearnNova. In a private SQL Editor copy of database/first-platform-admin.sql replace REPLACE_ACCOUNT_UUID and REPLACE_VERIFIED_EMAIL. Keep SQL quotes and double any embedded apostrophe. Never put real values in the repository. Execute once only with approval. It checks the account and locks role changes during bootstrap. A preexisting role on that same account becomes super_admin. If a platform admin already exists, use that dashboard to grant further roles.
5. Verify with the following owner query. Confirm the UUID matches. Do not share query results publicly.

    select user_id, role, institution from public.ln_roles where role = 'super_admin';

## Sign in and configure

Use Node 24 and npm ci. Run npm run api and npm run dev in separate terminals. Visit the local URL printed by Vite. Open Account & backup, sign in using your existing email and password, then check your verified role. BIT campus is for study and contains no staff controls. Authorized staff get a sidebar link to Admin Dashboard (#/admin) or Super Admin Dashboard (#/super-admin). Use Return to study portal to leave management. Access is denied if the current role cannot be verified. Reload after role changes. Never add privileged roles to registration metadata.

- Platform Super Admin (super_admin) creates institutions, grants or revokes roles using existing account UUIDs, manages all groups, reviews audit events and controls AI. The institution field is ignored for platform grants. Revoke before changing a role. A user cannot change their own role.
- Institution Admin (admin) manages existing groups and academic records within one institution. Only Super Admin can grant or revoke staff roles. Create BIT as a program, add a semester and create a group. Other programs are planning records. Assign a teacher from the same institution. Each staff account has one role and each group has one teacher.
- Teacher Admin (teacher) sees assigned groups. Review the registration and UUID against the institution roster. Approve, reject, suspend or reapprove per group. Add a subject, create chapters and select one when uploading. PDF, JPEG and PNG files up to 10 MiB are supported. The staff uploader starts SUK AI Scanner with confirmation.
- Students without staff roles request group membership. Verified membership grants the group's protected resources. Suspension applies to that group. Other verified groups remain available. Public study pages, bundled PDFs and personal progress are unchanged. Previously downloaded copies cannot be withdrawn.

## Dashboard sections

- Overview shows counts scoped by database policy. Download CSV requires the local API or the deployed /api/management/:portal/report.csv endpoint. It verifies the Supabase bearer token and calls ln_report as that user. Keep the SUK AI and report routes behind HTTPS. Do not publish the development backup endpoints.
- Students, Materials and Announcements operate on authorized groups. Only staff and verified group members can read announcements. Academics is available to institution and platform administrators.
- Users & roles lets Super Admin search the account directory by email or UUID (up to 100 results), select a user and grant or revoke staff access. Confirm the account and scope before granting. System & AI can pause new enrollment requests without changing existing memberships. Audit log contains the 100 most recent changes.

## Controls and verification

Both AI features start disabled. Configure GEMINI_API_KEY and SUK_MODEL server-side in the ignored .env.server or deployment environment. Restart the API. In Super Admin Dashboard > System & AI enable the desired features, set the allowance and save. The daily limit applies separately per account and feature in UTC. Usage counts authorized reservations, including failed provider attempts and direct reservations, not tokens or billing. The API also limits requests per process. Audit history records administrative database changes, excluding registration numbers and transcripts. The dashboard shows the latest 100 events and usage rows. Database-owner operations can have a null actor.

Test with separate accounts and two institutions. Verify that unrelated admins cannot edit each other's groups, teachers lose access after revocation, suspended students lose file and passage access, and disabled AI rejects requests. Test both direct Supabase requests and the browser. Check the audit view after each operation. Supabase PostgREST authenticates the user and runs the policies and functions. The Node AI endpoint validates the bearer token and requests a database authorization before generation. Static hosting alone cannot serve SUK AI. Keep the local development backup endpoints private.

## Dashboard acceptance checks

In isolated staging, compare each dashboard with the records its account is allowed to read. Use more than 250 synthetic membership rows across groups and verify the last page is accessible. Check the teacher and institution scopes separately. Audit and usage views intentionally request only 100 recent entries. Avoid concurrent edits during reconciliation because paged reads do not share a database snapshot.

Open a classified material as a verified student. Confirm the list request omits transcripts and opening the item fetches only its transcript. Close it, suspend the synthetic membership from a staff session and reopen it. Confirm the next request denies access. Switch accounts and portals and verify that the previous roster, open transcripts and tutor state are gone. Previously downloaded data cannot be recalled.

## Staging and operations

Use [synthetic setup](STAGING.md) for a fresh staging project. In production follow the [release gates](DEPLOYMENT.md) and the owner checks above. Staff access is limited to current assignments even when earlier student memberships remain. Students see a device-local unread count and the three most recent unread announcements in BIT campus. Marking announcements read affects that browser only. Refresh to retrieve new posts.

System & AI has two independent controls for usage. The default account allowance is 20 daily reservations for each feature. The shared platform allowance defaults to 100 reservations per UTC day across both features. Both switches start off. The provider account also needs its own limits. Confirm the daily reset and inspect failed requests before increasing either limit.
