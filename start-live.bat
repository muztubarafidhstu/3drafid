@echo off
rem Starts the shop for the internet (live mode) on a Windows PC. Use together with a Cloudflare Tunnel, see DEPLOY.md.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download the LTS version from https://nodejs.org , install it, then double-click this file again.
  pause
  exit /b 1
)
if not exist live-settings.bat (
  copy live-settings.example.bat live-settings.bat >nul
  echo.
  echo A settings file was created: live-settings.bat
  echo Notepad opens now. Put your two website names and your admin password, save, close Notepad, then run start-live.bat again.
  notepad live-settings.bat
  pause
  exit /b 0
)
if not exist node_modules (
  echo First run: installing, this takes a minute...
  call npm ci --omit=dev
  if errorlevel 1 (
    echo Install failed. Check your internet connection and try again.
    pause
    exit /b 1
  )
)
call live-settings.bat
set PORT=3000
set HOST=127.0.0.1
set TRUST_PROXY=1
set COOKIE_SECURE=1
echo.
echo The shop is running. Keep this window open: closing it takes the website offline.
echo Customers:  %SITE_URL%
echo Admin:      https://%ADMIN_HOST%
echo.
node server.js
pause
