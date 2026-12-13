@echo off
title Campus Reuse Hub — Launcher
echo ========================================================
echo         CAMPUS REUSE HUB - STARTING PLATFORM
echo ========================================================
echo.
echo [1/2] Starting Backend API Server (Port 5000)...
start "Campus Reuse Hub - Backend Server" cmd /k "cd /d %~dp0server && npm start"

echo [2/2] Starting Frontend Web Client (Port 5173)...
start "Campus Reuse Hub - Frontend Client" cmd /k "cd /d %~dp0client && npm run dev -- --host"

echo.
echo ========================================================
echo  All systems booting! Opening browser in 3 seconds...
echo ========================================================
timeout /t 3 >nul
start http://localhost:5173

echo.
echo Application running!
echo Keep the two black command windows open while using the website.
pause
