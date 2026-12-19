import React,{useState} from 'react'
import {catalog,question,assess} from './questions.js'
import {useAttempts} from './useAttempts.js'

export default function PracticeEngine({subject,uid}){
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
 const latest=[...new Map([...recent].reverse().map(x=>[x.seed,x])).values()]
 const pending=latest.filter(x=>!['correct','reflection'].includes(x.result))
 const passed=latest.filter(x=>x.result==='correct').length
 const due=recent.length&&new Date(Date.parse(recent[0].occurred)+(pending.length?1:passed>=3?7:3)*86400000)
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
   <button className="secondary" onClick={()=>load(recent.reduce((n,x)=>Math.max(n,x.seed),index)+1)}>Next exercise</button>
   {misses.some(x=>x!==index)&&<button className="secondary" onClick={()=>load(misses.find(x=>x!==index))}>Retry a missed exercise</button>}
  </div>
 </details>
}
