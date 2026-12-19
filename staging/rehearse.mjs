import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, writeFileSync, unlinkSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'node:net'
import assert from 'node:assert/strict'
import {inspect} from './inventory.mjs'
import {createHash} from 'node:crypto'
import {dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
export async function rehearse(file){
const manifest=await inspect(file,'C:/Program Files/PostgreSQL/19/bin')
assert.equal(manifest.sha256,JSON.parse(readFileSync(file+'.inventory.json')).sha256)

// Use only a newly initialized, password-protected loopback cluster.
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key)))
const dir = mkdtempSync(join(dirname(file),'isolated-'))
const cluster = join(dir, 'db')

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
    env, input, encoding: 'utf8', windowsHide: true, maxBuffer:128*1024*1024, timeout: 120000,
  })
  if (result.status !== 0)
    throw Error(tool+' failed')
  return result.stdout?.replaceAll('\r\n','\n')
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
const options=['-D',cluster]
env.PGCLIENTENCODING='UTF8'
const evidence={archive:manifest.sha256,tables:0,rows:0,scope:'COPY data only, text columns'}
run('pg_ctl',[...options,'-l',join(dir,'server.log'),'-o','-h 127.0.0.1 -p '+port,'-w','start'])
try{
 assert.equal(query('postgres','show data_directory').trim().replaceAll('\\','/').toLowerCase(),cluster.replaceAll('\\','/').toLowerCase())
 const entries=run('pg_restore',['-l',file]).split('\n').filter(x=>/ TABLE DATA (public|auth|storage) /.test(x))
 assert.ok(entries.length>=5)
 for(const line of entries){
  const [,schema,table]=line.match(/ TABLE DATA (public|auth|storage) ([a-z_][a-z_0-9]*) /)||[]
  assert.ok(table)
  const dump=run('pg_restore',['-a','-n',schema,'-t',table,'-f','-',file]).split('\n')
  const headers=dump.filter(x=>x.startsWith('COPY '))
  assert.equal(headers.length,1)
  const start=dump.indexOf(headers[0])+1,end=dump.indexOf('\\.',start)
  assert.ok(start>0&&end>=start)
  const rows=dump.slice(start,end)
  const count=headers[0].split(' (')[1].split(') FROM stdin;')[0].split(', ').length
  assert.ok(count<=1600&&rows.every(x=>x.split('\t').length===count))
  // Only locally generated SQL. PostgreSQL COPY treats input as data until the end marker.
  const name='recovered_'+evidence.tables
  const columns=Array.from({length:count},(_,i)=>'c'+i+' text').join(',')
  const input=['create table '+name+' ('+columns+');','copy '+name+' from stdin;',...rows,'\\.','copy '+name+' to stdout;',''].join('\n')
  const output=query('postgres',input)
  const hash=x=>createHash('sha256').update(x).digest('hex')
  if(hash(output)!==hash(rows.length?rows.join('\n')+'\n':''))throw Error('COPY mismatch')
  evidence.tables++
  evidence.rows+=rows.length
 }
}finally{
 run('pg_ctl',[...options,'-m','fast','-w','stop'])
}
writeFileSync(join(dir,'evidence.json'),JSON.stringify({...evidence,at:new Date().toISOString()}),{flag:'wx'})
console.log('Isolated text data round trip passed',evidence.tables,'tables',evidence.rows,'rows')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{await rehearse(process.argv[2])}
 catch{console.error('Isolated rehearsal incomplete. Check archive, local cluster and inventory.');process.exitCode=1}
}
