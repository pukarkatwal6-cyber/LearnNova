// Run directly in a trusted terminal. No account requests or file edits.
import {createInterface} from 'node:readline/promises'
import {Writable} from 'node:stream'
import {readFileSync} from 'node:fs'
import {roleFields} from './role-fields.mjs'
const role=process.argv[2]
if(!process.stdin.isTTY||!process.stdout.isTTY||!['student','admin','teacher','owner'].includes(role)){
 console.error('Run node staging/compare-local.mjs followed by one role in a private terminal.')
 process.exitCode=2
}else{
 let input
 try{
  const fields=roleFields(readFileSync('.env.staging.roles.local','utf8'))
  input=createInterface({input:process.stdin,output:new Writable({write(_chunk,_enc,done){done()}}),terminal:true,historySize:0})
  input.on('SIGINT',()=>{input.close();process.exitCode=2})
  process.stdout.write('Enter the saved staging password for '+role+' (hidden, offline comparison only): ')
  const entered=await input.question('')
  if(entered===fields[role])console.log('\nMatches the parsed local role field. Hosted validity remains unverified.')
  else{console.log('\nLocal entry differs. Check the password manager and role file privately.');process.exitCode=1}
 }catch{console.error('\nComparison unavailable. No data modified.');process.exitCode=2}
 finally{input?.close()}
}
