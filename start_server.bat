@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ========================================================
echo   임상의학입문 족보 퀴즈 로컬 서버를 시작합니다...
echo   PC 브라우저: http://localhost:8000
echo ========================================================
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /C:"IPv4"') do (
    echo   모바일/태블릿(같은 Wi-Fi): http:%%a:8000
)
echo   (종료하려면 이 창을 닫거나 Ctrl+C를 누르세요)
echo ========================================================
start "" http://localhost:8000
python -m http.server 8000 --bind 0.0.0.0
pause
