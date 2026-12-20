begin read only;
set local statement_timeout='10s';
set local lock_timeout='3s';
with context as (
 select nullif(current_setting('supautils.policy_grants',true),'') as grants
), checks as (
 select current_setting('transaction_read_only')='on' and current_user='postgres' as expected_session,
 has_schema_privilege('public','CREATE') as public_create,
 has_table_privilege('storage.buckets','INSERT') as bucket_sql_insert,
 pg_has_role(g.relowner,'USAGE') as groups_owner_access,
 pg_has_role(i.relowner,'USAGE') as institutions_owner_access,
 pg_has_role(o.relowner,'USAGE') as objects_owner_access,
 pg_get_userbyid(o.relowner)='supabase_storage_admin' as managed_objects,
 grants is not null as policy_config_visible,
 coalesce((grants::jsonb -> current_user::text) ? 'storage.objects',false) as objects_policy_delegated
 from context, pg_class g, pg_class i, pg_class o
 where g.oid='public.ln_groups'::regclass and i.oid='public.ln_institutions'::regclass
 and o.oid='storage.objects'::regclass
)
select row_to_json(checks) from checks;
rollback;
