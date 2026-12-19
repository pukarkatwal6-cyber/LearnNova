import React,{useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'

export function Button({children,...props}){return <button type="button" className="secondary" {...props}>{children}</button>}
export function Notice({children,error=false}){return <div className="notice" role={error?'alert':'status'}>{children}</div>}
export function Skeleton({label}){return <div className="vskeleton" role="status">{label}<i/><i/><i/></div>}
export function Card({children,...props}){return <section className="panel" {...props}>{children}</section>}
export function Field({label,children}){return <label className="vfield">{label}{children}</label>}
export function Tabs({items,value,onChange,label}){
 return <nav aria-label={label}>{items.map(item=><button type="button" aria-pressed={value===item} key={item} onClick={()=>onChange(item)}>{item}</button>)}</nav>
}
export function DataTable({headers,rows}){
 return <div className="vtable"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{rows.map(([id,...cells])=><tr key={id}>{cells.map((c,i)=><td key={i}>{c}</td>)}</tr>)}</tbody></table></div>
}
export function Empty({children}){return <div className="empty">{children}</div>}
function Confirm({message,finish}){
 const ref=useRef(null)
 useEffect(()=>{ref.current.showModal()},[])
 return <dialog ref={ref} aria-labelledby="decision" onCancel={()=>finish(false)}>
  <h2 id="decision">Confirm action</h2><p>{message}</p>
  <div className="actions"><Button onClick={()=>finish(false)}>Cancel</Button><button className="primary" onClick={()=>finish(true)}>Continue</button></div>
 </dialog>
}
export function confirmAction(message){
 return new Promise(resolve=>{
  const node=document.body.appendChild(document.createElement('div'))
  const root=createRoot(node)
  function finish(ok){node.querySelector('dialog')?.close();root.unmount();node.remove();resolve(ok)}
  root.render(<Confirm message={message} finish={finish}/>)
 })
}
