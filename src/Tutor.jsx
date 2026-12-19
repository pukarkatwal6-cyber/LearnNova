import {Sparkles,BookOpen,ShieldCheck} from 'lucide-react'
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
 if(text.includes('```'))return text.split('```').map((part,i)=>i%2?<pre key={i}><code>{part.replace(/^[a-z]+\n/i,'')}</code></pre>:<MathText key={i} text={part}/>)
 return text.split(/(\\\[[\s\S]+?\\\]|\\\(.+?\\\)|\$\$[^$]+\$\$|(?<!\\)\$(?!\s)(?:\\\$|[^$\n])+?\$)/g).map((part,i)=>{
 if(i%2===0)return part
 const displayMode=part.startsWith('$$')||part.startsWith('\\[')
 const n=displayMode||part.startsWith('\\(')?2:1
 try{return <span key={i} dangerouslySetInnerHTML={{__html:katex.renderToString(part.slice(n,-n),{trust:false,maxExpand:250,maxSize:10,displayMode})}}/>}
 catch{return part}
 })
}
export default function Tutor({session,lesson,documentId,go,context}){
 const [busy,set]=useState(false),[reply,show]=useState(null)
 async function submit(e){
 e.preventDefault()
 const values=Object.fromEntries(new FormData(e.currentTarget))
 if(documentId)values.documentId=documentId
 set(true);show(null)
 try{show(await ask(values))}catch(e){show({error:e.message})}finally{set(false)}
 }
 return <div className={documentId?'':'tutor-room'}><section className="panel ln vtutor" aria-busy={busy}><h2><Sparkles/>SUK AI Tutor</h2>
 {context?.example&&<section><h3>{context.topic}</h3><p>{context.example}</p><p>Offline study guide. Explain the first step in your own words, then apply it to a different example.</p></section>}
 {documentId?<p>Your question and matching excerpts from this file go to Gemini. Leave out personal information.</p>:<p>Verified students and authorized staff can ask about a study library lesson. Include the course topic in English for better matches. Questions go to Gemini. Leave out personal information.</p>}
 {!session?<button onClick={()=>go('account')}>Sign in to ask a question</button>:<form onSubmit={submit}>
 {!documentId&&<select defaultValue={context?.subject} name="subject" aria-label="Course">{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}<option value="foundation">Foundations</option></select>}
 <select name="language" aria-label="Answer language"><option>English</option><option>Nepali</option><option>Hindi</option></select>
 <textarea placeholder="What would you like to understand?" name="question" required maxLength={1500} rows={4} aria-label="Question"/>
 <button disabled={busy}>{busy?'Reading lessons…':'Ask SUK AI'}</button></form>}
 {busy&&<p role="status">Preparing your explanation...</p>}
 {reply?.error&&<p role="alert">{reply.error}</p>}
 {reply?.answer&&<div className="answer"><MathText text={reply.answer}/><h4>Retrieved sources | check the answer</h4>
 {reply.sources.map(s=>s.passage?<details key={s.start_at}><summary>{s.title} | character {s.start_at}</summary>{s.passage}</details>:<button key={s.id} onClick={()=>lesson(s.id)}>{s.title}</button>)}</div>}</section>
 {!documentId&&<div className="rail"><section className="panel"><h3><BookOpen/>Study with SUK</h3><p>Include the unit and the step you are stuck on. Check the retrieved sources alongside your answer.</p><button className="secondary" onClick={()=>go('subjects')}>Open courses</button></section><section className="panel"><h3><ShieldCheck/>Campus access</h3><p>Usage depends on verification and the limits set by your platform administrator.</p><button className="text-btn" onClick={()=>go('campus')}>My campus</button></section></div>}</div>
}
