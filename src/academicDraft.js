export const dimensions=['educationLevel','version','academicYear','language','subject','source','rights']
export const lessonFields=['unit','topic','subtopic','concept','lesson','objective','explanation','example','problemFamily','practice','assessment','rubric']
export const scopeFields=['institution','program','semester','cohort']
export function scopeOf(group){
 return {institution:group.institution,program:group.program,semester:group.semester,cohort:group.id}
}
export function blankDraft(group){
 return {format:1,...scopeOf(group),...Object.fromEntries(dimensions.map(k=>[k,''])),lessons:[]}
}
export function validateDraft(raw,group){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>256000)throw Error('Use a JSON file up to 256 KB.')
 let doc
 try{doc=JSON.parse(raw)}catch{throw Error('Invalid JSON. Check the file format.')}
 const scope=scopeOf(group)
 if(doc?.format!==1||scopeFields.some(k=>!scope[k]||scope[k]!==doc[k]))throw Error('Format or group does not match.')
 function fields(record,keys,allowed=keys){
  if(!record||typeof record!=='object'||Object.keys(record).some(k=>!allowed.includes(k)))throw Error('Unexpected field in draft.')
  return Object.fromEntries(keys.map(k=>{
   const value=record[k]
   if(typeof value!=='string'||!value.trim()||value.length>4000)throw Error('Check '+k+' (1 to 4000 characters).')
   return [k,value.trim()]
  }))
 }
 const meta=fields(doc,dimensions,['format',...dimensions,...scopeFields,'lessons'])
 if(!Array.isArray(doc.lessons)||!doc.lessons.length||doc.lessons.length>100)throw Error('Include 1 to 100 lessons.')
 const ids=new Set()
 const lessons=doc.lessons.map(item=>{
  const entry=fields(item,['id',...lessonFields],['id',...lessonFields,'accepted'])
  if(Object.hasOwn(item,'accepted')){
   const a=item.accepted
   if(typeof a!=='string'||a.length>1000||a.split('|').length>10||a.split('|').some(x=>!x.trim()||x.trim().length>200))throw Error('Enter up to ten exact answers separated by |.')
   entry.accepted=a
  }
  if(!/^[\w-]{1,80}$/.test(entry.id)||ids.has(entry.id))throw Error('Invalid or repeated lesson ID.')
  ids.add(entry.id)
  return entry
 })
 return {format:1,...scope,...meta,lessons}
}
