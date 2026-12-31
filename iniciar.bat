@echo off
cd /d "%~dp0"
echo Iniciando Cronicas D20 em http://127.0.0.1:3000 ...
call npm.cmd run dev
pause
