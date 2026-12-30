@echo off
setlocal
cd /d "%~dp0"
set "SSLKEYLOGFILE="
for %%P in ("%LOCALAPPDATA%\Programs\Python\Python311\python.exe" "%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe") do (
 if exist "%%~P" (
  "%%~P" -I -c "import sys, ssl; sys.exit(sys.version_info < (3,11))" >nul 2>&1
  if not errorlevel 1 (
   set "runtime=%%~P"
   goto launch
  )
 )
)
py -3 -I -c "import sys, ssl; sys.exit(sys.version_info < (3,11))" >nul 2>&1
if not errorlevel 1 (
 py -3 -I connect.py serve %*
 goto done
)
for /f "delims=" %%P in ('where python.exe 2^>nul ^| findstr /i /v "WindowsApps"') do (
 "%%P" -I -c "import sys, ssl; sys.exit(sys.version_info < (3,11))" >nul 2>&1
 if not errorlevel 1 (
  set "runtime=%%P"
  goto launch
 )
)
echo Install Python 3.11 or newer from python.org, then reopen Start.cmd.
pause
exit /b 1
:launch
"%runtime%" -I connect.py serve %*
:done
if errorlevel 1 (
 echo If Connect is already open, visit http://127.0.0.1:49361/
 pause
 exit /b 1
)
