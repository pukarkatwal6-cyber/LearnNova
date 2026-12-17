import React,{useState} from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import {subjects} from './curriculum.js'
import {supabase} from './supabase.js'

export async function ask(body){
 const {data:{session}}=await supabase.auth.getSession()
 if(!session)throw Error('Sign in again.')
 const r=await fetch('/api/suk',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('SUK AI server unavailable.')
 const data=await r.json()
 if(!r.ok)throw Error(data.error)
 return data
}
export function MathText({text}){
 return text.split(/(\$\$[^$]+\$\$|\$[^$\n]+\$)/g).map((part,i)=>{
 if(i%2===0)return part
 const n=part.startsWith('$$')?2:1
 try{return <span key={i} dangerouslySetInnerHTML={{__html:katex.renderToString(part.slice(n,-n),{trust:false,maxExpand:250,maxSize:10,displayMode:n===2})}}/>}
 catch{return part}
 })
}
export default function Tutor({session,lesson}){
 const [busy,set]=useState(false),[reply,show]=useState(null)
 async function submit(e){
 e.preventDefault()
 const values=Object.fromEntries(new FormData(e.currentTarget))
 set(true);show(null)
 try{show(await ask(values))}catch(e){show({error:e.message})}finally{set(false)}
 }
 return <section className="panel ln"><h2>SUK AI Tutor</h2>
 <p>Ask about a BIT lesson. Include the course topic in English for better matches. Questions go to Gemini. Leave out personal information.</p>
 {!session?<p>Sign in under Account & backup to ask a question.</p>:<form onSubmit={submit}>
 <select name="subject" aria-label="Course">{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}<option value="foundation">Foundations</option></select>
 <select name="language" aria-label="Answer language"><option>English</option><option>Nepali</option><option>Hindi</option></select>
 <textarea name="question" required maxLength={1500} rows={4} aria-label="Question"/>
 <button disabled={busy}>{busy?'Reading lessons…':'Ask SUK AI'}</button></form>}
 {reply?.error&&<p role="alert">{reply.error}</p>}
 {reply?.answer&&<div className="answer"><MathText text={reply.answer}/><h4>Retrieved lessons · check the answer</h4>
 {reply.sources.map(s=><button key={s.id} onClick={()=>lesson(s.id)}>{s.title}</button>)}</div>}</section>
}
