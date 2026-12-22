@echo off
chcp 65001 >nul
rem 윈도우에서 이 폴더를 http://localhost:8642 로 엽니다. 끝낼 때는 이 창을 닫으세요.
cd /d "%~dp0"
start "" http://localhost:8642/index.html
where py >nul 2>nul && (py -m http.server 8642 & goto :eof)
where python >nul 2>nul && (python -m http.server 8642 & goto :eof)
echo 파이썬이 없어 열 수 없습니다. https://www.python.org 에서 설치한 뒤 다시 실행하세요.
pause
