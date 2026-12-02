@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js 22.12 or newer is required. 1>&2
  exit /b 1
)
where npm >nul 2>&1
if errorlevel 1 (
  echo npm was not found on PATH. 1>&2
  exit /b 1
)
call npm ci
if errorlevel 1 exit /b 1
call npm run build
exit /b %errorlevel%
