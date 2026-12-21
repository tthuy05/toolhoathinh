@echo off
cd /d "%~dp0"
if not exist node_modules\express call setup.bat
if errorlevel 1 exit /b 1
node launch.js
