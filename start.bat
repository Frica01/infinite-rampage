@echo off
setlocal
cd /d "%~dp0"
call build.bat
if errorlevel 1 exit /b 1
echo Open http://localhost:8088
call npm run start -- --open http://localhost:8088
exit /b %errorlevel%
