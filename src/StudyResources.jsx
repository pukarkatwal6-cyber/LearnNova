import {MathText} from './Tutor.jsx'
import {equations} from './equations.js'
import React,{useMemo,useState} from 'react';
import {BookOpen,ChevronRight,Download,FileText,ExternalLink,Printer,Search,Copy,Check} from 'lucide-react';
import {formulaGroups,formulaCount,findFormulas} from './formulas.js';
import './resources.css';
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
export function FormulaLibrary({openLesson}){
 const [query,Q]=useState(''),[topic,T]=useState('all'),[copied,C]=useState('');
 const groups=useMemo(()=>findFormulas(query,topic),[query,topic]);
 const shown=groups.reduce((n,g)=>n+g.items.length,0);
 const chooseTopic=id=>{T(id);Q('');window.scrollTo({top:0,behavior:'instant'})};
 async function copy(item){try{await navigator.clipboard.writeText(item.formula);C(item.name);setTimeout(()=>C(''),1500)}catch{C('Clipboard unavailable; select and copy the formula manually.')}}
 return <div className="formula-library"><div className="page-title"><h1>Mathematics formula library</h1><p>Core formulas for all eight Mathematics I units, plus algebra and trigonometry foundations.</p></div>
 <div className="formula-tools">
  <label className="formula-search"><span>Search formulas</span><div><Search size={18}/><input type="search" value={query} onChange={e=>Q(e.target.value)} placeholder="e.g. determinant, Euler, polar..." /></div></label>
  <label>Topic<select value={topic} onChange={e=>T(e.target.value)}><option value="all">All topics</option>{formulaGroups.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
  <button className="secondary" onClick={()=>window.print()}><Printer size={17}/> Print reference</button>
 </div>
 <div className="formula-count"><span>{shown} of {formulaCount} reference entries</span>{(query||topic!=='all')&&<button className="text-btn" onClick={()=>{Q('');T('all')}}>Clear filters</button>}</div>
 <div className="formula-layout"><aside className="formula-index"><h3>Contents</h3><button className={topic==='all'?'active':''} onClick={()=>chooseTopic('all')}>All topics</button>{formulaGroups.map((g,i)=><button key={g.id} className={topic===g.id?'active':''} onClick={()=>chooseTopic(g.id)}><span>{i===0?'Basics':'Unit '+i}</span>{g.title}</button>)}</aside>
 <div className="formula-results">
 {groups.length===0&&<div className="panel empty"><Search size={28}/><h3>No formulas found</h3><p>Try a shorter term, or select all topics.</p><button className="secondary" onClick={()=>{Q('');T('all')}}>Reset search</button></div>}
 {groups.map(g=><section className="formula-group" key={g.id}><div className="formula-group-heading"><h2>{g.title}</h2><button className="text-btn" onClick={()=>openLesson(g.id)}>Related lesson <ChevronRight size={16}/></button></div>
 {g.items.map(item=><article className="formula-entry" key={item.name}><div className="formula-entry-name"><h3>{item.name}</h3><button className="icon-btn formula-copy" aria-label={'Copy '+item.name} title="Copy formula" onClick={()=>copy(item)}>{copied===item.name?<Check size={17}/>:<Copy size={17}/>}</button></div><div className="formula-equation" style={{overflowX:"auto"}}>{equations.get(item.formula)?.map((tex,i)=><div key={i}><MathText text={"$"+tex+"$"}/></div>)||item.formula}</div><p>{item.use}</p><div className="formula-example"><b>Example</b> {item.example}</div></article>)}
 </section>)}
 </div></div><p role="status" className="resource-note">{copied&&copied.startsWith('Clipboard')?copied:copied?'Formula copied.':''}</p><p className="resource-note">This is a core revision reference, not an exhaustive textbook. For questions involving different conventions or special cases, consult the lesson or instructor.</p></div>
}
