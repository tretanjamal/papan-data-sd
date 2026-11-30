@echo off
rem Pratinjau situs di komputer ini. Butuh Node.js 20 atau lebih baru.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js belum terpasang. Unduh di https://nodejs.org lalu jalankan lagi. & pause & exit /b 1)
start "" http://localhost:4173/
node alat\server-lokal.mjs
pause
