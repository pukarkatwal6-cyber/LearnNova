# Prepare an empty, private sibling before any secret is written.
param([Parameter(Mandatory=$true)][guid]$Nonce)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$source='.env.staging.roles.local'
$target='.env.staging.roles.'+$Nonce.ToString()+'.local'
$acl=Get-Acl -LiteralPath $source
$null=New-Item -ItemType File -Path $target
Set-Acl -LiteralPath $target -AclObject $acl
$rules=(Get-Acl -LiteralPath $target).GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])
$self=[Security.Principal.WindowsIdentity]::GetCurrent().User
if($rules.Count -ne 1 -or $rules[0].IdentityReference -ne $self -or $rules[0].IsInherited -or $rules[0].AccessControlType -ne 'Allow'){throw 'Unsafe temporary file permissions'}

