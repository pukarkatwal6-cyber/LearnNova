# Windows PowerShell 5.1. Never copy owner/group metadata from the original.
param([Parameter(Mandatory=$true)][guid]$Nonce,[switch]$Inspect)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$target=Join-Path (Get-Location).Path ('.env.staging.roles.'+$Nonce.ToString()+'.local')
$self=[Security.Principal.WindowsIdentity]::GetCurrent().User
if(!$Inspect){
  # Supply the private DACL at creation. An existing name must fail closed.
  $private=[Security.AccessControl.FileSecurity]::new()
  $private.SetAccessRuleProtection($true,$false)
  $private.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($self,'FullControl','Allow'))
  $handle=[IO.FileStream]::new($target,[IO.FileMode]::CreateNew,[Security.AccessControl.FileSystemRights]::FullControl,[IO.FileShare]::None,4096,[IO.FileOptions]::None,$private)
  $handle.Dispose()
}
$item=Get-Item -LiteralPath $target -Force
if($item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Unexpected link'}
$acl=Get-Acl -LiteralPath $target
$rules=$acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])
if(!$acl.AreAccessRulesProtected -or $acl.GetOwner([Security.Principal.SecurityIdentifier]) -ne $self -or
   $rules.Count -ne 1 -or $rules[0].IdentityReference -ne $self -or $rules[0].IsInherited -or
   $rules[0].AccessControlType -ne 'Allow' -or $rules[0].FileSystemRights -ne [Security.AccessControl.FileSystemRights]::FullControl){
  throw 'Unsafe temporary file permissions'
}
