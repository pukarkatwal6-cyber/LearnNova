import {BookOpen} from 'lucide-react'
import React,{useState} from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import {findLessons} from './offlineTutor.js'
import {subjects,lessons} from './curriculum.js'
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
  <p>Search the lessons on this device. Your question stays here. SUK finds written lessons and examples. It does not generate answers or use external AI.</p>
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

export default function Tutor({lesson,context}){
 return <section className="panel ln vtutor"><h2><BookOpen/>SUK Study Assistant</h2>
 {context?.example&&<section><h3>{context.topic}</h3><p>{context.example}</p></section>}
 <Library lesson={lesson} context={context}/></section>
}
