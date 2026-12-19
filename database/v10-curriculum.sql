-- Optional after V9 campus. One immutable subject snapshot per revision.
begin;
create table public.ln_revisions (
 id uuid primary key default gen_random_uuid(),
 cohort uuid not null references public.ln_groups,
 subject text not null,
 revision int not null,
 author uuid not null,
 document jsonb not null,
 state text not null default 'draft' check(state in ('draft','review','approved','published','retired')),
 created_at timestamptz not null default now(),
 unique(cohort,subject,revision)
);
create unique index ln_current_subject on public.ln_revisions(cohort,subject) where state='published';
create table public.ln_reviews (
 id bigint generated always as identity primary key,
 snapshot uuid not null references public.ln_revisions,
 actor uuid not null,
 action text not null,
 evidence text,
 recorded_at timestamptz not null default now()
);
alter table public.ln_revisions enable row level security;
alter table public.ln_reviews enable row level security;
revoke all on public.ln_revisions,public.ln_reviews from public,anon,authenticated;
grant select on public.ln_revisions,public.ln_reviews to authenticated;
create policy staff_snapshots on public.ln_revisions for select to authenticated using (
 public.ln_account() and public.ln_staff(cohort) and exists(
 select from public.ln_groups g where g.id=cohort and g.institution=document->>'institution'
 and g.program=document->>'program' and g.semester=document->>'semester'));
create policy staff_reviews on public.ln_reviews for select to authenticated using (
 exists(select from public.ln_revisions r where r.id=snapshot));

create function public.ln_revision_step(gid uuid, step text, target uuid default null,
 doc jsonb default null, note text default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare
 g public.ln_groups;
 r public.ln_revisions;
 item jsonb;
 keys text[]:=array['educationLevel','version','academicYear','language','subject','source','rights'];
 fields text[]:=array['id','unit','topic','subtopic','concept','lesson','objective','explanation','example','problemFamily','practice','assessment','rubric'];
 previous uuid;
begin
 select * into g from public.ln_groups where id=gid for update;
 if not found or (public.ln_account() and public.ln_staff(gid)) is not true
 or length(note)>2000 then raise exception 'Invalid scope or note'; end if;
 if step='draft' then
  if (jsonb_typeof(doc)='object' and octet_length(doc::text)<=256000
   and doc @> jsonb_build_object('format',1,'institution',g.institution,'program',g.program,'semester',g.semester,'cohort',gid)
   and doc-keys-array['format','institution','program','semester','cohort','lessons']='{}'::jsonb
   and not exists(select from unnest(keys) k where jsonb_typeof(doc->k) is distinct from 'string'
    or length(btrim(doc->>k)) not between 1 and 4000)
   and jsonb_typeof(doc->'lessons')='array' and jsonb_array_length(doc->'lessons') between 1 and 100
   and (select count(distinct v->>'id') from jsonb_array_elements(doc->'lessons') v)=jsonb_array_length(doc->'lessons'))
   is not true then raise exception 'Invalid draft'; end if;
  for item in select value from jsonb_array_elements(doc->'lessons') loop
   if item-fields<>'{}'::jsonb or item->>'id' !~ '^[A-Za-z0-9_-]{1,80}$'
    or exists(select from unnest(fields) k where jsonb_typeof(item->k) is distinct from 'string'
       or length(btrim(item->>k)) not between 1 and 4000) then raise exception 'Invalid lesson'; end if;
  end loop;
  insert into public.ln_revisions(cohort,subject,revision,author,document)
   select gid,lower(btrim(doc->>'subject')),coalesce(max(revision),0)+1,auth.uid(),doc
   from public.ln_revisions where cohort=gid and subject=lower(btrim(doc->>'subject'))
   returning * into r;
 else
  select * into r from public.ln_revisions where id=target and cohort=gid
   and document->>'institution'=g.institution and document->>'program'=g.program and document->>'semester'=g.semester;
  if not found or (case
   when step='review' then r.state='draft' and r.author=auth.uid()
   when step='approved' then r.state='review' and public.ln_admin(g.institution)
     and r.author<>auth.uid() and length(btrim(note))>0
   when step='published' then r.state in ('approved','retired') and public.ln_admin(g.institution)
   when step='retired' then r.state='published' and public.ln_admin(g.institution)
   else false end) is not true then raise exception 'Invalid transition'; end if;
  if step='published' then
   update public.ln_revisions set state='retired' where cohort=gid and subject=r.subject and state='published' returning id into previous;
   if previous is not null then
    insert into public.ln_reviews(snapshot,actor,action) values(previous,auth.uid(),'retired');
   end if;
  end if;
  update public.ln_revisions set state=step where id=target;
 end if;
 insert into public.ln_reviews(snapshot,actor,action,evidence) values(r.id,auth.uid(),step,note);
 return r.id;
end $$;
-- Only expose teaching material. Keep editorial metadata and assessment keys private.
create function public.ln_read_curriculum() returns table(snapshot uuid,subject text,edition text,lessons jsonb)
language sql stable security definer set search_path='' as $$
 select r.id,r.document->>'subject',r.document->>'version',
 (select jsonb_agg(v-array['assessment','rubric','problemFamily'] order by n)
 from jsonb_array_elements(r.document->'lessons') with ordinality as l(v,n))
 from public.ln_revisions r join public.ln_groups g on g.id=r.cohort
 join public.ln_members m on m.cohort=g.id and m.student=auth.uid() and m.status='verified'
 where public.ln_account() and public.ln_role()='student' and r.state='published'
 and g.institution=r.document->>'institution' and g.program=r.document->>'program' and g.semester=r.document->>'semester'
$$;
revoke all on function public.ln_revision_step(uuid,text,uuid,jsonb,text),public.ln_read_curriculum() from public,anon;
grant execute on function public.ln_revision_step(uuid,text,uuid,jsonb,text),public.ln_read_curriculum() to authenticated;
commit;
