import {exchange,mergeEvents} from './attempts.js'
import {supabase} from './supabase.js'
import {useState,useEffect} from 'react'

export function useAttempts(uid,subject){
 const key='ln-practice-v1:'+uid+':'+subject
 const [status,say]=useState(uid?'Saved on this device':'Session only')
 function cached(){
  try{
   const records=uid&&JSON.parse(localStorage.getItem(key)||'[]')
   return Array.isArray(records)?records.filter(x=>x?.student===uid&&x.subject===subject&&typeof x.id==='string'&&Number.isInteger(x.seed)&&Number.isFinite(Date.parse(x.occurred))):[]
  }catch{return []}
 }
 const [history,set]=useState(cached)
 const [retry,bump]=useState(0)
 useEffect(()=>{
  if(!uid||!supabase||import.meta.env.VITE_V10_PRACTICE!=='true')return
  let active=true
  const refresh=()=>bump(x=>x+1)
  window.addEventListener('online',refresh)
  window.addEventListener('focus',refresh)
  say('Sync pending')
  const timer=setTimeout(async()=>{
   try{
    const sent=await exchange(supabase,uid,subject,mergeEvents(history,cached()))
    const merged=mergeEvents(cached(),sent)
    if(!active)return
    set(merged)
    try{localStorage.setItem(key,JSON.stringify(merged));if(merged.length>sent.length)refresh();else say('Synced')}
    catch{say('Synced · device storage unavailable')}
   }catch{if(active)say('Sync incomplete · retry on reconnect or reopen')}
  },350)
  return ()=>{active=false;clearTimeout(timer);window.removeEventListener('online',refresh);window.removeEventListener('focus',refresh)}
 },[key,retry])
 function record(fields){
  const event={...fields,id:crypto.randomUUID(),student:uid,subject,occurred:new Date().toISOString()}
  const next=mergeEvents([event],history,cached())
  bump(x=>x+1)
  set(next)
  if(uid)try{localStorage.setItem(key,JSON.stringify(next))}catch{say('Device storage unavailable')}
 }
 return {history,record,status}
}
