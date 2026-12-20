// Synthetic-only terminal rehearsal. No project configuration, remote clients or disk writes.
import {terminal} from '../staging/recovery-input.mjs'
import {recover} from '../staging/recovery-flow.mjs'
import {fixture,demoRef,id,demoPassword} from './recovery-fixture.mjs'
import {accounts} from '../staging/bundle.mjs'
const demo=fixture()
const io=terminal()
try{
 console.log('DEMO ONLY. No network or real files. Never enter actual credentials.')
 console.log('Reference:',demoRef,'Mode: rotate. Mock key: sb_secret_demo')
 accounts.forEach((role,i)=>console.log(role,id(i),demoPassword(i)))
 const all=await recover({...demo,ask:io.ask,log:line=>console.log('SIMULATION:',line)})
 console.log(all?'All four simulated accounts passed.':'Partial demonstration finished.')
}catch{console.log('Demo stopped. No real accounts affected.');process.exitCode=1}
finally{io.close()}
