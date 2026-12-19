import React,{useState} from 'react'
import {families,matches} from './practiceEngine.js'

export default function PracticeEngine({subject}){
 const [index,setIndex]=useState(0)
 const [answer,setAnswer]=useState('')
 const [attempts,setAttempts]=useState(0)
 const [done,finish]=useState(false)
 const [misses,setMisses]=useState([])
 const generate=families[subject]
 if(!generate)return null
 const task=generate(index)
 function load(i){
  setIndex(i);setAnswer('');finish(false);setAttempts(0)
 }
 function check(){
  if(task.criteria||matches(answer,task.value)){
   finish(true)
   setMisses(misses.filter(x=>x!==index))
  }else{
   setAttempts(attempts+1)
   if(!misses.includes(index))setMisses([...misses,index])
  }
 }
 return <details className="panel course-guide">
  <summary>Supplementary practice</summary>
  <p>Original exercises · session only · no course credit</p>
  <div className="guide-check" key={index}>
   <p style={{whiteSpace:'pre-wrap'}}>{task.prompt}</p>
   <label>Your response
    <textarea rows={task.criteria?5:2} disabled={done} maxLength={3000} value={answer} onChange={e=>setAnswer(e.target.value)}/>
   </label>
   {!done&&<button className="secondary" disabled={!answer.trim()} onClick={check}>{task.criteria?'Review against rubric':'Check response'}</button>}
   <div role="status">
    {done&&<><h4>{task.criteria?'Self-review · ungraded':'Correct'}</h4>
     {task.criteria?.map(c=><label key={c}><input type="checkbox"/>{c}</label>)}
     <p style={{whiteSpace:'pre-wrap'}}>{task.solution}</p></>}
    {!done&&attempts>0&&<p>Try again. {task.hint}</p>}
    {!done&&attempts>1&&<details><summary>Show reasoning</summary>{task.solution}</details>}
   </div>
   {done&&task.criteria&&<button className="secondary" onClick={()=>finish(false)}>Revise response</button>}
   <button className="secondary" onClick={()=>load(index+1)}>Next exercise</button>
   {misses.some(x=>x!==index)&&<button className="secondary" onClick={()=>load(misses.find(x=>x!==index))}>Retry a missed exercise</button>}
  </div>
 </details>
}
