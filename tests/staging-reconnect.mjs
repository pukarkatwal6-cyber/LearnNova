// Two isolated browser profiles, real staging transport. Only append practice evidence.
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {load} from '../staging/config.mjs'
import {sha} from '../staging/v10-plan.mjs'
import {start} from '../staging/app.mjs'
import {roleFields} from '../staging/role-fields.mjs'
import {email} from '../staging/bundle.mjs'
import assert from 'node:assert/strict'
let browser,server,stage='staging'
const profiles=[]
try{
 const settings=load()
 assert.equal(sha(settings.url),'3e1c2965e408f8421080f9e7950210bb77d503b0f87f2ecb7a0f253bc2b940ba')
 assert(!process.env.DEBUG&&!process.env.PWDEBUG&&!process.env.NODE_DEBUG)
 process.env.LN_STAGE_PRACTICE='true'
 process.env.LN_STAGE_CURRICULUM='true'
 const {student}=roleFields(readFileSync('.env.staging.roles.local','utf8'))
 server=await start(settings,0)
 const origin='http://127.0.0.1:'+server.address().port
 browser=await chromium.launch({channel:'chrome'})
 for(const width of [1440,1024]){
  stage='profile login'
  const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'})
  const page=await context.newPage()
  page.setDefaultTimeout(15000)
  await page.route('**/*',r=>{
   const req=r.request(),u=new URL(req.url())
   const read=['GET','HEAD','OPTIONS'].includes(req.method())
   const valid=u.origin===origin&&read||u.origin===settings.url&&(read||req.method()==='POST'&&[
    '/auth/v1/token','/auth/v1/logout','/rest/v1/rpc/ln_portal_role','/rest/v1/rpc/ln_my_campuses','/rest/v1/ln_practice_events'
   ].includes(u.pathname))
   return valid?r.continue():r.abort()
  })
  await page.goto(origin)
  await page.getByRole('button',{name:'Account & backup'}).click()
  await page.locator('input[type=email]').fill(email('student'))
  await page.locator('input[autocomplete=current-password]').fill(student)
  await page.getByRole('button',{name:'Sign in',exact:true}).click()
  await page.locator('.welcome').waitFor()
  const panel=page.locator('.course-guide').last()
  profiles.push({page,context,panel})
  stage='open practice'
  await page.getByText('Get started',{exact:true}).click()
  await page.locator('aside nav [aria-label="Courses"]').click()
  await page.locator('.course-line').first().click()
  await page.getByText('Supplementary practice',{exact:true}).click()
  await panel.getByText(/Synced/).waitFor()
 }
 const [a,b]=profiles
 const count=async p=>Number((await p.panel.textContent()).match(/Practice history \((\d+)\)/)?.[1]||0)
 const n=await count(a)
 assert.equal(await count(b),n)
 async function answer(p,value){
  await p.panel.getByRole('textbox').fill(value)
  await p.panel.getByRole('button',{name:'Check response'}).click()
 }
 async function refresh(p,total,missed){
  await p.page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await p.panel.getByText(new RegExp('Practice history .'+total+'. .* '+missed+' to retry')).waitFor()
  await p.panel.getByText(/Synced/).waitFor()
 }
 stage='offline submission'
 await a.context.setOffline(true)
 await answer(a,'99')
 await a.panel.getByText(/Sync incomplete/).waitFor()
 stage='reconnect'
 await a.context.setOffline(false)
 await a.panel.getByText(/Synced/).waitFor()
 stage='second profile receives miss'
 await refresh(b,n+1,1)
 stage='correction'
 await answer(b,'6')
 await b.panel.getByText(/Sync pending/).waitFor()
 await b.panel.getByText(/Synced/).waitFor()
 stage='correction returns to first profile'
 await refresh(a,n+2,0)
 console.log('Two hosted browser profiles passed offline queue, reconnect, correction and convergence.')
}catch{console.error('Stopped at '+stage);process.exitCode=1}
finally{
 for(const {page,context} of profiles){
  try{
   await context.setOffline(false)
   await page.goto('http://127.0.0.1:'+server.address().port+'/#/study')
   await page.getByRole('button',{name:'Account & backup'}).click()
   const [response]=await Promise.all([page.waitForResponse(r=>r.url().includes('/auth/v1/logout?scope=local')&&r.request().method()==='POST'),page.getByRole('button',{name:'Sign out',exact:true}).click()])
   assert.ok(response.ok())
   console.log('Profile signed out')
  }catch{console.error('Profile logout unconfirmed');process.exitCode=1}
  await context.close()
 }
 await browser?.close()
 server?.close()
}
