import {Intro,Score,Meter,TileIcon} from './Learning.jsx'
import {GraduationCap,ShieldCheck,Layers,Users,RefreshCw,FileText,BookOpen,Clock} from 'lucide-react'
import {Photos} from './Photos.jsx'
import DraftStudio from './DraftStudio.jsx'
import {Tabs,DataTable,Empty,Field,Skeleton,confirmAction} from "./UI.jsx"
import React, { useState, useEffect } from 'react'
import { supabase as db } from './supabase.js'
import Tutor, { ask, MathText } from './Tutor.jsx'
import './campus.css'
import { campusRows } from './campusRows.js'

export const titles = {
  super_admin: 'Platform Super Admin',
  admin: 'Institution Admin',
  teacher: 'Teacher Admin',
  student: 'Student',
}
const table = (name) => db.from('ln_' + name)
const pending =
  'Campus is awaiting the database upgrade. Your study desk and existing account remain available.'
export async function readCampusRole(client = db) {
  try {
    const { data, error } = await client.rpc('ln_portal_role')
    if (
      error &&
      ['PGRST202', 'PGRST205', '42883', '42P01'].includes(error.code)
    )
      throw Error(pending)
    if (error || typeof data !== 'string' || !Object.hasOwn(titles, data))
      throw Error()
    return data
  } catch (error) {
    if (error.message === pending) throw error
    throw Error(
      'Campus access could not be checked. Check your connection or sign in again. Your study desk is still available.',
    )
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
function Access({ data, uid, save, selected }) {
  const roles = data.roles
  const platform = data.role === 'super_admin'
  if (!platform) return null
  return (
    <section>
      <h3>Administrator access</h3>
      <p>
        Use the account UUID shown in Campus. Revoke an existing role before
        assigning a different one.
      </p>
      <Form
        label="Grant access"
        action={save((v) => {
          if (v.user_id === uid) throw Error('You cannot change your own role.')
          if (v.role !== 'super_admin' && !v.institution)
            throw Error('Choose an institution.')
          return table('roles').insert({
            ...v,
            institution: v.role === 'super_admin' ? null : v.institution,
          })
        })}
      >
        <input
          name="user_id"
          key={selected}
          defaultValue={selected}
          aria-label="Account UUID"
          placeholder="Account UUID"
          required
        />
        <select name="role" aria-label="Administrator role">
          <option value="teacher">Teacher Admin</option>
          {platform && (
            <>
              <option value="admin">Institution Admin</option>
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
              onClick={async () => { if (await confirmAction(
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
  const [selected, pick] = useState('')
  const show = (t) => !props.tab || props.tab === t
  return (
    <>
      {show('Users & roles') && (
        <>
          <Directory selected={selected} pick={pick} />
          <Access {...props} selected={selected} />
        </>
      )}
      {show('Academics') && (
        <>
          <section>
            <h3>Institutions</h3>
            <Form
              field="Institution name"
              label="Create institution"
              action={save((v) => table('institutions').insert(v))}
            />
          </section>
          <Photos institutions={data.institutions} refresh={props.run}/>
          {data.institutions.map(i=><AcademicSetup {...props} key={i.name} institution={i.name}/>)}
        </>
      )}
      {show('System & AI') && (
        <section>
          <h3>System settings</h3>
          {settings && (
            <Form
              key={String(settings.enrollment_open)}
              label="Save enrollment"
              action={save((v) =>
                table('settings')
                  .update({ enrollment_open: !!v.open })
                  .eq('singleton', true)
                  .select()
                  .single(),
              )}
            >
              <label>
                <input
                  type="checkbox"
                  name="open"
                  defaultChecked={settings.enrollment_open}
                />{' '}
                Accept new student applications
              </label>
            </Form>
          )}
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
                    platform_daily_limit: Number(v.platform_daily_limit),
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
              <label>
                Platform requests per UTC day across both features
                <input name="platform_daily_limit" type="number" min="1" max="100000"
                  required defaultValue={settings.platform_daily_limit} />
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
      )}
      {show('Audit log') && (
        <section>
          <h3>Administrative audit | latest 100 events</h3>
          {data.audit.map((a) => (
            <details key={a.event}>
              <summary>
                {new Date(a.occurred).toLocaleString()} | {a.operation}{' '}
                {a.entity}
              </summary>
              Actor {a.actor || 'Database operator'}
              <br />
              Before {JSON.stringify(a.previous)}
              <br />
              After {JSON.stringify(a.current_record)}
            </details>
          ))}
        </section>
      )}
    </>
  )
}
export function InstitutionDashboard(props) {
  const institution = props.data.institutions[0]?.name
  if (!institution)
    return <p>Ask the platform administrator to assign an institution.</p>
  return (
    <>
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
              aria-label="Choose a PDF or image"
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
                    onClick={async () => { if (await confirmAction(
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
                  <ScanDetails file={f} session={session} />
                )}
              </div>
            ))}
        </div>
      ))}
    </article>
  )
}
function ScanDetails({ file, session }) {
  const [open, setOpen] = useState(false)
  const [scan, setScan] = useState(null)
  useEffect(() => {
    if (!open) return
    let active = true
    setScan(null)
    check(table('resources').select('transcript').eq('id', file.id).single())
      .then(row => { if (active) setScan(row) })
      .catch(() => { if (active) setScan({ error: true }) })
    return () => { active = false }
  }, [open, file])
  return (
    <details onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>{file.category}</summary>
      {open && (!scan ? <p role="status">Loading transcript…</p> :
        scan.error ? <p role="alert">Transcript unavailable. Close and reopen to retry.</p> :
        <>
          <MathText text={scan.transcript || ''} />
          <Tutor documentId={file.id} session={session} />
        </>)}
    </details>
  )
}
function Group(props) {
  const { data, group: g, save, uid } = props
  const { staff, tab } = props
  const roster = data.members.filter((m) => m.cohort === g.id)
  const status = roster.find((m) => m.student === uid)?.status
  return (
    <section className="group-card">
      <header className="shelf"><TileIcon icon={GraduationCap}/><h3>{g.institution} / {g.name}</h3><b className="tag">{g.program} ? {g.semester}</b></header>
      {tab === 'Students' && ['super_admin', 'admin'].includes(data.role) && (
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
        data.role === 'student' &&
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
              aria-label="Registration number"
              placeholder="Registration number"
              maxLength={80}
            />
          </Form>
        ))}
      {(!staff || tab === 'Announcements') && <News {...props} />}
      {tab === 'Students' && (
        <>
          <h4>Students ({roster.length})</h4>
          {!roster.length && <p>No applications in this group yet.</p>}
          {roster.map((m) => (
            <div className="member-line" key={m.student}>
              <div><strong>{m.registration}</strong><small>{m.student}</small></div><b className="tag">{m.status}</b>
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
            </div>
          ))}
        </>
      )}
      {tab === 'Materials' && (
        <>
          <Form
            field="Subject name"
            label="Add subject"
            action={save((v) =>
              table('subjects').insert({ ...v, cohort: g.id }),
            )}
          />
        </>
      )}
      {(!staff || tab === 'Materials') &&
        data.subjects
          .filter((s) => s.cohort === g.id && (!props.subjectId||props.subjectId===s.id))
          .map((s) => <Materials {...props} key={s.id} subject={s} />)}
    </section>
  )
}
export function portalFor(role) {
  if (role === 'super_admin') return 'super-admin'
  if (role === 'teacher' || role === 'admin') return 'admin'
  return ''
}
export function dashboardTitle(portal) {
  return portal === 'super-admin' ? 'Super Admin Dashboard' : 'Admin Dashboard'
}
function Directory({ selected, pick }) {
  const [users, set] = useState([])
  const [searching, wait] = useState(false)
  const [searched, done] = useState(false)
  const [error, report] = useState('')

  async function search({ term }) {
    if (searching) return
    wait(true)
    report('')
    set([])
    try {
      set(await check(db.rpc('ln_directory', { search_term: term })))
    } catch {
      report('Directory unavailable. Verify your platform access.')
    } finally {
      wait(false)
      done(true)
    }
  }
  return (
    <section>
      <h3>User directory</h3>
      <Form label="Find users" action={search}>
        <input
          name="term"
          placeholder="Email or account ID"
          aria-label="Search users"
        />
      </Form>
      <small>
        Up to 100 accounts per search. Select a UUID to copy it into the grant
        form.
      </small>
      {error && <p role="alert">{error}</p>}
      {searching && <p role="status">Searching accounts...</p>}
      {searched && !searching && !error && !users.length && <p role="status">No matching accounts.</p>}
      {users.map((u) => (
        <p key={u.account_id}>
          {u.address} | {titles[u.access_role]}
          <button
            type="button"
            onClick={() => {
              pick(u.account_id)
            }}
          >
            {u.account_id}
          </button>
        </p>
      ))}
      {selected && <p role="status">Selected {selected}</p>}
    </section>
  )
}
function ExportReport({ role }) {
  const [error, report] = useState('')
  async function download() {
    report('')
    try {
      const {
        data: { session },
      } = await db.auth.getSession()
      if (!session) throw Error()
      const response = await fetch(
        '/api/management/' + portalFor(role) + '/report.csv',
        {
          headers: { Authorization: 'Bearer ' + session.access_token },
          cache: 'no-store',
        },
      )
      if (
        !response.ok ||
        !response.headers.get('content-type')?.startsWith('text/csv')
      )
        throw Error()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(await response.blob())
      a.download = 'learnnova-report.csv'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    } catch {
      report('Report export unavailable. Check your access and the API server.')
    }
  }
  return (
    <>
      <button onClick={download}>Download CSV</button>
      {error && <p role="alert">{error}</p>}
    </>
  )
}
function Reports({ data }) {
  return (
    <section className="report">
      <div className="shelf"><h3><Layers/>{data.role==='super_admin'?'Platform analytics':'Group reports'}</h3><ExportReport role={data.role}/></div>
      <div className="metrics summary-grid">
       {Object.entries(data.report).filter(([key])=>key!=='role').map(([key,value])=>
        <Score key={key} label={key} value={value} icon={({Groups:Layers,Students:Users,Verified:ShieldCheck,Subjects:BookOpen,Materials:FileText})[key]||Clock}/>)}
      </div>
      <h3>Enrollment by group</h3>
      <p>Students are counted once. Verification totals count memberships across your groups.</p>
      <DataTable headers={['Institution','Program','Semester','Group','Verified','Applications']} rows={data.groups.map(g=>{
        const roster=data.members.filter(m=>m.cohort===g.id)
        return [g.id,g.institution,g.program,g.semester,g.name,<div className="verified">{roster.filter(m=>m.status==='verified').length}<Meter value={roster.length?100*roster.filter(m=>m.status==='verified').length/roster.length:0}/></div>,roster.length]
      })}/>
    </section>
  )
}
function Notifications({ data, uid }) {
  const key = 'ln-notices-' + uid
  const [seen, setSeen] = useState(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(key) || '[]')
      return new Set(Array.isArray(ids) ? ids : [])
    } catch { return new Set() }
  })
  const unread = data.announcements.filter(post => !seen.has(post.id))
  const [temporary, warn] = useState(false)
  function markRead() {
    const ids = data.announcements.map(post => post.id)
    setSeen(new Set(ids))
    try { localStorage.setItem(key, JSON.stringify(ids)) }
    catch { warn(true) }
  }
  return (
    <section aria-label="Campus notifications" className="campus-inbox">
      <h3>Notifications</h3>
      <p role="status">{unread.length ? unread.length + ' unread announcements' : 'No unread announcements'}</p>
      {unread.slice(0, 3).map(post => (
        <p key={post.id}>
          <strong>{data.groups.find(g => g.id === post.cohort)?.name}</strong>{' '}
          {post.body.slice(0, 140)}{post.body.length > 140 ? '...' : ''}
        </p>
      ))}
      {unread.length > 0 && <>
        <small>Full announcements appear under each group.</small>{' '}
        <button type="button" onClick={markRead}>Mark all as read on this device</button>
      </>}
      {temporary && <p role="alert">Read status is temporary. Browser storage is unavailable.</p>}
    </section>
  )
}
function News({ data, group, save, staff }) {
  const posts = data.announcements.filter((n) => n.cohort === group.id)
  if (!staff && !posts.length) return null
  return (
    <article>
      <h4>Announcements</h4>
      {staff && (
        <Form
          label="Publish"
          action={save((v) =>
            table('announcements').insert({ ...v, cohort: group.id }),
          )}
        >
          <textarea
            required
            name="body"
            aria-label="Announcement"
            maxLength={2000}
          />
        </Form>
      )}
      {!posts.length && <p>No announcements for this group yet.</p>}
      {posts.map((n) => (
        <div key={n.id}>
          <small>{new Date(n.published).toLocaleString()}</small>
          <p>{n.body}</p>
          {staff && (
            <button
              onClick={() =>
                save(() =>
                  table('announcements')
                    .delete()
                    .eq('id', n.id)
                    .select()
                    .single(),
                )()
              }
            >
              Withdraw
            </button>
          )}
        </div>
      ))}
    </article>
  )
}
const groupTabs = ['Students', 'Materials', 'Announcements']
export function Management({ props, portal }) {
  const { data, run, busy } = props
  const [tab, choose] = useState('Overview')
  const [group, filter] = useState('')
  if (!portal || portalFor(data.role) !== portal)
    return <p role="alert">Access denied.</p>
  const platform = data.role === 'super_admin'
  const tabs = [
    'Overview',
    ...groupTabs,
    ...(data.role === 'teacher' ? [] : ['Academics']),
    ...(platform ? ['Users & roles', 'System & AI', 'Audit log'] : []),
  ]
  return (
    <div className="management">
      <Intro title={data.role==='teacher'?'Teacher Dashboard':dashboardTitle(portal)} subtitle={titles[data.role]+' / '+tab}>
       <button onClick={()=>run()}><RefreshCw size={17}/>Refresh</button>
      </Intro>
      <Tabs label="Management" items={tabs} value={tab} onChange={choose}/>
      <fieldset className="manage-grid" disabled={busy}>
        {tab === 'Overview' && (
          <>
            <Reports data={data} />
            {data.role === 'teacher' && <TeacherDashboard {...props} />}
          </>
        )}
        {platform && <PlatformDashboard {...props} tab={tab} />}
        {data.role === 'admin' && tab === 'Academics' && (
          <InstitutionDashboard {...props} />
        )}
        {groupTabs.includes(tab) && (
          <>
            <label>
              Group{' '}
              <select value={group} onChange={(e) => filter(e.target.value)}>
                <option value="">All groups</option>
                {data.groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.institution} / {g.semester} / {g.name}
                  </option>
                ))}
              </select>
            </label>
            {!data.groups.length && <p>No authorized groups.</p>}
            {tab==='Materials' && group && data.groups.filter(g=>g.id===group).map(g=><DraftStudio key={g.id} group={g}/>)}
            {data.groups
              .filter((g) => !group || group === g.id)
              .map((g) => (
                <Group {...props} key={g.id} group={g} tab={tab} />
              ))}
          </>
        )}
      </fieldset>
    </div>
  )
}

export default function Campus({ session, go, selection, portal = '' }) {
  return <CampusView key={JSON.stringify([session?.user?.id, session?.user?.is_anonymous, portal])}
    session={session} go={go} selection={selection} portal={portal} />
}

function CampusView({ session, go, selection, portal }) {
  const uid = session?.user?.is_anonymous ? null : session?.user?.id
  const [data, set] = useState(null),
    [busy, wait] = useState(false),
    [error, report] = useState('')
  const generation = React.useRef(0)
  async function run(job, form) {
    const version = ++generation.current
    wait(true)
    report('')

    try {
      if (job) {
        await job()
        form?.reset()
      }
      const role = await readCampusRole()
      if (portal && portalFor(role) !== portal) throw Error('Access denied.')
      const names = [
        'groups',
        'members',
        'subjects',
        'resources',
        'chapters',
        'announcements',
      ]
      if (portal && ['admin', 'super_admin'].includes(role))
        names.push('institutions', 'programs', 'semesters', 'roles')
      if (portal && role === 'super_admin')
        names.push('audit', 'settings', 'usage')
      const snapshot = portal
        ? await check(db.rpc('ln_report', { portal }))
        : null
      if (portal && snapshot?.role !== role) throw Error('Access denied.')
      const entries = await Promise.all(
        names.map(async (n) => {
          if (n !== 'audit' && n !== 'usage')
            return [n, await campusRows(table, n, check)]
          const q = table(n).select('*')
            .order(n === 'audit' ? 'event' : 'day', { ascending: false })
            .limit(100)
          return [n, await check(q)]
        }),
      )
      if (version === generation.current)
        set({ role, report: snapshot, ...Object.fromEntries(entries) })
    } catch (e) {
      if (version === generation.current) {
        set(null)
        report(e.message)
      }
    } finally {
      if (version === generation.current) wait(false)
    }
  }
  useEffect(() => {
    if (!uid) return
    const refresh = () => run()
    refresh()
    window.addEventListener('focus', refresh)
    return () => {
      generation.current++
      window.removeEventListener('focus', refresh)
    }
  }, [uid, portal])
  if (!uid)
    return (
      <><Intro title="My campus" subtitle="Find your institution and study group." icon={GraduationCap}/>
      <div className="focus-row"><section className="spotlight"><h2>Connect your account</h2><p>Sign in to request verification and view your shared materials.</p><button onClick={()=>go('account')}>Sign in</button></section>
      <section className="panel"><h3><ShieldCheck/>Enrollment</h3><p>Choose a program, semester and batch. After verification, your group's subjects and announcements appear here.</p></section></div></>
    )
  const save = (request) => (values, form) =>
    run(() => check(request(values)), form)
  const props = { data, save, run, uid, session, selection, busy, staff: !!portal }
  if (!data && !error) return <Skeleton label="Checking campus access"/>
  if (!data)
    return (
      <section className="panel">
        <p aria-live="polite" role={error ? 'alert' : 'status'}>
          {error}
        </p>
        {error && <button onClick={() => run()}>Retry</button>}
      </section>
    )
  if (portal)
    return (
      <>
        {busy && <p role="status">Checking access...</p>}
        <div hidden={busy}>
          <Management key={data.role} props={props} portal={portal} />
        </div>
      </>
    )
  return (
    <fieldset className="ln" disabled={busy}>
      <Intro title="My campus" subtitle="Browse groups, announcements and shared materials." icon={GraduationCap}/>
      <p>
        {titles[data.role]} | {uid}
      </p>
      <button onClick={() => run()}>Refresh</button>
      {busy && <p role="status">Refreshing campus...</p>}
      {data.role === 'student' && <Notifications data={data} uid={uid} />}
      <GroupBrowser {...props}/>
    </fieldset>
  )
}

function GroupBrowser(props){
 const {data,selection}=props
 const initial=data.groups.find(g=>g.id===selection?.group)
 const keys=['institution','program','semester','id']
 const [filters,set]=useState(()=>initial?keys.map(k=>initial[k]).concat(selection.subject||''):[])
 const change=(i,v)=>set([...keys.slice(0,i).map((_,j)=>filters[j]||''),v])
 let groups=data.groups
 const menus=keys.map((key,i)=>{
  const options=new Map(groups.map(g=>[g[key],key==='id'?g.name:g[key]]))
  if(filters[i])groups=groups.filter(g=>g[key]===filters[i])
  return <Field key={key} label={['Institution','Program','Semester','Group or batch'][i]}>
   <select value={filters[i]||''} onChange={e=>change(i,e.target.value)}>
    <option value="">All</option>{[...options].map(([v,n])=><option key={v} value={v}>{n}</option>)}
   </select></Field>
 })
 const ids=new Set(groups.map(g=>g.id))
 const subjects=data.subjects.filter(s=>ids.has(s.cohort))
 return <>
  <div className="vfilters">{menus}
   <Field label="Subject"><select value={filters[4]||''} onChange={e=>change(4,e.target.value)}>
    <option value="">All</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
   </select></Field>
  </div>
  {!groups.length&&<Empty>No matching groups.</Empty>}
  {groups.filter(g=>!filters[4]||subjects.some(s=>s.id===filters[4]&&s.cohort===g.id)).map(g=>
   <Group key={g.id} {...props} group={g} subjectId={filters[4]}/>)}
 </>
}
