@echo off
cd /d "%~dp0"
node doctor.js
exit /b %errorlevel%
