// colored route ahead (green / orange approaching hotspot / red at hotspot) + chevrons + vehicle marker, draped on the terrain
function drawDrive(p, brg) {
  const P = drive.P, segs = [], chev = [];
  let lastChev = -1, run = null;
  for (let i = Math.max(0, drive.i); i < P.length - 1 && P[i][2] < drive.km + 2.5; i++) {
    const km = P[i][2], h = drive.hot.find(x => Math.abs(x.km - km) < 0.6), w = drive.hot.find(x => x.km - km >= 0.6 && x.km - km < 2.5);
    const a = i === drive.i ? [p[0], p[1]] : [P[i][0], P[i][1]], b = [P[i + 1][0], P[i + 1][1]];
    const col = h ? '#d6221b' : w ? '#ff8c00' : '#20a860';
    if (run && run.col === col) run.p.push(b); else { run = {col, p: [a, b]}; segs.push(run); }
    if (km - lastChev > 0.035 && km > drive.km + 0.012) {
      lastChev = km; const g = Math.atan2((b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]), c2 = Math.cos(a[1] * Math.PI / 180), k = 0.000024;
      const ring = [[0, 1], [-1, -0.4], [0, 0.1], [1, -0.4], [0, 1]].map(([x, y]) => [a[0] + (x * Math.cos(g) + y * Math.sin(g)) * k / c2, a[1] + (-x * Math.sin(g) + y * Math.cos(g)) * k]);
      chev.push({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [ring]}});
    }
  }
  const r = 0.00009, b = brg * Math.PI / 180, cl = Math.cos(p[1] * Math.PI / 180);
  const tri = [[0, 1.5], [-0.95, -0.9], [0, -0.35], [0.95, -0.9], [0, 1.5]].map(([x, y]) => [p[0] + (x * Math.cos(b) + y * Math.sin(b)) * r / cl, p[1] + (-x * Math.sin(b) + y * Math.cos(b)) * r]);
  map.getSource('ahead').setData(fc(segs.map(s => line(s.p, {col: s.col}))));
  map.getSource('chev').setData(fc(chev));
  map.getSource('car').setData(fc([pt([p[0], p[1]]), {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [tri]}}]));
}
