@echo off
cd /d "%~dp0"
node server.mjs --clean --open
if errorlevel 1 pause
