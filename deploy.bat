@echo off
setlocal EnableExtensions
cd /d "%~dp0"
set "IMAGE=infinite-rampage:local"
set "CONTAINER=infinite-rampage"
set "BACKUP=infinite-rampage-rollback"
set "OLD=0"
set "RUNNING=0"
set "CREATED=0"
set "PORT=8088"
set "URL=http://localhost:%PORT%"

echo Infinite Rampage - building release from current checkout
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

echo [3/5] Preserving existing game container...
docker container inspect "%BACKUP%" >nul 2>&1
if not errorlevel 1 (
    echo ERROR: Existing rollback container. Inspect it first.
    goto :failed
)
docker container inspect "%CONTAINER%" >nul 2>&1
if not errorlevel 1 (
    for /f %%I in ('docker inspect -f "{{.State.Running}}" "%CONTAINER%"') do if "%%I"=="true" set "RUNNING=1"
    docker rename "%CONTAINER%" "%BACKUP%"
    if errorlevel 1 goto :failed
    set "OLD=1"
    docker stop "%BACKUP%"
    if errorlevel 1 goto :rollback
)

echo [4/5] Starting game on port %PORT%...
docker create --name "%CONTAINER%" -p %PORT%:80 --restart unless-stopped "%IMAGE%"
if errorlevel 1 goto :rollback
set "CREATED=1"
docker start "%CONTAINER%"
if errorlevel 1 goto :rollback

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
if "%OLD%"=="1" (
    echo Previous image ID for manual rollback:
    docker inspect -f "{{.Image}}" "%BACKUP%"
    docker rm "%BACKUP%"
)
echo.
echo SUCCESS: %URL%
start "" "%URL%"
if /i not "%~1"=="--no-pause" pause
exit /b 0

:unhealthy
echo ERROR: Container started but HTTP check failed.
docker logs --tail 40 "%CONTAINER%"
goto :rollback

:rollback
if "%CREATED%"=="1" docker rm -f "%CONTAINER%"
if "%OLD%"=="1" docker rename "%BACKUP%" "%CONTAINER%"
if "%RUNNING%"=="1" docker start "%CONTAINER%"
echo Rollback attempted. Check Docker status.
goto :failed

:failed
echo.
echo Deployment failed. Review the messages above.
if /i not "%~1"=="--no-pause" pause
exit /b 1
