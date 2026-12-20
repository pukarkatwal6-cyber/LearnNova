export function mapUnits(subject, outline, lessons, labs) {
 const byId = new Map(lessons.filter(l=>l.subject===subject).map(l=>[l.id,l]))
 const used = new Set()
 const units = outline.map(([page,title,ids,scope],i)=>{
  const links = ids.map(id=>{
   const item=byId.get(id)
   if (!item) throw Error('Unknown or cross-subject lesson '+id)
   used.add(id)
   return item
  })
  return {number:i+1,page,title,scope,links,labs:labs.filter(l=>ids.includes(l[3])).map(l=>l[1])}
 })
 return {units,extra:[...byId.values()].filter(l=>!used.has(l.id))}
}
