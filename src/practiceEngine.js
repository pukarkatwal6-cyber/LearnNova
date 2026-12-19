// Independent supplementary tasks. No student code is evaluated.
export function numberValue(raw){
 const s=raw.trim()
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\s*\/\s*[+-]?\d+)?$/.test(s))return null
 const [n,d=1]=s.split('/').map(Number)
 const v=n/d
 return Number.isFinite(v)&&Number.isFinite(d)&&Number.isSafeInteger(Math.trunc(n))&&Number.isSafeInteger(Math.trunc(d))?v:null
}
export function matches(input,expected){
 const v=numberValue(input)
 return v!==null&&Math.abs(v-expected)<1e-9
}
function numeric(prompt,value,solution,hint){return {prompt,value,solution,hint}}
function rubric(prompt,criteria,solution){return {prompt,criteria,solution}}
export const families={
 math(i){
  const a=2+i%7,b=1+Math.floor(i/7)%6,c=1+i%5,d=3+i%4
  return numeric('Find the determinant of the matrix with rows ('+a+', '+b+') and ('+c+', '+d+').',a*d-b*c,
   a+' × '+d+' − '+b+' × '+c+' = '+(a*d-b*c),'Subtract the product of the other diagonal from the main diagonal product.')
 },
 c(i){
  const n=3+i%8,k=1+Math.floor(i/8)%5
  return numeric('Trace this C fragment by hand. What is total after the loop?\nint total = 0;\nfor (int j = 1; j <= '+n+'; ++j) total += '+k+' * j;',k*n*(n+1)/2,
   Array.from({length:n},(_,j)=>k*(j+1)).join(' + ')+' = '+k*n*(n+1)/2,'Make a row for each j. Include the upper bound. This is a simulation.')
 },
 it(i){
  const n=2+i%9,k=2**(i%6+5)
  return numeric(n+' files each occupy '+k+' KiB. Ignoring overhead, how many MiB do they occupy together?',n*k/1024,
   n+' × '+k+' KiB ÷ 1024 = '+n*k/1024+' MiB','Add the file sizes first. One MiB equals 1024 KiB.')
 },
 soc(i){
  const data=['attendance','library borrowing','course activity','exam result'][i%4]
  const purpose=['target tutoring','measure participation','identify access barriers'][Math.floor(i/4)%3]
  return rubric('A college proposes sharing identifiable '+data+' records with an outside analyst to '+purpose+'. Argue for or against the proposal.',
   ['Identify two affected groups and their interests','Weigh one concrete benefit against a privacy or fairness risk','Propose a less intrusive alternative and defend your decision'],
   'Compare the stated benefit with the risk of labeling individuals. Could aggregate counts meet the goal? If individual support is essential, explain why, who needs access and when access ends. Either conclusion needs justification.')
 },
 comm(i){
  const doc=['lab report','seminar outline','reading summary','proposal'][i%4]
  const day=['Monday','Wednesday','Friday'][Math.floor(i/4)%3]
  return rubric('Write a concise email asking your instructor to review your '+doc+' before '+day+'.',
   ['Use a specific subject line and appropriate greeting','Name the document and request one concrete kind of feedback','State the deadline politely and include a closing'],
   'Subject: Feedback on my '+doc+' before '+day+'\nDear Instructor,\nCould you review the structure of my '+doc+' before '+day+'? I would like to revise the sequence of ideas.\nThank you,\n[Name]')
 }
}
