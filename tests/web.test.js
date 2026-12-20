import { web } from '../backend/web.js'
import { config } from '../staging/config.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

test('staging rejects missing configuration, production reference and key reuse', () => {
  const input = { STAGING_PROJECT_REF: 'a'.repeat(20), STAGING_PUBLISHABLE_KEY:'sb_publishable_demo' }
  const original = {VITE_SUPABASE_URL:'https://'+'a'.repeat(20)+'.supabase.co/',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_old'}
  assert.throws(()=>config(input,original))
  assert.throws(()=>config(input,{}))
  input.STAGING_PROJECT_REF='b'.repeat(20)
  assert.equal(config(input,original).key,input.STAGING_PUBLISHABLE_KEY)
  assert.throws(()=>config({...input,STAGING_PUBLISHABLE_KEY:original.VITE_SUPABASE_PUBLISHABLE_KEY},original))
})

test('deployable server excludes development routes and suppresses error details', async t => {
  const server = web('dist').listen(0,'127.0.0.1')
  t.after(()=>server.close())
  await new Promise(resolve=>server.once('listening',resolve))
  const request = (path,options)=>fetch('http://127.0.0.1:'+server.address().port+path,options)
  for (const method of ['GET','PUT'])
    assert.equal((await request('/api/progress',{method})).status,404)
  assert.equal((await request('/api/health')).status,200)
  assert.equal((await request('/api/management/admin/report.csv')).status,401)
  assert.equal((await request('/api/suk',{method:'POST'})).status,410)
  const invalid = await request('/api/suk',{method:'POST',headers:{'Content-Type':'application/json'},body:'{private'})
  assert.equal(invalid.status,400)
  assert.doesNotMatch(await invalid.text(),/private|stack/i)
  assert.equal(invalid.headers.get('cache-control'),'no-store')
  assert.match(invalid.headers.get('content-security-policy'),/frame-ancestors/)
})
