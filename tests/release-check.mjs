import {readFile,readdir,lstat} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'

const restricted=/(^|[\\/])(?:\.env(?:\..*)?|\.git|\.v8-check|node_modules|private-dump\.log)$|\.(?:backup|dump|pgpass|inventory\.json|pem|pfx|key|sql(?:\.gz)?|map)$/i
const tracked=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean)
if(tracked.some(p=>p!=='.env.example'&&!p.endsWith('.sql')&&restricted.test(p)))throw Error('Review restricted tracked files')
let total=0
const manuals=new Set(['student','teacher','admin','super_admin'].map(x=>'manuals/'+x+'.pdf'))
for(const p of await readdir('dist',{recursive:true})){
 const path=join('dist',p)
 const stat=await lstat(path)
 if(stat.isSymbolicLink()||restricted.test(p))throw Error('Unexpected release path')
 if(!stat.isFile())continue
 total++
 const name=p.replaceAll('\\','/')
 if(name.endsWith('.pdf')&&!manuals.delete(name)&&name!=='resources/bit-math-i-past-papers.pdf')throw Error('Unreviewed PDF')
 if(/\.(?:js|css|html|json|txt|svg)$/i.test(p)){
  const contents=await readFile(path,'utf8')
  if(/GEMINI_API_KEY|SUK_MODEL|STAGING_\w+_PASSWORD|generativelanguage\.googleapis|\/api\/suk|Revoke all staging sessions|sb_secret_[A-Za-z0-9_-]+|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(contents))throw Error('Restricted configuration or online tutor found in client build')
 }
}
if(manuals.size||!total)throw Error('Incomplete release bundle')
console.log(total,'files checked. Static checks only. Confirm existing paper distribution rights before publishing.')

