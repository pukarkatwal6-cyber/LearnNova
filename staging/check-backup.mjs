import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

// Never execute archive SQL. Project only user IDs and progress into RAM.
// This exact archive was fingerprinted at the first local inspection.
const archive = 'D:/LearnNova_Backups/LearnNova_Pre_V8.backup'
const expected = '61fa80765fe682d0a2f4137278e777dcf07c225e7459bc95c584cbe995f95a25'
const db = new PGlite()
function restore(args) {
  const result = spawnSync('C:/Program Files/PostgreSQL/19/bin/pg_restore.exe',
    [...args,archive], {windowsHide:true,encoding:'utf8',maxBuffer:32*1024*1024})
  if (result.status !== 0) throw Error()
  return result.stdout.replaceAll('\r\n','\n')
}
function copy(schema, table) {
  const data = restore(['-a','-n',schema,'-t',table,'-f','-']).split('\n')
  const index = data.findIndex(s => s.startsWith('COPY '+schema+'.'+table+' ('))
  const end = data.indexOf('\\.',index+1)
  if (index<0 || end<0) throw Error()
  return { columns:data[index].split('(')[1].split(')')[0].split(', '), lines:data.slice(index+1,end) }
}
let step = 'checksum'
try {
  if (createHash('sha256').update(readFileSync(archive)).digest('hex') !== expected) throw Error()
  step = 'archive decode'
  restore(['--file=NUL'])
  step = 'ID projection'
  const users = copy('auth','users')
  const ids = users.lines.map(line=>line.split('\t')[users.columns.indexOf('id')])
  if (!ids.length || ids.some(id=>!/^[0-9a-f-]{36}$/.test(id))) throw Error()
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as $$select null::uuid$$;
    copy auth.users(id) from '/dev/blob';`, {blob:new Blob([ids.join('\n')+'\n'])})
  step = 'progress restore'
  const progress = copy('public','student_progress')
  if (progress.columns.join(',') !== 'user_id,progress,updated_at') throw Error()
  await db.exec(readFileSync('database/schema.sql','utf8'))
  await db.exec("copy public.student_progress(user_id,progress,updated_at) from '/dev/blob';",
    {blob:new Blob([progress.lines.map(line=>line+'\n').join('')])})
  const result = (await db.query('select count(*)::int n from student_progress join auth.users on id=user_id')).rows[0]
  if (result.n !== progress.lines.length) throw Error()
  console.log('Archive checksum and decode passed. In-memory account ID and progress restore matched all source rows and foreign keys.')
  if (!result.n) console.log('No progress rows in this archive.')
} catch {
  console.error('Backup check stopped at '+step+'. Record details suppressed.')
  process.exitCode=1
} finally { await db.close() }
