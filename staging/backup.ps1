# Interactive Windows terminal only. Supply a staging CA certificate path, never a password argument.
param([Parameter(Mandatory=$true)][string]$Certificate)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$hostName=node --input-type=module -e "import {load} from './staging/config.mjs';console.log('db.'+new URL(load().url).hostname)"
if($LASTEXITCODE -ne 0 -or $hostName -notmatch '^db\.[a-z0-9]{20}\.supabase\.co$'){throw 'Staging exclusion failed'}
$ca=(Resolve-Path -LiteralPath $Certificate).Path
if((Read-Host 'Enter the direct staging database hostname from Connect to confirm the target') -cne $hostName){throw 'Target mismatch'}
$bin='C:\Program Files\PostgreSQL\19\bin'
$root=Join-Path $env:LOCALAPPDATA ('LearnNova-Recovery-'+[guid]::NewGuid().ToString())
$folder=New-Item -ItemType Directory -Path $root
$acl=Get-Acl -LiteralPath $root
$acl.SetAccessRuleProtection($true,$false)
$self=[Security.Principal.WindowsIdentity]::GetCurrent().User
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($self,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
Set-Acl -LiteralPath $root -AclObject $acl
$rules=(Get-Acl -LiteralPath $root).GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])
if($rules.Count -ne 1 -or $rules[0].IdentityReference -ne $self){throw 'Private folder check failed'}
$file=Join-Path $root 'staging.backup'
# This script must run in a fresh powershell.exe -File process.
Get-ChildItem Env: | Where-Object Name -Match '^PG' | ForEach-Object { [Environment]::SetEnvironmentVariable($_.Name,$null,'Process') }
$env:PGSSLMODE='verify-full'
$env:PGSSLROOTCERT=$ca
$env:PGCONNECT_TIMEOUT='15'
$env:PGOPTIONS='-c default_transaction_read_only=on'
Write-Host 'Private recovery directory:' $root
& "$bin\pg_dump.exe" -W -Fc --lock-wait-timeout=10s -h $hostName -p 5432 -U postgres -d postgres -f $file 2> (Join-Path $root 'private-dump.log')
if($LASTEXITCODE -ne 0){throw 'Backup incomplete. Review the private log locally.'}
node staging/inventory.mjs $file $bin
if($LASTEXITCODE -ne 0){throw 'Inventory verification failed'}
