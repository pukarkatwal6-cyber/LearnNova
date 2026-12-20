import test from 'node:test'
import assert from 'node:assert/strict'
import {retrieve,generate} from '../backend/suk.js'
import {lessons} from '../src/curriculum.js'
test('retrieval stays in course and rejects unmatched topics',()=>{
 const l=lessons.find(x=>x.subject==='math')
 assert.ok(retrieve(l.title,'math').some(x=>x.id===l.id))
 assert.deepEqual(retrieve('xyzxyzxyz','math'),[])
 assert.deepEqual(retrieve(l.title,'unknown'),[])
})
test('no provider call without configuration',async()=>{
 delete process.env.GEMINI_API_KEY
 await assert.rejects(generate('test'),/GEMINI_API_KEY/)
})

test('provider requests carry scanner input and reject incomplete output', async t => {
  const old = { ...process.env }
  t.after(() => {
    for (const name of ['SUK_MODEL', 'GEMINI_API_KEY']) {
      if (old[name] === undefined) delete process.env[name]
      else process.env[name] = old[name]
    }
  })
  process.env.GEMINI_API_KEY = 'fixture'
  process.env.SUK_MODEL = 'test-model'
  const part = { inlineData: { mimeType: 'image/png', data: 'AA==' } }
  let finishReason = 'STOP'
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.match(url, /models\/test-model:generateContent$/)
    assert.deepEqual(JSON.parse(options.body).contents[0].parts[1], part)
    return Response.json({ candidates: [{ finishReason, content: {
      parts: [{ text: '{"category":"notes","transcript":"sample"}' }],
    } }] })
  })
  assert.equal((await generate('scan', [part])).category, 'notes')
  finishReason = 'MAX_TOKENS'
  await assert.rejects(generate('scan', [part]), /incomplete/)
  process.env.SUK_MODEL = 'models/example'
  await assert.rejects(generate('scan'), /SUK_MODEL/)
})
