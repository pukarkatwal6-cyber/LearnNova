import React,{useState,useEffect} from 'react';
import {Cloud,CloudDownload,CloudUpload,LogOut,LockKeyhole,UserRound,Info} from 'lucide-react';
import {supabase} from './supabase.js';
import {readCloudProgress,saveCloudProgress,readLocal,storageKey} from './cloudProgress.js';
import './account.css';

function AuthForm(){
 const [mode,Mode]=useState('signin'),[email,Email]=useState(''),[password,Password]=useState(''),[busy,Busy]=useState(false),[notice,Notice]=useState(''),[error,ErrorSet]=useState('');
 async function submit(e){
  e.preventDefault();Busy(true);Notice('');ErrorSet('');
  try{
   const {data,error}=mode==='signup'?await supabase.auth.signUp({email:email.trim(),password,options:{emailRedirectTo:window.location.origin+window.location.pathname}}):await supabase.auth.signInWithPassword({email:email.trim(),password});
   if(error) throw error;
   Password('');
   if(mode==='signup'&&!data.session){Notice('Check your inbox for a confirmation link, then return here to sign in.');Mode('signin');}
  }catch(e){ErrorSet(e?.message||'Unable to connect. Please try again.');}finally{Busy(false);}
 }
 return <section className="panel account-panel"><div className="account-heading"><LockKeyhole size={22}/><h2>{mode==='signin'?'Sign in':'Create a student account'}</h2></div><p>Sign in with your Supabase account, then open BIT campus & admin. Your permissions determine which dashboard opens.</p><form className="account-form" onSubmit={submit}>
 <label>Email address<input type="email" required autoComplete="email" value={email} onChange={e=>Email(e.target.value)} placeholder="you@example.com"/></label>
 <label>Password<input type="password" required minLength={mode==='signup'?8:undefined} autoComplete={mode==='signup'?'new-password':'current-password'} value={password} onChange={e=>Password(e.target.value)}/></label>
 <button className="primary" disabled={busy}>{busy?'Please wait…':mode==='signin'?'Sign in':'Create account'}</button>
 </form><button className="text-btn" disabled={busy} onClick={()=>{Mode(mode==='signin'?'signup':'signin');Password('');ErrorSet('');Notice('')}}>{mode==='signin'?'New here? Create an account':'Already have an account? Sign in'}</button>
 {notice&&<div role="status" className="notice">{notice}</div>}{error&&<div role="alert" className="feedback retry">{error}</div>}</section>
}
export default function Account({session,p,P,localSaved}){
 const [busy,Busy]=useState(false),[message,Message]=useState(''),[error,ErrorSet]=useState(''),[last,Last]=useState(null);
 const uid=session?.user?.id;
 const [hasGuest,HasGuest]=useState(false);
 useEffect(()=>{try{HasGuest(!!localStorage.getItem(storageKey()))}catch{}},[]);
 async function perform(action){
  Busy(true);ErrorSet('');Message('');
  try{await action()}catch(e){ErrorSet(e?.message||'Could not complete this request. Your local progress is unchanged.')}finally{Busy(false)}
 }
 if(!supabase)return <section className="panel account-panel"><div className="account-heading"><Cloud size={22}/><h2>Cloud backup not configured</h2></div><p>LearnNova is available in guest mode. Follow the Supabase setup in README.md to enable student login and cloud backup. Your lessons and labs work without a database.</p></section>;
 if(!session)return <div className="account-grid"><AuthForm/><section className="panel account-panel"><div className="account-heading"><Cloud size={22}/><h2>Your progress, across devices</h2></div><p>Save your lesson completions, practice records, revision, personal question bank and study plan to your account. Restore the backup on another device when you sign in.</p><div className="notice"><Info size={20}/> Guest progress stays on this browser until you explicitly import it into your account.</div></section></div>;
 return <div className="account-grid"><section className="panel account-panel"><div className="account-heading"><UserRound size={22}/><h2>Student account</h2></div><p className="account-email">{session.user.email}</p><p>Learning activity is saved locally for this account {localSaved?'on this device.':'only while this page is open (browser storage unavailable).'} Your guest data is separate.</p><button className="secondary" disabled={busy} onClick={()=>perform(async()=>{const {error}=await supabase.auth.signOut({scope:'local'});if(error)throw error})}><LogOut size={18}/> Sign out</button>{hasGuest&&<div className="account-import"><h3>Previously studied as a guest?</h3><p>Import the guest copy only if it belongs to you. This replaces this account's local progress; the guest copy remains on this device.</p><button className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Replace this account’s local progress with the guest copy?')){P(readLocal(localStorage));Message('Guest progress imported locally. Save to cloud when ready.');ErrorSet('')}}}>Import guest progress</button></div>}</section>
 <section className="panel account-panel"><div className="account-heading"><Cloud size={22}/><h2>Cloud backup</h2></div><p>Save or restore manually. Saving replaces the previous cloud snapshot; restoring replaces this account’s local copy. Export a backup in Settings first if needed.</p><div className="actions"><button className="primary" disabled={busy} onClick={()=>{if(window.confirm('Replace this account’s cloud backup with the current local progress?'))perform(async()=>{Last(await saveCloudProgress(supabase,uid,p));Message('Cloud backup saved successfully.')})}}><CloudUpload size={18}/> Save to cloud</button><button className="secondary" disabled={busy} onClick={()=>{if(window.confirm('Check for a cloud backup and replace this account’s local progress if one exists?'))perform(async()=>{const backup=await readCloudProgress(supabase,uid);if(!backup){Message('No cloud backup yet. Save progress first.');return;}P(backup.progress);Last(backup.updated_at);Message('Cloud backup restored.')})}}><CloudDownload size={18}/> Restore from cloud</button></div>
 {busy&&<p role="status">Connecting to Supabase…</p>}{last&&<p className="muted">Cloud snapshot: {new Date(last).toLocaleString()}</p>}</section>
 {message&&<div role="status" className="notice account-status">{message}</div>}{error&&<div role="alert" className="feedback retry account-status">{error}</div>}</div>
}
