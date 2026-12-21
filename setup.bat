@echo off
setlocal
set ONNXRUNTIME_NODE_INSTALL=skip
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 LTS and reopen the terminal. & exit /b 1)
node -e "if (+process.versions.node.split('.')[0] < 24) process.exit(1)" || (echo Node.js 24 or newer required. & exit /b 1)
call npm.cmd ci --no-audit --no-fund || exit /b 1
node build.js || exit /b 1
node install-voices.js || echo Piper download unavailable. eSpeak NG is still available.
call doctor.bat
