param([switch]$RequireWritable)
# Read-only local validation. Never print any password, path, project reference or key.
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
git check-ignore --quiet .env.staging.roles.local
if($LASTEXITCODE -ne 0){throw 'Role file is not ignored. Stop.'}
$item=Get-Item -Force -LiteralPath .env.staging.roles.local
if($item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected link. Stop.'}
$rules=(Get-Acl -LiteralPath $item.FullName).GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])
$identity=[Security.Principal.WindowsIdentity]::GetCurrent().User
if($rules.Count -ne 1 -or $rules[0].IdentityReference -ne $identity -or $rules[0].IsInherited -or $rules[0].AccessControlType -ne 'Allow'){throw 'Review role file permissions before continuing.'}
if($RequireWritable){
  if($item.Attributes -band [IO.FileAttributes]::ReadOnly){exit 22}
  try{
    $handle=[IO.File]::Open($item.FullName,[IO.FileMode]::Open,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
    $handle.Dispose()
  }catch{
    if(($_.Exception.GetBaseException().HResult -band 65535) -in 32,33){exit 21}
    exit 23
  }
}
Write-Host 'Role file is ignored and user-only.'
@'
import {load} from './staging/config.mjs'
import {readFileSync} from 'node:fs'
import {roleFields} from './staging/role-fields.mjs'
try{
 load()
 const raw=readFileSync('.env.staging.roles.local','utf8')
 const values=Object.values(roleFields(raw))
 if(new Set(values).size!==4)throw Error()
 console.log('Distinct staging target and four separate nonempty password fields. Rotation and revocation require independent verification.')
}catch{console.error('Check staging target and role file format privately.');process.exitCode=1}
'@ | node --input-type=module
if($LASTEXITCODE -ne 0){throw 'Configuration check incomplete.'}
