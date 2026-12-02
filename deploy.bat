@echo off
setlocal EnableExtensions
cd /d "%~dp0"
set "IMAGE=infinite-rampage:local"
set "CONTAINER=infinite-rampage"
set "PORT=8088"
set "URL=http://localhost:%PORT%"

echo Infinite Rampage V2.4.1 PREVIEW 1
echo [1/5] Checking Docker Desktop...
where docker >nul 2>&1
if errorlevel 1 (
    echo ERROR: Docker CLI not found. Install Docker Desktop first.
    goto :failed
)
docker info >nul 2>&1
if errorlevel 1 (
    echo ERROR: Docker engine is not ready. Start Docker Desktop and retry.
    goto :failed
)
if not exist "Dockerfile" (
    echo ERROR: Place deploy.bat in the project root next to Dockerfile.
    goto :failed
)

echo [2/5] Building %IMAGE%...
docker build -t "%IMAGE%" .
if errorlevel 1 (
    echo ERROR: Build failed. Existing container was not changed.
    goto :failed
)

echo [3/5] Replacing existing game container...
docker container inspect "%CONTAINER%" >nul 2>&1
if not errorlevel 1 (
    docker rm -f "%CONTAINER%"
    if errorlevel 1 goto :failed
)

echo [4/5] Starting game on port %PORT%...
docker run -d --name "%CONTAINER%" -p %PORT%:80 --restart unless-stopped "%IMAGE%"
if errorlevel 1 goto :failed

echo [5/5] Checking HTTP service...
where curl.exe >nul 2>&1
if errorlevel 1 (
    powershell -NoProfile -Command "for ($i=0; $i -lt 15; $i++) { try { $r=Invoke-WebRequest -UseBasicParsing -Uri '%URL%/' -TimeoutSec 2; if ($r.StatusCode -eq 200) { exit 0 } } catch {} ; Start-Sleep -Seconds 1 }; exit 1"
    if errorlevel 1 goto :unhealthy
    goto :success
)
for /l %%I in (1,1,15) do (
    curl.exe --noproxy "*" -fsS --max-time 2 "%URL%/" -o nul >nul 2>&1
    if not errorlevel 1 goto :success
    timeout /t 1 /nobreak >nul
)
goto :unhealthy

:success
echo.
echo SUCCESS: %URL%
start "" "%URL%"
if /i not "%~1"=="--no-pause" pause
exit /b 0

:unhealthy
echo ERROR: Container started but HTTP check failed.
docker logs --tail 40 "%CONTAINER%"
goto :failed

:failed
echo.
echo Deployment failed. Review the messages above.
if /i not "%~1"=="--no-pause" pause
exit /b 1
