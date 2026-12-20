import test from 'node:test'
import assert from 'node:assert/strict'
import {PassThrough} from 'node:stream'
import {setImmediate as tick} from 'node:timers/promises'
import {recover,reference} from '../staging/recovery-flow.mjs'
import {terminal} from '../staging/recovery-input.mjs'
import {accounts} from '../staging/bundle.mjs'
import {fixture,demoRef,id,demoPassword} from './recovery-fixture.mjs'

function mockTTY(){
 const stdin=new PassThrough()
 stdin.isTTY=true
 stdin.setRawMode=value=>{stdin.isRaw=value}
 let transcript=''
 const ui=terminal(stdin,{isTTY:true,write:s=>{transcript+=s}})
 return {ui,stdin,text:()=>transcript,log:s=>{transcript+=s+'\n'}}
}
test('Reference requires the exact configured project or exact base URL',()=>{
 assert.equal(reference('  '+demoRef+'  '),demoRef)
 assert.equal(reference(' https://'+demoRef+'.supabase.co/ '),demoRef)
 for(const v of ['','a'.repeat(19),demoRef+'.evil','https://'+demoRef+'.supabase.co.evil','http://'+demoRef+'.supabase.co','https://'+demoRef+'.supabase.co/path','https://evil@'+demoRef+'.supabase.co'])assert.equal(reference(v),undefined)
})

test('Visible selections, masked CRLF and bracketed pastes complete every simulated role',async()=>{
 const {ui,stdin,text,log}=mockTTY()
 const demo=fixture()
 const run=recover({...demo,ask:ui.ask,log})
 async function line(value){stdin.write(value+'\r\n');await tick()}
 try{
  await line('x'.repeat(20))
  assert.match(text(),/Project mismatch/)
  assert.deepEqual(demo.events,[])
  await line('  '+demoRef+' ')
  for(const [i,r] of accounts.entries()){
   await line('ROTATE ')
   if(!i)await line('wrong-id')
   await line('\x1b[200~'+id(i)+'\x1b[201~')
   if(!i){
    await line('bad-key')
    await line('sb_secret_demo')
    await line(demoPassword(i))
    await line('not-a-match')
   }
   await line(demoPassword(i))
   await line(demoPassword(i))
   await line('ROTATE '+r)
  }
  assert.equal(await run,true)
  assert.deepEqual(demo.events,accounts.flatMap(()=>['update','login','role','logout','save']))
  assert.match(text(),/Invalid user ID/)
  assert.match(text(),/Passwords did not match/)
  assert.ok(text().includes(demoRef)&&text().includes('ROTATE owner'))
  assert.doesNotMatch(text(),/sb_secret_demo|wrong-id|bad-key|synthetic-example|not-a-match|00000000-/)
 }finally{ui.close()}
 assert.equal(stdin.isRaw,false)
})
test('Multi-line paste, Windows paste shortcut and control keys never reveal secrets',async()=>{
 const {ui,stdin,text}=mockTTY()
 const question=ui.ask('secret',true)
 stdin.write('\x16')
 stdin.write('\x1b[200~first\r\nsecond\x1b[201~\r')
 stdin.write('hiddenX\b\r\n')
 assert.equal(await question,'hidden')
 assert.match(text(),/Ctrl\+Shift\+V/)
 assert.match(text(),/one line/)
 assert.doesNotMatch(text(),/hidden|first|second/)
 const cancelled=ui.ask('cancel',true)
 stdin.write('\x03')
 await assert.rejects(cancelled,/cancelled/)
 ui.close()
 assert.equal(stdin.isRaw,false)
})
test('A mistyped final confirmation never updates an identity',async()=>{
 const demo=fixture()
 const answers=[demoRef,'rotate',id(0),'sb_secret_demo',demoPassword(0),demoPassword(0),'ROTATE admin']
 await assert.rejects(recover({...demo,ask:async()=>answers.shift(),log(){}}),/Confirmation/)
 assert.deepEqual(demo.events,[])
})
