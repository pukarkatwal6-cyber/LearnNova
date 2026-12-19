import {MathText} from './Tutor.jsx'
import {equations} from './equations.js'
import React,{useMemo,useState} from 'react';
import {BookOpen,ChevronRight,Download,FileText,ExternalLink,Printer,Search,Copy,Check} from 'lucide-react';
import {formulaGroups,formulaCount,findFormulas} from './formulas.js';
import {useSaved} from './Workspaces.jsx'
import {Jump,Meter,Intro} from './Learning.jsx'
import {Calculator,Layers,Target,ListChecks,Play} from 'lucide-react'
const pdf=import.meta.env.BASE_URL+'resources/bit-math-i-past-papers.pdf';
export function PastPapers(){
 const [expanded,Expand]=useState(false);
 return <section className="past-paper panel">
  <div className="pdf-info"><div className="pdf-symbol"><FileText size={31}/><span>PDF</span></div><div><span className="resource-meta">Mathematics I · Uploaded collection</span><h2>BIT First Semester — Past Questions</h2><p>Original all-year question collection · 28 pages · 8.2 MB</p></div></div>
  <div className="actions"><a className="primary" href={pdf} target="_blank" rel="noopener noreferrer"><BookOpen size={17}/> Open PDF <ExternalLink size={14}/></a><a className="secondary" href={pdf} download="BIT_Mathematics_I_Past_Questions.pdf"><Download size={17}/> Download</a><button className="secondary" onClick={()=>Expand(v=>!v)}>{expanded?'Hide preview':'Preview here'}</button></div>
  <p className="resource-note">Use the PDF to attempt questions on paper. Open it in your browser to print selected pages. The collection is preserved as supplied; individual years and solutions have not been indexed.</p>
  {expanded&&<object className="past-pdf" data={pdf} type="application/pdf" aria-label="Original mathematics past question collection"><p>Your browser cannot display the embedded PDF. <a href={pdf} target="_blank" rel="noopener noreferrer">Open the original PDF</a>.</p></object>}
 </section>
}
export function FormulaLibrary({openLesson,go,uid}){
 const [query,Q]=useState(''),[topic,T]=useState('math-8'),[copied,C]=useState('');
 const groups=useMemo(()=>findFormulas(query,topic),[query,topic]);
 const shown=groups.reduce((n,g)=>n+g.items.length,0);
 const chooseTopic=id=>{T(id);Q('');window.scrollTo({top:0,behavior:'instant'})};
 async function copy(item){try{await navigator.clipboard.writeText(item.formula);C(item.name);setTimeout(()=>C(''),1500)}catch{C('Clipboard unavailable; select and copy the formula manually.')}}
 const [ticks,save]=useSaved('ln-formulas-'+uid,{})
 const [examples,show]=useState(false)
 const items=groups.flatMap(g=>g.items.map(item=>({...item,key:g.id+'-'+item.name})))
 const completed=items.filter(item=>ticks[item.key]).length
 const percent=items.length?Math.round(completed/items.length*100):0
 return <div className="formula-library">
 <Intro title="Formulas & Revision" subtitle="Key formulas, concepts and worked examples for Mathematics I." icon={Calculator}/>
 <nav className="steps">
  <button aria-pressed={!examples} onClick={()=>show(false)}>Formulas</button>
  <button onClick={()=>go('revision')}>Revision</button>
  <button aria-pressed={examples} onClick={()=>show(true)}>Worked examples</button>
  <button onClick={()=>go('notebook')}>Practice</button>
  <button onClick={()=>go('desk')}>Progress</button>
 </nav>
 <div className="workbench">
  <section className="panel outline"><h3><Layers/>Topics</h3>
   <input aria-label="Search formulas" type="search" placeholder="Search all formulas..." value={query} onChange={e=>{Q(e.target.value);T('all')}}/>
   <button onClick={()=>chooseTopic('all')}>All topics ? {formulaCount}</button>
   {formulaGroups.map((g,i)=><button key={g.id} aria-current={topic===g.id?'step':undefined} onClick={()=>chooseTopic(g.id)}><span>{i||'+'}</span>{g.title}</button>)}
  </section>
  <div><div className="panel shelf"><h2>{groups.length===1?groups[0].title:'Formula library'}</h2><div>Topic progress ? {percent}%<Meter value={percent}/></div></div>
  <div className="formula-results">
 {groups.length===0&&<div className="panel empty"><Search size={28}/><h3>No formulas found</h3><p>Try a shorter term, or select all topics.</p><button className="secondary" onClick={()=>{Q('');T('all')}}>Reset search</button></div>}
 {groups.map(g=><section className="formula-group panel" key={g.id}><div className="formula-group-heading"><h3>{groups.length===1?(examples?"Worked examples":"Key formulas"):g.title}</h3><button className="text-btn" onClick={()=>openLesson(g.id)}>Related lesson <ChevronRight size={16}/></button></div>
 {g.items.map(item=><article className="formula-entry" key={item.name}><div className="formula-entry-name"><h3>{item.name}</h3><button className="icon-btn formula-copy" aria-label={'Copy '+item.name} title="Copy formula" onClick={()=>copy(item)}>{copied===item.name?<Check size={17}/>:<Copy size={17}/>}</button></div><div className="formula-equation" style={{overflowX:"auto"}}>{equations.get(item.formula)?.map((tex,i)=><div key={i}><MathText text={"$"+tex+"$"}/></div>)||item.formula}</div><p>{item.use}</p><details open={examples}><summary>Example</summary>{item.example}</details></article>)}
 </section>)}
 </div></div>
 <div className="rail">
  <section className="panel"><h3><ListChecks/>Revision checklist</h3>
   <div className="check-scroll">{items.map(i=><label className="tick" key={i.key}><input type="checkbox" checked={!!ticks[i.key]} onChange={()=>save({...ticks,[i.key]:!ticks[i.key]})}/>{i.name}</label>)}</div>
   <Meter value={percent}/><small>{completed} / {shown} completed</small>
  </section>
  <section className="panel"><h3>Quick actions</h3>
   <Jump icon={Play} onClick={()=>go('notebook')}>Practice questions</Jump>
   <Jump icon={Printer} onClick={()=>window.print()}>Print reference</Jump>
   <Jump icon={Target} onClick={()=>go('exam')}>Take a quiz</Jump>
  </section>
 </div></div><p role="status" className="resource-note">{copied&&copied.startsWith('Clipboard')?copied:copied?'Formula copied.':''}</p><p className="resource-note">This is a core revision reference, not an exhaustive textbook. For questions involving different conventions or special cases, consult the lesson or instructor.</p></div>
}
