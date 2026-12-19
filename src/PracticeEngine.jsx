import React,{useState} from 'react'
import {catalog,question,assess,nextSeed} from './questions.js'
import {summarize} from './attempts.js'
import {useAttempts} from './useAttempts.js'

export default function PracticeEngine({subject,uid,go}){
 const [index,setIndex]=useState(0)
 const [answer,setAnswer]=useState('')
 const [attempts,setAttempts]=useState(0)
 const [done,finish]=useState(false)
 const [misses,setMisses]=useState([])
 const [family,choose]=useState(0)
 const [level,difficulty]=useState('guided')
 const [reason,explain]=useState('')
 const {history,record,status}=useAttempts(uid,subject)
 if(!catalog[subject])return null
 const task=question(subject,family,level,index)
 const recent=history.filter(x=>x.family===family&&x.level===level)
 const weak=catalog[subject].flatMap(({name},f)=>['guided','challenge'].map(mode=>{
  const summary=summarize(history.filter(x=>x.family===f&&x.level===mode))
  return {name,f,mode,...summary}
 })).filter(x=>x.pending.length&&(x.f!==family||x.mode!==level)).sort((a,b)=>b.pending.length-a.pending.length)[0]
 const {pending,passed,due}=summarize(recent)
 function load(i){
  setIndex(i);setAnswer('');finish(false);setAttempts(0)
 }
 function check(){
  const result=assess(task,answer)
  explain(result)
  record({seed:index,family,level,result})
  if(['reflection','correct'].includes(result)){
   finish(true)
   setMisses(misses.filter(x=>x!==index))
  }else{
   setAttempts(attempts+1)
   if(!misses.includes(index))setMisses([...misses,index])
  }
 }
 return <details className="panel course-guide">
  <summary>Supplementary practice</summary>
  <p>Original exercises · no course credit · {status}</p>
  {weak&&<button className="secondary" onClick={()=>{choose(weak.f);difficulty(weak.mode);setMisses([]);load(weak.pending[0].seed)}}>
   Review {weak.name} · {weak.pending.length} missed
  </button>}
  <label>Practice focus<select value={family} onChange={e=>{choose(+e.target.value);setMisses([]);load(0)}}>
   {catalog[subject].map(({name},i)=><option key={name} value={i}>{name}</option>)}
  </select></label>
  <label>Difficulty<select value={level} onChange={e=>{difficulty(e.target.value);setMisses([]);load(0)}}>
   <option value="guided">Guided</option><option value="challenge">Challenge</option>
  </select></label>
  {level==='guided'&&<details><summary>Worked example</summary>{task.example}</details>}
  {!!recent.length&&<details><summary>Practice history ({recent.length}) · {pending.length} to retry</summary>
   <p>{task.criteria?'Ungraded reflections':passed+' exercises solved'} · Review by {due.toLocaleDateString()}</p>
   <p>{pending.length?'Revisit a missed question with the hint.':passed>=3?'Try another focus or challenge level.':'Try another example.'}</p>
   {pending.map(x=><button key={x.id} onClick={()=>load(x.seed)}>Retry #{x.seed+1} · {x.result}</button>)}
   {recent.slice(0,10).map(x=><p key={x.id}>#{x.seed+1} · {x.result} · {new Date(x.occurred).toLocaleString()}</p>)}
  </details>}
  <div className="guide-check" key={index}>
   <p style={{whiteSpace:'pre-wrap'}}>{task.prompt}</p>
   <details key={family+level+index}><summary>Study guidance</summary>
    <p>{task.hint||task.criteria[0]}</p>
    <details><summary>Apply the idea</summary><p>{task.example}</p></details>
    <button className="secondary" onClick={()=>go('suk',{subject,topic:catalog[subject][family].name,example:task.example})}>Open SUK study guide</button>
   </details>
   <label>Your response
    {task.options?<select disabled={done} value={answer} onChange={e=>setAnswer(e.target.value)}>
     <option value="">Choose an answer</option>{task.options.map(o=><option key={o}>{o}</option>)}
    </select>:<textarea rows={task.criteria?5:2} disabled={done} maxLength={3000} value={answer} onChange={e=>setAnswer(e.target.value)}/>}
   </label>
   {!done&&<button className="secondary" disabled={!answer.trim()} onClick={check}>{task.criteria?'Review against rubric':'Check response'}</button>}
   <div role="status">
    {done&&<><h4>{task.criteria?'Self-review · ungraded':'Correct'}</h4>
     {task.criteria?.map(c=><label key={c}><input type="checkbox"/>{c}</label>)}
     <p style={{whiteSpace:'pre-wrap'}}>{task.solution}</p></>}
    {!done&&attempts>0&&<p>Try again. {reason==='format'?'Enter a number or fraction with a nonzero denominator.':reason==='misconception'?'Check the operation and units. ':''} {task.hint}</p>}
    {!done&&attempts>1&&<details><summary>Show reasoning</summary>{task.solution}</details>}
   </div>
   {done&&task.criteria&&<button className="secondary" onClick={()=>finish(false)}>Revise response</button>}
   <button className="secondary" onClick={()=>load(nextSeed(subject,family,level,recent,index))}>Next exercise</button>
   {misses.some(x=>x!==index)&&<button className="secondary" onClick={()=>load(misses.find(x=>x!==index))}>Retry a missed exercise</button>}
  </div>
 </details>
}
