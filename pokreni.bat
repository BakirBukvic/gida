@echo off
chcp 65001 >nul
title Gida
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Treba ti Node.js 20 ili noviji: https://nodejs.org
  pause
  exit /b 1
)
if not exist node_modules\ws (
  echo Prvo pokretanje, pripremam igru...
  call npm install --omit=dev
)
node server/index.js --otvori
pause
