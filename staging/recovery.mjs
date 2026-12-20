import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, writeFileSync, unlinkSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:net'
import assert from 'node:assert/strict'
import {rehearse} from './rehearse.mjs'
import {inspect} from './inventory.mjs'
import { bundle } from './bundle.mjs'

// Use only a newly initialized, password-protected loopback cluster.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key)))
const dir = mkdtempSync(join(tmpdir(), 'learnnova-synthetic-'))
const cluster = join(dir, 'db')
const file = join(dir, 'synthetic.backup')
const bin = 'C:/Program Files/PostgreSQL/19/bin'
const port = await new Promise((resolve, reject) => {
  const listener = createServer().once('error', reject).listen(0, '127.0.0.1', () => {
    const { port } = listener.address()
    listener.close(() => resolve(String(port)))
  })
})
function run(tool, args, input) {
  const result = spawnSync(join(bin, tool + '.exe'), args, {
    stdio: tool === 'pg_ctl' ? 'ignore' : 'pipe',
    env, input, encoding: 'utf8', windowsHide: true, timeout: 60000,
  })
  if (result.status !== 0)
    throw Error(tool + ' failed: ' + (result.error?.code || result.stderr?.slice(-700) || 'see local server log'))
  return result.stdout?.trim()
}
const pw = join(dir, 'init')
const password = randomBytes(36).toString('hex')
writeFileSync(pw, password + '\n', { flag: 'wx' })
try {
  run('initdb', ['-D', cluster, '-U', 'ln_fixture', '-A', 'scram-sha-256', '--locale=C', '-E', 'UTF8', '--pwfile=' + pw])
} finally {
  unlinkSync(pw)
}
env.PGHOST = '127.0.0.1'
env.PGPORT = port
env.PGUSER = 'ln_fixture'
env.PGPASSWORD = password
const query = (db, sql) => run('psql', ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-d', db], sql)
const verify = db => query(db, `
 select count(*) from auth.users;
 select count(*) from public.ln_audit;
 select count(*) from pg_policies where schemaname in ('storage','public');
 select md5(string_agg(row_to_json(m)::text,',' order by student,cohort)) from public.ln_members m;
 select id as student from auth.users where email='lnv8-student@example.com' \\gset
 select id as admin from auth.users where email='lnv8-admin@example.com' \\gset
 set role authenticated;
 set test.uid=:'student';
 select ln_portal_role(), progress->>'name' from student_progress;
 select name from ln_subjects;
 set test.uid=:'admin';
 select ln_report('admin')->>'Groups',count(*) from student_progress;
`)
const options = ['-D', cluster]
console.log('Synthetic rehearsal directory', dir)
run('pg_ctl', [...options, '-l', join(dir, 'server.log'), '-o', '-h 127.0.0.1 -p ' + port, '-w', 'start'])
try {
  assert.equal(query('postgres', 'show data_directory').replaceAll('\\','/').toLowerCase(),
    cluster.replaceAll('\\','/').toLowerCase())
  query('postgres', 'create database fixture; create database recovered;')
  query('fixture', readFileSync('staging/mock.sql','utf8') + '\n' + await bundle())
  query('fixture',readFileSync('database/v9-campus.sql','utf8'))
  for(const name of ['curriculum','practice'])query('fixture',readFileSync('database/v10-'+name+'.sql','utf8'))
  query('fixture',"insert into storage.objects(bucket_id,name) select id,'synthetic/fixture.txt' from storage.buckets limit 1")
  const original = verify('fixture')
  assert.match(original.replaceAll('\r',''), /^4\n[1-9]\d*\n[1-9]\d*\n\w+\nstudent\|Demo learner\nDemo calculus\n2\|0$/)
  run('pg_dump', ['-Fc', '-f', file, 'fixture'])
  const manifest=await inspect(file,bin)
  writeFileSync(file+'.inventory.json',JSON.stringify(manifest),{flag:'wx'})
  await rehearse(file)
  assert.ok(manifest.objects.some(x=>x.name==='synthetic/fixture.txt'))
  run('pg_restore', ['--exit-on-error', '--single-transaction', '-d', 'recovered', file])
  assert.equal(verify('recovered'), original)
  assert.equal(query('recovered',"select count(*) from storage.objects where name='synthetic/fixture.txt'"),'1')
  assert.equal(query('recovered',"select count(*) from ln_outline cross join ln_practice_events"),'0')
  console.log('Verified synthetic PostgreSQL dump and restore, progress, policies, membership digest, audit counts and scoped views')
} finally {
  run('pg_ctl', [...options, '-m', 'fast', '-w', 'stop'])
}
