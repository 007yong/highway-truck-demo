// ---- 화물차 통행량 (한국도로공사 AVC, 사고가 난 1시간, 같은 노선 ±10km 안 가장 가까운 지점, 상·하행 합)
const TRF = DATA.trf;
const nfmt = n => n == null ? '–' : Math.round(n).toLocaleString('ko-KR');
const TRFF = {
  '통행량이 붙은 사고만': r => !!r.t,
  [`화물차 비율 높은 시간 (${Math.round(TRF.hiShare * 100)}% 이상)`]: r => r.t && r.t.trk / r.t.tot >= TRF.hiShare,
  '평소보다 화물차가 많을 때': r => r.t && r.t.usual != null && r.t.trk > r.t.usual * 1.1
};
const trfTxt = r => !r.t ? '' : `통행량(AVC ${esc(r.t.route)} ${r.t.km}km, 이정 차 ${r.t.d}km · 그 1시간, 양방향): 전체 ${nfmt(r.t.tot)}대 중 <b>화물차 ${nfmt(r.t.trk)}대(${Math.round(r.t.trk / r.t.tot * 100)}%)</b> · 대형 트레일러 ${nfmt(r.t.hvy)}대${r.t.usual != null ? ` · 평소 같은 요일·시간 화물차 ${nfmt(r.t.usual)}대` : ''}`;
function trfLine(rows) {
  const t = rows.filter(r => r.t); if (!t.length) return '<p class="obs">이 구간 사고에는 가까운 AVC 통행량이 없습니다.</p>';
  const sh = t.map(r => r.t.trk / r.t.tot).sort((a, b) => a - b), hi = t.filter(TRFF[Object.keys(TRFF)[1]]).length;
  return `<p class="obs">화물차 통행량이 붙은 사고 <b>${t.length}</b>건 · 사고 시각 화물차 비율 중앙값 <b>${Math.round(sh[sh.length >> 1] * 100)}%</b> · 화물차 비율 높은 시간에 난 사고 <b>${hi}</b>건</p>`;
}
function initTraffic() {
  const SITE = {}; TRF.sites.forEach(s => SITE[s[0]] = s);
  R.forEach((r, i) => { const x = TRF.acc[i]; if (x) { const s = SITE[x[0]] || []; r.t = {avc: x[0], d: x[1], tot: x[2], trk: x[3], hvy: x[4], usual: x[5], route: s[1] || '', km: s[2] ?? ''}; } });
}
function addTrafficLayers(TEXT, halo) {
  map.addSource('avc', {type: 'geojson', data: fc(TRF.sites.map(s => pt([s[3], s[4]], {id: s[0], route: s[1], km: s[2], dTot: s[5], dTrk: s[6], share: s[7], dHvy: s[8], lab: `화물 ${nfmt(s[6])}/일`})))});
  map.addLayer({id: 'avc', type: 'circle', source: 'avc', paint: {
    'circle-color': ['interpolate', ['linear'], ['get', 'share'], 0.1, '#fde0c5', 0.2, '#f59e0b', 0.3, '#d9480f', 0.45, '#7c2d12'],
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, ['interpolate', ['linear'], ['sqrt', ['get', 'dTrk']], 0, 2.5, 60, 5, 120, 9], 11, ['interpolate', ['linear'], ['sqrt', ['get', 'dTrk']], 0, 5, 60, 10, 120, 16]],
    'circle-stroke-color': '#2b1205', 'circle-stroke-width': 1, 'circle-opacity': 0.85}}, 'dots');
  map.addLayer({id: 'avc-t', type: 'symbol', source: 'avc', minzoom: 9, layout: {'text-field': ['get', 'lab'], 'text-font': TEXT, 'text-size': 11.5, 'text-offset': [0, 1.4], 'text-anchor': 'top'}, paint: {...halo, 'text-color': '#ffe2c2', 'text-halo-color': 'rgba(60,20,0,0.9)'}});
}
function trafficTip(p) { return `<b>AVC ${esc(p.route)} ${p.km}km</b><br>하루 평균 ${nfmt(p.dTot)}대 중 <b>화물차 ${nfmt(p.dTrk)}대 (${Math.round(p.share * 100)}%)</b><br>대형 트레일러(8~12종) ${nfmt(p.dHvy)}대 · 2023~2025 평균`; }
// 결과 그래프 (상대값: 같은 AVC 지점에서 센 통행량 대비 그 주변 ±10km 사고)
function relBars(el, rows, unit) {
  const m = Math.max(...rows.map(r => r[1]));
  el.innerHTML = rows.map(r => `<div><span>${esc(r[0])}</span><i style="width:${r[1] / m * 100}%;background:${r[2]}"></i><em>${r[3]}</em></div>`).join('') + (unit ? `<p class="unit">${unit}</p>` : '');
}
function drawTrafficCharts() {
  const W = Object.fromEntries(TRF.weather.map(w => [w[0], w]));
  relBars($('tw'), ['강수 없음·시정 양호', '비', '눈', '시정 1km 미만'].filter(k => W[k]).map(k => [k, W[k][3], k === '강수 없음·시정 양호' ? '#9aa3ad' : k === '비' ? '#1d4fb8' : k === '눈' ? '#7fd3ff' : '#6b7380', `×${W[k][3].toFixed(1)} · ${W[k][1]}건`]), '맑을 때(강수 없음·시정 양호)를 1로 둔 차 1만 대당 사고');
  relBars($('tq'), TRF.quint.map(q => [`${q[0]} ${Math.round(q[1] * 100)}~${Math.round(q[2] * 100)}%`, q[5], ['#fde0c5', '#fbbf77', '#f59e0b', '#d9480f', '#7c2d12'][TRF.quint.indexOf(q)], `×${q[5].toFixed(1)} · 사망사고 ${Math.round(q[6] * 100)}%`]), '그 시간 화물차 비율이 가장 낮은 20%를 1로 둔 차 1만 대당 사고 · 오른쪽은 사망 사고 비율');
  const lab = {'false,false': '맑음 · 화물차 적음', 'false,true': '맑음 · 화물차 많음', 'true,false': '비·눈·안개 · 화물차 적음', 'true,true': '비·눈·안개 · 화물차 많음'};
  relBars($('tx'), TRF.wx2.map(x => [lab[x[0] + ',' + x[1]], x[4], x[0] ? (x[1] ? '#7c2d12' : '#1d4fb8') : (x[1] ? '#d9480f' : '#9aa3ad'), `×${x[4].toFixed(1)} · ${x[2]}건`]), `화물차 많음 = 그 시간 화물차 비율 ${Math.round(TRF.hiShare * 100)}% 이상(상위 40%)`);
  const hm = Math.max(...TRF.hour.map(h => h[2])), sm = Math.max(...TRF.hour.map(h => h[1]));
  $('th').innerHTML = `<div class="hcols">${TRF.hour.map(h => `<div title="${h[0]}시 · 화물차 비율 ${Math.round(h[1] * 100)}% · 차 1만 대당 사고 ${(h[2] * 1e3).toFixed(1)}(×0.001) · ${h[3]}건"><i class="r" style="height:${h[2] / hm * 100}%"></i><i class="s" style="height:${h[1] / sm * 100}%"></i><span>${h[0] % 3 ? '' : h[0]}</span></div>`).join('')}</div><p class="unit"><i class="lg r"></i>차 1만 대당 사고 <i class="lg s"></i>화물차 비율 · 막대에 올리면 값</p>`;
  $('tcc').textContent = `사고가 난 1시간의 화물차 대수를 같은 지점·같은 요일·같은 시간 평소 값과 비교하면 중앙값 ${TRF.cc.median.toFixed(2)}배, 평소보다 많았던 경우 ${Math.round(TRF.cc.above * 100)}% — 사고 순간에 화물차가 특별히 몰려 있었다는 신호는 없습니다.`;
}
