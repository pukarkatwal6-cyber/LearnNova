// Read-only UI checks against the configured staging app. Never record credentials or session state.
import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import {parseEnv} from 'node:util'
import {load} from '../staging/config.mjs'
import {email} from '../staging/bundle.mjs'
const origin='http://127.0.0.1:4178'
const roles={student:'student',teacher:'teacher',admin:'admin',owner:'super_admin'}
let browser
try{
 const {url}=load()
 const credentials=parseEnv(await readFile('.env.staging.roles.local','utf8'))
 const password=role=>credentials['STAGING_'+role.toUpperCase()+'_PASSWORD']
 const missing=Object.keys(roles).filter(r=>!password(r))
 if(missing.length)console.log('Missing staging fields for '+missing.join(', '))
 if(missing.length===4)process.exitCode=2
 else{
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
  for(const [role,expected] of Object.entries(roles)){
   if(!password(role)){process.exitCode=2;continue}
   const context=await browser.newContext({serviceWorkers:'block'})
   const page=await context.newPage()
   let step='launch'
   page.setDefaultTimeout(15000)
   try{
    await page.route('**/*',route=>{
     const req=route.request(),target=new URL(req.url())
     const read=['GET','HEAD','OPTIONS'].includes(req.method())
     const allowed=target.origin===origin&&read||target.origin===url&&
      (read||['/auth/v1/token','/auth/v1/logout','/rest/v1/rpc/ln_portal_role','/rest/v1/rpc/ln_my_campuses','/rest/v1/rpc/ln_report'].includes(target.pathname))
     return allowed?route.continue():route.abort()
    })
    await page.goto(origin)
    await page.getByRole('button',{name:'Account & backup'}).click()
    step='sign-in'
    await page.locator('input[type=email]').fill(email(role))
    await page.locator('input[type=password]').fill(password(role))
    const verified=page.waitForResponse(r=>r.url()===url+'/rest/v1/rpc/ln_portal_role'&&r.request().method()==='POST')
    await page.getByRole('button',{name:'Sign in',exact:true}).click()
    const response=await verified
    step='server role'
    if(!response.ok()||await response.json()!==expected)throw Error()
    const inspect=async name=>{
     step=name
     for(const theme of ['dark','light']){
      if(await page.evaluate(()=>document.documentElement.dataset.theme)!==theme)
       await page.getByTitle('Toggle theme').click()
      await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme)
      for(const width of [390,768,1440]){
       await page.setViewportSize({width,height:900})
       if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&!!document.querySelector('main .vtop')))throw Error()
      }
     }
    }
    await page.locator('.welcome').waitFor()
    await page.getByText('Get started',{exact:true}).click()
    await page.locator('.guide-steps').waitFor()
    await inspect('onboarding')
    await page.locator('.help-link').click()
    const guide=await page.locator('.guide-layout a[href$=".pdf"]').getAttribute('href')
    if(guide!=='/manuals/'+expected+'.pdf')throw Error()
    await inspect('help')
    for(const name of ['Home','Study desk','Courses','Interactive labs','Written practice','Exam practice','Math formulas','Revision','SUK Study Assistant','Study planner','Account & backup','Settings','Campus']){
     step=name
     await page.locator('aside nav').getByRole('button',{name,exact:true}).click()
     await page.locator('aside nav [aria-current]').waitFor()
     if(name==='Campus')await page.locator('.vfilters').waitFor()
     await inspect(name)
    }
    step='authorized view'
    if(role==='student'){
     await page.locator('.portal-link').waitFor({state:'detached'})
     await page.locator('aside nav [aria-label="Campus"]').click()
     await page.locator('.vfilters').waitFor()
    }else{
     await page.locator('.portal-link').click()
     await page.locator('.management .metrics').waitFor()
     const tabs=await page.locator('.management nav').innerText()
     if(tabs.includes('Users & roles')!==(role==='owner')||tabs.includes('Academics')!==(role!=='teacher'))throw Error()
    }
    if(role!=='student'){
     const nav=page.locator('.management nav button')
     for(const tab of await nav.allTextContents()){
      await page.locator('.management nav').getByRole('button',{name:tab,exact:true}).click()
      await inspect(tab)
     }
    }
    step='route isolation'
    await page.goto(origin+'/#/'+(role==='owner'?'admin':'super-admin'))
    await page.getByRole('heading',{name:'Access denied'}).waitFor()
    console.log(role+' hosted authentication, scope and wrong-route denial passed')
   }catch{process.exitCode=1;console.log(role+' could not verify '+step)}
   finally{await context.close()}
  }
 }
}catch{process.exitCode=1;console.log('Staging configuration or browser unavailable.')}
finally{await browser?.close()}
