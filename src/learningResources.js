import {subjects,getLesson} from './curriculum.js';
export const labCatalog=[['matrix','Determinants','Calculate 2×2 and 3×3 matrices','math-8'],['polar','Polar coordinates','Turn and walk on a coordinate plane','math-1'],['vector','Vectors','Break a vector into components','math-3'],['curve','Conic geometry','Explore circles and their equations','math-2'],['derivative','Derivatives','See the changing tangent slope','math-4'],['integral','Definite integrals','See an area accumulate','math-5'],['loop','C loops','Trace every iteration','c-5'],['array','C arrays','Index and sort values','c-6'],['pointer','C pointers','Understand address and value','c-8'],['computer','Computer architecture','Explore CPU, memory and devices','it-2'],['database','Database explorer','Filter table records','it-4'],['network','Network journey','Follow a request to a server','it-5'],['ethics','Ethical choices','Practice a privacy dilemma','soc-6'],['writing','Writing studio','Rewrite a vague message','comm-3']];
// Manually selected external educational videos; not copies or embedded tracking players.
export const videoLibrary=[
 {lesson:'foundation-3',title:'Intro to the trigonometric ratios',creator:'Khan Academy',focus:'Understand sine, cosine and tangent before using polar coordinates.',url:'https://www.khanacademy.org/math/trigonometry/basic-trigonometry/basic_trig_ratios/v/basic-trigonometry'},
 {lesson:'math-8',title:'The determinant',creator:'3Blue1Brown',focus:'See visually what determinants mean.',url:'https://www.youtube.com/watch?v=Ip3X9LOh2dk'},
 {lesson:'math-8',title:'3 × 3 determinant',creator:'Khan Academy',focus:'Follow a numerical calculation step by step.',url:'https://www.khanacademy.org/math/linear-algebra/matrix-transformations/matrix-transformations/inverse-of-matrices/v/linear-algebra-3x3-determinant'},
 {lesson:'math-1',title:'Polar coordinates',creator:'Khan Academy',focus:'Learn how a radius and angle identify a point.',url:'https://www.khanacademy.org/math/multivariable-calculus/integrating-multivariable-functions/v/polar-coordinates-1'},
 {lesson:'math-3',title:'Vectors',creator:'3Blue1Brown',focus:'Build a visual intuition for vectors and their components.',url:'https://www.youtube.com/watch?v=fNk_zzaMoSs'},
 {lesson:'math-2',title:'Writing the equation of a circle',creator:'Khan Academy',focus:'Connect a circle on the graph to its equation.',url:'https://www.khanacademy.org/math/algebra-home/alg-conic-sections/alg-standard-equation-circle/v/writing-standard-equation-of-circle'},
 {lesson:'math-4',title:'Exploring derivatives as a concept',creator:'Khan Academy',focus:'Understand a derivative as the slope of a curve.',url:'https://www.khanacademy.org/v/derivative-as-a-concept'},
 {lesson:'math-5',title:'Introducing definite integrals',creator:'Khan Academy',focus:'See how integrals relate to area and accumulation.',url:'https://www.khanacademy.org/math/integral-calculus/ic-integration/ic-integral-calc-intro/v/definite-integrals-intro'},
 {lesson:'c-5',title:'For and while loops',creator:'Neso Academy',focus:'Understand repeating statements and loop conditions.',url:'https://www.youtube.com/watch?v=qUPXsPtWGoY'},
 {lesson:'c-6',title:'Definition of array',creator:'Neso Academy',focus:'Learn how related values are stored and indexed.',url:'https://www.youtube.com/watch?v=55l-aZ7_F24'},
 {lesson:'c-8',title:'Introduction to pointers in C',creator:"Jenny’s Lectures CS IT",focus:'Understand the difference between an address and a value.',url:'https://www.youtube.com/watch?v=IuDJeGqEZ3A'},
 {lesson:'it-2',title:'The central processing unit',creator:'Crash Course Computer Science',focus:'Explore how the CPU processes instructions.',url:'https://www.youtube.com/watch?v=FZGugFqdr60'},
 {lesson:'it-4',title:'What is a database?',creator:'IBM Technology',focus:'Learn why databases organize information.',url:'https://www.youtube.com/watch?v=hRulZhTtUTg'},
 {lesson:'it-5',title:'Computer networks',creator:'Crash Course Computer Science',focus:'Learn about packets, switches and how networks connect.',url:'https://www.youtube.com/watch?v=3QhU9jd03a0'},
 {lesson:'soc-1',title:'What is sociology?',creator:'Crash Course Sociology',focus:'Understand the subject and its basic perspective.',url:'https://www.youtube.com/watch?v=YnCJU6PaCio'},
 {lesson:'soc-6',title:'Personally identifiable information (PII)',creator:'Common Sense Education',focus:'Recognize why personal information needs protection.',url:'https://www.youtube.com/watch?v=yZj5nmLYiW4'},
 {lesson:'comm-1',title:'Effective presentations',creator:'NPTEL / IIT',focus:'Prepare and deliver a clear presentation.',url:'https://www.youtube.com/watch?v=M0jkrPkUbTg'},
 {lesson:'comm-2',title:'Reading academic texts',creator:'University of Reading',focus:'Practice purposeful, active academic reading.',url:'https://www.youtube.com/watch?v=6pPqGH6PMcE'},
 {lesson:'comm-3',title:'Writing professional emails',creator:'NC State CCEE',focus:'Use a clear subject, purpose and respectful request.',url:'https://www.youtube.com/watch?v=H_6pgDknY6k'}
];
const subjectFor=id=>getLesson(id)?.subject==='foundation'?'math':getLesson(id)?.subject;
export const labGroups=subjects.map(subject=>({
  subject,
  labs:labCatalog.filter(l=>subjectFor(l[3])===subject.id),
  videos:videoLibrary.filter(v=>subjectFor(v.lesson)===subject.id)
}));
export const videosForLesson=id=>videoLibrary.filter(v=>v.lesson===id);
