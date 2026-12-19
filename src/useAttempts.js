import {useState} from 'react'

export function useAttempts(uid,subject){
 const key='ln-practice-v1:'+uid+':'+subject
 const [status,say]=useState(uid?'Saved on this device':'Session only')
 const [history,set]=useState(()=>{
  try{return uid?JSON.parse(localStorage.getItem(key)||'[]'):[]}
  catch{return []}
 })
 function record(fields){
  const event={...fields,id:crypto.randomUUID(),student:uid,subject,occurred:new Date().toISOString()}
  const next=[event,...history]
  set(next)
  if(uid)try{localStorage.setItem(key,JSON.stringify(next))}catch{say('Device storage unavailable')}
 }
 return {history,record,status}
}
