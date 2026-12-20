import test from 'node:test'
import assert from 'node:assert/strict'
import { suk } from '../backend/suk.js'
import { fixture } from '../staging/fixture.mjs'
import { email } from '../staging/bundle.mjs'

test('Scanner and Tutor use caller permissions, daily limits and saved passages', async t => {
  const { db, as } = await fixture()
  t.after(() => db.close())
  const rows = async (sql,args=[]) => (await db.query(sql,args)).rows
  const one = async (...args) => (await rows(...args))[0]
  await as(email('teacher'))
  const { id, subject } = await one("insert into ln_resources(subject,title) select id,'Test scan' from ln_subjects returning id,subject")
  const fake = 'https://learnnovafixturetest.supabase.co'
  Object.assign(process.env, { VITE_SUPABASE_URL: fake, VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',
    GEMINI_API_KEY:'fixture', SUK_MODEL:'test-model' })
  let mime = 'application/pdf'
  let sample = Buffer.from('%PDF-1.7 synthetic')
  const calls = []
  let offline = false
  const unexpected = []
  // The real Supabase JS client sends requests here. No network fallback.
  t.mock.method(globalThis,'fetch',async (input, init={}) => {
    const req = new Request(input,init)
    const {origin,pathname:path} = new URL(req.url)
    const body = req.body ? await req.json() : {}
    if (origin === 'https://generativelanguage.googleapis.com') {
      if (offline) throw new Error('private upstream diagnostic')
      const parts = body.contents[0].parts
      calls.push(parts)
      const output = parts[1] ? {category:'notes',transcript:'Integral calculus practice'} : {answer:parts[0].text.includes('in Nepali')?'\u0909\u0924\u094d\u0924\u0930':parts[0].text.includes('in Hindi')?'\u091c\u0935\u093e\u092c':'Demo answer'}
      return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(output)}]}}]})
    }
    const role = req.headers.get('authorization')?.split(' ')[1]
    if (origin !== fake || !['teacher','student'].includes(role)) return Response.json({},401)
    const user = await as(email(role))
    if (path === '/auth/v1/user') return Response.json(user)
    if (path === '/rest/v1/ln_resources') {
      const row = req.method === 'PATCH'
        ? await one('update ln_resources set category=$1,transcript=$2 where id=$3 returning id',[body.category,body.transcript,id])
        : await one('select r.*,row_to_json(s) ln_subjects from ln_resources r join ln_subjects s on s.id=r.subject where r.id=$1',[id])
      return Response.json(row || null)
    }
    if (path === '/rest/v1/rpc/ln_staff')
      return Response.json((await one('select ln_staff($1) ok',[body.g])).ok)
    if (path === '/rest/v1/rpc/ln_reserve')
      return Response.json((await one('select ln_reserve($1,$2) ok',[body.feature,body.material])).ok)
    if (path === '/rest/v1/rpc/ln_passages')
      return Response.json(await rows('select * from ln_passages($1,$2)',[body.document_id,body.terms]))
    if (path.endsWith('/ln-v8/'+subject+'/'+id))
      return new Response(sample,{headers:{'Content-Type':mime}})
    unexpected.push(path)
    return Response.json({},404)
  })
  async function invoke(role,body) {
    const response = {code:200,set(name,value){this[name]=value},status(code){this.code=code;return this},json(data){this.data=data}}
    await suk({get:()=>role && 'Bearer '+role,body},response)
    return response
  }
  const scan = {resource:id}
  const ask = {documentId:id,question:'Integral',language:'English'}
  assert.equal((await invoke(null,scan)).code,401)
  assert.equal((await invoke('student',scan)).code,403)
  assert.equal((await invoke('teacher',scan)).code,403)
  assert.equal(calls.length,0)
  await as(email('owner'))
  await db.exec('update ln_settings set scanner=true,tutor=true,daily_limit=1')
  assert.deepEqual((await invoke('teacher',scan)).data,{saved:true})
  assert.equal(calls[0][1].inlineData.mimeType,'application/pdf')
  const result = await invoke('student',ask)
  assert.equal(result.data.answer,'Demo answer')
  assert.equal(result.data.sources[0].passage,'Integral calculus practice')
  assert.match(calls[1][0].text,/Integral calculus practice/)
  assert.equal((await invoke('student',ask)).code,403)
  await as(email('owner'))
  await db.exec('update ln_settings set daily_limit=10,platform_daily_limit=2')
  assert.equal((await invoke('student',ask)).code,403)
  await db.exec('reset role; update ln_settings set platform_daily_limit=10')
  for (const [language,answer] of [['Nepali','\u0909\u0924\u094d\u0924\u0930'],['Hindi','\u091c\u0935\u093e\u092c']])
    assert.equal((await invoke('student',{...ask,language})).data.answer,answer)
  mime='image/png'
  assert.equal((await invoke('teacher',scan)).code,422)
  for (const [type,magic] of [['image/png','89504e470d0a1a0a'],['image/jpeg','ffd8ff']]) {
    mime=type
    sample=Buffer.from(magic,'hex')
    assert.equal((await invoke('teacher',scan)).code,200)
    assert.equal(calls.at(-1)[1].inlineData.mimeType,type)
  }
  offline = true
  const failure = await invoke('teacher', scan)
  assert.equal(failure.code, 502)
  assert.doesNotMatch(JSON.stringify(failure.data), /private upstream diagnostic/)
  await as(email('teacher'))
  await db.exec("update ln_members set status='suspended'")
  const limited = await invoke('student',ask)
  assert.equal(limited.code,429)
  assert.match(limited['Retry-After'], /^(?:[1-9]|[1-5]\d|60)$/)
  const nextMinute = Date.now()+61000
  t.mock.method(Date,'now',()=>nextMinute)
  assert.equal((await invoke('student',ask)).code,422)
  assert.equal(calls.length,6)
  assert.deepEqual(unexpected,[])
})
