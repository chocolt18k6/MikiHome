@echo off
setlocal
cd /d "%~dp0"
where.exe node.exe >nul 2>nul
if not errorlevel 1 (
    node.exe serve.cjs 4175 --open --companion
    exit /b
)
start "" "%~dp0companion.html"
