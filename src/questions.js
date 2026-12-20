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
add('c','Pointer offsets',(i,a,b,hard)=>{
 const cells=[a,b,a+b,a+2*b]
 const offset=1+i%3
 return number('int x[] = {'+cells.join(', ')+'};\nint *p = x;\nWhat value does '+(hard?'*(p + '+offset+') - *p':'*(p + '+offset+')')+' produce?',
 cells[offset]-(hard?a:0),'A pointer increment advances by one element of the pointed-to type.',
 'p points at x[0]. Moving '+offset+' elements reaches x['+offset+'] = '+cells[offset]+(hard?'. Subtract x[0] = '+a+' to obtain '+(cells[offset]-a):'')+'.',
 'A sensor buffer {8, 11, 17} starts at p. *(p + 2) reads 17. The change since the first reading is 17 − 8 = 9. Never dereference past the final element.')
})
add('math','Area under a line',(i,a,b,hard)=>{
 const start=hard?b:0,end=start+2+i%9
 const value=(end-start)*(2*a+start+end)/2
 return number('Find the area under y = x + '+a+' between x = '+start+' and x = '+end+'.',value,
 'The line is positive here. Sketch the two endpoint heights and a trapezoid.',
 'Heights are '+(start+a)+' and '+(end+a)+'. Average them and multiply by width '+(end-start)+' to obtain '+value+'.',
 'A rate increases linearly from 3 to 7 litres per minute over two minutes. The average rate is 5, so the accumulated volume is 10 litres. Integration gives the same result.')
})
add('it','Hardware bottlenecks',(i,a,b,hard)=>{
 const j=i%3
 return choice('On a lab computer, '+['memory is full and the disk is busy paging','a calculation keeps all CPU cores busy with spare memory','local files open quickly but the network link is saturated'][j]+'. '+(hard?'Storage has free capacity. ':'')+'Which resource should you investigate first?',
 ['RAM capacity','Processor time','Network bandwidth'],j,'Look for the resource at its limit, then check whether another component caused the symptom.',
 ['Paging moves memory pages to storage. Check the working set before adding RAM.','A compute-bound task may benefit from less work per iteration. Profile it first.','A busy link can delay remote transfers even when the local disk is fast.'][j],
 'A slow spreadsheet with repeated page faults may need more working memory. Compare memory use before and after closing another application, holding the workbook constant.',Math.floor(i/2))
})
add('soc','Access and inclusion',(i,a,b,hard)=>{
 const service=['course registration','library renewal','scholarship applications','attendance appeals'][i%4]
 return {prompt:'A campus moves '+service+' online. '+a+' respondents share a device and '+b+' report unreliable connectivity. Groups may overlap. Propose an inclusive process.'+(hard?' Defend a trade-off between staff workload and access.':''),criteria:['Distinguish access to a device from reliable use','Avoid double-counting respondents','Name an alternative channel and a measurable outcome'],
 example:'A kiosk can improve device access yet exclude commuters if it closes early. Test evening access and compare completion rates by travel distance.',
 solution:'Keep an assisted desk for '+service+' and permit offline forms. Ask how many people face both barriers before adding counts. Compare successful completion rates across channels and check whether waiting times increase.'}
})
add('comm','Briefing an audience',(i,a,b,hard)=>{
 const topic=['a room change','a revised reading list','a workshop delay','a lab booking change'][i%4]
 return {prompt:'Prepare a '+(hard?30:60)+'-second spoken briefing about '+topic+' for '+a+' new students. Include one action and a way to confirm understanding.',
 criteria:['Lead with the change and its effect','Give an actionable instruction in plain language','Rehearse aloud with a timer and check comprehension'],
 example:'“Today’s tutorial moves to Room 4. Follow the blue signs before 10. Which room will you go to?” The last question reveals misunderstandings.',
 solution:'For '+topic+', explain what changed, when it takes effect, and what listeners should do next. Ask someone to repeat the next step. Written self-review cannot assess delivery.'}
})
add('c','Passing values',(i,a,b,hard)=>number(
 'int change(int n) { return n + '+b+'; }\nint x = '+a+';\n'+(hard?'x = change(x);\n':'')+'change(x);\nWhat is x now?',
 hard?a+b:a,'Trace assignments to x separately from the local parameter n.',
 'The function receives a copy. '+(hard?'The assignment stores '+(a+b)+'. ':'')+'The final call discards the return value, leaving x at '+(hard?a+b:a)+'.',
 'If x is 4, calling square(x) leaves x at 4. Writing x = square(x) stores 16 when square returns n*n.',hard?a+2*b:a+b))
add('math','Polar coordinates',(i,a,b,hard)=>number(
 'A point has Cartesian coordinates ('+(hard?-3:3)*a+', '+4*a+'). Find the nonnegative polar radius.',
 5*a,'The distance to the origin is independent of quadrant.',
 'Square both coordinates. Their sum is '+25*a*a+'. Its nonnegative square root is '+5*a+'.',
 'For (−5, 12), r² = 25 + 144 = 169. The radius is 13. The sign of x matters when choosing the angle.',25*a*a))
add('it','Database keys',(i,a,b,hard)=>{
 const j=i%3
 return choice('A registration table contains '+a+' rows. '+['A learner can take many courses and each course has many learners. Only one row per learner and course is allowed.','Each learner can register only once. Many learners share a course.','Each course has one representative. A learner may represent many courses.'][j]+(hard?' Names may repeat.':'')+' Which is the minimal key?',
 ['Learner ID plus course ID','Learner ID','Course ID'],j,'Check uniqueness first. Then remove any unnecessary column.',
 ['Neither field alone identifies a registration. The pair does.','Learner ID already identifies a row. Adding course ID would be redundant.','The one-representative rule makes course ID unique.'][j],
 'A timetable with one class per room and time slot uses both fields. Room alone repeats across the day, and time alone repeats across rooms.',Math.floor(i/2))
})
add('soc','Evidence and causation',(i,a,b,hard)=>{
 const change=['a peer forum','free Wi-Fi','a mentoring scheme','a digital library'][i%4]
 return {prompt:'A class recorded '+a+' submissions before introducing '+change+' and '+(a+b)+' afterwards. Evaluate the claim that the change caused the increase.'+(hard?' Design a comparison that avoids excluding learners.':''),
 criteria:['Distinguish a count from a participation rate','Identify a plausible alternative explanation','Propose a fair comparison and protect identities'],
 example:'If submissions rise from 20 to 30 while enrolment doubles from 40 to 80, participation can fall from 50% to 37.5% even as the count rises.',
 solution:'The observed increase is '+b+'. Compare enrolment, deadlines and assignment difficulty before attributing the change to '+change+'. Use aggregated trends from comparable classes and acknowledge remaining uncertainty.'}
})
add('comm','Action minutes',(i,a,b,hard)=>{
 const action=['check the projector','circulate the agenda','book a seminar room','proofread the handout'][i%4]
 return {prompt:'A committee of '+a+' members agreed that the coordinator will '+action+' within '+b+' days of the meeting. Write the action minute.'+(hard?' A second proposal was deferred. Record its status separately.':''),
 criteria:['Separate decisions from discussion','Identify the responsible role and task','Preserve the deadline without inventing a date'],
 example:'The committee approved the workshop. The secretary will send invitations within three days of the meeting. This gives the next meeting a specific item to check.',
 solution:'The committee agreed that the coordinator will '+action+' within '+b+' days of the meeting.'+(hard?' The committee deferred the second proposal.':'')}
})
export function nextSeed(subject,family,level,recent,current){
 const prompt=i=>question(subject,family,level,i).prompt
 const seen=new Set([prompt(current),...recent.slice(0,10).map(e=>prompt(e.seed))])
 const first=recent.reduce((max,x)=>Math.max(max,x.seed),current)+1
 let fallback=first
 for(let i=first;i<first+64;i++){
  if(!seen.has(prompt(i)))return i
  if(prompt(i)!==prompt(current)&&prompt(fallback)===prompt(current))fallback=i
 }
 return fallback
}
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
