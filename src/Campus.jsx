import React, { useState, useEffect } from 'react'
import { supabase as db } from './supabase.js'
import Tutor, { ask, MathText } from './Tutor.jsx'
import './campus.css'

const titles = {
  super_admin: 'Platform Super Admin',
  admin: 'Institution Super Admin',
  teacher: 'Teacher Admin',
  student: 'Student',
}
const table = (name) => db.from('ln_' + name)
const pending = 'BIT campus is awaiting the V8 database upgrade. Your study desk and existing account remain available.'
export async function readCampusRole(client = db) {
  try {
    const {data,error} = await client.rpc('ln_role')
    if (error && ['PGRST202','PGRST205','42883','42P01'].includes(error.code)) throw Error(pending)
    if (error || !Object.hasOwn(titles,data)) throw Error()
    return data
  } catch (error) {
    if (error.message === pending) throw error
    throw Error('Campus access could not be checked. Check your connection or sign in again. Your study desk is still available.')
  }
}
async function check(request) {
  const { data, error } = await request
  if (error)
    throw Error(
      ['PGRST205', 'PGRST202', '42P01'].includes(error.code)
        ? pending
        : error.message,
    )
  return data
}
function Form({ label, action, children, field }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget
        action(Object.fromEntries(new FormData(form)), form)
      }}
    >
      {field && (
        <input
          required
          name="name"
          aria-label={field}
          placeholder={field}
          maxLength={60}
          pattern=".*\S.*"
        />
      )}
      {children}
      <button>{label}</button>
    </form>
  )
}
function Access({ data, uid, save, scope }) {
  const roles = data.roles.filter(
    (r) => scope === undefined || r.institution === scope,
  )
  const platform = data.role === 'super_admin'
  return (
    <section>
      <h3>Administrator access</h3>
      <p>
        Use the account UUID shown in BIT campus. Revoke an existing role before
        assigning a different one.
      </p>
      <Form
        label="Grant access"
        action={save((v) => {
          if (v.user_id === uid) throw Error('You cannot change your own role.')
          if (v.role !== 'super_admin' && !(scope || v.institution))
            throw Error('Choose an institution.')
          return table('roles').insert({
            ...v,
            institution:
              v.role === 'super_admin' ? null : scope || v.institution,
          })
        })}
      >
        <input
          name="user_id"
          aria-label="Account UUID"
          placeholder="Account UUID"
          required
        />
        <select name="role" aria-label="Administrator role">
          <option value="teacher">Teacher Admin</option>
          {platform && (
            <>
              <option value="admin">Institution Super Admin</option>
              <option value="super_admin">Platform Super Admin</option>
            </>
          )}
        </select>
        {platform && (
          <select name="institution" aria-label="Institution">
            <option value="">Choose institution</option>
            {data.institutions.map((x) => (
              <option key={x.name}>{x.name}</option>
            ))}
          </select>
        )}
      </Form>
      {roles.map((r) => (
        <p key={r.user_id}>
          {titles[r.role]} |{' '}
          {r.institution ||
            (r.role === 'super_admin' ? 'Platform' : 'Unassigned')}{' '}
          | {r.user_id}
          {r.user_id !== uid && (platform || r.role === 'teacher') && (
            <button
              onClick={() => {
                if (
                  window.confirm(
                    'Revoke ' +
                      titles[r.role] +
                      ' access for ' +
                      r.user_id +
                      '?',
                  )
                )
                  save(() =>
                    table('roles')
                      .delete()
                      .eq('user_id', r.user_id)
                      .select()
                      .single(),
                  )()
              }}
            >
              Revoke
            </button>
          )}
        </p>
      ))}
    </section>
  )
}
function AcademicSetup({ data, save, institution }) {
  return (
    <section>
      <h3>{institution} | Academic setup</h3>
      <Form
        field="Program name"
        label="Create program"
        action={save((v) =>
          table('programs').insert({
            institution,
            name: v.name.trim().toUpperCase(),
          }),
        )}
      />
      <small>
        Only BIT is open for groups. Other programs are planning records.
      </small>
      {data.programs
        .filter((p) => p.institution === institution)
        .map((p) => (
          <article key={p.name}>
            <h4>{p.name}</h4>
            <Form
              field="Semester"
              label="Add semester"
              action={save((v) =>
                table('semesters').insert({
                  ...v,
                  institution,
                  program: p.name,
                }),
              )}
            />
            {data.semesters
              .filter(
                (t) => t.institution === institution && t.program === p.name,
              )
              .map((t) => (
                <div key={t.name}>
                  <b>{t.name}</b>
                  {p.name === 'BIT' && (
                    <Form
                      field="Batch and section"
                      label="Create group"
                      action={save((v) =>
                        table('groups').insert({
                          ...v,
                          institution,
                          program: p.name,
                          semester: t.name,
                        }),
                      )}
                    />
                  )}
                </div>
              ))}
          </article>
        ))}
    </section>
  )
}
export function PlatformDashboard(props) {
  const { data, save } = props
  const settings = data.settings[0]
  return (
    <>
      <Access {...props} />
      <section>
        <h3>Institutions</h3>
        <Form
          field="Institution name"
          label="Create institution"
          action={save((v) => table('institutions').insert(v))}
        />
      </section>
      {data.institutions.map((i) => (
        <AcademicSetup {...props} key={i.name} institution={i.name} />
      ))}
      <section>
        <h3>SUK AI controls</h3>
        <p>
          Daily allowance per account, per feature, in UTC. Counts include
          authorized attempts that fail at the provider.
        </p>
        {settings && (
          <Form
            key={JSON.stringify(settings)}
            label="Save AI settings"
            action={save((v) =>
              table('settings')
                .update({
                  tutor: !!v.tutor,
                  scanner: !!v.scanner,
                  daily_limit: Number(v.daily_limit),
                })
                .eq('singleton', true)
                .select()
                .single(),
            )}
          >
            <label>
              <input
                name="tutor"
                type="checkbox"
                defaultChecked={settings.tutor}
              />{' '}
              Tutor
            </label>
            <label>
              <input
                name="scanner"
                type="checkbox"
                defaultChecked={settings.scanner}
              />{' '}
              Scanner
            </label>
            <label>
              Daily requests{' '}
              <input
                name="daily_limit"
                type="number"
                min="1"
                max="500"
                required
                defaultValue={settings.daily_limit}
              />
            </label>
          </Form>
        )}
        <details>
          <summary>Usage | latest 100 account totals</summary>
          {data.usage.map((u) => (
            <p key={u.day + u.account + u.kind}>
              {u.day} | {u.account} | {u.kind} | {u.requests}
            </p>
          ))}
        </details>
      </section>
      <section>
        <h3>Administrative audit | latest 100 events</h3>
        {data.audit.map((a) => (
          <details key={a.event}>
            <summary>
              {new Date(a.occurred).toLocaleString()} | {a.operation} {a.entity}
            </summary>
            Actor {a.actor || 'Database operator'}
            <br />
            Before {JSON.stringify(a.previous)}
            <br />
            After {JSON.stringify(a.current_record)}
          </details>
        ))}
      </section>
    </>
  )
}
export function InstitutionDashboard(props) {
  const institution = props.data.institutions[0]?.name
  if (!institution)
    return <p>Ask the platform administrator to assign an institution.</p>
  return (
    <>
      <Access {...props} scope={institution} />
      <AcademicSetup {...props} institution={institution} />
    </>
  )
}
export function TeacherDashboard({ data }) {
  return (
    <section>
      <h3>My teaching groups</h3>
      <p>
        {data.groups.length} groups | {data.subjects.length} subjects |{' '}
        {data.members.filter((m) => m.status === 'pending').length} pending
        requests | {data.resources.length} materials
      </p>
      <p>
        Check each registration and account ID against the institution roster
        before approval. Suspension removes access to this group.
      </p>
    </section>
  )
}
function Materials({ subject: s, data, staff, session, save, run }) {
  const chapters = data.chapters.filter((c) => c.subject === s.id)
  const bucket = () => db.storage.from('ln-v8')
  async function upload({ file, chapter }) {
    if (
      !['application/pdf', 'image/png', 'image/jpeg'].includes(file.type) ||
      file.size > 10485760 ||
      !file.size
    )
      throw Error('Choose a PDF, PNG or JPEG up to 10 MB.')
    const id = crypto.randomUUID()
    await check(
      table('resources').insert({
        id,
        title: file.name,
        subject: s.id,
        chapter: chapter || null,
      }),
    )
    try {
      await check(bucket().upload(s.id + '/' + id, file))
    } catch (e) {
      await check(table('resources').delete().eq('id', id))
      throw e
    }
  }
  return (
    <article>
      <h4>{s.name}</h4>
      {staff && (
        <>
          <Form
            field="New subject name"
            label="Rename subject"
            action={save((v) =>
              table('subjects').update(v).eq('id', s.id).select().single(),
            )}
          />
          <Form
            field="Chapter title"
            label="Add chapter"
            action={save((v) =>
              table('chapters').insert({ ...v, subject: s.id }),
            )}
          />
          <Form
            label="Upload privately"
            action={(v, form) => run(() => upload(v), form)}
          >
            <select name="chapter" aria-label="Material chapter">
              <option value="">General materials</option>
              {chapters.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              required
              type="file"
              name="file"
              accept="application/pdf,image/png,image/jpeg"
            />
          </Form>
        </>
      )}
      {[{ id: null, name: 'General materials' }, ...chapters].map((c) => (
        <div key={c.id || 'general'}>
          <h5>{c.name}</h5>
          {staff && c.id && (
            <Form
              field="New chapter title"
              label="Rename chapter"
              action={save((v) =>
                table('chapters').update(v).eq('id', c.id).select().single(),
              )}
            />
          )}
          {data.resources
            .filter((f) => f.subject === s.id && f.chapter === c.id)
            .map((f) => (
              <div key={f.id}>
                <button
                  onClick={() =>
                    run(async () => {
                      const blob = await check(
                        bucket().download(f.subject + '/' + f.id),
                      )
                      const a = document.createElement('a')
                      a.href = URL.createObjectURL(blob)
                      a.download =
                        f.title.replace(/[^a-zA-Z0-9_-]/g, '_') +
                        ({
                          'application/pdf': '.pdf',
                          'image/jpeg': '.jpg',
                          'image/png': '.png',
                        }[blob.type] || '.bin')
                      a.click()
                      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
                    })
                  }
                >
                  Download | {f.title}
                </button>
                {staff && session.user.id === f.owner_id && (
                  <button
                    onClick={() => {
                      if (
                        window.confirm(
                          'Send this document to Gemini? The transcript and classification will be visible to the group.',
                        )
                      )
                        run(() => ask({ resource: f.id }))
                    }}
                  >
                    SUK AI Scanner
                  </button>
                )}
                {f.category && (
                  <details>
                    <summary>{f.category}</summary>
                    <MathText text={f.transcript} />
                    <Tutor documentId={f.id} session={session} />
                  </details>
                )}
              </div>
            ))}
        </div>
      ))}
    </article>
  )
}
function Group(props) {
  const { data, group: g, save, uid } = props
  const staff = data.role !== 'student'
  const roster = data.members.filter((m) => m.cohort === g.id)
  const status = roster.find((m) => m.student === uid)?.status
  return (
    <section>
      <h3>
        {g.institution} | {g.program} | {g.semester} | {g.name}
      </h3>
      {['super_admin', 'admin'].includes(data.role) && (
        <Form
          label="Assign teacher"
          action={save((v) =>
            table('groups')
              .update({ teacher: v.teacher || null })
              .eq('id', g.id)
              .select()
              .single(),
          )}
        >
          <select
            key={g.teacher}
            name="teacher"
            aria-label="Teacher"
            defaultValue={g.teacher || ''}
          >
            <option value="">Unassigned</option>
            {data.roles
              .filter(
                (x) => x.role === 'teacher' && x.institution === g.institution,
              )
              .map((x) => (
                <option key={x.user_id}>{x.user_id}</option>
              ))}
          </select>
        </Form>
      )}
      {!staff &&
        (status ? (
          <p>Verification | {status}</p>
        ) : (
          <Form
            label="Request verification"
            action={save((v) =>
              table('members').insert({ ...v, student: uid, cohort: g.id }),
            )}
          >
            <input
              required
              name="registration"
              placeholder="Registration number"
              maxLength={80}
            />
          </Form>
        ))}
      {staff && (
        <>
          <h4>Students ({roster.length})</h4>
          {roster.map((m) => (
            <p key={m.student}>
              {m.registration} | {m.student} | {m.status}
              {Object.entries({
                verified: 'Approve',
                rejected: 'Reject',
                suspended: 'Suspend',
              })
                .filter(([x]) => x !== m.status && m.student !== uid)
                .map(([x, label]) => (
                  <button
                    key={x}
                    onClick={() =>
                      save(() =>
                        table('members')
                          .update({ status: x })
                          .match({ cohort: g.id, student: m.student })
                          .select()
                          .single(),
                      )()
                    }
                  >
                    {label}
                  </button>
                ))}
            </p>
          ))}
          <Form
            field="Subject name"
            label="Add subject"
            action={save((v) =>
              table('subjects').insert({ ...v, cohort: g.id }),
            )}
          />
        </>
      )}
      {data.subjects
        .filter((s) => s.cohort === g.id)
        .map((s) => (
          <Materials {...props} key={s.id} subject={s} />
        ))}
    </section>
  )
}
export default function Campus({ session, go }) {
  const uid = session?.user.is_anonymous ? null : session?.user.id
  const [data, set] = useState(null),
    [busy, wait] = useState(false),
    [error, report] = useState('')
  async function run(job, form) {
    wait(true)
    report('')
    try {
      if (job) {
        await job()
        form?.reset()
      }
      const role = await readCampusRole()
      const names = ['groups', 'members', 'subjects', 'resources', 'chapters']
      if (['admin', 'super_admin'].includes(role))
        names.push('institutions', 'programs', 'semesters', 'roles')
      if (role === 'super_admin') names.push('audit', 'settings', 'usage')
      const entries = await Promise.all(
        names.map(async (n) => {
          let q = table(n).select('*')
          if (n === 'audit' || n === 'usage')
            q = q
              .order(n === 'audit' ? 'event' : 'day', { ascending: false })
              .limit(100)
          return [n, await check(q)]
        }),
      )
      set({ role, ...Object.fromEntries(entries) })
    } catch (e) {
      set(null)
      report(e.message)
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    if (!uid) return
    const refresh = () => run()
    refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [uid])
  if (!uid)
    return (
      <p className="panel">
        <button onClick={() => go('account')}>Sign in</button> to access BIT
        campus.
      </p>
    )
  const save = (request) => (values, form) =>
    run(() => check(request(values)), form)
  const props = { data, save, run, uid, session }
  const Dashboard = {
    super_admin: PlatformDashboard,
    admin: InstitutionDashboard,
    teacher: TeacherDashboard,
  }[data?.role]
  return (
    <fieldset className="ln" disabled={busy}>
      <h2>{titles[data?.role] || 'BIT campus'} dashboard</h2>
      <small>Your account ID | {uid}</small>
      <button onClick={() => run()}>{busy ? 'Loading...' : 'Refresh'}</button>
      {error && <p role="alert">{error}</p>}
      {Dashboard && <Dashboard {...props} />}
      {data && !data.groups.length && <p>No groups available.</p>}
      {data?.groups.map((g) => (
        <Group key={g.id} {...props} group={g} />
      ))}
    </fieldset>
  )
}
