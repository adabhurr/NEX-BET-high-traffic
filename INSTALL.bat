@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22.12 or newer with npm first. & pause & exit /b 1)
node -e "const [m,n]=process.versions.node.split('.').map(Number);process.exit(m>22 || (m===22 && n>=12) ? 0 : 1)"
if errorlevel 1 (echo Node.js 22.12 or newer is required. & pause & exit /b 1)
node scripts\init-env.mjs
if errorlevel 1 goto :failed
if exist package-lock.json (call npm ci) else (call npm install)
if errorlevel 1 goto :failed
echo Dependencies installed. Set PostgreSQL connection strings in .env, then run START.bat.
pause
exit /b 0
:failed
echo Installation failed. Review the message above.
pause
exit /b 1
