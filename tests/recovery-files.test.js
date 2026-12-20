import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {verifyFiles} from '../staging/verify-files.mjs'

test('Synthetic Storage copies match the inventory and reject mismatches, traversal and archive drift',async()=>{
 const root=await mkdtemp(join(tmpdir(),'ln-copy-'))
 const archive=join(root,'synthetic.backup')
 const a=join(root,'source'),b=join(root,'restore')
 for(const dir of [a,b]){
  await mkdir(join(dir,'demo'),{recursive:true})
  await writeFile(join(dir,'demo','file'),'abcd')
 }
 await writeFile(archive,'archive')
 const manifest=name=>writeFile(archive+'.inventory.json',JSON.stringify({
  sha256:createHash('sha256').update('archive').digest('hex'),objects:[{bucket_id:'demo',name}]
 }))
 await manifest('file')
 assert.deepEqual(await verifyFiles(archive,a,b),{matched:1,bytes:4})
 await assert.rejects(verifyFiles(archive,a,a))
 await manifest('../file')
 await assert.rejects(verifyFiles(archive,a,b))
 await manifest('file')
 await writeFile(join(b,'demo','file'),'wxyz')
 await assert.rejects(verifyFiles(archive,a,b))
 await writeFile(join(b,'demo','file'),'abcd')
 await writeFile(archive,'changed')
 await assert.rejects(verifyFiles(archive,a,b))
})
