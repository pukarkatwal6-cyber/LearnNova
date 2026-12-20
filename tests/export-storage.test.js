import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {exportObjects} from '../staging/export-storage.mjs'
test('Storage export verifies independent reads and rejects unsafe or changed objects',async()=>{
 const file=join(mkdtempSync(join(tmpdir(),'ln-objects-')),'fixture')
 const manifest={objects:[{bucket_id:'course',name:'a/test #1',metadata:'{"size":3}'}]}
 let calls=0
 assert.equal(await exportObjects(file,manifest,async path=>{
  assert.equal(path,'course/a/test%20%231')
  calls++
  return Buffer.from('abc')
 }),1)
 assert.equal(calls,2)
 await assert.rejects(exportObjects(file,manifest,async()=>Buffer.from(++calls===3?'abc':'xyz')))
 manifest.objects[0].name='../invalid'
 await assert.rejects(exportObjects(file,manifest,async()=>Buffer.from('abc')))
})
