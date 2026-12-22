#!/bin/bash
# 브이월드 인증키를 index.html 안에 직접 넣습니다(vworld_key.js 파일도 함께 만듭니다).
# 그러면 받는 사람은 키를 넣지 않고 바로 위성지도를 봅니다.
cd "$(dirname "$0")"
echo "브이월드 인증키를 한 번만 붙여넣고 엔터를 누르세요."
echo "(보안 때문에 붙여넣어도 화면에 아무것도 안 보이는 게 정상입니다)"
read -s KEY
KEY="$(printf '%s' "$KEY" | tr -cd 'A-Za-z0-9-')"
echo "입력된 글자 수: ${#KEY}"
if [ -z "$KEY" ]; then echo "입력이 비어 있어 저장하지 않았습니다."; exit 1; fi
printf "window.VWORLD_KEY = '%s';\n" "$KEY" > vworld_key.js
KEY="$KEY" python3 - <<'PY'
import os, re
p = 'index.html'; s = open(p, encoding='utf-8').read()
tag = "<script>window.VWORLD_KEY = '%s';</script>" % os.environ['KEY']
s, n = re.subn(r'<script src="vworld_key\.js"></script>|<script>window\.VWORLD_KEY = \'[A-Za-z0-9-]*\';</script>', tag, s, count=1)
open(p, 'w', encoding='utf-8').write(s)
print('index.html에 키를 넣었습니다.' if n else '키를 넣을 자리를 찾지 못했습니다. Claude에게 알려 주세요.')
PY
echo "이제 index.html 파일 하나만 보내도 됩니다(위성지도가 안 뜨면 Claude에게 알려 주세요)."
