// ---- 날짜·피해 구분
const SEVF = {'사망자 있음': r => r.dead > 0, '부상자 있음': r => r.inj > 0, '사상자 없음': r => !r.dead && !r.inj};
const MONTHS = Array.from({length: 12}, (_, i) => (i + 1) + '월');
const inDate = r => (!st.months.length || st.months.includes(+r.date.slice(5, 7) + '월')) && (!st.d0 || r.date >= st.d0) && (!st.d1 || r.date <= st.d1);
const inSev = r => (!st.sev.length || st.sev.some(k => SEVF[k](r))) && st.trf.every(k => TRFF[k](r));
const DAY0 = Date.UTC(2023, 0, 1), NDAY = 1096;
const dayIdx = d => Math.round((Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - DAY0) / 864e5);
const dayStr = i => new Date(DAY0 + i * 864e5).toISOString().slice(0, 10);
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
let dailyN = null, dailyD = null;
function drawDaily() {
  const cv = $('daily'); if (!cv) return;
  const rows = filtered(true), n = new Array(NDAY).fill(0), dd = new Array(NDAY).fill(0);
  rows.forEach(r => { const i = dayIdx(r.date); if (i >= 0 && i < NDAY) { n[i]++; dd[i] += r.dead; } });
  dailyN = n; dailyD = dd;
  const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const ink = getComputedStyle(document.body).color, top = 6, bot = H - 18, mx = Math.max(1, ...n), bw = W / NDAY;
  const a0 = st.d0 ? dayIdx(st.d0) : -1, a1 = st.d1 ? dayIdx(st.d1) : NDAY;
  if (st.d0 || st.d1) { g.fillStyle = 'rgba(10,92,255,0.10)'; g.fillRect(Math.max(0, a0) * bw, top, (Math.min(NDAY - 1, a1) - Math.max(0, a0) + 1) * bw, bot - top); }
  for (let i = 0; i < NDAY; i++) {
    if (!n[i]) continue;
    const ok = inDate({date: dayStr(i)}), h = Math.max(1.5, (bot - top) * n[i] / mx);
    g.fillStyle = dd[i] ? (ok ? '#e6261f' : 'rgba(230,38,31,0.25)') : (ok ? '#ffb400' : 'rgba(255,180,0,0.25)');
    g.fillRect(i * bw, bot - h, Math.max(1, bw - 0.2), h);
  }
  g.fillStyle = ink; g.globalAlpha = 0.7; g.font = '11px Figtree, system-ui, sans-serif'; g.textAlign = 'left';
  for (let y = 2023; y <= 2025; y++) for (const m of [1, 4, 7, 10]) { const i = dayIdx(`${y}-${pad2(m)}-01`), x = i * bw; g.fillRect(x, bot, 1, 4); g.fillText(m === 1 ? `${y}.1` : `${m}월`, x + 2, H - 4); }
  g.globalAlpha = 1;
}
function dailyAt(e) { const cv = $('daily'), r = cv.getBoundingClientRect(); return Math.max(0, Math.min(NDAY - 1, Math.floor((e.clientX - r.left) / r.width * NDAY))); }
function initDaily() {
  const cv = $('daily');
  cv.addEventListener('mousemove', e => { if (!dailyN) return; const i = dailyAt(e), d = dayStr(i), dt = new Date(d + 'T00:00:00'); $('dailyTip').textContent = `${d} (${DOW[dt.getDay()]}) · 사고 ${dailyN[i]}건${dailyD[i] ? ` · 사망 ${dailyD[i]}명` : ''} — 누르면 이날만 보기`; });
  cv.addEventListener('mouseleave', () => $('dailyTip').textContent = '');
  cv.addEventListener('click', e => { const d = dayStr(dailyAt(e)); st.d0 = st.d1 = d; st.months = []; sel = null; render(); const r = cur.rows[0]; if (r) wxFromAcc(r); });
  new ResizeObserver(() => drawDaily()).observe(cv);
  for (const [id, k] of [['f-d0', 'd0'], ['f-d1', 'd1']]) $(id).addEventListener('change', e => { st[k] = e.target.value; sel = null; render(); });
  $('f-dclear').addEventListener('click', () => { st.d0 = st.d1 = ''; st.months = []; sel = null; render(); });
}
