@echo off
chcp 65001 >nul 2>&1
title Книжная точка
cd /d "%~dp0"

call "%~dp0start-bookstore.bat"

set /a TRIES=0
:WAIT
set /a TRIES+=1
if %TRIES% gtr 25 goto OPEN
ping 127.0.0.1 -n 2 >nul
netstat -ano 2>nul | findstr /R /C:":8080 .*LISTENING" >nul
if %errorlevel%==0 goto OPEN
goto WAIT

:OPEN
start "" "http://127.0.0.1:8080"
exit /b 0
