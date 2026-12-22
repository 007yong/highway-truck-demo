#!/bin/bash
# 이 폴더를 http://localhost:8642 로 열어 줍니다 (브이월드 키는 이 주소 기준으로 동작). 끝낼 때는 이 창을 닫으세요.
cd "$(dirname "$0")"
PORT=8642
( sleep 1; open "http://localhost:$PORT/index.html" ) &
python3 -m http.server $PORT
