$siteDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbs = Join-Path $siteDir 'start-bookstore-hidden.vbs'
$startup = [Environment]::GetFolderPath('Startup')
$lnkPath = Join-Path $startup 'BookStore.lnk'

$wsh = New-Object -ComObject WScript.Shell
$shortcut = $wsh.CreateShortcut($lnkPath)
$shortcut.TargetPath = Join-Path $siteDir 'BookStore.bat'
$shortcut.WorkingDirectory = $siteDir
$shortcut.Description = 'Bookstore offline localhost:8080'
$shortcut.Save()

Write-Host "Autostart: $lnkPath"
