import {accounts,email} from '../staging/bundle.mjs'
import {roleFields} from '../staging/role-fields.mjs'

export const demoRef='demodemodemodemodemo'
export const id=i=>'00000000-0000-4000-8000-00000000000'+i
export const demoPassword=i=>'synthetic-example-only-000'+i
export function fixture(){
 const users=accounts.map((r,i)=>({id:id(i),email:email(r)}))
 const passwords=new Map()
 let raw=accounts.map(r=>'STAGING_'+r.toUpperCase()+'_PASSWORD="demo-old-'+r+'"').join('\r\n')
 const events=[]
 return {
  url:'https://'+demoRef+'.supabase.co',events,stage(){},
  read:()=>raw,
  save(before,after){
   if(before!==raw)throw Error()
   for(const [uid,p] of passwords){
    const i=users.findIndex(u=>u.id===uid)
    if(roleFields(after)[accounts[i]]!==p)throw Error()
   }
   raw=after;events.push('save')
  },
  makeAdmin(){return {
   identity:async uid=>users.find(u=>u.id===uid),
   async update(uid,password){
    passwords.set(uid,password);events.push('update')
    return users.find(u=>u.id===uid)
   }
  }},
  makeAuth(){return {
   async login(address,password){
    const user=users.find(u=>u.email===address)
    if(passwords.get(user.id)!==password)throw Error()
    events.push('login');return {user}
   },
   async role({user}){
    events.push('role')
    const role=accounts[users.indexOf(user)]
    return role==='owner'?'super_admin':role
   },
   async revoke(){events.push('logout')}
  }}
 }
}
