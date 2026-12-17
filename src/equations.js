import {formulaGroups} from './formulas.js'
const special={
 'foundation-3':[
 '\\frac ab+\\frac cd=\\frac{ad+bc}{bd}',null,
 'x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}'],
 'math-8':{2:'\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}=ad-bc',
 3:'\\begin{vmatrix}a&b&c\\\\d&e&f\\\\g&h&i\\end{vmatrix}=a(ei-fh)-b(di-fg)+c(dh-eg)',
 6:'\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}^{-1}=\\frac1{ad-bc}\\begin{bmatrix}d&-b\\\\-c&a\\end{bmatrix}'}
}
function script(text,from,to){
 return [...text].map(c=>to[from.indexOf(c)]).join('')
}
function convert(line){
 return line.replaceAll('_z','_{z}').replaceAll('\u222b\u03b1\u1d5d','\u222b_{\u03b1}^{\u03b2}').replaceAll('\u00e2','\\hat a')
 .replaceAll('\u03a3\u2096','\\sum_k ').replaceAll('^(3/2)','^{3/2}')
 .replaceAll('\u2032\u00b2',"'{}^2").replaceAll('\u00bd','\\frac12 ')
 .replaceAll('\u221a2','\\sqrt{2}').replaceAll('\u221a3','\\sqrt{3}')
 .replace(/\u221a\(((?:[^()]|\([^()]*\))*)\)/g,'\\sqrt{$1}')
 .replace(/[\u2080\u2081\u2082\u2090\u2093\u1d67\u1d62\u2c7c\u2096\u1d64]+/gu,x=>'_{'+script(x,'\u2080\u2081\u2082\u2090\u2093\u1d67\u1d62\u2c7c\u2096\u1d64','012axyijku')+'}')
 .replace(/[\u2070\u00b9\u00b2\u00b3\u2074\u2075\u207f\u1d50\u1d47\u02e3\u2071\u02b2\u1d4f\u1d40\u1d34\u207a\u207b]+/gu,x=>'^{'+script(x,'\u2070\u00b9\u00b2\u00b3\u2074\u2075\u207f\u1d50\u1d47\u02e3\u2071\u02b2\u1d4f\u1d40\u1d34\u207a\u207b','012345nmbxijkTH+-')+'}')
 .replaceAll('\u222c\u1d3f','\\iint_R ').replaceAll('\u222d\u1d30','\\iiint_D ')
 .replaceAll('\u2032',"'").replaceAll('\u2033',"''")
 .replaceAll('m_normal','m_{\\rm normal}').replaceAll('proj_b','\\operatorname{proj}_b')
 .replace(/(?<![\\a-zA-Z{])([a-zA-Z]{2,})(?![a-zA-Z])/g,(word)=>{
 if(/^(arcsin|arccos|arctan|sin|cos|tan|sec|csc|cot|det|ln|lim)$/.test(word))return '\\'+word+' '
 return (word.length>2||word==='or'||word==='to'||word==='if'||word==='of')&&!/^(ad|dx|dy|dz|uv|nx|ad|abc|nmb|xyz|nmn|xyf)$/.test(word)?'\\text{ '+word+' }':word
 })
}
export const equations=new Map()
for(const group of formulaGroups){
 group.items.forEach(({formula},index)=>{
 const custom=special[group.id]?.[index]
 equations.set(formula,custom?[custom]:formula.split(/;\s+|\n/).map(convert))
 })
}
