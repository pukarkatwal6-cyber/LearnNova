import {inflateSync} from 'node:zlib'
function pictures(pdf){
 const source=pdf.toString('latin1')
 return [...source.matchAll(/\/Subtype \/Image\s+\/Width 1440\s+\/Height 900[^]*?\/Length (\d+)>>\s*stream\r?\n/g)].map(match=>{
  const start=match.index+match[0].length
  const pixels=inflateSync(pdf.subarray(start,start+Number(match[1])))
  assert.equal(pixels.length,1440*900*3)
  return pixels
 })
}
import {chromium} from 'playwright-core'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const login=['account-backup','Sign in to your account','Choose Account &amp; backup in the sidebar. Enter your email and password, then choose Sign in.','If registration is available, select Create an account and follow the confirmation email. For an existing account, use Forgot password to request a recovery link.','On a phone, open the menu at the top left to find Account &amp; backup.']
const manuals={
 student:['Student',login,
 ['student-enrollment','Join a campus group','Open My Campus. Filter by institution, program, semester and group. Use the registration number issued by your institution.','Choose Request verification. A pending request needs approval before protected materials appear. Check the announcements panel for group updates.','If the wrong group is listed, contact your institution before applying.'],
 ['courses','Choose a course','Use Courses to filter the library by subject or topic. Select the bookmark to save a course on this device.','Choose Open, then select a unit. Campus programs opens your institution’s materials, which are separate from the built-in course library.','The summary reflects your completed library units.'],
 ['lesson-0','Work through a lesson','Select a unit on the left. Read the objectives and notes. Choose Explore and Worked example before attempting Try it.','A correct knowledge check records completion. Use On paper for written work. Notes and bookmarks stay on this device.','On small screens, scroll the unit strip horizontally.'],
 ['lab-6','Try an experiment','Open Labs and choose a subject. Use the C loop stepper to adjust the upper limit and move through the iterations.','Open Theory for the explanation or Exercises for the related question. Mark complete records your own assessment on this device.','The C activities simulate specific concepts. They do not compile arbitrary programs.'],
 ['math-formulas','Review mathematics','Open Mathematics. Choose a topic or search all formulas. Expand Example for a worked application.','Tick the revision checklist to track the entries you have reviewed on this device. Use Take a quiz to move to Exams.','The checklist measures review activity, separate from lesson completion.'],
 ['written-practice','Practise on paper','Choose Practice, a subject and a lesson. Use the question navigator to switch exercises. Print a worksheet if needed.','Attempt the exercise, confirm your attempt, then reveal the solution. Record practice to update your activity.','The optional timer can be paused or reset.'],
 ['student-tutor','Search the offline study library','Open SUK Study Assistant and choose a course. Enter a topic such as diagonal matrix and select Search lessons.','Read the closest lesson and worked example. Try the check before opening Hint or Compare your solution.','SUK searches written lessons on this device. It does not generate answers.'],
 ['exercise-0','Practise and revisit mistakes','Open a subject and expand Supplementary practice. Pick a focus and choose Guided or Challenge.','Submit a response and review the reasoning. Open Practice history to revisit a missed exercise.','Reflection tasks use self-review. Check the sync status before changing devices.'],
 ['settings','Protect your progress','Open Settings for appearance, language and local export. Export a backup before replacing local data.','In Account &amp; backup, Save to cloud replaces your stored snapshot. Restore from cloud replaces your local copy.','Guest activity is separate from signed-in progress.']],
 teacher:['Teacher',login,
 ['teacher-overview','Check assigned groups','Open the staff dashboard link in the sidebar. Overview shows counts for the groups assigned to you.','Compare group names with your timetable. Use Download CSV when an authorized report is needed.','If an assignment is missing, contact your institution administrator.'],
 ['teacher-students','Verify students','Choose Students and select a group. Compare each registration with your authorized roster.','Approve only verified matches. Reject invalid requests or suspend existing access according to your institution’s procedure.','Confirm the group and account before changing any status.'],
 ['teacher-materials','Organize course materials','Choose Materials and select your assigned group. Add a subject and chapter or choose existing records.','Select a chapter and a PDF, JPEG or PNG up to 10 MB. Choose Upload privately and verify the title in the list.','External scanning is disabled. Verify reuse rights before uploading.'],
 ['teacher-draft-studio','Prepare a curriculum revision','Choose Materials, select one assigned group and open Curriculum draft studio. Add the source, rights and lesson details.','Validate the draft. If revisions are enabled, save and submit it for independent review. Otherwise protect the local export.','Use a vertical bar between accepted exact answers. Omit answers for a reflection.'],
 ['teacher-announcements','Publish an update','Open Announcements and select the intended group. Draft a message with the assignment, deadline and next step.','Review the group and wording, then publish. Verify that the post appears in the group.','Do not post private registration or assessment information.']],
 admin:['Institution Admin',login,
 ['admin-overview','Read institution reports','Open Admin Dashboard. Overview summarizes your institution’s groups, applications and materials.','Compare enrollment by group and use Download CSV when authorized. Students may have multiple memberships.','Use Refresh after a change to confirm the current totals.'],
 ['admin-academics','Build the academic structure','Open Academics. Confirm your institution, create the program and add its semester.','Under the semester, enter the batch and section, then choose Create group. Verify the new group in Students.','Check for a matching program or group before creating another.'],
 ['admin-students','Assign teachers and review access','Open Students and select the group. Choose an authorized teacher, then use Assign teacher.','Check registration numbers against institutional records before approving, rejecting or suspending membership.','The Super Admin grants staff roles. A group assignment is a separate step.'],
 ['admin-draft-studio','Review before publishing','Select the intended group in Materials. Where enabled, refresh revisions and open the submitted version.','Check evidence, permissions, objectives, examples and private answers. Record approval only for another author’s work.','Publishing replaces the active subject revision for this group. Confirm its identity first.'],
 ['admin-materials','Manage shared resources','Choose Materials and filter to the correct group. Check subject and chapter names before uploading documents.','Use Announcements for group updates. Confirm the recipient group before publishing.','Keep documents within their intended institution and group.']],
 super_admin:['Super Admin',login,
 ['owner-overview','Review platform activity','Open Super Admin Dashboard. Compare the platform counts with the group table before making changes.','Use the tabs to move between enrollment, materials, announcements, academics and controls.','CSV exports can contain operational data. Store them only in authorized locations.'],
 ['owner-users','Grant scoped staff access','Open Users & roles. Find the account by email and verify the selected account details.','Choose the appropriate role and institution. Confirm the assignment before saving, then check the audit history.','Grant platform access only to an authorized platform administrator.'],
 ['owner-preview','Change a campus photograph','Open Academics and select the institution under Campus photograph. Choose a JPEG, PNG or WebP up to 5 MB.','Check the preview, then save or replace the photograph. Cancel preview discards an unsaved choice. Remove and restore default clears a saved photo.','Private uploads require the campus storage migration on the target environment.'],
 ['owner-system-ai','Review platform controls','Open System &amp; AI. Check whether new enrolment requests are allowed. Confirm the scope before changing enrolment.','Review historical usage alongside Audit log. Escalate unexpected activity through your approved security channel.','External AI and document scanning are disabled in this preview.'],
 ['owner-audit-log','Inspect the audit log','Choose Audit log to inspect recent administrative activity. Expand an entry and compare the previous and current values.','Check the actor, operation and affected record. Escalate unexpected changes through your institution’s security process.','Do not share unredacted audit records outside authorized channels.']]
}
await mkdir('public/manuals',{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1200,height:838}})
 for(const [id,[role,...chapters]] of Object.entries(manuals)){
  let body=''
  for(const [i,[image,title,first,second,note]] of chapters.entries()){
   const png=await readFile('.v8-check/v9/light-1440-'+image+'.png')
   body+='<section><header><b>LearnNova &nbsp; V10 preview</b><span>'+role+' &nbsp; / &nbsp; User manual</span></header><h1>'+title+'</h1><main><img alt="'+title+'" src="data:image/png;base64,'+png.toString('base64')+'"><div><b>01</b><p>'+first+'</p><b>02</b><p>'+second+'</p><aside>'+note+'</aside></div></main><footer>Application screenshots use sample accounts and data.<strong>'+(i+1)+' / '+chapters.length+'</strong></footer></section>'
  }
  await page.setContent('<!doctype html><html lang="en"><meta charset=utf-8><title>LearnNova V10 preview · '+role+' manual</title><style>@page{size:1200px 838px;margin:0}*{box-sizing:border-box}body{margin:0;color:#0b2634;font:19px/1.42 "Segoe UI",sans-serif}section{height:837px;background:linear-gradient(150deg,#dbf7ed,white 64%);padding:40px;break-after:page;position:relative}section:last-child{break-after:auto}header,footer{display:flex;justify-content:space-between;color:#075446;align-items:center}header b{font-size:26px}h1{font-size:38px;margin:24px 0}main{display:grid;grid-template-columns:756px 1fr;gap:30px}img{width:100%;border:1px solid #bcd9ce;border-radius:16px}div b{color:#00744c}p{margin:4px 0 18px}aside{font-size:17px;padding:16px;border-radius:12px;background:#d8f7e7;color:#085040}footer{position:absolute;bottom:32px;left:40px;right:40px;border-top:1px solid #bcd9ce;padding-top:15px;font-size:16px}</style>'+body+'</html>')
  await page.emulateMedia({media:'print'})
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('section')].every(s=>s.querySelector('img').naturalWidth===1440&&s.querySelector('main').getBoundingClientRect().bottom<s.querySelector('footer').getBoundingClientRect().top)))
  await page.screenshot({path:'.v8-check/'+id+'-proof.png'})
  const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,tagged:true})
  assert.equal((pdf.toString('latin1').match(/\/Type \/Page\b/g)||[]).length,chapters.length)
  await page.addStyleTag({content:'body{display:grid;grid-template-columns:repeat(2,1200px);width:2400px;zoom:0.32}section{break-after:auto}'})
  await page.setViewportSize({width:770,height:Math.ceil(chapters.length/2)*269})
  await page.screenshot({path:'.v8-check/'+id+'-overview.png'})
  await page.setViewportSize({width:1200,height:838})
  const path='public/manuals/'+id+'.pdf'
  if(process.argv.includes('--compare')){
   const old=pictures(await readFile(path)),fresh=pictures(pdf)
   assert.equal(old.length,chapters.length)
   assert.equal(fresh.length,old.length)
   for(const [i,image] of fresh.entries()){
    let changed=0
    for(let n=0;n<image.length;n+=3)if(Math.max(...[0,1,2].map(k=>Math.abs(image[n+k]-old[i][n+k])))>16)changed++
    if(changed)console.log(id,chapters[i][0],(100*changed/1296000).toFixed(2)+'% pixels differ')
    assert.ok(changed<12960,'Review changed screenshot '+chapters[i][0])
   }
  }else await writeFile(path,pdf)
  console.log(id,chapters.length,'pages verified')
 }
}finally{await browser.close()}
