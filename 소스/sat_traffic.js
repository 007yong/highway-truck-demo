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
  buildFlow();
  map.addSource('flow', {type: 'geojson', data: flowData()});
  map.addLayer({id: 'flow', type: 'line', source: 'flow', layout: {'line-join': 'round', 'line-cap': 'round'},
    paint: {'line-color': flowCol, 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 3, 10, 6, 13, 8, 16, 10], 'line-opacity': 0.92}}, 'dots-both');
  map.addSource('avc', {type: 'geojson', data: fc([])});
  map.addLayer({id: 'avc', type: 'circle', source: 'avc', minzoom: 8, paint: {
    'circle-color': '#ffffff', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 3, 12, 5], 'circle-stroke-color': flowCol, 'circle-stroke-width': 2.5}}, 'dots-both');
  map.addLayer({id: 'avc-t', type: 'symbol', source: 'avc', minzoom: 9, layout: {'text-field': ['get', 'lab'], 'text-font': TEXT, 'text-size': 11.5, 'text-offset': [0, 1.2], 'text-anchor': 'top'}, paint: {...halo, 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.9)'}});
  tfApply();
}
function trafficTip(p) { if (p.si != null) return flowTip(p.si); return `<b>AVC ${esc(p.route)} ${p.km}km</b><br>하루 평균 ${nfmt(p.dTot)}대 중 <b>화물차 ${nfmt(p.dTrk)}대 (${Math.round(p.share * 100)}%)</b><br>대형 트레일러(8~12종) ${nfmt(p.dHvy)}대 · 2023~2025 평균`; }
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

// ---- 화물차 통행 흐름: 요일·시각별 평균(2023~2025, 양방향) 화물차 대수로 고속도로를 칠함
const FLOW = DATA.flow;
const WDN = ['월', '화', '수', '목', '금', '토', '일'];
const FLOWCUT = [[100, '#22c55e', '원활'], [300, '#facc15', '보통'], [600, '#f97316', '많음'], [1000, '#ef4444', '매우 많음'], [1e9, '#7f1d1d', '최대']];
const flowCol = ['step', ['get', 'v'], '#8b94a3', 0, '#22c55e', 100, '#facc15', 300, '#f97316', 600, '#ef4444', 1000, '#7f1d1d'];
const tf = {wd: (new Date().getDay() + 6) % 7, h: new Date().getHours(), play: null, date: null};
const dWd = d => (new Date(d + 'T12:00:00').getDay() + 6) % 7;
const dAdd = (d, n) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const tfKey = () => hourKey(tf.date, tf.h, 30);
window.__tf = tf;
let flowSeg = [];
function buildFlow() {
  flowSeg = [];
  Object.entries(FLOW.rt).forEach(([r, st]) => {
    const p = GEO.nav[r]?.p; if (!p) return;
    let run = null;
    for (let k = 0; k + 1 < p.length; k++) {
      const km = (p[k][2] + p[k + 1][2]) / 2; let best = null, bd = 12;
      st.forEach(([si, skm]) => { const d = Math.abs(skm - km); if (d < bd) { bd = d; best = si; } });
      if (best == null) { run = null; continue; }
      if (!run || run.si !== best) { run = {si: best, c: [[p[k][0], p[k][1]]]}; flowSeg.push(run); }
      run.c.push([p[k + 1][0], p[k + 1][1]]);
    }
  });
}
const fv = (si, a = FLOW.trk) => a[si][tf.wd * 24 + tf.h] || -1;
function flowData() {
  return fc(flowSeg.map(g => ({type: 'Feature', properties: {si: g.si, v: fv(g.si)}, geometry: {type: 'LineString', coordinates: g.c}})));
}
function flowTip(si) {
  const t = fv(si), a = fv(si, FLOW.tot);
  if (t < 0) return `<b>${esc(FLOW.rn[si])} · ${WDN[tf.wd]}요일 ${String(tf.h).padStart(2, '0')}시</b><br>이 시각 측정값이 부족합니다`;
  return `<b>${esc(FLOW.rn[si])} · ${WDN[tf.wd]}요일 ${String(tf.h).padStart(2, '0')}시</b><br>화물차 <b>${nfmt(t)}대/시</b> · 전체 ${nfmt(a)}대/시 (화물차 ${a ? Math.round(t / a * 100) : 0}%)<br><span style="opacity:.75">2023~2025 같은 요일·시각 평균, 양방향 합 · AVC ${esc(FLOW.ids[si])}</span>`;
}
function tfApply() {
  if (!ready) return;
  map.getSource('flow')?.setData(flowData());
  map.getSource('avc')?.setData(fc(FLOW.ids.map((id, si) => pt(FLOW.ll[si], {si, v: fv(si), lab: fv(si) < 0 ? '측정 없음' : `화물 ${nfmt(fv(si))}/시`}))));
  setDots(); drawLgd();
  $('tfH').value = tf.h; $('tfHo').textContent = String(tf.h).padStart(2, '0') + '시'; $('tfWd').value = tf.wd;
  $('tfD').value = tf.date || '';
  // 날짜가 있으면 전국 날씨도 같은 날짜·시각으로
  if (tf.date && wx.i != null && syncOn() && wx.k !== tfKey() && wx.pend !== tfKey()) wxShowKey(tfKey(), null, true);
}
// 전국 날씨 → 시각 패널: 날씨 시각(정시 관측 = 앞 1시간)을 날짜·요일·시각으로 맞춘다
window.wxToTf = () => {
  if (!syncOn() || !wx.k) return;
  const k = wx.k; let d = `${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}`, h = +k.slice(8, 10) - 1;
  if (h < 0) { h = 23; d = dAdd(d, -1); }
  tf.date = d; tf.h = h; tf.wd = dWd(d); tfApply();
};
// 화물차 통행량을 켠 채 전국 날씨를 열면: 고른 날짜, 없으면 이 요일·시각의 가장 최근 사고 날
window.tfOpenWx = () => {
  if (tf.date) { wxShowKey(tfKey(), null, true); return; }
  const r = [...R].filter(x => dWd(x.date) === tf.wd && x.hour === tf.h).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (r) { wxFromAcc(r); return; }
  let d = '2025-12-31'; while (dWd(d) !== tf.wd) d = dAdd(d, -1);
  tf.date = d; tfApply(); wxShowKey(tfKey(), null, true);
};
window.tfSet = (wd, h) => { tf.wd = wd; tf.h = h; tfApply(); };
function initFlowUI() {
  $('tfWd').innerHTML = WDN.map((w, i) => `<option value="${i}">${w}요일</option>`).join('');
  $('tfWd').onchange = e => { const n = +e.target.value; if (tf.date) tf.date = dAdd(tf.date, n - tf.wd); tf.wd = n; tfApply(); };
  $('tfD').onchange = e => { const v = e.target.value; tf.date = v || null; if (v) tf.wd = dWd(v); tfApply(); if (v && wx.i == null) wxShowKey(tfKey(), null, true); };
  $('tfDx').onclick = () => { tf.date = null; tfApply(); };
  $('tfH').oninput = e => { tf.h = +e.target.value; tfApply(); };
  $('tfPlay').onclick = () => {
    if (tf.play) { clearInterval(tf.play); tf.play = null; $('tfPlay').textContent = '▶'; $('tfPlay').setAttribute('aria-label', '시간 흐름 재생'); return; }
    $('tfPlay').textContent = '❚❚'; $('tfPlay').setAttribute('aria-label', '멈춤');
    tf.play = setInterval(() => { tf.h = (tf.h + 1) % 24; if (tf.h === 0) { tf.wd = (tf.wd + 1) % 7; if (tf.date) tf.date = dAdd(tf.date, 1); } tfApply(); }, 900);
  };
}
