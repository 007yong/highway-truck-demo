function startDrive() {
  if (!ready) return;
  wxClose();
  if (st.route < 0 || !GEO.nav[st.route]) { const t = cur.top.find(b => GEO.nav[b.route]); if (!t) return; st.route = t.route; }
  sel = null; render();
  const N = GEO.nav[st.route]; if (!N || N.p.length < 2) return;
  const SP = smooth(N.p, 6);
  drive = {P: SP, rest: N.rest, jct: N.jct, km: SP[0][2], end: SP[SP.length - 1][2], hot: driveHot(), t0: 0, raf: 0, hop: 0, cont: 0, rested: [], i: 0, spd: 1, brg: null};
  $('map').classList.add('navmode'); fx.set(null);
  map.getSource('sel').setData(fc([]));
  marks.forEach(m => m.remove()); marks = [];
  map.dragPan.disable(); map.dragRotate.disable(); map.scrollZoom.disable(); map.touchZoomRotate.disable();
  $('nav').hidden = false; $('hint').hidden = true; $('vdrive').textContent = '■ 안내 중'; $('nvFast').textContent = '속도 ×' + SPEEDS[drive.spd][0];
  $('nvTer').textContent = map.getTerrain() ? '지형 켬' : '지형 끔'; $('nvTer').setAttribute('aria-pressed', !!map.getTerrain());
  map.jumpTo({center: [SP[0][0], SP[0][1]], zoom: navZ(), pitch: 62});
  drive.raf = requestAnimationFrame(driveFrame);
}
function stopDrive() {
  if (!drive) return; cancelAnimationFrame(drive.raf); drive = null;
  $('nav').hidden = true; $('hint').hidden = false; $('vdrive').textContent = '▶ 주행 모드'; $('map').classList.remove('navmode');
  for (const id of ['ahead', 'chev', 'car']) map.getSource(id).setData(fc([]));
  map.dragPan.enable(); map.dragRotate.enable(); map.scrollZoom.enable(); map.touchZoomRotate.enable();
  fx.set(fxKind()); drawMap(cur.rows, cur.all, cur.top); go(HOME(), 1600);
}
const SPEEDS = [[1, 80 / 3600], [5, 400 / 3600], [20, 1600 / 3600], [60, 4800 / 3600]];
const navZ = () => innerWidth < 600 ? 16.2 : 16.8;
