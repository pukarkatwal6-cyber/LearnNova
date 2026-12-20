import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

export const sha=b=>createHash('sha256').update(b).digest('hex')
const hashes=['930a218112d7f2e824cde5b9f7c344fd08cf5c5258f7185bfc206e8b59953a19','671086c140d276d7b7bc171a1a5344fd75dbc07808a30d88d2b95dad04a2a50d']
const tables=['ln_revisions','ln_reviews','ln_outline','ln_content','ln_checks','ln_evidence','ln_practice_events']
const funcs=['ln_index_snapshot','ln_submit_check','ln_revision_step','ln_read_curriculum','ln_practice_summary']
const list=a=>a.map(x=>"'"+x+"'").join(',')
const guard=condition=>"select 1 / (coalesce(("+condition+"),false)::int);\n"
const old=['auth.users','public.ln_members','public.ln_groups','public.ln_roles','public.ln_institutions','public.ln_programs','public.ln_semesters','public.student_progress','storage.buckets','storage.objects']
const baseline=old.map(t=>`(select md5(coalesce(string_agg(h,'' order by h),'')) from (select md5(to_jsonb(r)::text) h from ${t} r) x)`)
baseline.push(`(select md5(string_agg(concat_ws('|',oid,relacl,relrowsecurity,relforcerowsecurity),',' order by oid)) from pg_class where oid in (${old.map(t=>"'"+t+"'::regclass").join(",")}))`,
 `(select md5(string_agg(to_jsonb(p)::text,',' order by tablename,policyname)) from pg_policies p where schemaname='public' and tablename not in (${list(tables)}))`)
const fingerprint='md5(concat_ws(\'|\','+baseline.join(',')+'))'
const unchanged=guard(fingerprint+"=:'prior'")
function verify(n){
 const ts=tables.slice(0,n===1?6:7),fs=funcs.slice(0,n===1?4:5)
 return unchanged+guard(`(select count(*)=${ts.length} and bool_and(relrowsecurity
 and not has_table_privilege('anon',oid,'select,insert,update,delete,truncate,references,trigger')
 and not has_table_privilege('authenticated',oid,'update,delete,truncate,references,trigger')
 and has_table_privilege('authenticated',oid,'select')=(relname in ('ln_revisions','ln_reviews','ln_practice_events'))
 and has_table_privilege('authenticated',oid,'insert')=(relname='ln_practice_events'))
 from pg_class where relnamespace='public'::regnamespace and relname in (${list(ts)}) and relkind='r')
 and (select count(*)=${fs.length} and bool_and(not has_function_privilege('anon',oid,'execute')
 and has_function_privilege('authenticated',oid,'execute')=(proname<>'ln_index_snapshot'))
 from pg_proc where pronamespace='public'::regnamespace and proname in (${list(fs)}))
 and (select count(*)=${2*n} from pg_policies where schemaname='public' and tablename in (${list(ts)}) and roles=array['authenticated']::name[])
 and ${ts.map(t=>"not exists(select from public."+t+")").join(" and ")}`)
}
export function plan(){
 let sql=`set lock_timeout='5s';
set statement_timeout='30s';
set idle_in_transaction_session_timeout='30s';
begin isolation level repeatable read read only;
select ${fingerprint} as prior \\gset
`+guard(`current_setting('server_version_num')::int >= 150000
 and has_schema_privilege('public','create')
 and has_table_privilege('auth.users','references')
 and has_table_privilege('public.ln_groups','references')
 and exists(select from auth.users)
 and not exists(select from storage.objects)
 and (select count(*)=2 from storage.buckets) and exists(select from storage.buckets where id='ln-campus' and not public and file_size_limit=5242880) and exists(select from storage.buckets where id='ln-v8' and not public) and (select count(*)=8 from pg_policies where schemaname='storage' and tablename='objects' and policyname like 'campus%')
 and (select count(*)=2 from pg_roles where rolname in ('anon','authenticated') and not rolsuper and not rolbypassrls)
 and not exists(select from pg_class where relnamespace='public'::regnamespace and relname in (${list([...tables,"ln_current_subject","ln_concept_history","ln_personal_history"])}))
 and not exists(select from pg_proc where pronamespace='public'::regnamespace and proname in (${list(funcs)}))
 and (select count(*)=5 from pg_proc where (oid,prorettype) in (
 ('public.ln_account()'::regprocedure,'boolean'::regtype),
 ('public.ln_role()'::regprocedure,'text'::regtype),
 ('public.ln_staff(uuid)'::regprocedure,'boolean'::regtype),
 ('public.ln_admin(text)'::regprocedure,'boolean'::regtype),
 ('auth.uid()'::regprocedure,'uuid'::regtype)))
 and (select count(*)=8 from information_schema.columns where (table_schema,table_name,column_name,data_type) in (
 ('auth','users','id','uuid'),('public','ln_groups','id','uuid'),('public','ln_groups','institution','text'),
 ('public','ln_groups','program','text'),('public','ln_groups','semester','text'),
 ('public','ln_members','student','uuid'),('public','ln_members','cohort','uuid'),('public','ln_members','status','text')))`)
 sql+="commit;\n\\echo PREFLIGHT_OK\n"
 for(const [i,name] of ['curriculum','practice'].entries()){
  const raw=readFileSync('database/v10-'+name+'.sql')
  if(sha(raw)!==hashes[i])throw Error('Unapproved SQL')
  const body=raw.toString().trimEnd()
  if(!body.endsWith('commit;'))throw Error()
  sql+=body.slice(0,-7).replace('begin;', 'begin;\n'+unchanged)+'\n'+verify(i+1)+'commit;\n\\echo COMMITTED_'+name+'\n'+verify(i+1)+'\\echo VERIFIED_'+name+'\n'
 }
 return sql
}
