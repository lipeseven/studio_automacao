@echo off
title Oficina do Lipeset
cd /d "%~dp0"
node app\servidor\index.mjs --abrir
if errorlevel 1 pause
