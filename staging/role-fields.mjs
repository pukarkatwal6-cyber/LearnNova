import {parseEnv} from 'node:util'
export function roleFields(raw){
 const parsed=parseEnv(raw)
 const values={}
 for(const role of ['student','teacher','admin','owner']){
  const key='STAGING_'+role.toUpperCase()+'_PASSWORD'
  const lines=raw.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trimStart().startsWith(key+'='))
  const literal=lines[0]?.trimStart().slice(key.length+1)
  const value=parsed[key]
  const quoted=literal&&["'",'"','`'].includes(literal[0])&&literal.at(-1)===literal[0]
  if(lines.length!==1||!value?.trim()||/[\r\n\0]/.test(value)||
     (quoted?literal.slice(1,-1):literal)!==value)throw Error('Check '+role+' field formatting')
  values[role]=value
 }
 return values
}
