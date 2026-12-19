import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {accounts,email} from './bundle.mjs'
export const hash=b=>createHash('sha256').update(b).digest('hex')
const old=['auth.users','storage.buckets','storage.objects','public.student_progress',
 ...'roles groups members subjects resources institutions programs semesters chapters settings usage audit'.split(' ').map(x=>'public.ln_'+x)]
const records=old.map(t=>`(select coalesce(string_agg(h,'' order by h),'') from
 (select md5(to_jsonb(r)::text) h from ${t} r ${t==='storage.buckets'?"where id<>'ln-campus'":''}) x)`)
records.push(`(select string_agg(concat_ws('/',oid,relowner,relacl,relrowsecurity,relforcerowsecurity),',' order by oid)
 from pg_class where oid in (${old.map(t=>"'"+t+"'::regclass").join(',')}))`,
 `(select string_agg(to_jsonb(p)::text,',' order by schemaname,tablename,policyname)
 from pg_policies p where schemaname in ('public','storage') and not
 (schemaname='storage' and tablename='objects' and policyname like 'campus%'))`)
export const fingerprint=`md5(concat_ws('|',${records.join(',')}))`
export const guard=expr=>`select 1/coalesce((${expr})::int,0);\n`
export const preflight=readFileSync('staging/inspect-campus.sql','utf8')
const roles=accounts.map(role=>`
select id as uid from auth.users where email='${email(role)}' \\gset
set local role authenticated;
set local request.jwt.claim.sub=:'uid';
${guard(`public.ln_account() and public.ln_role()='${role==='owner'?'super_admin':role}' and
 public.ln_photo_admin()=${role==='owner'} and public.ln_photo_visible('campus/00000000-0000-0000-0000-000000000000.png')=${role==='owner'}`)}
reset role;
`).join('')
const policies=['private:ALL:r','read:SELECT:p','read_limit:SELECT:r','insert:INSERT:p','insert_limit:INSERT:r','immutable:UPDATE:r','delete:DELETE:p','delete_limit:DELETE:r']
const check=guard(`(select count(*)=8 and bool_and(roles=case when policyname='campus_private' then array['anon']::name[] else array['authenticated']::name[] end)
 from pg_policies where schemaname='storage' and tablename='objects' and
 policyname||':'||cmd||':'||lower(left(permissive,1)) in (${policies.map(p=>"'campus_"+p+"'").join(',')}))
 and exists(select from pg_class where oid='storage.objects'::regclass and relrowsecurity)
 and not exists(select from storage.objects)
 and not exists(select from pg_constraint where conrelid='public.ln_groups'::regclass and conname='ln_groups_program_check')
 and exists(select from pg_constraint where conrelid='public.ln_institutions'::regclass and conname='ln_institutions_campus_photo_check' and convalidated)`)
const bucket=guard(`(select count(*)=2 from storage.buckets) and exists(select from storage.buckets where id='ln-campus' and name=id and not public and file_size_limit=5242880
 and cardinality(allowed_mime_types)=3 and allowed_mime_types @> array['image/jpeg','image/png','image/webp']::text[])`)
export function gate(prior,phase){
 if(!/^[a-f0-9]{32}$/.test(prior))throw Error()
 const same=guard(fingerprint+"='"+prior+"'")
 if(phase==='apply'){
  const raw=readFileSync('staging/v9-campus-policies.sql')
  if(hash(raw)!=='8f3c19372c90e9976514b93cc2498a091e5569742e1defca15b86782dbcf160f')throw Error()
  return raw.toString().replace('do $guard$',()=>same+'do $guard$').replace(/commit;\s*$/,()=>same+check+roles+'commit;\n')
 }
 return 'begin isolation level repeatable read read only;\n'+same+check+(phase==='bucket'?bucket:guard("not exists(select from storage.buckets where id='ln-campus')"))+roles+'rollback;\n'
}
export const options={public:false,fileSizeLimit:5242880,allowedMimeTypes:['image/jpeg','image/png','image/webp']}
