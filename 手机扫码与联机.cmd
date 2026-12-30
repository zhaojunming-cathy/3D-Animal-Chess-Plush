@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0])>=18?0:1)" >nul 2>nul
if errorlevel 1 (
  echo 同网对战需要 Node.js 18 或更高版本。正在打开单机版。
  start "" "竹影木灵-棋谷奇遇.html"
  pause
  exit /b
)
node "源码\phone.mjs"
if errorlevel 1 pause
endlocal
