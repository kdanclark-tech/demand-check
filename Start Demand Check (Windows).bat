@echo off
REM Double-click this file to start Demand Check on Windows.
cd /d "%~dp0"
title Demand Check

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node isn't installed yet.
  echo Install it from https://nodejs.org ^(the LTS button^), then double-click this file again.
  echo.
  start "" https://nodejs.org
  pause
  exit /b 1
)

start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:4321"
node server.js
pause
