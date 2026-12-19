import {Sparkles,BookOpen,ShieldCheck} from 'lucide-react'
import React,{useState} from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import {findLessons} from './offlineTutor.js'
import {subjects,lessons} from './curriculum.js'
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
function Library({lesson,context,initial}){
 const [subject,choose]=useState(initial?.subject||context?.subject||subjects[0].id)
 const [query,type]=useState(initial?.question||context?.topic||'')
 const [search,run]=useState(initial?.question||context?.topic||'')
 const results=search?findLessons(subject,search):[]
 const first=results[0]
 return <section>
  <h3>Offline study library</h3>
  <p>Search the lessons on this device. Your question stays here. Results are saved teaching material, not generated answers.</p>
  <form onSubmit={e=>{e.preventDefault();run(query.trim())}}>
   <label>Course<select aria-label="Course" value={subject} onChange={e=>{choose(e.target.value);run('');type('')}}>
    {subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}<option value="foundation">Foundations</option>
   </select></label>
   <label>Find a topic<textarea aria-label="Find a topic" maxLength={1500} value={query} onChange={e=>type(e.target.value)} placeholder="Enter a topic or question"/></label>
   <button disabled={!query.trim()}>Search lessons</button>
  </form>
  <p role="status">{search&&(first?'Closest lesson · '+first.title:'No matching lesson. Try a course term or browse below.')}</p>
  {first&&<article key={first.id} className="answer">
   <MathText text={first.concept}/>
   {first.nepali&&<details><summary>Nepali notes</summary><p lang="ne">{first.nepali}</p></details>}
   <h4>Worked example</h4><MathText text={first.example}/>
   <ol>{first.steps.map((step,i)=><li key={i}><MathText text={step}/></li>)}</ol>
   <h4>Check your understanding</h4><MathText text={first.paper}/>
   <details><summary>Hint</summary><MathText text={first.hint}/></details>
   <details><summary>Compare your solution</summary><MathText text={first.solution}/></details>
  </article>}
  <h4>{first?'Related lessons':'Browse this course'}</h4>
  {(first?results:lessons.filter(x=>x.subject===subject)).map(x=><button className="secondary" key={x.id} onClick={()=>lesson(x.id)}>{x.title}</button>)}
 </section>
}

export default function Tutor({session,lesson,documentId,go,context}){
 const offline=import.meta.env.LN_OFFLINE_STUDY==='true'
 const [busy,set]=useState(false),[reply,show]=useState(null)
 async function submit(e){
 e.preventDefault()
 const values=Object.fromEntries(new FormData(e.currentTarget))
 if(documentId)values.documentId=documentId
 set(true);show(null)
 try{show(await ask(values))}catch(e){show({error:e.message,initial:values})}finally{set(false)}
 }
 return <div className={documentId?'':'tutor-room'}><section className="panel ln vtutor" aria-busy={busy}><h2><Sparkles/>SUK AI Tutor</h2>
 {context?.example&&<section><h3>{context.topic}</h3><p>{context.example}</p><p>Offline study guide. Explain the first step in your own words, then apply it to a different example.</p></section>}
 {offline?(documentId?<p role="status">Document tutoring is unavailable. Your file stays private.</p>:<Library lesson={lesson} context={context}/>):<>
 {documentId?<p>Your question and matching excerpts from this file go to Gemini. Leave out personal information.</p>:<p>Verified students and authorized staff can ask about a study library lesson. Include the course topic in English for better matches. Questions go to Gemini. Leave out personal information.</p>}
 {!session?<button onClick={()=>go('account')}>Sign in to ask a question</button>:<form onSubmit={submit}>
 {!documentId&&<select defaultValue={context?.subject} name="subject" aria-label="Course">{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}<option value="foundation">Foundations</option></select>}
 <select name="language" aria-label="Answer language"><option>English</option><option>Nepali</option><option>Hindi</option></select>
 <textarea placeholder="What would you like to understand?" name="question" required maxLength={1500} rows={4} aria-label="Question"/>
 <button disabled={busy}>{busy?'Reading lessons…':'Ask SUK AI'}</button></form>}
 {busy&&<p role="status">Preparing your explanation...</p>}
 {reply?.error&&<p role="alert">{reply.error}</p>}
 {reply?.error&&!documentId&&<Library key={JSON.stringify(reply.initial)} lesson={lesson} initial={reply.initial}/>}
 {reply?.answer&&<div className="answer"><MathText text={reply.answer}/><h4>Retrieved sources | check the answer</h4>
 {reply.sources.map(s=>s.passage?<details key={s.start_at}><summary>{s.title} | character {s.start_at}</summary>{s.passage}</details>:<button key={s.id} onClick={()=>lesson(s.id)}>{s.title}</button>)}</div>}</>}</section>
 {!documentId&&!offline&&<div className="rail"><section className="panel"><h3><BookOpen/>Study with SUK</h3><p>Include the unit and the step you are stuck on. Check the retrieved sources alongside your answer.</p><button className="secondary" onClick={()=>go('subjects')}>Open courses</button></section><section className="panel"><h3><ShieldCheck/>Campus access</h3><p>Usage depends on verification and the limits set by your platform administrator.</p><button className="text-btn" onClick={()=>go('campus')}>My campus</button></section></div>}</div>
}
