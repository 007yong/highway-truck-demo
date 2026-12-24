function boot() {
  const a = DATA.acc, hw = DATA.hw, poi = DATA.poi, nav = DATA.nav;
  const dec = (q, arr) => arr.map(r => { const p = []; let x = 0, y = 0; for (let i = 1; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; p.push([124 + x / q, 33 + y / q]); } return {c: r[0], p}; });
  GEO.mw = dec(hw.q, hw.mw).map(d => ({c: d.c & 1, t: d.c >> 1 & 1, l: d.c >> 2, p: d.p}));
  GEO.poi = poi; GEO.nav = nav; GEO.sido = DATA.sido;
  D = a;
  R = a.rows.map(r => ({date: r[0], y: r[0].slice(0, 4), hour: r[1], min: r[2], route: r[3], km: r[4], lat: r[5], lon: r[6], dir: r[7], dead: r[8], inj: r[9], cause: r[10], w: a.dict.weather[r[11]]}));
  R.forEach((r, i) => { r.i = i; const o = a.obs[i] || []; r.o = {stn: o[0], d: o[1], rn: o[2], vis: o[3], ta: o[4], ts: o[5], sd: o[6]}; });
  GEO.stn = a.stn;
  initTraffic();
  initFilters();
  initMap();
  drawTrafficCharts();
}

// 기상청 ASOS 관측값(사고 시각, 가장 가까운 관측소) 조건
const OBSF = {'비·눈 내리는 중': r => r.o.rn > 0, '시정 1km 미만': r => r.o.vis != null && r.o.vis < 1, '노면 결빙 위험 (지면 0℃ 이하)': r => r.o.ts != null && r.o.ts <= 0, '눈이 쌓여 있음': r => r.o.sd > 0};
const OBSFX = {'비·눈 내리는 중': '비', '시정 1km 미만': '안개', '노면 결빙 위험 (지면 0℃ 이하)': '눈', '눈이 쌓여 있음': '눈'};
const stName = id => (GEO.stn[id] || ['관측소'])[0];
const obsTxt = r => r.o.stn == null ? '' : `관측(${esc(stName(r.o.stn))} ${r.o.d}km): 강수 ${r.o.rn ?? '–'}mm · 시정 ${r.o.vis ?? '–'}km · 기온 ${r.o.ta ?? '–'}℃ · 지면 ${r.o.ts ?? '–'}℃${r.o.sd > 0 ? ' · 적설 ' + r.o.sd + 'cm' : ''}`;
function obsLine(rows) {
  const n = k => rows.filter(OBSF[k]).length, ds = rows.map(r => r.o.d).filter(x => x != null).sort((a, b) => a - b), s = {};
  rows.forEach(r => { if (r.o.stn != null) s[r.o.stn] = (s[r.o.stn] || 0) + 1; });
  const top = Object.keys(s).sort((a, b) => s[b] - s[a])[0];
  return `<p class="obs">기상청 관측으로 보면: 비·눈 내리는 중 <b>${n('비·눈 내리는 중')}</b>건 · 시정 1km 미만 <b>${n('시정 1km 미만')}</b>건 · 노면 결빙 위험 <b>${n('노면 결빙 위험 (지면 0℃ 이하)')}</b>건${top ? ` <small>(가까운 관측소 ${esc(stName(top))}, 거리 중앙값 ${ds[ds.length >> 1]}km)</small>` : ''}</p>`;
}

// ---- 위성 지도 (MapLibre): 바닥 영상 + 실시간 지형 + 사고 점
const DEMURL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const vwUrl = (layer, ext) => `https://api.vworld.kr/req/wmts/1.0.0/${encodeURIComponent(vkey)}/${layer}/{z}/{y}/{x}.${ext}`;
let map, exag = 1.5, vkey = '', ready = false, marks = [];
try { vkey = new URLSearchParams(location.search).get('vworld') || localStorage.getItem('vworldKey') || window.VWORLD_KEY || ''; } catch (e) { vkey = window.VWORLD_KEY || ''; }
const HOME = () => ({longitude: 127.75, latitude: innerWidth < 600 ? 35.8 : 35.9, zoom: innerWidth < 600 ? 6.0 : 6.7, pitch: mode3d ? 50 : 0, bearing: mode3d ? -10 : 0});
function go(v, ms = 1200) { map.flyTo({center: [v.longitude, v.latitude], zoom: v.zoom, pitch: v.pitch, bearing: v.bearing, duration: ms, essential: true}); }
let fxOn = true;
const fc = f => ({type: 'FeatureCollection', features: f});
const line = (p, props = {}) => ({type: 'Feature', properties: props, geometry: {type: 'LineString', coordinates: p}});
const pt = (p, props = {}) => ({type: 'Feature', properties: props, geometry: {type: 'Point', coordinates: p}});
// width in meters at latitude ~36° → pixels, for any zoom
const mW = w => ['interpolate', ['exponential', 2], ['zoom'], 10, ['/', w, 125], 22, ['/', w, 125 / 4096]];
const msg = t => { $('imgmsg').textContent = t; };

function style() {
  return {
    version: 8,
    glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
    sources: {
      dem: {type: 'raster-dem', tiles: [DEMURL], tileSize: 256, maxzoom: 14, encoding: 'terrarium', attribution: '표고 AWS Terrain Tiles'},
      demh: {type: 'raster-dem', tiles: [DEMURL], tileSize: 256, maxzoom: 14, encoding: 'terrarium'}
    },
    layers: [
      {id: 'bg', type: 'background', paint: {'background-color': '#14263a'}},
      {id: 'hill', type: 'hillshade', source: 'demh', paint: {'hillshade-exaggeration': 0.22, 'hillshade-shadow-color': 'rgba(0,0,0,0.55)', 'hillshade-highlight-color': 'rgba(255,255,255,0.25)', 'hillshade-accent-color': 'rgba(0,0,0,0)'}}
    ],
    terrain: {source: 'dem', exaggeration: exag},
    sky: {'sky-color': '#6fa3dc', 'horizon-color': '#dbe8f4', 'fog-color': '#e4ecf3', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 12, 0]}
  };
}

function setImagery() {
  if (!ready) return;
  for (const id of ['vwh', 'vw']) { if (map.getLayer(id)) map.removeLayer(id); if (map.getSource(id)) map.removeSource(id); }
  const on = !!vkey;
  if (on) {
    map.addSource('vw', {type: 'raster', tiles: [vwUrl('Satellite', 'jpeg')], tileSize: 256, minzoom: 6, maxzoom: 19, attribution: '영상 © 국토교통부 브이월드'});
    map.addSource('vwh', {type: 'raster', tiles: [vwUrl('Hybrid', 'png')], tileSize: 256, minzoom: 6, maxzoom: 19});
    map.addLayer({id: 'vw', type: 'raster', source: 'vw'}, 'hill');
    map.addLayer({id: 'vwh', type: 'raster', source: 'vwh'}, 'sido');
  }
  map.setLayoutProperty('plc', 'visibility', on ? 'none' : 'visible');
  map.setPaintProperty('hill', 'hillshade-exaggeration', on ? 0.22 : 0.6);
  $('vsrc').textContent = on ? '영상: 브이월드' : '영상 키 넣기';
  $('nokey').hidden = on; if (!on) $('keybox').open = true;
  msg(on ? '국토교통부 브이월드 위성영상과 한글 지명·도로 라벨을 씁니다.' : '브이월드 인증키를 넣어야 위성영상이 깔립니다. 지금은 지형 음영만 보입니다.');
}

function initMap() {
  map = new maplibregl.Map({container: 'gl', style: style(), center: [HOME().longitude, HOME().latitude], zoom: HOME().zoom, pitch: HOME().pitch, bearing: HOME().bearing,
    maxPitch: 80, minZoom: 5.8, attributionControl: {compact: true}, localIdeographFontFamily: '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif', fadeDuration: 0});
  window.__m = map;
  map.addControl(new maplibregl.NavigationControl({visualizePitch: true}), 'bottom-right');
  map.addControl(new maplibregl.ScaleControl({unit: 'metric'}), 'bottom-left');
  map.on('error', e => {
    const id = e.sourceId || e.source?.id;
    if (!id) console.warn('map:', e.error?.message || e);
    if ((id === 'vw' || id === 'vwh') && vkey && !map.__vwErr) { map.__vwErr = true; msg('브이월드 영상을 받지 못했습니다. 키가 맞는지, 키를 받을 때 등록한 주소(http://localhost)로 열었는지(실행.command) 확인하세요.'); }
  });
  map.once('style.load', () => {
    const TEXT = ['Open Sans Semibold'];
    map.addSource('sido', {type: 'geojson', data: GEO.sido});
    map.addSource('mw', {type: 'geojson', data: fc(GEO.mw.map(d => line(d.p, {c: d.c, t: d.t})))});
    map.addSource('sel', {type: 'geojson', data: fc([])});
    map.addSource('rest', {type: 'geojson', data: fc(GEO.poi.rest.map(d => pt([d[2], d[3]], {k: d[0], n: d[1] || (d[0] ? '졸음쉼터' : '휴게소')})))});
    map.addSource('jct', {type: 'geojson', data: fc(GEO.poi.jct.map(d => pt([d[1], d[2]], {n: d[0]})))});
    map.addSource('plc', {type: 'geojson', data: fc(GEO.poi.plc.map(d => pt([d[2], d[3]], {k: d[0], n: d[1].replace(/(특별시|광역시|특별자치시)$/, ''), big: /(특별시|광역시|특별자치시)$/.test(d[1]) ? 1 : 0})))});
    map.addSource('dots', {type: 'geojson', data: fc([])});
    map.addSource('stn', {type: 'geojson', data: fc(Object.entries(GEO.stn).map(([k, v]) => pt([v[1], v[2]], {n: v[0] + ' 관측소', id: +k})))});
    map.addSource('ahead', {type: 'geojson', data: fc([])});
    map.addSource('chev', {type: 'geojson', data: fc([])});
    map.addSource('car', {type: 'geojson', data: fc([])});
    map.addLayer({id: 'sido', type: 'line', source: 'sido', paint: {'line-color': '#ffffff', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.55, 11, 0.25], 'line-width': 1.2, 'line-dasharray': [3, 2]}});
    map.addLayer({id: 'mw-case', type: 'line', source: 'mw', filter: ['==', ['get', 'c'], 0], layout: {'line-join': 'round', 'line-cap': 'round'},
      paint: {'line-color': '#3a2600', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 2.6, 10, 4.4, 13, 5], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.7, 12, 0.45, 14.5, 0]}});
    map.addLayer({id: 'mw', type: 'line', source: 'mw', layout: {'line-join': 'round', 'line-cap': 'round'},
      paint: {'line-color': ['case', ['==', ['get', 't'], 1], '#c8c8d0', ['==', ['get', 'c'], 1], '#ffe08a', '#ffb000'],
        'line-width': ['interpolate', ['linear'], ['zoom'], 6, ['case', ['==', ['get', 'c'], 1], 0.6, 1.4], 10, ['case', ['==', ['get', 'c'], 1], 1.2, 2.6], 13, ['case', ['==', ['get', 'c'], 1], 1.4, 3]],
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 6, 1, 12, 0.75, 14.5, 0]}});
    map.addLayer({id: 'sel', type: 'line', source: 'sel', layout: {'line-join': 'round', 'line-cap': 'round'}, paint: {'line-color': '#2f7bff', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 3, 12, 5, 16, 4], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.95, 15, 0.5]}});
    map.addLayer({id: 'ahead', type: 'line', source: 'ahead', layout: {'line-join': 'round', 'line-cap': 'round'}, paint: {'line-color': ['get', 'col'], 'line-width': mW(9), 'line-opacity': 0.78}});
    map.addLayer({id: 'chev', type: 'fill', source: 'chev', paint: {'fill-color': '#ffffff', 'fill-opacity': 0.92}});
    map.addLayer({id: 'heat', type: 'heatmap', source: 'dots', maxzoom: 13, layout: {visibility: 'none'}, paint: {
      'heatmap-weight': 1, 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 6, 0.22, 9, 0.5, 12, 1.1],
      'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 6, 7, 9, 13, 12, 24],
      'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(255,230,0,0)', 0.15, 'rgba(255,214,0,0.55)', 0.35, '#ff9f1c', 0.6, '#ff4d1c', 0.85, '#d00000', 1, '#6a0000'],
      'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.85, 11.5, 0.7, 13, 0]}});
    map.addLayer({id: 'dots-both', type: 'circle', source: 'dots', filter: ['==', ['get', 'dd'], 3], layout: {visibility: 'none'}, paint: {
      'circle-color': '#ff8a00', 'circle-opacity': ['case', ['==', ['get', 's'], 0], 0.35, 1],
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, ['*', ['case', ['==', ['get', 's'], 2], 1.6, 1], 5.2], 10, ['*', ['case', ['==', ['get', 's'], 2], 1.6, 1], 7.2], 14, ['*', ['case', ['==', ['get', 's'], 2], 1.6, 1], 9.6], 17, ['*', ['case', ['==', ['get', 's'], 2], 1.6, 1], 12.6]], 'circle-pitch-alignment': 'map'}});
    map.addLayer({id: 'dots', type: 'circle', source: 'dots', layout: {visibility: 'none'}, paint: {
      'circle-color': ['get', 'col'], 'circle-opacity': ['case', ['==', ['get', 's'], 0], 0.35, 0.95],
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, ['*', ['case', ['==', ['get', 's'], 2], 1.6, 1], 2.6], 10, ['*', ['case', ['==', ['get', 's'], 2], 1.6, 1], 4], 14, ['*', ['case', ['==', ['get', 's'], 2], 1.6, 1], 6], 17, ['*', ['case', ['==', ['get', 's'], 2], 1.6, 1], 9]],
      'circle-stroke-color': ['match', ['get', 'dd'], [2, 3], '#e6261f', 1, '#ff8a00', '#ffffff'], 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 6, ['match', ['get', 'dd'], [2, 3], 1.6, 1, 1.3, 0.6], 12, ['match', ['get', 'dd'], [2, 3], 2.6, 1, 2.2, 1.4]], 'circle-pitch-alignment': 'map'}});
    map.addLayer({id: 'dots-n', type: 'symbol', source: 'dots', minzoom: 10,
      layout: {visibility: 'none', 'text-field': ['format', '사고 발생', {'text-color': '#ffffff'},
          ['case', ['any', ['>', ['get', 'dead'], 0], ['>', ['get', 'inj'], 0]], '\n', ''], {},
          ['case', ['>', ['get', 'dead'], 0], ['concat', '사망 ', ['to-string', ['get', 'dead']]], ''], {'text-color': '#ff6b63'},
          ['case', ['all', ['>', ['get', 'dead'], 0], ['>', ['get', 'inj'], 0]], '  ', ''], {},
          ['case', ['>', ['get', 'inj'], 0], ['concat', '부상 ', ['to-string', ['get', 'inj']]], ''], {'text-color': '#ffb35c'}],
        'text-font': TEXT, 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 11, 14, 13.5], 'text-offset': [0, -0.9], 'text-anchor': 'bottom', 'text-line-height': 1.15, 'text-padding': 2},
      paint: {'text-halo-color': 'rgba(0,0,0,0.92)', 'text-halo-width': 1.8, 'text-opacity': ['case', ['==', ['get', 's'], 0], 0.35, 1]}});
    makeIcons();
    map.addLayer({id: 'stn', type: 'symbol', source: 'stn', layout: {visibility: 'none', 'icon-image': 'ic-stn', 'icon-size': ['interpolate', ['linear'], ['zoom'], 6, 0.5, 10, 0.75, 14, 0.9], 'icon-allow-overlap': true, 'icon-ignore-placement': true}});
    map.addLayer({id: 'rest', type: 'symbol', source: 'rest', minzoom: 8, layout: {visibility: 'none', 'icon-image': ['case', ['==', ['get', 'k'], 1], 'ic-sleep', 'ic-rest'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 8, 0.38, 12, 0.55, 15, 0.7], 'icon-allow-overlap': true}});
    map.addLayer({id: 'car-ring', type: 'circle', source: 'car', filter: ['==', ['geometry-type'], 'Point'], paint: {'circle-color': '#ffffff', 'circle-opacity': 0.9, 'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 12, 6, 17, 18, 19, 40], 'circle-stroke-color': '#1d4fb8', 'circle-stroke-width': 2, 'circle-pitch-alignment': 'map'}});
    map.addLayer({id: 'car', type: 'fill', source: 'car', filter: ['==', ['geometry-type'], 'Polygon'], paint: {'fill-color': '#1d4fb8'}});
    const halo = {'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.85)', 'text-halo-width': 1.6};
    map.addLayer({id: 'plc', type: 'symbol', source: 'plc', filter: ['any', ['==', ['get', 'big'], 1], ['>=', ['zoom'], 8.5]],
      layout: {'text-field': ['get', 'n'], 'text-font': TEXT, 'text-size': ['case', ['==', ['get', 'big'], 1], 15, 12.5], 'text-padding': 4}, paint: halo});
    map.addLayer({id: 'stn-t', type: 'symbol', source: 'stn', minzoom: 8, layout: {visibility: 'none', 'text-field': ['get', 'n'], 'text-font': TEXT, 'text-size': 12, 'text-offset': [0, 1.1], 'text-anchor': 'top'}, paint: {...halo, 'text-color': '#bfe8ff', 'text-halo-color': 'rgba(13,42,107,0.95)'}});
    map.addLayer({id: 'jct', type: 'symbol', source: 'jct', minzoom: 11,
      layout: {'text-field': ['get', 'n'], 'text-font': TEXT, 'text-size': 13, 'text-offset': [0, -1.1], 'text-padding': 6}, paint: {...halo, 'text-color': '#d6ffe6', 'text-halo-color': 'rgba(10,60,30,0.95)'}});
    map.addLayer({id: 'rest-t', type: 'symbol', source: 'rest', minzoom: 11.5,
      layout: {visibility: 'none', 'text-field': ['get', 'n'], 'text-font': TEXT, 'text-size': 13, 'text-offset': [0, -1.4], 'text-padding': 4}, paint: {...halo, 'text-halo-color': 'rgba(13,42,107,0.95)'}});
    addTrafficLayers(TEXT, halo);
    ['flow', 'avc', 'avc-t'].forEach(id => map.setLayoutProperty(id, 'visibility', 'none')); window.MWCOL = map.getPaintProperty('mw', 'line-color'); initFlowUI();
    const zl = () => $('map').classList.toggle('zlow', map.getZoom() < 8); map.on('zoom', zl); zl();
    ready = true; tfApply(); initWx(); setImagery(); render();
    const pop = new maplibregl.Popup({closeButton: false, closeOnClick: false, offset: 10, className: 'tip'});
    const show = (e, html) => { map.getCanvas().style.cursor = 'pointer'; pop.setLngLat(e.lngLat).setHTML(html).addTo(map); };
    const hide = () => { map.getCanvas().style.cursor = ''; pop.remove(); };
    map.on('mousemove', 'dots', e => { const r = R[e.features[0].properties.i]; show(e, `<b>${esc(D.dict.route[r.route])} ${r.km}km</b><br>${esc(r.date)} ${String(r.hour).padStart(2, '0')}:${String(r.min).padStart(2, '0')}<br>${esc(D.dict.cause[r.cause])} · 기록 날씨 ${esc(r.w)} · 사망 ${r.dead} 부상 ${r.inj}<br><span style="color:#1d4fb8">${obsTxt(r)}</span>${r.t ? `<br><span style="color:#9a3412">${trfTxt(r)}</span>` : ''}`); });
    map.on('mousemove', 'avc', e => show(e, trafficTip(e.features[0].properties)));
    map.on('mouseleave', 'avc', hide);
    map.on('mousemove', 'flow', e => show(e, flowTip(e.features[0].properties.si)));
    map.on('mouseleave', 'flow', hide);
    map.on('mousemove', 'stn', e => { const p = e.features[0].properties; const n = cur.rows.filter(r => r.o.stn === p.id).length; show(e, `<b>${esc(p.n)}</b><br>기상청 종관관측(ASOS) · 지금 조건의 사고 ${n}건이 이 관측소 값을 씀`); });
    map.on('mouseleave', 'stn', hide);
    map.on('mousemove', 'rest', e => { const p = e.features[0].properties; show(e, `<b>${esc(p.n)}</b><br>${p.k ? '졸음쉼터·쉼터' : '휴게소'}`); });
    map.on('mouseleave', 'dots', hide); map.on('mouseleave', 'rest', hide);
    map.on('click', 'dots', e => { const r = R[e.features[0].properties.i]; tfSet((new Date(r.date).getDay() + 6) % 7, r.hour); pick(r.route + ':' + Math.floor(r.km), false); wxFromAcc(r); });
  });
  const setMode = m => { mode3d = m; $('v3d').setAttribute('aria-pressed', m); $('vtop').setAttribute('aria-pressed', !m); map.easeTo({pitch: m ? 50 : 0, bearing: m ? map.getBearing() || -10 : 0, duration: 700}); };
  $('v3d').onclick = () => setMode(true); $('vtop').onclick = () => setMode(false);
  const LAY = {vacc: ['dots', 'dots-both', 'dots-n'], vtrk: ['flow', 'avc', 'avc-t'], vstn: ['stn', 'stn-t'], vrest: ['rest', 'rest-t']};
  $('vrank').onclick = () => { if (!ready) return; const on = $('vrank').getAttribute('aria-pressed') !== 'true'; $('vrank').setAttribute('aria-pressed', on); map.setLayoutProperty('heat', 'visibility', on ? 'visible' : 'none'); render(); };
  window.accOn = () => { if (!ready || $('vacc').getAttribute('aria-pressed') === 'true') return; LAY.vacc.forEach(id => map.setLayoutProperty(id, 'visibility', 'visible')); $('vacc').setAttribute('aria-pressed', true); drawLgd(); };
  const autoOn = e => { if (e.target.closest('aside, #top, #daily, .rank')) setTimeout(accOn, 0); };
  document.addEventListener('click', autoOn); document.addEventListener('change', autoOn);
  Object.entries(LAY).forEach(([b, ids]) => { $(b).onclick = () => { if (!ready) return; const on = $(b).getAttribute('aria-pressed') !== 'true'; ids.forEach(id => map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none')); $(b).setAttribute('aria-pressed', on); if (b === 'vtrk') { setDots(); if (on && wx.k) wxToTf(); } drawLgd(); }; });
  $('vfx').onclick = () => { fxOn = !fxOn; $('vfx').setAttribute('aria-pressed', fxOn); fx.set(fxKind()); };
  const EX = [1.5, 2.5, 1, 0];
  $('vex').onclick = () => { exag = EX[(EX.indexOf(exag) + 1) % EX.length]; $('vex').textContent = exag ? '지형 ×' + exag : '지형 끔'; map.setTerrain(exag ? {source: 'dem', exaggeration: exag} : null); $('nvTer').textContent = exag ? '지형 켬' : '지형 끔'; $('nvTer').setAttribute('aria-pressed', !!exag); };
  $('vsrc').onclick = () => { $('keybox').open = true; $('vkey').focus(); };
  $('vhome').onclick = () => { stopDrive(); sel = null; go(HOME()); render(); };
  $('navstop').onclick = () => stopDrive();
  $('nvTer').onclick = () => { const on = !map.getTerrain(); map.setTerrain(on ? {source: 'dem', exaggeration: exag || 1.5} : null); if (on && !exag) exag = 1.5; $('nvTer').textContent = on ? '지형 켬' : '지형 끔'; $('nvTer').setAttribute('aria-pressed', on); $('vex').textContent = on ? '지형 ×' + exag : '지형 끔'; };
  $('nvFast').onclick = () => { if (!drive) return; drive.spd = (drive.spd + 1) % SPEEDS.length; $('nvFast').textContent = '속도 ×' + SPEEDS[drive.spd][0]; };
  $('vkey').value = vkey;
  $('keyform').onsubmit = e => { e.preventDefault(); vkey = $('vkey').value.trim(); map.__vwErr = false; try { vkey ? localStorage.setItem('vworldKey', vkey) : localStorage.removeItem('vworldKey'); } catch (x) {} setImagery(); };
  drawLgd();
  fx.init();
}

function drawMap(rows, all, top) {
  if (!ready) return;
  const selRows = sel ? new Set((all.find(b => b.k === sel) || {rows: []}).rows) : null;
  lastDots = {rows, selRows}; setDots();
  map.getSource('sel').setData(fc(!drive && st.route >= 0 && GEO.nav[st.route] ? [line(GEO.nav[st.route].p.map(q => [q[0], q[1]]))] : []));
  marks.forEach(m => m.remove());
  const rankOn = $('vrank')?.getAttribute('aria-pressed') === 'true';
  marks = (rankOn ? top.slice(0, 5) : []).map((b, i) => {
    const el = document.createElement('button'); el.className = 'rank'; el.innerHTML = `<b>${i + 1}위</b><span class="t"> ${esc(bname(b))} · ${b.n}건</span>`; el.title = bname(b) + ' · ' + b.n + '건';
    el.onclick = ev => { ev.stopPropagation(); pick(b.k, true); };
    return new maplibregl.Marker({element: el, anchor: 'bottom', offset: [0, -6]}).setLngLat([b.lon, b.lat]).addTo(map);
  });
  if (!drive) fx.set(fxKind());
  drawLgd();
}

// 지도 위 아이콘 (관측소·휴게소·졸음쉼터)
function makeIcons() {
  const R2 = 2, S = 40;
  const tile = (fill, stroke, draw) => { const c = document.createElement('canvas'); c.width = c.height = S * R2; const g = c.getContext('2d'); g.scale(R2, R2);
    g.beginPath(); g.roundRect(2, 2, S - 4, S - 4, 8); g.fillStyle = fill; g.fill(); g.lineWidth = 2.5; g.strokeStyle = stroke; g.stroke(); draw(g); return g.getImageData(0, 0, S * R2, S * R2); };
  const txt = (t, col) => g => { g.fillStyle = col; g.font = '800 19px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, S / 2, S / 2 + 1); };
  const mast = g => { g.strokeStyle = '#0d2a6b'; g.fillStyle = '#0d2a6b'; g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(20, 15); g.lineTo(20, 31); g.moveTo(14, 32); g.lineTo(26, 32); g.moveTo(20, 31); g.lineTo(15, 32); g.moveTo(20, 31); g.lineTo(25, 32); g.stroke(); // 기둥·받침
    g.beginPath(); g.moveTo(10, 12); g.lineTo(30, 12); g.moveTo(20, 12); g.lineTo(20, 15); g.stroke(); // 풍속계 팔
    [[10, 12], [30, 12]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y + 2.6, 3.4, Math.PI, 0); g.fill(); }); // 컵
    g.beginPath(); g.moveTo(20, 7); g.lineTo(27, 9); g.lineTo(20, 11); g.closePath(); g.fill(); }; // 풍향계
  map.addImage('ic-stn', tile('#dff3ff', '#0d2a6b', mast), {pixelRatio: R2});
  map.addImage('ic-rest', tile('#1f6b45', '#ffffff', txt('휴', '#fff')), {pixelRatio: R2});
  map.addImage('ic-sleep', tile('#6d28d9', '#ffffff', txt('쉼', '#fff')), {pixelRatio: R2});
}
// 켜진 레이어만 보여 주는 지도 범례
function drawLgd() {
  const el = $('lgd'); if (!el) return; const on = b => $(b)?.getAttribute('aria-pressed') === 'true'; const h = [];
  if (on('vacc')) h.push('<b>사고 1건 = 점 하나</b>' + ['맑음', '흐림', '비', '눈', '안개'].map(w => `<span><i style="background:${WCOL[w]}"></i>${w}</span>`).join('') + '<span class="sm">점 안쪽 색 = 사고 기록 날씨 · 테두리 = 피해</span>' + sevLgd() + (syncOn() ? '<span class="sm"><b style="display:inline">화물차 통행량과 연동 중</b>: 위에서 고른 요일·시각에 난 사고만 "사고 발생"으로 표시</span>' : '<span class="sm">확대하면 점 위에 "사고 발생"과 사망·부상 인원 표시</span>'));
  if (on('vrank')) h.push('<b>사고 다발 구간</b><span class="sm"><i class="ln" style="background:linear-gradient(90deg,#ffd600,#ff9f1c,#ff4d1c,#d00000,#6a0000);width:60px"></i> 붉게 빛날수록 사고가 몰린 곳</span><span class="sm"><i class="sq" style="background:#0d2a6b">1위</i>지금 필터에서 사고가 가장 많은 1km 구간 1~5위 · 누르면 이동</span>');
  const trkOn = on('vtrk'); if ($('tfc')) { $('tfc').hidden = !trkOn; $('tfc').style.top = (document.querySelector('.mapbar').offsetHeight + 18) + 'px'; } $('map').classList.toggle('trkon', trkOn);
  if (ready && window.MWCOL) map.setPaintProperty('mw', 'line-color', trkOn ? '#8b94a3' : MWCOL);
  if (trkOn) h.push('<b>화물차 통행량 (그 요일·시각 평균, 양방향)</b>' + FLOWCUT.map((c, k) => `<span><i class="ln" style="background:${c[1]}"></i>${k ? nfmt(FLOWCUT[k - 1][0]) : 0}${c[0] < 1e8 ? '~' + nfmt(c[0]) : '+'}</span>`).join('') + '<span class="sm">대/시 · 회색 선 = 측정 지점이 없는 구간 · 흰 점 = 측정 지점(AVC)</span><span class="sm">사고 점을 누르면 그 사고의 요일·시각으로 바뀜</span>');
  if (on('vstn')) h.push('<b><img src="data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect x="2" y="2" width="36" height="36" rx="8" fill="#dff3ff" stroke="#0d2a6b" stroke-width="2.5"/><path d="M20 15v16M14 32h12M10 12h20M20 12v3" stroke="#0d2a6b" stroke-width="2.4" stroke-linecap="round"/><path d="M6.6 14.6a3.4 3.4 0 0 1 6.8 0zM26.6 14.6a3.4 3.4 0 0 1 6.8 0zM20 7l7 2-7 2z" fill="#0d2a6b"/></svg>') + '" alt="">기상청 관측소</b><span class="sm">사고마다 가장 가까운 관측소의 그 시각 관측값을 씀</span>');
  if (on('vrest')) h.push('<b><i class="sq" style="background:#1f6b45">휴</i>휴게소 <i class="sq" style="background:#6d28d9">쉼</i>졸음쉼터</b><span class="sm">확대하면 보임</span>');
  el.innerHTML = h.map(x => `<div>${x}</div>`).join('') || '<div class="sm">위 버튼으로 사고·다발 구간·화물차 통행량·관측소·휴게소를 켜세요</div>';
}

function sevLgd() {
  const rows = (typeof cur !== 'undefined' && cur.rows) || [];
  const n = k => rows.filter(r => ((r.dead > 0 ? 2 : 0) + (r.inj > 0 ? 1 : 0)) === k).length;
  const ring = (c, o) => `<i style="background:#9aa3ad;border:2.5px solid ${c}${o ? `;box-shadow:0 0 0 2.5px ${o}` : ''}"></i>`;
  return [['#e6261f', '#ff8a00', '사망+부상', 3], ['#e6261f', '', '사망만', 2], ['#ff8a00', '', '부상만', 1], ['#ffffff', '', '사상자 없음', 0]]
    .map(([c, o, t, k]) => `<span class="sm">${ring(c, o)}${t} <em>${n(k).toLocaleString()}건</em></span>`).join('');
}

// 사고 점: 화물차 통행량을 켜면 고른 요일·시각에 난 사고만
let lastDots = {rows: [], selRows: null};
const accWd = r => r.wd ?? (r.wd = (new Date(r.date + 'T00:00:00Z').getUTCDay() + 6) % 7);
const syncOn = () => $('vtrk')?.getAttribute('aria-pressed') === 'true';
function setDots() {
  if (!ready) return;
  const {rows, selRows} = lastDots, sy = syncOn();
  const rs = sy ? rows.filter(r => accWd(r) === tf.wd && r.hour === tf.h) : rows;
  map.getSource('dots').setData(fc(rs.map(r => pt([r.lon, r.lat], {i: r.i, col: WCOL[r.w] || '#888888', s: selRows ? (selRows.has(r) ? 2 : 0) : 1, dd: (r.dead > 0 ? 2 : 0) + (r.inj > 0 ? 1 : 0), dead: r.dead, inj: r.inj}))));
  map.setLayerZoomRange('dots-n', sy ? 0 : 10, 24);
  const d = rs.reduce((a, r) => a + r.dead, 0), j = rs.reduce((a, r) => a + r.inj, 0);
  if ($('tfN')) $('tfN').innerHTML = `이 요일·시각에 난 사고 <b>${rs.length}건</b>${d ? ` · <span class="dd">사망 ${d}</span>` : ''}${j ? ` · <span class="jj">부상 ${j}</span>` : ''} <small>(2023~2025, 지금 필터 기준)</small>`;
}
