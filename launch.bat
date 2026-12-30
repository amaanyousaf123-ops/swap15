@echo off
title Launch App
cd /d "%~dp0"

if not exist "node_modules" (
    echo Installing dependencies...
    call npm.cmd install --legacy-peer-deps
    if errorlevel 1 (
        echo Failed to install dependencies.
        pause
        exit /b 1
    )
)

echo Starting dev server on http://localhost:3000 ...
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3000"
call npm.cmd run dev
pause
