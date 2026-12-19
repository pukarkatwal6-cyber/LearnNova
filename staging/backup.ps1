# Interactive Windows terminal only. Supply a staging CA certificate path, never a password argument.
param([Parameter(Mandatory=$true)][string]$Certificate,[switch]$ApplyV10)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$hostName=node --input-type=module -e "import {load} from './staging/config.mjs';console.log('db.'+new URL(load().url).hostname)"
if($LASTEXITCODE -ne 0 -or $hostName -notmatch '^db\.[a-z0-9]{20}\.supabase\.co$'){throw 'Staging exclusion failed'}
$ca=(Resolve-Path -LiteralPath $Certificate).Path
if(-not $ApplyV10 -and (Read-Host 'Enter the direct staging database hostname from Connect to confirm the target') -cne $hostName){throw 'Target mismatch'}
$bin='C:\Program Files\PostgreSQL\19\bin'
$root=Join-Path $env:LOCALAPPDATA ('LearnNova-Recovery-'+[guid]::NewGuid().ToString())
$acl=[Security.AccessControl.DirectorySecurity]::new()
$acl.SetAccessRuleProtection($true,$false)
$self=[Security.Principal.WindowsIdentity]::GetCurrent().User
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($self,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
$folder=[IO.Directory]::CreateDirectory($root,$acl)
$rules=(Get-Acl -LiteralPath $root).GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])
if($rules.Count -ne 1 -or $rules[0].IdentityReference -ne $self){throw 'Private folder check failed'}
$file=Join-Path $root 'staging.backup'
# This script must run in a fresh powershell.exe -File process.
Get-ChildItem Env: | Where-Object Name -Match '^PG' | ForEach-Object { [Environment]::SetEnvironmentVariable($_.Name,$null,'Process') }
$env:PGSSLMODE='verify-full'
$env:PGSSLROOTCERT=$ca
$env:PGCONNECT_TIMEOUT='15'
$env:PGOPTIONS='-c default_transaction_read_only=on'
if($ApplyV10){
  node staging/refresh-v10.mjs $file $hostName
  if($LASTEXITCODE -ne 0){throw 'Stopped. Do not retry.'}
  exit 0
}
Write-Host 'Private recovery directory:' $root
node staging/private-dump.mjs $file $bin $hostName
if($LASTEXITCODE -ne 0){throw 'Backup incomplete.'}
node staging/inventory.mjs $file $bin
if($LASTEXITCODE -ne 0){throw 'Inventory verification failed'}
node staging/rehearse.mjs $file
if($LASTEXITCODE -ne 0){throw 'Data rehearsal incomplete. Keep the archive.'}
node staging/export-storage.mjs $file
if($LASTEXITCODE -ne 0){throw 'Storage verification incomplete. Keep the archive.'}
