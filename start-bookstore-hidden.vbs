Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
siteDir = fso.GetParentFolderName(WScript.ScriptFullName)
shell.Run """" & siteDir & "\start-bookstore.bat""", 0, False
