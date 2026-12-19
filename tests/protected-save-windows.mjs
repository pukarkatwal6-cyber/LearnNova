// Real Windows ACLs, offline-only credentials, fresh ignored workspace.
import {execFileSync,spawn} from 'node:child_process'
import {mkdirSync,mkdtempSync,copyFileSync,renameSync,writeFileSync,readdirSync} from 'node:fs'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {read,save,preflight} from '../staging/protected-save.mjs'
import {replaceField} from '../staging/rotation.mjs'
import {accounts} from '../staging/bundle.mjs'

assert.equal(process.platform,'win32')
mkdirSync('.v8-check',{recursive:true})
const folder=mkdtempSync(resolve('.v8-check','private-save-test-'))
mkdirSync(resolve(folder,'staging'))
for(const name of ['private-temp.ps1','check-local.ps1','role-fields.mjs','config.mjs']){
 copyFileSync(resolve('staging',name),resolve(folder,'staging',name))
}
process.chdir(folder)
writeFileSync('.env.staging.local','STAGING_PROJECT_REF=demodemodemodemodemo\nSTAGING_PUBLISHABLE_KEY=sb_publishable_fixture')
writeFileSync('.env.local','VITE_SUPABASE_URL=https://different.supabase.co')
const id=randomUUID()
execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File','staging/private-temp.ps1',id])
const target='.env.staging.roles.local'
renameSync('.env.staging.roles.'+id+'.local',target)
const before=accounts.map(role=>'STAGING_'+role.toUpperCase()+'_PASSWORD="'+randomUUID()+'"').join('\r\n')
writeFileSync(target,before)
const next=replaceField(before,'owner',randomUUID())
preflight()
const holder=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',
 "$h=[IO.File]::Open('.env.staging.roles.local','Open','Read','Read');try{[Console]::WriteLine('locked');[Console]::ReadLine() | Out-Null}finally{$h.Dispose()}"],
 {windowsHide:true,stdio:['pipe','pipe','ignore']})
const exit=once(holder,'exit')
try{
 const output=await Promise.race([once(holder.stdout,'data'),exit])
 assert.match(String(output[0]),/locked/)
 assert.throws(()=>save(before,next),/locked/)
 assert.ok(read()===before)
}finally{holder.stdin.end('\n');await exit}
assert.throws(()=>save('stale',next),/changed during recovery/)
assert.ok(read()===before)
save(before,next)
assert.ok(read()===next)
assert.equal(readdirSync('.').filter(f=>f.startsWith('.env.staging.roles.')).length,1)
console.log('Windows protected save passed: lock denial, stale content refusal, same-directory replacement, private ACL and readback.')

