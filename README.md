# 고속도로 화물차 운전자 안전 지도 (사고 × 날씨 × 화물차 통행량)

국가과제 발표용 데모 페이지입니다. 2023–2025년 고속도로 사고를 위성지도(브이월드) 위에 표시하고, 사고 시각의 관측 날씨(기상청 ASOS)와 화물차 통행량(한국도로공사 AVC)을 함께 보여 줍니다.

- **보는 주소**: https://007yong.github.io/highway-truck-demo/
- **발표 슬라이드**: https://007yong.github.io/highway-truck-demo/slides.html (방향키로 넘김, 4장에 데모가 들어 있음)
- **발표 슬라이드 상세판(18장)**: https://007yong.github.io/highway-truck-demo/slides_detail.html (8장에 데모)
- `index.html` — 완성본(데이터 포함). GitHub Pages가 이 파일을 보여 줍니다.
- `소스/` — 수정용 원본 조각과 빌드 스크립트. 고치는 법은 `소스/README.md`.
- `로컬실행/` — 인터넷 주소 없이 내 컴퓨터에서 열 때 쓰는 실행 파일(맥 `.command`, 윈도우 `.bat`). `index.html`과 같은 폴더에 두고 실행하세요.

## 수정해서 다시 올리는 순서
1. `소스/`에서 고친 뒤 `python3 build_sat.py` 실행 → `소스/sat/index.html` 생성
2. 브이월드 키를 넣은 뒤(빌드 결과에는 키가 빠져 있음) 루트의 `index.html`로 교체
3. 커밋·푸시하면 1–2분 뒤 위 주소에 반영됩니다.

기상청·도로공사 인증키는 이 저장소에 넣지 않습니다.
