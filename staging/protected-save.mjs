import {execFileSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {readFileSync,renameSync,openSync,writeFileSync,closeSync,fsyncSync,lstatSync,unlinkSync} from 'node:fs'
import {InputError} from './recovery-input.mjs'

const file='.env.staging.roles.local'
export const read=()=>readFileSync(file,'utf8')
function check(value,message){
 if(!value)throw new InputError(message)
}
function local(script,...args){
 try{
  execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File','staging/'+script+'.ps1',...args],
   {windowsHide:true,stdio:'ignore'})
 }catch(e){
  if(script==='private-temp')throw new InputError('Could not create or verify a user-only staging file. No fallback to inherited access.')
  const reason={21:'The role file is open or locked. Close any app holding it and retry preflight.',
   22:'The role file is marked read-only. Review Windows file protection before continuing.',
   23:'Windows denied protected role file access. Review its owner and permissions.'}
  throw new InputError(reason[e.status]||'Role file check failed. Run staging/check-local.ps1 privately.')
 }
}
function single(path){
 const stat=lstatSync(path)
 check(stat.isFile()&&!stat.isSymbolicLink()&&stat.nlink===1,'Unexpected file or link. No write permitted.')
 return stat
}
function privateFile(){
 const nonce=randomUUID()
 const name='.env.staging.roles.'+nonce+'.local'
 local('private-temp',nonce)
 check(single(name).size===0,'Expected a new empty private file.')
 return {name,nonce}
}
function write(tmp,contents){
 const fd=openSync(tmp.name,'r+')
 try{writeFileSync(fd,contents,'utf8');fsyncSync(fd)}finally{closeSync(fd)}
 check(readFileSync(tmp.name,'utf8')===contents,'Private write verification failed.')
}
function replace(temp,target){
 try{renameSync(temp.name,target)}
 catch(e){
  if(['EBUSY','EACCES','EPERM'].includes(e.code))throw new InputError('Windows blocked atomic replacement. Close file locks and check delete/rename permissions. No in-place overwrite attempted.')
  throw new InputError('Atomic replacement failed. Original file retained.')
 }
}
function removeTemp(temp){
 // Only this invocation's newly created siblings are ever removed.
 if(!temp)return
 try{unlinkSync(temp.name)}catch(e){
  if(e.code!=='ENOENT')throw new InputError('A private temporary file could not be removed. Keep it protected and review the file lock.')
 }
}
export function preflight(){
 single(file)
 local('check-local','-RequireWritable')
 const target=privateFile()
 let temp
 try{
  temp=privateFile()
  write(temp,'synthetic atomic replacement check')
  replace(temp,target.name)
  temp=null
  single(target.name)
  local('private-temp',target.nonce,'-Inspect')
  check(readFileSync(target.name,'utf8')==='synthetic atomic replacement check','Replacement probe failed.')
 }finally{try{removeTemp(temp)}finally{removeTemp(target)}}
}
export function save(raw,next){
 const unchanged=()=>{
  single(file)
  local('check-local','-RequireWritable')
  check(read()===raw,'Role file changed during recovery. Reload it before retrying.')
 }
 unchanged()
 const temp=privateFile()
 let replaced=false
 try{
  write(temp,next)
  unchanged()
  replace(temp,file)
  replaced=true
 }finally{if(!replaced)removeTemp(temp)}
 try{
  single(file)
  local('check-local')
  check(read()===next,'File contents changed.')
 }catch{
  throw new InputError('Replacement completed but post-save verification failed. Compare the local entry before any retry. Do not rotate again.')
 }
}
