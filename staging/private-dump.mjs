import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {load} from './config.mjs'
import {terminal} from './recovery-input.mjs'

const [file,bin,host]=process.argv.slice(2)
if(host!=='db.'+new URL(load().url).hostname || process.env.PGSSLMODE!=='verify-full' ||
 !process.env.PGSSLROOTCERT || process.env.PGOPTIONS!=='-c default_transaction_read_only=on')
 throw Error('Use staging/backup.ps1')
const io=terminal()
try{
 const password=await io.ask('Staging database password',true)
 if(!password)throw Error()
 const result=spawnSync(join(bin,'pg_dump.exe'),['-w','-Fc','--lock-wait-timeout=10s',
  '-h',host,'-p','5432','-U','postgres','-d','postgres','-f',file],
  {windowsHide:true,encoding:'utf8',env:{...process.env,PGPASSWORD:password}})
 if(result.status!==0){
  console.error(/certificate/i.test(result.stderr)?'Check staging CA.':
    /password authentication failed/i.test(result.stderr)?'Database password rejected.':'Database dump failed.')
  process.exitCode=1
 }
}catch{console.error('Private backup cancelled.');process.exitCode=1}
finally{io.close()}
