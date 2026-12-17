import Tutor,{ask,MathText} from './Tutor.jsx'
﻿import React,{useEffect,useState} from 'react'
import {supabase as db} from './supabase.js'
import './campus.css'

async function check(request){
 const {data,error}=await request
 if(error) throw Error(error.code==='PGRST205'?'Campus setup pending. Ask your administrator about the V8 migration.':error.message)
 return data
}
const table=name=>db.from('ln_'+name)
function Entry({fields,action,label,children}){
 return <form onSubmit={e=>{
  e.preventDefault()
  const form=e.currentTarget
  action(Object.fromEntries(new FormData(form)),form)
 }}>
 {fields.map(name=><input key={name} required name={name} aria-label={name} placeholder={name} pattern=".*\S.*" maxLength={80}/>)}{children}
 <button>{label}</button></form>
}
export default function Campus({session}){
 const uid=session?.user.id
 const [data,set]=useState(null),[busy,wait]=useState(false),[error,report]=useState('')
 const bucket=()=>db.storage.from('ln-v8')
 async function run(job,form){
  wait(true);report('')
  try{
   if(job){await job();form?.reset()}
   const [role,groups,members,subjects,files,roles]=await Promise.all([
    check(db.rpc('ln_role')),
    ...['groups','members','subjects','resources','roles'].map(n=>check(table(n).select('*')))
   ])
   set({role,groups,members,subjects,files,roles})
  }catch(e){report(e.message)}finally{wait(false)}
 }
 useEffect(()=>{if(uid)run()},[uid])
 if(!uid)return <p className="panel">Sign in under Account & backup to join a BIT group.</p>
 const save=request=>(values,form)=>run(()=>check(request(values)),form)
 const admin=['admin','super_admin'].includes(data?.role)
 async function upload(subject,file){
  if(!['application/pdf','image/png','image/jpeg'].includes(file.type)||file.size>10485760||!file.size)throw Error('Choose a PDF, PNG or JPEG up to 10 MB.')
  const id=crypto.randomUUID()
  await check(table('resources').insert({id,title:file.name,subject}))
  try{await check(bucket().upload(subject+"/"+id,file))}
  catch(e){await check(table('resources').delete().eq('id',id));throw e}
 }
 return <fieldset className="ln" disabled={busy}>
 <h2>BIT · {data?.role.replace('_',' ')} dashboard</h2>
 <small>Your account ID · {uid}</small>
 <button onClick={()=>run()}>{busy?'Loading…':'Refresh'}</button>
 {error&&<p role="alert">{error}</p>}
 {data?.role==='super_admin'&&<section><h3>Account access</h3>
 <Entry fields={['user_id']} label="Set role" action={save(v=>v.role==='student'?table('roles').delete().eq('user_id',v.user_id):data.roles.some(x=>x.user_id===v.user_id)?table('roles').update({role:v.role}).eq('user_id',v.user_id):table('roles').insert(v))}>
 <select name="role" aria-label="Role">{['teacher','admin','super_admin','student'].map(x=><option key={x}>{x}</option>)}</select></Entry></section>}
 {admin&&<section><h3>BIT groups</h3>
 {data.roles.map(x=><p key={x.user_id}>{x.role} · {x.user_id}</p>)}
 <Entry fields={['institution','name']} label="Create group" action={save(v=>table('groups').insert(v))}/></section>}
 {data&&!data.groups.length&&<p>No groups have been created yet.</p>}
 {data?.groups.map(g=>{
 const staff=admin||(data.role==='teacher'&&g.teacher===uid)
 const roster=data.members.filter(m=>m.cohort===g.id)
 const status=roster.find(m=>m.student===uid)?.status
 return <section key={g.id}><h3>{g.institution} · {g.name}</h3>
 {admin&&<Entry fields={[]} label="Assign teacher" action={save(v=>table('groups').update({teacher:v.teacher||null}).eq('id',g.id))}>
 <select key={g.teacher} name="teacher" aria-label="Teacher" defaultValue={g.teacher||''}><option value="">Unassigned</option>
 {data.roles.filter(x=>x.role==='teacher').map(x=><option key={x.user_id}>{x.user_id}</option>)}</select></Entry>}
 {data.role==='student'&&(status?<p>Verification · {status}</p>:<Entry fields={['registration']} label="Request verification" action={save(v=>table('members').insert({...v,student:uid,cohort:g.id}))}/>)}
 {staff&&<><h4>Students ({roster.length})</h4>
 {roster.map(m=><p key={m.student}>{m.registration} · {m.student} · {m.status}
 {['verified','rejected'].filter(x=>x!==m.status).map(x=><button key={x} onClick={()=>run(()=>check(table('members').update({status:x}).match({cohort:g.id,student:m.student})))}>{x==='verified'?'Verify':'Reject'}</button>)}</p>)}
 <Entry fields={['name']} label="Add subject" action={save(v=>table('subjects').insert({...v,cohort:g.id}))}/></>}
 {data.subjects.filter(s=>s.cohort===g.id).map(s=><article key={s.id}><h4>{s.name}</h4>
 {staff&&<><Entry fields={['name']} label="Rename subject" action={save(v=>table('subjects').update(v).eq('id',s.id))}/>
 <Entry fields={[]} label="Upload privately" action={({file},form)=>run(()=>upload(s.id,file),form)}><input required type="file" name="file" accept="application/pdf,image/png,image/jpeg"/></Entry></>}
 {data.files.filter(f=>f.subject===s.id).map(f=><div key={f.id}>
 <button onClick={()=>run(async()=>{
 const blob=await check(bucket().download(f.subject+"/"+f.id))
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.title.replace(/[^a-zA-Z0-9_-]/g,"_")+({"application/pdf":".pdf","image/jpeg":".jpg","image/png":".png"}[blob.type]||".bin");a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })}>Download · {f.title}</button>
 {staff&&uid===f.owner_id&&<button onClick={()=>{if(window.confirm("Send this document to Gemini for transcription and classification? The result will be visible to the group."))run(()=>ask({resource:f.id}))}}>Scan & classify</button>}
 {f.category&&<details><summary>{f.category}</summary><MathText text={f.transcript}/><Tutor documentId={f.id} session={session}/></details>}
 </div>)}</article>)}</section>})}</fieldset>
}
