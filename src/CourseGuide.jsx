import React,{useId,useState} from 'react'
import {bitOutline} from './bitOutline.js'
import {mapUnits} from './coverage.js'
import {lessons} from './curriculum.js'
import {labCatalog} from './learningResources.js'
import './courseGuide.css'

function Checkpoint({item,open}) {
 const group=useId()
 const [answer,choose]=useState(null)
 return <section className="guide-check">
  <button className="secondary" onClick={()=>open(item.id)}>Study {item.title}</button>
  <details>
   <summary>Check your understanding</summary>
   <fieldset disabled={answer!==null}>
    <legend>{item.quiz}</legend>
    {item.options.map((label,i)=><label key={i}>
     <input type="radio" name={group} checked={answer===i} onChange={()=>choose(i)}/> {label}
    </label>)}
   </fieldset>
   <div role="status">{answer!==null&&<>
    <strong>{answer===item.correct?'Correct.':'Review this idea.'}</strong> {item.why}
    <p>{answer===item.correct?'Try on paper: '+item.paper:'Review the worked example: '+item.example}</p>
   </>}</div>
   {answer!==null&&<button className="secondary" onClick={()=>choose(null)}>Try again</button>}
  </details>
 </section>
}

export default function CourseGuide({subject,open}) {
 const outline=bitOutline[subject]
 if(!outline)return null
 const {units,extra}=mapUnits(subject,outline,lessons,labCatalog)
 return <details className="panel course-guide">
  <summary>Syllabus guide &amp; self-checks</summary>
  <p>Draft based on BIT NEW COURSE.pdf. Course lessons may cover only part of a unit. Self-checks do not change your progress.</p>
  {units.map(u=><details key={u.number} className="guide-unit">
   <summary>{u.number}. {u.title} · page {u.page}</summary>
   <p>{u.scope}</p>
   {!u.links.length&&<p>No matching lesson yet. Ask your teacher for materials on this unit.</p>}
   {u.links.map(item=><Checkpoint key={item.id} item={item} open={open}/>)}
  </details>)}
  {extra.length>0&&<><h3>Additional lessons</h3>{extra.map(item=><Checkpoint key={item.id} item={item} open={open}/>)}</>}
 </details>
}
