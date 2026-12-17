# LearnNova V8 administration

## Deployment order

No live changes are included in the local build. Use a staging Supabase project first. Keep production .env.local unchanged. Take a backup and verify the project reference before any approved rollout. Use a trusted project owner session in SQL Editor with role impersonation off.

1. Check for public.ln_roles, public.ln_institutions and the private ln-v8 bucket. If none exist, apply database/v8.sql followed by database/v8-admin.sql. For a fresh install, run both during a maintenance window before exposing the application. If the exact V8 base is already present, apply only v8-admin.sql. Both are one-time transactions. If installations differ, reconcile them first. Never reset the database or rerun database/schema.sql.
2. The reviewed base uses subject UUID/resource UUID object paths and includes ln_passages. Older path formats need a separately reviewed file migration. Confirm storage.objects has RLS and ln-v8 stays private. Keep any privileged Supabase keys outside the browser.
3. Check the original roles before granting access. Existing super_admin rows retain platform authority. Existing admin and teacher rows have no institution and remain inactive for staff work until the platform owner revokes and grants them again. Existing groups appear under Legacy semesters. The new migration replaces two check constraints and the group uniqueness constraint, scopes existing policies and adds new tables, functions and triggers. It leaves authentication, progress, memberships and resource records in place.
4. With no existing super_admin, open Authentication > Users. Locate the existing confirmed account using its email. Compare its UUID with the account ID shown after signing into LearnNova. In a private SQL Editor copy of database/first-platform-admin.sql replace REPLACE_ACCOUNT_UUID and REPLACE_VERIFIED_EMAIL. Keep SQL quotes and double any embedded apostrophe. Never put real values in the repository. Execute once only with approval. It checks the account and locks role changes during bootstrap. A preexisting role on that same account becomes super_admin. If a platform admin already exists, use that dashboard to grant further roles.
5. Verify with the following owner query. Confirm the UUID matches. Do not share query results publicly.

    select user_id, role, institution from public.ln_roles where role = 'super_admin';

## Sign in and configure

Use Node 24 and npm ci. Run npm run api and npm run dev in separate terminals. Visit the local URL printed by Vite. Open Account & backup, sign in using your existing email and password, then select BIT campus & admin. A staff account gets a dashboard link on the account page. Reload after role changes. Never add privileged roles to registration metadata.

- Platform Super Admin (super_admin) creates institutions, grants or revokes roles using existing account UUIDs, manages all groups, reviews audit events and controls AI. The institution field is ignored for platform grants. Revoke before changing a role. A user cannot change their own role.
- Institution Super Admin (admin) grants and revokes Teacher Admin for that institution. Create BIT as a program, add a semester and create a group. Other programs are planning records. Assign a teacher from the same institution. Each staff account has one role and each group has one teacher.
- Teacher Admin (teacher) sees assigned groups. Review the registration and UUID against the institution roster. Approve, reject, suspend or reapprove per group. Add a subject, create chapters and select one when uploading. PDF, JPEG and PNG files up to 10 MiB are supported. The staff uploader starts SUK AI Scanner with confirmation.
- Students without staff roles request group membership. Verified membership grants the group's protected resources. Suspension applies to that group. Other verified groups remain available. Public study pages, bundled PDFs and personal progress are unchanged. Previously downloaded copies cannot be withdrawn.

## Controls and verification

Both AI features start disabled. Configure GEMINI_API_KEY and SUK_MODEL server-side in the ignored .env.server or deployment environment. Restart the API. In Platform Super Admin > SUK AI controls enable the desired features, set the allowance and save. The daily limit applies separately per account and feature in UTC. Usage counts authorized reservations, including failed provider attempts and direct reservations, not tokens or billing. The API also limits requests per process. Audit history records administrative database changes, excluding registration numbers and transcripts. The dashboard shows the latest 100 events and usage rows. Database-owner operations can have a null actor.

Test with separate accounts and two institutions. Verify that unrelated admins cannot edit each other's groups, teachers lose access after revocation, suspended students lose file and passage access, and disabled AI rejects requests. Test both direct Supabase requests and the browser. Check the audit view after each operation. Supabase PostgREST authenticates the user and runs the policies and functions. The Node AI endpoint validates the bearer token and requests a database authorization before generation. Static hosting alone cannot serve SUK AI. Keep the local development backup endpoints private.
