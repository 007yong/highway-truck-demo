// ---- 그 시각의 전국 날씨 (기상청 ASOS 97개 관측소): 아이콘 + 색칠 지도 + 3D 날씨 효과
const WXD = (() => {
  const d = DATA.wx, bin = atob(d.b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const H = {}; d.hours.forEach((h, i) => H[h] = i);
  return {u, H, hours: d.hours, stns: d.stns, N: d.stns.length};
})();
const pad2 = n => String(n).padStart(2, '0');
// 모든 시각의 관측값: 달마다 파일 하나(wx/YYYYMM.bin.gz), 필요할 때만 받는다
const WXM = {};
function wxMonth(ym) {
  if (ym in WXM) return Promise.resolve(WXM[ym] instanceof Promise ? WXM[ym] : WXM[ym]);
  return WXM[ym] = fetch(`wx/${ym}.bin.gz`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(async b => {
    let u = new Uint8Array(b);
    if (u[0] === 0x1f && u[1] === 0x8b) u = new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    return WXM[ym] = u;
  }).catch(() => (WXM[ym] = null));
}
function wxRow(k) {
  const i = WXD.H[k], L = WXD.N * 5;
  if (i != null) return WXD.u.subarray(i * L, (i + 1) * L);
  const m = WXM[k.slice(0, 6)];
  if (m instanceof Uint8Array) { const o = ((+k.slice(6, 8) - 1) * 24 + +k.slice(8, 10)) * L; return o + L <= m.length ? m.subarray(o, o + L) : null; }
  return m === null ? null : undefined;
}
const keyTxt = k => `${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)} ${(+k.slice(8, 10) + 23) % 24}~${+k.slice(8, 10) || 24}시`;
function hourKey(date, h, m) { const t = new Date(`${date}T${pad2(h)}:${pad2(m)}:00`); if (m > 0) t.setHours(t.getHours() + 1); t.setMinutes(0); return `${t.getFullYear()}${pad2(t.getMonth() + 1)}${pad2(t.getDate())}${pad2(t.getHours())}`; }
function stWx(row, j) {
  const o = j * 5, u = row;
  return {ta: u[o] === 255 ? null : u[o] - 64, rn: u[o + 1] === 255 ? null : u[o + 1] / 4, vis: u[o + 2] === 255 ? null : u[o + 2] / 10, sd: u[o + 3] & 1, ice: u[o + 3] & 4, wc: u[o + 4] === 255 ? null : u[o + 4]};
}
function wxIcon(w, hour) {
  if (w.wc != null && w.wc >= 95) return '⛈️';
  if (w.rn > 0) return w.ta != null && w.ta <= 1 ? '🌨️' : w.rn >= 5 ? '🌧️' : '🌦️';
  if (w.vis != null && w.vis < 1) return '🌫️';
  if (w.sd) return '❄️';
  if (w.vis != null && w.vis < 5) return '🌁';
  return hour >= 6 && hour <= 18 ? '☀️' : '🌙';
}
const wx = {i: null, k: null, row: null, pend: null, mode: 'rain', icons: true, acc: null, mk: [], img: null};
const WXB = [124.3, 33.0, 130.1, 38.75];
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
const RAMP = {
  rain: {f: w => w.rn, stops: [[0.1, [179, 229, 252, 150]], [0.5, [79, 195, 247, 175]], [1, [30, 136, 229, 190]], [3, [57, 73, 171, 200]], [5, [142, 36, 170, 205]], [10, [216, 27, 96, 210]], [20, [255, 61, 0, 215]]], min: 0.1, leg: ['0.1', '1', '5', '10', '20mm/h'], unit: '시간당 강수량'},
  temp: {f: w => w.ta, stops: [[-15, [49, 54, 149, 160]], [-5, [69, 117, 180, 150]], [0, [171, 217, 233, 140]], [10, [255, 255, 191, 120]], [20, [253, 174, 97, 140]], [30, [215, 48, 39, 160]], [35, [165, 0, 38, 170]]], leg: ['-15', '0', '10', '20', '35℃'], unit: '기온'},
  vis: {f: w => w.vis, stops: [[0.2, [55, 60, 68, 215]], [0.5, [95, 102, 112, 195]], [1, [140, 148, 158, 165]], [3, [190, 196, 203, 110]], [6, [215, 220, 225, 50]], [10, [230, 234, 238, 0]]], leg: ['0.2', '0.5', '1', '3', '10km'], unit: '시정(가시거리)'}
};
function rampColor(R, v) {
  if (v == null) return null;
  if (R.min != null && v < R.min) return null;
  const s = R.stops; if (v <= s[0][0]) return s[0][1]; if (v >= s[s.length - 1][0]) return s[s.length - 1][1];
  for (let k = 1; k < s.length; k++) if (v <= s[k][0]) { const t = (v - s[k - 1][0]) / (s[k][0] - s[k - 1][0]); return s[k - 1][1].map((c, n) => c + (s[k][1][n] - c) * t); }
}
let LANDMASK = null;
function landMask(W, H) {
  if (LANDMASK) return LANDMASK;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const y0 = merc(WXB[3]), y1 = merc(WXB[1]), X = lon => (lon - WXB[0]) / (WXB[2] - WXB[0]) * W, Y = lat => (y0 - merc(lat)) / (y0 - y1) * H;
  g.fillStyle = '#000';
  for (const f of GEO.sido.features) { const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates; for (const p of polys) for (const ring of p) { g.beginPath(); ring.forEach(([x, y], n) => n ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); g.fill(); } }
  return LANDMASK = c;
}
function drawWxImage() {
  if (!ready) return;
  const src = map.getSource('wxc');
  if (wx.i == null || !wx.row || wx.mode === 'off') { map.setLayoutProperty('wxc', 'visibility', 'none'); return; }
  const W = 240, H = 300, R = RAMP[wx.mode], c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H);
  const pts = []; WXD.stns.forEach((s, j) => { const v = R.f(stWx(wx.row, j)); const p = GEO.stn[s]; if (v != null && p) pts.push([p[1], p[2], v]); });
  const y0 = merc(WXB[3]), y1 = merc(WXB[1]);
  for (let py = 0; py < H; py++) {
    const my = y0 - (py + 0.5) / H * (y0 - y1), lat = (2 * Math.atan(Math.exp(my)) - Math.PI / 2) * 180 / Math.PI, cl = Math.cos(lat * Math.PI / 180);
    for (let px = 0; px < W; px++) {
      const lon = WXB[0] + (px + 0.5) / W * (WXB[2] - WXB[0]);
      let sw = 0, sv = 0, near = 1e9;
      for (const q of pts) { const dx = (q[0] - lon) * cl, dy = q[1] - lat, d2 = dx * dx + dy * dy + 1e-6; if (d2 < near) near = d2; const w = 1 / (d2 * d2); sw += w; sv += w * q[2]; }
      if (near > 1.1) continue; // 관측소에서 ~110km 넘게 떨어진 바다는 비움
      const col = rampColor(R, sv / sw); if (!col) continue;
      const o = (py * W + px) * 4; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = col[3];
    }
  }
  g.putImageData(img, 0, 0);
  if (wx.mode !== 'rain') { g.globalCompositeOperation = 'destination-in'; g.drawImage(landMask(W, H), 0, 0); }
  src.updateImage({url: c.toDataURL(), coordinates: [[WXB[0], WXB[3]], [WXB[2], WXB[3]], [WXB[2], WXB[1]], [WXB[0], WXB[1]]]});
  map.setLayoutProperty('wxc', 'visibility', 'visible');
}
function drawWxMarks() {
  wx.mk.forEach(m => m.remove()); wx.mk = [];
  if (wx.i == null || !wx.icons) return;
  if (!wx.row) return;
  const hour = +wx.k.slice(8, 10);
  WXD.stns.forEach((s, j) => {
    const w = stWx(wx.row, j), p = GEO.stn[s]; if (!p || w.ta == null) return;
    const el = document.createElement('div'); el.className = 'wxmk';
    el.innerHTML = `<span>${wxIcon(w, hour)}</span><b>${w.ta}°</b>${w.rn > 0 ? `<i>${w.rn}mm</i>` : ''}`;
    el.title = `${p[0]} · 기온 ${w.ta}℃ · 강수 ${w.rn ?? '–'}mm/h · 시정 ${w.vis ?? '–'}km${w.sd ? ' · 적설' : ''}${w.ice ? ' · 지면 0℃ 이하' : ''}`;
    wx.mk.push(new maplibregl.Marker({element: el, anchor: 'center'}).setLngLat([p[1], p[2]]).addTo(map));
  });
}
function wxShow(i, acc) { if (i != null) wxShowKey(WXD.hours[i], acc); }
function wxShowKey(k, acc, fromTf) {
  if (!k) return;
  const row = wxRow(k);
  $('wxp').hidden = false;
  if (row === undefined) { wx.pend = k; $('wxT').textContent = keyTxt(k) + ' · 불러오는 중'; wxMonth(k.slice(0, 6)).then(() => { if (wx.pend === k) wxShowKey(k, acc, fromTf); }); return; }
  wx.pend = null; wx.k = k; wx.row = row; wx.i = WXD.H[k] ?? -1; wx.acc = acc || null;
  $('wxT').textContent = keyTxt(k) + (row ? '' : ' · 관측 자료 없음');
  const same = R.filter(r => hourKey(r.date, r.hour, r.min) === k);
  $('wxA').innerHTML = same.length ? `이 시간에 난 사고 <b>${same.length}</b>건: ` + same.slice(0, 4).map(r => `${esc(D.dict.route[r.route])} ${r.km}km`).join(', ') + (same.length > 4 ? ' 외' : '') + (acc ? `<br><span>${obsTxt(acc)}</span>` : '') : (fromTf ? '<span>이 시간에는 사고가 없었습니다</span>' : '');
  document.querySelectorAll('#wxp [data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === wx.mode));
  $('wxLeg').innerHTML = wx.mode === 'off' ? '' : `<span>${RAMP[wx.mode].unit}</span>` + RAMP[wx.mode].stops.filter((_, n) => n % Math.ceil(RAMP[wx.mode].stops.length / 5) === 0 || n === RAMP[wx.mode].stops.length - 1).map(s => `<i style="background:rgba(${s[1].slice(0, 3).join(',')},${Math.max(0.35, s[1][3] / 255)})"></i><em>${s[0]}</em>`).join('');
  drawWxImage(); drawWxMarks(); fx.set(fxKind());
  if (!fromTf && typeof wxToTf === 'function') wxToTf();
}
function wxFromAcc(r) { const i = WXD.H[hourKey(r.date, r.hour, r.min)]; if (i != null) wxShow(i, r); }
function wxFromBin(b) { if (!b) return; const r = [...b.rows].sort((x, y) => (y.date + pad2(y.hour) + pad2(y.min)).localeCompare(x.date + pad2(x.hour) + pad2(x.min)))[0]; wxFromAcc(r); }
function wxClose() { wx.i = null; wx.k = null; wx.row = null; wx.pend = null; wx.acc = null; $('wxp').hidden = true; wx.mk.forEach(m => m.remove()); wx.mk = []; if (ready) map.setLayoutProperty('wxc', 'visibility', 'none'); fx.set(fxKind()); }
function wxStep(dir) {
  // 지금 필터에 맞는 사고가 난 시각들 사이를 이동
  const ks = [...new Set(cur.rows.map(r => hourKey(r.date, r.hour, r.min)))].sort();
  if (!ks.length) return;
  const curK = wx.k;
  let n = curK == null ? (dir > 0 ? 0 : ks.length - 1) : ks.findIndex(k => dir > 0 ? k > curK : false);
  if (dir < 0 && curK != null) { n = -1; for (let q = ks.length - 1; q >= 0; q--) if (ks[q] < curK) { n = q; break; } }
  if (n < 0 || n >= ks.length) return;
  const r = cur.rows.find(x => hourKey(x.date, x.hour, x.min) === ks[n]);
  wxFromAcc(r);
}
function initWx() {
  map.addSource('wxc', {type: 'image', url: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', coordinates: [[WXB[0], WXB[3]], [WXB[2], WXB[3]], [WXB[2], WXB[1]], [WXB[0], WXB[1]]]});
  map.addLayer({id: 'wxc', type: 'raster', source: 'wxc', layout: {visibility: 'none'}, paint: {'raster-opacity': 0.8, 'raster-fade-duration': 0, 'raster-resampling': 'linear'}}, 'sido');
  document.querySelectorAll('#wxp [data-m]').forEach(b => b.onclick = () => { wx.mode = b.dataset.m; wxShow(wx.i, wx.acc); });
  $('wxIcon').onclick = () => { wx.icons = !wx.icons; $('wxIcon').setAttribute('aria-pressed', wx.icons); drawWxMarks(); };
  $('wxPrev').onclick = () => wxStep(-1); $('wxNext').onclick = () => wxStep(1); $('wxClose').onclick = wxClose;
  $('vwx').onclick = () => wx.i != null ? wxClose() : (typeof syncOn === 'function' && syncOn() && typeof tfOpenWx === 'function') ? tfOpenWx() : (cur.top[0] ? wxFromBin(cur.top[0]) : wxStep(1));
  map.on('moveend', () => { if (wx.row && !wx.acc) fx.set(fxKind()); });
}

// weather effect: observed weather of the chosen accident first, then the filters, then the selected hot spot's most common recorded weather
function obsKind(o) {
  if (o.rn > 0) return {k: o.ta != null && o.ta <= 1 ? '눈' : '비', l: Math.max(0.5, Math.min(2.5, 0.6 + o.rn / 3))};
  if (o.vis != null && o.vis < 1) return {k: '안개', l: o.vis < 0.3 ? 2 : 1.3};
  if (o.vis != null && o.vis < 5) return {k: '안개', l: 0.6};
  if (o.sd > 0) return {k: '눈', l: 0.35};
  return '맑음';
}
function fxKind() {
  if (!fxOn) return null;
  if (wx.acc) return obsKind(wx.acc.o);
  if (wx.row) { const a = wxAgg(); if (a) return a; }
  if (st.obs.length === 1) return OBSFX[st.obs[0]];
  if (st.weather.length === 1) return st.weather[0];
  const b = sel && cur.all?.find(x => x.k === sel);
  if (b) { const c = {}; b.rows.forEach(r => c[r.w] = (c[r.w] || 0) + 1); return Object.keys(c).sort((x, y) => c[y] - c[x])[0]; }
  return null;
}
// 그 시각, 지금 화면 안 관측소들의 날씨로 효과를 고른다 (화면에 관측소가 적으면 전국)
function wxAgg() {
  const b = ready ? map.getBounds() : null, all = [], inv = [];
  WXD.stns.forEach((s, j) => { const p = GEO.stn[s], o = stWx(wx.row, j); if (!p || o.ta == null) return; all.push(o); if (b && b.contains([p[1], p[2]])) inv.push(o); });
  const L = inv.length >= 3 ? inv : all; if (!L.length) return null;
  const wet = L.filter(o => o.rn > 0);
  if (wet.length / L.length >= 0.25) { const rs = wet.map(o => o.rn).sort((x, y) => x - y), ta = wet.reduce((s, o) => s + o.ta, 0) / wet.length; return obsKind({rn: rs[rs.length >> 1], ta, vis: null, sd: 0}); }
  const fog = L.filter(o => o.vis != null && o.vis < 1).length / L.length;
  if (fog >= 0.25) return {k: '안개', l: 1.3};
  if (L.filter(o => o.sd).length / L.length >= 0.5) return obsKind({rn: 0, vis: null, sd: 1});
  return '맑음';
}
const SKY0 = {'sky-color': '#6fa3dc', 'horizon-color': '#dbe8f4', 'fog-color': '#e4ecf3', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 12, 0]};
const SKY = {
  '비': l => ({...SKY0, 'sky-color': '#5d6b7a', 'horizon-color': '#9aa6b2', 'fog-color': '#8c97a3', 'fog-ground-blend': Math.max(0.15, 0.55 - l * 0.15), 'horizon-fog-blend': 0.85}),
  '눈': l => ({...SKY0, 'sky-color': '#a9b6c3', 'horizon-color': '#dfe6ec', 'fog-color': '#e8edf2', 'fog-ground-blend': Math.max(0.12, 0.6 - l * 0.18), 'horizon-fog-blend': 0.9}),
  '안개': l => ({...SKY0, 'sky-color': '#c3cbd3', 'horizon-color': '#dde2e7', 'fog-color': '#d9dee3', 'fog-ground-blend': Math.max(0.02, 0.4 - l * 0.18), 'horizon-fog-blend': 1}),
  '흐림': () => ({...SKY0, 'sky-color': '#8995a2', 'horizon-color': '#c4ccd4', 'fog-color': '#c4ccd4', 'fog-ground-blend': 0.5}),
  '황사': () => ({...SKY0, 'sky-color': '#b99a6a', 'horizon-color': '#d9c39b', 'fog-color': '#d6bf92', 'fog-ground-blend': 0.35, 'horizon-fog-blend': 0.9})
};
// rain / snow drawn with depth: far drops small, slow and faint near the horizon; near drops long and fast at the bottom; they swing with the camera's turn and tilt
const fx = (() => {
  let cv, cx, kind = null, lvl = 1, parts = [], raf = 0, W = 0, H = 0, t0 = 0, lastB = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LABEL = {'비': '비 오는 중 난 사고', '눈': '눈 오는 중 난 사고', '안개': '안개 속에서 난 사고', '흐림': '흐린 날 난 사고', '맑음': '맑은 날 난 사고', '강풍': '강풍 속 사고', '황사': '황사 속 사고'};
  function size() { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  const horizon = () => { const p = ready ? map.getPitch() : 0; return H * Math.max(0, Math.min(0.45, (p - 35) / 100)); };
  function spawn(q, top) { q.z = Math.pow(Math.random(), 1.6); q.x = Math.random() * (W + 80) - 40; const hz = horizon(); q.y = top ? hz - 10 - Math.random() * 40 : hz + Math.random() * (H - hz); q.p = Math.random() * 6.28; return q; }
  function seed() {
    const base = kind === '비' ? W * H / 1700 : kind === '눈' ? W * H / 2600 : kind === '안개' ? 8 : kind === '흐림' ? 6 : 0;
    parts = Array.from({length: Math.round(base * (kind === '비' || kind === '눈' ? lvl : 1))}, () => spawn({}, false));
  }
  function frame(t) {
    const dt = Math.min(50, t - (t0 || t)); t0 = t;
    const b = ready ? map.getBearing() : 0, pitch = ready ? map.getPitch() : 0; let db = lastB == null ? 0 : ((b - lastB + 540) % 360) - 180; lastB = b;
    const hz = horizon(), tilt = 0.25 + pitch / 140;
    cx.clearRect(0, 0, W, H);
    if (kind === '비') {
      const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(40,55,75,${0.10 + 0.08 * lvl})`); g.addColorStop(1, `rgba(30,45,65,${0.05 + 0.05 * lvl})`); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      cx.lineCap = 'round';
      for (const band of [0, 1, 2]) {
        cx.beginPath(); cx.lineWidth = 0.7 + band * 0.7; cx.strokeStyle = `rgba(205,222,245,${0.28 + band * 0.22})`;
        for (const q of parts) {
          if ((q.z < 0.33 ? 0 : q.z < 0.7 ? 1 : 2) !== band) continue;
          const depth = 0.25 + 0.75 * ((q.y - hz) / Math.max(1, H - hz)) * 0.6 + q.z * 0.4, l = (6 + 26 * depth) * tilt * (0.8 + 0.2 * lvl);
          cx.moveTo(q.x, q.y); cx.lineTo(q.x - l * 0.22, q.y + l);
          if (!reduce) { const v = (0.45 + 1.1 * depth) * dt; q.y += v; q.x -= v * 0.22 - db * W / 90 * (0.4 + depth); if (q.y > H + 20 || q.x < -60 || q.x > W + 60) spawn(q, true); }
        }
        cx.stroke();
      }
      if (lvl > 1.2 && !reduce) { cx.fillStyle = 'rgba(220,232,250,0.35)'; for (let s = 0; s < 18 * lvl; s++) { const x = Math.random() * W, y = H * (0.75 + Math.random() * 0.25); cx.beginPath(); cx.ellipse(x, y, 3 + Math.random() * 4, 1, 0, 0, 6.29); cx.fill(); } }
    } else if (kind === '눈') {
      cx.fillStyle = `rgba(215,225,238,${0.08 + 0.06 * lvl})`; cx.fillRect(0, 0, W, H);
      for (const q of parts) {
        const depth = 0.2 + 0.8 * ((q.y - hz) / Math.max(1, H - hz)) * 0.5 + q.z * 0.5, r = 0.6 + 3.2 * depth;
        cx.fillStyle = `rgba(255,255,255,${0.45 + 0.5 * depth})`; cx.beginPath(); cx.arc(q.x, q.y, r, 0, 6.29); cx.fill();
        if (!reduce) { q.y += dt * (0.02 + 0.07 * depth); q.p += dt * 0.0015; q.x += Math.sin(q.p) * 0.35 * depth + db * W / 90 * (0.3 + depth); if (q.y > H + 6 || q.x < -30 || q.x > W + 30) spawn(q, true); }
      }
    } else if (kind === '안개' || kind === '흐림' || kind === '황사') {
      const base = kind === '안개' ? 'rgba(232,236,240,' : kind === '황사' ? 'rgba(214,180,120,' : 'rgba(90,100,112,';
      const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, base + (kind === '안개' ? 0.25 + 0.2 * lvl : 0.18) + ')'); g.addColorStop(Math.min(0.9, hz / H + 0.25), base + (kind === '안개' ? 0.18 + 0.12 * lvl : 0.12) + ')'); g.addColorStop(1, base + (kind === '안개' ? 0.05 + 0.08 * lvl : 0.05) + ')');
      cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      for (const q of parts) {
        const r = Math.max(W, H) * (0.2 + 0.2 * q.z), gy = hz + (q.y - hz) * 0.5, gr = cx.createRadialGradient(q.x, gy, 0, q.x, gy, r);
        gr.addColorStop(0, base + (kind === '안개' ? 0.18 + 0.1 * lvl : 0.15) + ')'); gr.addColorStop(1, base + '0)');
        cx.fillStyle = gr; cx.fillRect(0, 0, W, H);
        if (!reduce) { q.x += dt * 0.01 * (0.5 + q.z) + db * W / 90 * 0.3; if (q.x - r > W) q.x = -r; if (q.x + r < 0) q.x = W + r; }
      }
    } else if (kind === '맑음') {
      const g = cx.createRadialGradient(W * 0.88, -H * 0.05, 0, W * 0.88, -H * 0.05, Math.max(W, H) * 0.8);
      g.addColorStop(0, 'rgba(255,214,110,0.30)'); g.addColorStop(1, 'rgba(255,214,110,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    }
    if (kind && !reduce && kind !== '맑음') raf = requestAnimationFrame(frame); else raf = 0;
  }
  return {
    init() { cv = $('fx'); cx = cv.getContext('2d'); const cc = document.querySelector('#gl .maplibregl-canvas-container'); if (cc) { cc.after(cv); cv.style.zIndex = 0; } size(); new ResizeObserver(() => { size(); seed(); if (!raf) frame(performance.now()); }).observe(cv); if (typeof map !== 'undefined' && map) map.on('move', () => { if (!raf && kind) frame(performance.now()); }); },
    set(k) {
      if (!cv) return;
      const l = k && typeof k === 'object' ? k.l : 1; k = k && typeof k === 'object' ? k.k : k;
      $('wx').textContent = k ? (wx.row && !wx.acc ? k + ' · 그 시각 화면 안 관측소 기준' : (LABEL[k] || k) + (wx.acc ? ' · 기상청 관측 기준' : '')) : '';
      if (ready) { try { map.setSky(k && SKY[k] ? SKY[k](l) : SKY0); } catch (e) {} }
      if (k === kind && Math.abs(l - lvl) < 0.05) return;
      kind = k; lvl = l; seed(); cancelAnimationFrame(raf); raf = 0; t0 = 0; frame(performance.now());
    }
  };
})();
window.__wx = wx;
