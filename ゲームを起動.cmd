@echo off
setlocal
where.exe node.exe >nul 2>&1
if not errorlevel 1 (
  node.exe "%~dp0play.mjs" --open
  if not errorlevel 1 exit /b 0
)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%~dp0docs\index.html"
  exit /b
)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%~dp0docs\index.html"
  exit /b
)
start "" "%~dp0docs\index.html"
