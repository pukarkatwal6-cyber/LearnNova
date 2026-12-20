// Compare two independently exported private trees. No object paths in logs.
import {lstat,readFile,realpath} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve,relative,isAbsolute} from 'node:path'
import {pathToFileURL} from 'node:url'

async function digest(file){
 const h=createHash('sha256')
 for await(const bytes of createReadStream(file))h.update(bytes)
 return h.digest('hex')
}
function inside(root,file){
 const p=relative(root,file)
 return p&&!isAbsolute(p)&&!p.startsWith('..')
}
async function object(root,parts){
 let file=root
 for(const p of parts){
  if(!p||p==='.'||p==='..'||/[\\:*?"<>|\x00-\x1f]/.test(p)||/[. ]$/.test(p))throw Error()
  file=join(file,p)
  if((await lstat(file)).isSymbolicLink())throw Error()
 }
 if(!inside(root,await realpath(file))||!(await lstat(file)).isFile())throw Error()
 return file
}
export async function verifyFiles(archive,source,restored){
 const inventory=JSON.parse(await readFile(archive+'.inventory.json','utf8'))
 if(!Array.isArray(inventory.objects)||inventory.sha256!==await digest(archive))throw Error()
 const [a,b]=await Promise.all([realpath(source),realpath(restored)])
 if(a===b||inside(a,b)||inside(b,a))throw Error()
 const seen=new Set()
 let bytes=0
 for(const row of inventory.objects){
  if(row.bucket_id.includes('/'))throw Error()
  const parts=[row.bucket_id,...row.name.split('/')]
  const [x,y]=await Promise.all([object(a,parts),object(b,parts)])
  const [sx,sy]=await Promise.all([lstat(x,{bigint:true}),lstat(y,{bigint:true})])
  const key=parts.join('/').toLowerCase()
  if(seen.has(key)||sx.dev===sy.dev&&sx.ino===sy.ino||sx.size!==sy.size||await digest(x)!==await digest(y))throw Error()
  seen.add(key)
  bytes+=Number(sx.size)
 }
 return {matched:seen.size,bytes}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  const result=await verifyFiles(...process.argv.slice(2))
  console.log('Inventory-listed objects only. SHA-256 comparison:',result,'UTC',new Date().toISOString())
 }catch{console.error('Recovery comparison incomplete. Check archive, inventory, exported paths and bytes privately.');process.exitCode=1}
}
