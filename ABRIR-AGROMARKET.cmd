@echo off
setlocal
cd /d "%~dp0"
if exist "%ProgramFiles%\nodejs\npm.cmd" set "PATH=%ProgramFiles%\nodejs;%PATH%"
where npm.cmd >nul 2>&1
if errorlevel 1 (
    echo Instala Node.js con el archivo MSI del Escritorio y vuelve a abrir este archivo.
    pause
    exit /b 1
)
if not exist "node_modules\firebase-tools\lib\bin\firebase.js" (
    call npm install
    if errorlevel 1 (
        pause
        exit /b 1
    )
)
call npm run dev -- --abrir
if errorlevel 1 pause

