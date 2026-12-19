import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import {start} from '../staging/app.mjs'
import {load} from '../staging/config.mjs'
import assert from 'node:assert/strict'

const {url,key}=load()
const server=await start({url,key,offlineStudy:true},0)
const origin='http://127.0.0.1:'+server.address().port
const dir='.v8-check/v9'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
try{
 const page=await browser.newPage({reducedMotion:'reduce',serviceWorkers:'block'})
 const errors=[]
 let requests=0
 page.on('request',req=>{if(req.url().includes('/api/suk'))requests++})
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(6000)
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
 await page.goto(origin)
 const menu=page.getByRole('button',{name:'Open menu'})
 async function nav(label){
  if(await menu.isVisible())await menu.click()
  if(label==='Help'){await page.locator('.help-link').click();return}
  await page.locator('aside nav').getByRole('button',{name:label,exact:true}).click()
 }
 let theme='light',width=1440
 async function check(id,capture=true){
  await page.locator('main').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  const bad=await page.evaluate(()=>[...document.querySelectorAll('main,main *')].filter(e=>e.getBoundingClientRect().right>innerWidth+2).slice(0,4).map(e=>e.className))
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))errors.push([id,width,bad])
  if(capture)await page.screenshot({path:dir+'/'+theme+'-'+width+'-'+id+'.png',animations:'disabled'})
 }
 for(theme of ['light','dark']){
  await page.setViewportSize({width:1440,height:900})
  if(theme==='dark'){
   await page.getByTitle('Toggle theme').click()
   await page.reload()
   await page.locator('main').waitFor()
  }
  await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme)
  for(width of [1440,1024,768,390]){
   await page.setViewportSize({width,height:900})
   for(const label of ['Home','Study desk','Courses','Interactive labs','Written practice','Exam practice','Math formulas','Revision','SUK AI Tutor','Campus','Study planner','Account & backup','Settings','Help']){
    await nav(label)
    await check(label.toLowerCase().replace(/[^a-z]+/g,'-'),width===1440||width===390)
    if(label==='Home'&&await page.locator('.welcome').count()){
     await page.getByText('Get started',{exact:true}).click()
     await check('welcome',true)
     await nav('Home')
    }
    if(label==='SUK AI Tutor'){
     await page.getByText('Offline study library',{exact:true}).waitFor()
     await page.getByLabel('Course',{exact:true}).selectOption('math')
     await page.getByLabel('Find a topic').fill('What is a diagonal matrix?')
     await page.getByRole('button',{name:'Search lessons'}).click()
     await page.getByText('Closest lesson · Matrix algebra').waitFor()
     await page.getByText('Compare your solution',{exact:true}).click()
     await check('offline-example',false)
     assert.equal(requests,0)
    }
    if(label==='Courses'){
     for(let i=0;i<5;i++){
      await page.locator('.course-line').nth(i).click()
      const guide=page.locator('.course-guide').first()
      await guide.locator('summary').first().click()
      await guide.locator('.guide-unit > summary').first().click()
      const first=guide.locator('.guide-check').first()
      await first.locator('summary').click()
      await first.getByRole('radio').first().check()
      await first.getByRole('button',{name:'Try again'}).waitFor()
      await check('guide-'+i,width===1440||width===390)
      await first.getByRole('button',{name:'Try again'}).click()
      assert.equal(await first.locator('input:checked').count(),0)
      await guide.locator('summary').first().click()
      await page.getByText('Supplementary practice',{exact:true}).click()
      const practice=page.locator('.course-guide').last()
      await practice.getByRole('textbox').fill(i<3?['6','5','1/16'][i]:'A draft for self-review')
      await practice.getByRole('button',{name:i<3?'Check response':'Review against rubric'}).click()
      await practice.getByRole('heading',{name:i<3?'Correct':'Self-review · ungraded',exact:true}).waitFor()
      await check('exercise-'+i,width===1440||width===390)
      await practice.getByRole('button',{name:'Next exercise'}).click()
      await nav('Courses')
     }
     await page.locator('.course-line').nth(1).click()
     await check('subject',width===1440||width===390)
     await page.locator('.unit-row').first().click()
     for(let i=0;i<5;i++){
      await page.locator('.steps button').nth(i).click()
      await check('lesson-'+i,width===1440||width===390)
     }
    }
    if(label==='Interactive labs'){
     const labs=page.locator('.subject-lab-tile')
     const count=await labs.count()
     assert.ok(count>=14)
     for(let i=0;i<count;i++){
      await labs.nth(i).click()
      if(width===1024){
       await page.getByRole('button',{name:'Mark complete',exact:true}).click()
       await page.getByText('Undo completion',{exact:true}).click()
      }
      await check('lab-'+i,width===1440||width===390)
      if(i===6) for(const name of ['Exercises','Theory','Resources']){
        await page.locator('.steps').getByText(name,{exact:true}).click()
        await check('lab-'+name.toLowerCase(),width===1440||width===390)
      }
      await nav(label)
     }
    }
    if(label==='Math formulas'){
     await page.getByLabel('Search formulas').fill('determinant')
     assert.ok(await page.locator('.formula-entry').count()>0)
     await page.locator('.outline button').filter({hasText:'Matrix algebra'}).click()
     await page.getByText('Worked examples',{exact:true}).click()
     await check('worked-examples',width===1440||width===390)
    }
    if(label==='Exam practice'){
     if(width===1440){
      await page.evaluate(()=>{window.blocks=[];document.addEventListener('securitypolicyviolation',e=>window.blocks.push(e.effectiveDirective))})
      const pdf=page.waitForResponse(res=>res.url().endsWith('.pdf')&&res.ok())
      await page.getByText('Preview here').click()
      assert.match((await pdf).headers()['content-type'],/application\/pdf/)
      await page.locator('iframe.past-pdf').waitFor()
      await page.getByText('Hide preview').click()
      assert.deepEqual(await page.evaluate(()=>window.blocks),[])
     }
     await page.getByText('Prepare printed mock').click()
     await check('printed-mock',width===1440||width===390)
     await page.locator('main select').first().selectOption('comm')
     await page.getByRole('button',{name:/Start .*question practice/}).click()
     await check('exam',width===1440||width===390)
     for(let i=0;i<3;i++){
      await page.locator('.exam-test .choice').first().click()
      await page.getByText('Check answer',{exact:true}).click()
      await page.getByText(i===2?'See results':'Next question',{exact:true}).click()
     }
     await check('results',width===1440||width===390)
    }
    if(label==='Account & backup'){
     await page.getByText('Forgot password?').click()
     await check('recovery',width===1440||width===390)
     await page.getByText('Already have an account? Sign in').click()
     await page.getByText('New here? Create an account').click()
     await check('registration',width===1440||width===390)
    }
    if(label==='Settings'){
     await page.getByText('Reset local progress').click()
     await page.getByRole('dialog').waitFor()
     await check('confirmation',width===1440||width===390)
     await page.keyboard.press('Escape')
     await page.getByRole('dialog').waitFor({state:'detached'})
    }
   }
   if(width<=768){
    await menu.click()
    await page.keyboard.press('Escape')
    await page.locator('main:not([inert])').waitFor()
   }
   await page.keyboard.press('Control+k')
   assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Search curriculum')
   await page.keyboard.type('matrix')
   await page.keyboard.press('Escape')
   assert.equal(await page.locator('main img:not([alt])').count(),0)
   console.log(theme,width,'navigation complete')
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
