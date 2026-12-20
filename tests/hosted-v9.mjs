// One UI login per role, in a fresh browser context and a trusted local staging build.
import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import {load} from '../staging/config.mjs'
import {email} from '../staging/bundle.mjs'
import {start} from '../staging/app.mjs'
import {roleFields} from '../staging/role-fields.mjs'
import {authStatus} from '../src/authStatus.js'

const roles={student:'student',teacher:'teacher',admin:'admin',owner:'super_admin'}
let browser,server,phase='staging configuration'
try{
 if(process.env.DEBUG||process.env.PWDEBUG)throw Error()
 const settings=load()
 const {url}=settings
 phase='private role file or field format'
 const credentials=roleFields(await readFile('.env.staging.roles.local','utf8'))
 phase='staging build and loopback listener'
 server=await start(settings,0)
 const origin='http://127.0.0.1:'+server.address().port
 phase='local health'
 const health=await fetch(origin+'/api/health',{redirect:'error',signal:AbortSignal.timeout(5000)})
 if(!health.ok||(await health.json()).status!=='ok')throw Error()
 phase='Chrome launch'
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 console.log('Fresh staging build, health and browser launch passed')
 for(const [role,expected] of Object.entries(roles)){
   phase=role+' browser context'
   const context=await browser.newContext({serviceWorkers:'block'})
   const page=await context.newPage()
   let step='local app navigation',signedIn=false,attempted=false
   page.setDefaultTimeout(15000)
   try{
    await page.route('**/*',route=>{
     const req=route.request(),target=new URL(req.url())
     const read=['GET','HEAD','OPTIONS'].includes(req.method())
     const allowed=target.origin===origin&&read||target.origin===url&&
      (read||req.method()==='POST'&&['/auth/v1/token','/auth/v1/logout','/rest/v1/rpc/ln_portal_role','/rest/v1/rpc/ln_my_campuses','/rest/v1/rpc/ln_report'].includes(target.pathname))
     if(target.pathname==='/auth/v1/token'&&req.method()==='POST'){
      if(attempted||target.origin!==url||target.searchParams.get('grant_type')!=='password')return route.abort()
      attempted=true
     }
     return allowed?route.continue():route.abort()
    })
    if(!(await page.goto(origin))?.ok())throw Error()
    step='account navigation'
    await page.getByRole('button',{name:'Account & backup'}).click()
    step='sign-in form'
    await page.locator('input[type=email]').fill(email(role))
    await page.locator('input[autocomplete=current-password]').fill(credentials[role])
    let resolveRole
    const roleResponse=new Promise(resolve=>{resolveRole=resolve})
    page.on('response',r=>{
     if(r.url()===url+'/rest/v1/rpc/ln_portal_role'&&r.request().method()==='POST')resolveRole(r)
    })
    step='authentication transport'
    const [auth]=await Promise.all([
     page.waitForResponse(r=>r.url().startsWith(url+'/auth/v1/token?')&&r.request().method()==='POST'),
     page.getByRole('button',{name:'Sign in',exact:true}).click()
    ])
    if(!auth.ok()){
     const body=await auth.json().catch(()=>null)
     step='authentication HTTP '+auth.status()+' — '+authStatus({status:auth.status(),code:body?.code||body?.error_code})
     throw Error()
    }
    signedIn=true
    console.log(role+' authentication accepted')
    step='server role response'
    const response=await Promise.race([roleResponse,new Promise(resolve=>{const t=setTimeout(()=>resolve(null),15000);t.unref()})])
    if(!response)throw Error()
    step='server role HTTP '+response.status()
    if(!response.ok())throw Error()
    step='role match'
    if(await response.json()!==expected)throw Error()
    console.log(role+' server role verified')
    step='welcome screen'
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
    step='help manual'
    await page.locator('.help-link').click()
    const guide=await page.locator('.guide-layout a[href$=".pdf"]').getAttribute('href')
    if(!guide||new URL(guide,origin).href!==origin+'/manuals/'+expected+'.pdf')throw Error()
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
    // Check access at the database boundary as well as the navigation layer.
    const denied=role==='student'?['admin','super-admin']:[role==='owner'?'admin':'super-admin']
    for(const portal of denied){
     step='report permission '+portal
     const authorization=await response.request().headerValue('authorization')
     if(!authorization?.startsWith('Bearer '))throw Error()
     const report=await context.request.post(url+'/rest/v1/rpc/ln_report',{
      headers:{apikey:settings.key,authorization},data:{portal},maxRedirects:0,timeout:15000
     })
     if(report.status()!==403||(await report.json()).code!=='42501')throw Error()
     await report.dispose()
     step='route isolation '+portal
     await page.goto(origin+'/#/study')
     await page.locator('main .portal').waitFor({state:'detached'})
     await page.goto(origin+'/#/'+portal)
     await page.getByRole('heading',{name:'Access denied'}).waitFor()
     if(await page.locator('.management').count())throw Error()
    }
    console.log(role+' denied disallowed report and UI routes: '+denied.length)
    console.log(role+' hosted authentication, scope and wrong-route denial passed')
   }catch{process.exitCode=1;console.log(role+' failed at '+(step==='authentication transport'&&!attempted?'sign-in submission or project mismatch':step))}
   finally{
    if(signedIn){
     try{
      await page.goto(origin+'/#/study')
      await page.getByRole('button',{name:'Account & backup'}).click()
      const [logout]=await Promise.all([
       page.waitForResponse(r=>r.url().startsWith(url+'/auth/v1/logout?')&&new URL(r.url()).searchParams.get('scope')==='local'&&r.request().method()==='POST'),
       page.getByRole('button',{name:'Sign out',exact:true}).click()
      ])
      if(!logout.ok())throw Error()
      console.log(role+' test session signed out')
     }catch{console.log(role+' test session logout unconfirmed');process.exitCode=1}
    }
    await context.close()
   }
 }
}catch{process.exitCode=1;console.log('Stopped at '+phase)}
finally{await browser?.close();server?.close()}
