// Events are append-only. Rebuild the notebook and review plan from the same evidence.
export function mergeEvents(...lists){
 return [...new Map(lists.flat().map(x=>[x.id,x])).values()]
  .sort((a,b)=>Date.parse(b.occurred)-Date.parse(a.occurred)||a.id.localeCompare(b.id))
}
export function summarize(recent){
 const latest=[...new Map([...recent].reverse().map(x=>[x.seed,x])).values()]
 const pending=latest.filter(x=>!['correct','reflection'].includes(x.result))
 const passed=latest.filter(x=>x.result==='correct').length
 const due=recent.length&&new Date(Date.parse(recent[0].occurred)+(pending.length?1:passed>=3?7:3)*86400000)
 return {pending,passed,due}
}
export async function exchange(db,uid,subject,local){
 const remote=[]
 let cursor
 for(;;){
  let query=db.from('ln_practice_events').select('*').eq('student',uid).eq('subject',subject).eq('revision',1).order('id').limit(250)
  if(cursor)query=query.gt('id',cursor)
  const {data,error}=await query
  if(error)throw error
  if(!data.length)break
  remote.push(...data)
  cursor=data.at(-1).id
 }
 const seen=new Set(remote.map(x=>x.id))
 const pending=local.filter(x=>x.student===uid&&x.subject===subject&&!seen.has(x.id))
 for(let i=0;i<pending.length;i+=100){
  const {error}=await db.from('ln_practice_events').upsert(pending.slice(i,i+100),{onConflict:'student,id',ignoreDuplicates:true})
  if(error)throw error
 }
 return mergeEvents(local,remote)
}
