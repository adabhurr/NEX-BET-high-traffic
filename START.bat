@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\prisma (echo Run INSTALL.bat first. & pause & exit /b 1)
if not exist .env (echo Configure .env first. & pause & exit /b 1)
call npm run db:deploy
if errorlevel 1 goto :failed
call npm run db:seed
if errorlevel 1 goto :failed
echo Open http://localhost:3000 in your browser.
call npm run dev
if errorlevel 1 goto :failed
exit /b 0
:failed
echo Startup failed. Check .env, network access and PostgreSQL.
pause
exit /b 1
