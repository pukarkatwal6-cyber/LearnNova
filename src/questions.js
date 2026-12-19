import {families,matches,numberValue} from './practiceEngine.js'

function number(prompt,value,hint,solution,example,trap){
 return {prompt,value,hint,solution,example,trap}
}
function choice(prompt,options,correct,hint,solution,example,i){
 const offset=i%options.length
 return {prompt,options:options.slice(offset).concat(options.slice(0,offset)),correct:options[correct],hint,solution,example}
}
const core={
 c:['Loop trace','Trace j from 1 through the inclusive bound. With a multiplier of 2 and bound 3 the running totals are 2, 6, 12.'],
 math:['Determinants','For rows (2, 1), (4, 3), the signed area scale is 2 × 3 − 1 × 4 = 2. A zero determinant means dependent rows.'],
 it:['Binary storage','Keep units attached. Four files of 512 KiB occupy 2048 KiB, or 2 MiB.'],
 soc:['Data ethics','Separate a goal from the proposed means. A count can reveal low attendance without identifying absentees. Check whether small groups remain identifiable.'],
 comm:['Email revision','Replace “Please check soon” with “Could you flag unclear terms by Thursday?” A concrete request gives the reader a task and a deadline.']
}
export const catalog=Object.fromEntries(Object.entries(core).map(([s,[name,example]])=>
 [s,[{name,make:i=>({example,...families[s](i)})}]]))
function add(s,name,make){catalog[s].push({name,make})}
add('c','Integer division',(_,a,b)=>number(
 'With int variables, what is '+a+' / '+b+' in C?',Math.trunc(a/b),
 'Both operands are integers. Discard the fractional part.',
 a+' = '+b+' × '+Math.trunc(a/b)+' + '+a%b+'. The quotient is '+Math.trunc(a/b)+'.',
 '17 / 5 gives 3 because 5 fits three times. The remainder 2 is 17 % 5.',a%b))
add('c','Array indexing',(_,a,b)=>number(
 'int x[] = {'+[a,b,a+b,a-b].join(', ')+'}; What is x[2] - x[0]?',b,
 'Label the first cell 0.',(a+b)+' − '+a+' = '+b,
 'For {4, 9, 12}, x[2] is 12. Subtract x[0] to get 8.',b-a))
add('math','Vector products',(_,a,b)=>number(
 'Compute the dot product of ('+a+', '+b+') and (2, −3).',2*a-3*b,
 'Multiply matching coordinates, then add signed products.',
 '2 × '+a+' − 3 × '+b+' = '+(2*a-3*b),
 '(3, 2) · (2, −3) = 6 − 6 = 0. These nonzero vectors are perpendicular.',2*a+3*b))
add('math','Rates of change',(_,a,b)=>number(
 'For f(x) = '+a+'x² + 5, find the tangent slope at x = '+b+'.',2*a*b,
 'Differentiate before evaluating. The constant disappears.',
 'f′(x) = '+2*a+'x, so f′('+b+') = '+2*a*b+'.',
 'For 3x² + 7, the power rule gives 6x. At x = 2 the slope is 12.',a*b*b+5))
add('it','Link capacity',(_,a,b)=>number(
 'At '+b+' Mbit/s, how many seconds for '+a+' MB? Use decimal units and ignore overhead.',8*a/b,
 'Convert bytes to bits before dividing by the rate.',
 a+' × 8 ÷ '+b+' seconds. Use a fraction for an exact result.',
 '6 MB is 48 Mbit. At 12 Mbit/s the ideal transfer takes 4 seconds.',a/b))
add('it','Memory addressing',(_,a,b)=>number(
 'How many bytes can a '+(b%17+4)+'-bit address select across all addresses in byte-addressed memory?',2**(b%17+4),
 'Each additional bit doubles the combinations.',
 'Include address zero. There are '+2**(b%17+4)+' distinct addresses.',
 'Three bits encode 000 through 111. That is eight addresses, even though the largest index is seven.',2**(b%17+4)-1))
add('soc','Theoretical lenses',(i,a,b,hard)=>{
 const j=Math.floor(i/3)%3
 const setting=['library kiosks','online enrolment','digital attendance','shared tablets'][i%4]
 return choice('A study of '+setting+' asks '+[
 'who controls access and whose interests prevail.', 'how departments coordinate to maintain services.', 'how peers spread adoption through demonstrations.'][j]+
 (hard?' Other teams also track costs. Which lens best fits the stated question?':' Which lens fits best?'),
 ['Conflict','Functionalism','Diffusion'],j,'Focus on what the study seeks to explain.',
 ['Control and unequal influence point to conflict.','Coordination among parts of a system suggests functionalism.','Transmission through peer networks suggests diffusion.'][j],
 'A study of who sets platform rules examines power. A study of how the platform connects departments examines function.',i)
})
add('soc','Participation gaps',(i,a,b,hard)=>{
 const extra=hard?b:0
 return number('Of '+(a+b+extra)+' invited learners, '+a+' participated'+(hard?' and '+extra+' declined':'')+'. How many gave no response?',b,
 'Separate explicit refusals from silence.',(a+b+extra)+' − '+a+' − '+extra+' = '+b+'. Silence alone cannot explain motivation.',
 'Of 25 invitations, 18 replies and 2 separate refusals leave 5 unknown. Interview nonrespondents before attributing a cause.',a)
})
add('comm','Reading strategies',(i,a,b,hard)=>{
 const j=Math.floor(i/3)%3
 return choice('You have a '+a+'-page report. '+['Find one date.','Identify the overall argument quickly.','Evaluate the assumptions in paragraph two.'][j]+(hard?' Choose the first strategy before preparing a briefing.':' Choose a strategy.'),
 ['Scan','Skim','Read intensively'],j,'Is the goal a detail, an overview or an interpretation?',
 ['Scan for date patterns, then verify context.','Skim headings and topic sentences for the main claim.','Read closely and test each inference against evidence.'][j],
 'To locate a deadline, scan for dates. To explain why it changed, read the surrounding argument closely.',i)
})
add('comm','Subject agreement',(i,a,b,hard)=>{
 const plural=i%2===1
 const head=plural?'reports':'report'
 return choice('Complete the sentence. The '+head+(hard?' from the '+(plural?'team':b+' teams'):'')+' ___ ready for review.',
 ['is','are'],Number(plural),'Remove any intervening prepositional phrase.',
 'The head noun “'+head+'” takes “'+(plural?'are':'is')+'”.',
 '“The list of changes is short.” The subject is list. Changes belongs to the modifying phrase.',Math.floor(i/2))
})
export function question(subject,family,level,seed){
 const hard=level==='challenge'
 const a=5+seed%(hard?10000:30),b=2+Math.floor(seed/3)%(hard?97:7)
 return catalog[subject][family].make(seed,a,b,hard)
}
export function assess(task,answer){
 if(!answer.trim())return 'empty'
 if(task.criteria)return 'reflection'
 if(task.options)return task.correct===answer?'correct':'choice'
 if(numberValue(answer)===null)return 'format'
 if(matches(answer,task.value))return 'correct'
 return task.trap!==undefined&&matches(answer,task.trap)?'misconception':'calculation'
}
