@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
if not exist "start.cjs" cd /d "%~dp0FOLIO"
where node >nul 2>nul
if errorlevel 1 (
  echo 请安装 Node.js 22 或更高版本。
  pause
  exit /b 1
)
node start.cjs --ai
if errorlevel 1 pause

