import {subjects,lessons,examSources} from '../src/curriculum.js'
import {labCatalog,videoLibrary} from '../src/learningResources.js'
import {formulaGroups} from '../src/formulas.js'
import {bitOutline} from '../src/bitOutline.js'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'

const records=[]
const statuses=['Official and verified','Teacher-approved','Supplementary','Provisional','Missing','Requires academic review']
const review=statuses[5],supp=statuses[2]
function add(id,name,path,source,status,units=[],topics=[],rights='Unconfirmed. No redistribution assumed.'){
 const subject=subjects.find(s=>s.id===id)?.name
 assert.ok(subject&&statuses.includes(status))
 if(path&&!path.startsWith('external:'))assert.ok(existsSync(path),path)
 records.push({subject,name,path,program:'Kasturi College, Nepal / BIT / semester 1',version:null,source,status,rights,units,topics})
}
const pdf='external:Documents/BIT ALL COURSE TILL NOW SEM !/BIT NEW COURSE.pdf'
for(const {id} of subjects){
 const [name,lesson]={
  math:['Two by two determinant','math-8'],c:['Loop tracing','c-5'],it:['Binary storage conversions','it-2'],
  soc:['Data sharing dilemma','soc-6'],comm:['Feedback request','comm-3']
 }[id]
 add(id,name,'src/practiceEngine.js','Original V10 exercise',supp,
  bitOutline[id].flatMap((u,i)=>u[2].includes(lesson)?[i+1]:[]),[name])
 const outline=bitOutline[id]
 for(const [i,[page,title,,scope]] of outline.entries())
  add(id,title,pdf,'User-supplied scan, PDF page '+page,'Provisional',[i+1],[scope])
 for(const name of ['Adopted syllabus and version','Approved teaching pack','Exam blueprint and marking scheme','Authenticated past papers and solutions'])
  add(id,name,null,'Requested from college','Missing')
}
add('c','BCA exercise list',pdf,'Pages 22–23, BCA heading',supp,[],['Programming exercises, no confirmed BIT mapping'])
add('it','Seven practical areas',pdf,'Pages 13–14','Provisional',[],['Windows','DOS','documents','spreadsheets','presentation','internet','hardware'])
add('math','Mathematics paper collection','public/resources/bit-math-i-past-papers.pdf','User-supplied scan, duplicate at .v8-check/resources/bit-math-i-past-papers.pdf',review)
for(const s of subjects)for(const link of examSources)
 add(s.id,link.title,'src/curriculum.js',link.url,review,[],[],'Index link only. Paper rights unknown.')
for(const l of lessons){
 const id=l.subject==='foundation'?'math':l.subject
 const units=bitOutline[id].flatMap((u,i)=>u[2].includes(l.id)?[i+1]:[])
 const source='LearnNova local catalog / '+l.id
 const record=(name,path,status=supp,origin=source,topics=l.topics)=>add(id,name,path,origin,status,units,topics)
 record(l.title,'src/curriculum.js',l.subject==='foundation'?supp:review)
 record(l.title+' — quiz and written exercise','src/curriculum.js',review)
 for(const [,title,focus,lesson] of labCatalog)if(lesson===l.id)record(title,'src/learningResources.js',supp,source,[focus])
 for(const v of videoLibrary.filter(v=>v.lesson===l.id))record(v.title,'src/learningResources.js',supp,v.creator+' / '+v.url,[v.focus])
 for(const group of formulaGroups.filter(g=>g.id===l.id))for(const f of group.items)record(f.name,'src/formulas.js',review,source,[f.name])
}
const output=JSON.stringify({statuses,notes:'Null version means unconfirmed. Empty units mean unmapped. Unit numbers refer to the provisional outline. External path relative to user home. Private hosted materials excluded.',records},null,2)+'\n'
if(process.argv.includes('--check'))assert.equal(readFileSync('V10-REGISTRY.json','utf8').replaceAll('\r\n','\n'),output)
else writeFileSync('V10-REGISTRY.json',output)
console.log(records.length,'registry records')
