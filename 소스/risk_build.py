import json
RK = open('/home/claude/risk2/rk.json').read()
OD = open('/home/claude/risk2/od.json').read()
html = r'''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>고속도로 경로 위험 계산기 — 화물차 운전자 안전 지도</title>
<style>
:root{--bg:#0f1115;--panel:#181b21;--line:#2a2f38;--ink:#f3f4f6;--mute:#9aa3ad;--red:#ef4444}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif}
.wrap{max-width:1320px;margin:0 auto;padding:28px 28px 40px}
.kick{color:#ff6b5e;font-weight:700;font-size:15px;margin:0 0 6px}h1{font-size:34px;margin:0 0 6px;font-weight:900}
.lead{color:var(--mute);font-size:16px;margin:0 0 20px;line-height:1.55}
.grid{display:grid;grid-template-columns:360px 1fr;gap:20px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px}
label.l{display:block;font-size:14px;color:var(--mute);margin:14px 0 6px;font-weight:700}
.od{display:grid;grid-template-columns:1fr 40px;gap:8px;align-items:center}
.od .col{display:grid;gap:8px}
input.t,select{width:100%;font:inherit;font-size:16px;padding:10px 12px;border-radius:9px;border:1px solid #3a404a;background:#0f1115;color:var(--ink)}
input.t.bad{border-color:var(--red)}
.sw{height:84px;border-radius:9px;border:1px solid #3a404a;background:#0f1115;color:var(--ink);font-size:20px;cursor:pointer}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.chips button{font:inherit;font-size:13px;padding:5px 10px;border-radius:999px;border:1px solid #3a404a;background:transparent;color:var(--mute);cursor:pointer}
.chips button:hover{color:#fff;border-color:#6b7280}
.err{color:#fca5a5;font-size:13px;min-height:18px;margin-top:6px}
.seg{display:flex;flex-wrap:wrap;gap:6px}.seg button{flex:1 1 auto;font:inherit;font-size:15px;padding:9px 10px;border-radius:9px;border:1px solid #3a404a;background:#0f1115;color:var(--ink);cursor:pointer}
.seg button[aria-pressed=true]{background:var(--ink);color:#111;border-color:var(--ink);font-weight:800}
.hr{display:flex;align-items:center;gap:12px}.hr input{flex:1;accent-color:var(--red)}.hr output{font-size:22px;font-weight:900;min-width:58px;text-align:right}
.ck{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:14px;color:var(--mute)}.ck input{accent-color:var(--red);width:17px;height:17px}
.res{display:grid;grid-template-columns:1.15fr 1fr;gap:16px}
.big{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px 22px}
.lvl{display:inline-block;font-size:15px;font-weight:800;padding:4px 12px;border-radius:999px;margin-bottom:8px}
.vs{margin:0 0 8px!important;font-size:14.5px!important;color:#d1d5db}.vs b{color:#fff}.vs small{color:#9aa3ad;font-size:12.5px}
.trip{font-size:18px;font-weight:800;margin:2px 0 4px}
.mult{font-size:80px;font-weight:900;line-height:1;margin:4px 0 6px}
.big p{margin:6px 0;font-size:15.5px;line-height:1.55}.mute{color:var(--mute)}
.bar{height:14px;border-radius:7px;background:linear-gradient(90deg,#22c55e,#facc15 30%,#f97316 55%,#ef4444 75%,#7f1d1d);position:relative;margin:14px 0 6px}
.bar i{position:absolute;top:-6px;width:4px;height:26px;background:#fff;border-radius:2px;box-shadow:0 0 0 2px #000}
.scale{display:flex;justify-content:space-between;font-size:12px;color:var(--mute)}
.parts{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:14px}.parts div{background:#0f1115;border:1px solid var(--line);border-radius:10px;padding:9px 11px}
.parts b{display:block;font-size:22px;font-weight:900}.parts span{font-size:12.5px;color:var(--mute)}
.trk{border:2px solid var(--red);background:#1d1416}
.trk .n2{display:flex;gap:16px;margin:6px 0}.trk .n2 div{flex:1}.trk .n2 b{display:block;font-size:40px;font-weight:900;color:var(--red);line-height:1.05}
.rest{margin:8px 0 0;padding:0;list-style:none;font-size:14.5px}.rest li{padding:5px 0;border-top:1px solid #3a2a2c}.rest b{color:#fff}
.row2{display:grid;grid-template-columns:1fr 1.25fr;gap:16px;margin-top:16px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px}
.card h3{font-size:15.5px;margin:0 0 8px}.card svg{width:100%;display:block}
#mp{height:330px}#dp{height:230px}#sp{height:120px}
.best{font-size:14.5px;margin:6px 0 0;color:var(--mute)}.best b{color:#86efac}
.note{font-size:13px;color:#6b7280;line-height:1.6;margin-top:16px}
body.embed .kick,body.embed h1,body.embed .lead,body.embed .note{display:none}body.embed .wrap{padding:14px 18px}
body.embed .mult{font-size:62px}body.embed #mp{height:250px}body.embed #dp{height:170px}body.embed .row2{margin-top:12px}body.embed .big{padding:16px 18px}
body.embed .grid{grid-template-columns:330px 1fr}body.embed label.l{margin:10px 0 5px}body.embed .strip{display:none}
@media(max-width:960px){.grid,.res,.row2{grid-template-columns:1fr}.parts{grid-template-columns:repeat(2,1fr)}}
</style></head><body><div class="wrap">
<p class="kick">고속도로 화물차 운전자 안전 지도 · 경로 위험 계산기</p>
<h1>어디에서 어디로, 언제 출발하면 얼마나 위험할까?</h1>
<p class="lead">출발지와 도착지, 출발 시각, 날씨를 고르면 고속도로 경로를 따라가며 지나는 구간과 시각의 사고율을 더해 <b style="color:#fff">이 운행의 평균 위험(전체 평균 대비 배수)</b>을 보여 줍니다.</p>
<div class="grid">
<div class="panel" role="form" aria-label="조건 입력">
<label class="l" for="o">출발 → 도착 (도시 또는 IC 이름)</label>
<div class="od"><div class="col"><input class="t" id="o" list="pl" autocomplete="off" aria-label="출발지" placeholder="출발지"><input class="t" id="d" list="pl" autocomplete="off" aria-label="도착지" placeholder="도착지"></div>
<button class="sw" id="sw" aria-label="출발지와 도착지 바꾸기" title="바꾸기">⇅</button></div>
<datalist id="pl"></datalist><div class="err" id="er" aria-live="polite"></div>
<div class="chips" id="pre" aria-label="자주 쓰는 경로"></div>
<label class="l" for="wd">출발 요일</label><select id="wd"></select>
<label class="l" for="hh">출발 시각</label><div class="hr"><input type="range" id="hh" min="0" max="23" step="1" value="2" aria-label="출발 시각"><output id="hho">02시</output></div>
<label class="l">날씨</label><div class="seg" id="wx" role="group" aria-label="날씨"></div>
<label class="l">내 차</label><div class="seg" id="vh" role="group" aria-label="차종"><button aria-pressed="true" data-v="trk">화물차 (80km/h)</button><button aria-pressed="false" data-v="car">승용차 등 (100km/h)</button></div>
<label class="ck"><input type="checkbox" id="rs" checked> 2시간 운전마다 휴게소에서 15분 쉬기</label>
</div>
<div><div class="res">
<div class="big" aria-live="polite"><span class="lvl" id="lvl">—</span><p class="vs" id="vs">—</p><div class="trip" id="trip">—</div><div class="mult" id="mult">×—</div>
<p class="mute" id="base" style="margin-top:-2px">—</p><p id="sum">—</p><p class="mute" id="wst">—</p>
<div class="bar"><i id="pin" style="left:0"></i></div><div class="scale"><span>×0.25</span><span>×0.5</span><span>×1 평균</span><span>×2</span><span>×4</span><span>×8+</span></div>
<div class="parts"><div><b id="p1">—</b><span>지나는 시각</span></div><div><b id="p2">—</b><span>날씨</span></div><div><b id="p3">—</b><span>지나는 구간</span></div><div><b id="p4">—</b><span>경로 평균</span></div></div></div>
<div class="big" id="vbox"></div></div>
<div class="row2">
<div class="card"><h3>경로 지도 (색 = 그 구간을 지날 때의 위험)</h3><svg id="mp" role="img" aria-label="경로 지도"></svg></div>
<div class="card"><h3 id="dpt">출발 시각별 이 경로의 평균 위험</h3><svg id="dp" viewBox="0 0 640 230" role="img" aria-label="출발 시각별 위험 그래프"></svg><p class="best" id="best"></p></div>
</div>
<div class="card strip" style="margin-top:16px"><h3>거리에 따른 위험과 통과 시각</h3><svg id="sp" viewBox="0 0 1000 120" role="img" aria-label="거리에 따른 위험 띠"></svg></div>
<p class="note">계산 방법: 경로는 고속도로망에서 최단 거리로 찾고(실제 내비게이션 경로와 다를 수 있음), 출발지·도착지가 도시이면 가까운 IC까지의 일반도로는 시간에만 넣고 위험에서는 뺍니다. 경로를 1km 안팎으로 나눠, 그 지점을 지나는 시각의 시간대·요일 배수 × 날씨 배수 × 구간 배수를 거리로 평균했습니다. 시간대·요일 배수는 도로공사 AVC 213곳 × 1시간 패널의 사고율, 날씨 배수는 같은 지점·시각·평일/주말끼리 비교한 층화 사고율비(비 ×1.98, 눈 ×2.11, 시정 1km 미만 ×1.58은 표본 적음), 구간 배수는 경험적 베이즈로 보정한 가장 가까운 측정 지점(10km 안)의 사고율이며, 측정 지점이 없는 구간은 평균(×1)으로 둡니다. 화물차 항목은 도로교통공단 TAAS 고속국도 집계(가해 차종 × 시간대)입니다. 개별 운전자의 사고 확률을 예측하는 도구가 아니라, 조건별 상대 위험을 비교하는 도구입니다.</p>
</div></div></div>
<script>
const D=__RK__,G=__OD__;const $=id=>document.getElementById(id);
const WD=['월요일','화요일','수요일','목요일','금요일','토요일','일요일'],WX=Object.keys(D.wx);
const CL=Math.cos(36.5*Math.PI/180),km=(a,b)=>Math.hypot((a[0]-b[0])*CL*111.32,(a[1]-b[1])*110.57);
const st={o:'서울',d:'부산',wd:(new Date().getDay()+6)%7,h:2,wx:'맑음',vh:'trk',rest:true};
const PL={};G.P.forEach(p=>PL[p[0]]=p);
$('pl').innerHTML=G.P.map(p=>`<option value="${p[0]}">${p[1]==='c'?'도시':'IC'}</option>`).join('');
$('wd').innerHTML=WD.map((w,i)=>`<option value="${i}">${w}</option>`).join('');
$('wx').innerHTML=WX.map(w=>`<button aria-pressed="${w==='맑음'}" data-v="${w}">${w}</button>`).join('');
const PRE=[['서울','부산'],['서울','광주'],['서울','목포시'],['인천','강릉시'],['대전','대구'],['평택시','울산']].filter(([a,b])=>PL[a]&&PL[b]);
$('pre').innerHTML=PRE.map(([a,b],i)=>`<button data-i="${i}">${a.replace(/시$/,'')} → ${b.replace(/시$/,'')}</button>`).join('');
const wxf=w=>w==='맑음'?1:D.wx[w][0],fx=v=>'×'+(v>=10?v.toFixed(0):v.toFixed(v<1?2:1));
const level=m=>m<0.75?['낮음','#22c55e']:m<1.5?['보통','#facc15']:m<3?['높음','#f97316']:['매우 높음','#ef4444'];
const hm=h=>{const t=Math.round(h*60);return `${Math.floor(t/60)}시간 ${String(t%60).padStart(2,'0')}분`;};
const clock=(wd,h)=>{const d=Math.floor(h/24),t=Math.round((h-24*d)*60)%1440;return `${WD[(wd+d)%7].slice(0,1)} ${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;};
// shortest path over the highway graph (Dijkstra, ~700 nodes)
function path(src,dst){const n=G.N.length,dist=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1),done=new Uint8Array(n),tgt=new Map(dst.map(([i,a])=>[i,a]));
 src.forEach(([i,a])=>{if(a<dist[i])dist[i]=a;});let best=Infinity,bi=-1;
 for(;;){let u=-1,du=Infinity;for(let i=0;i<n;i++)if(!done[i]&&dist[i]<du){du=dist[i];u=i;}if(u<0||du>=best)break;done[u]=1;
  if(tgt.has(u)&&du+tgt.get(u)<best){best=du+tgt.get(u);bi=u;}
  for(const[v,w]of G.E[u])if(du+w<dist[v]){dist[v]=du+w;prev[v]=u;}}
 if(bi<0)return null;const p=[bi];while(prev[p[p.length-1]]>=0)p.push(prev[p[p.length-1]]);p.reverse();
 return {nodes:p,acc0:src.find(([i])=>i===p[0])[1],acc1:tgt.get(bi)};}
// geometry: list of points [lon,lat,rr,route,km]
function geom(nodes){const out=[];const push=q=>{const l=out[out.length-1];if(!l||l[0]!==q[0]||l[1]!==q[1])out.push(q);};
 for(let k=0;k<nodes.length-1;k++){const u=nodes[k],w=nodes[k+1],a=G.N[u],b=G.N[w];const eg=G.EG[u<w?u+'-'+w:w+'-'+u];
  if(eg){let q=eg.slice();if(u>w)q.reverse();const same=a[0]===b[0];let cum=[0];for(let i=1;i<q.length;i++)cum.push(cum[i-1]+km(q[i-1],q[i]));const T=cum[cum.length-1]||1;
   q.forEach((p,i)=>push([p[0],p[1],p[2],same?a[0]:(i<q.length/2?a[0]:b[0]),same?a[1]+(b[1]-a[1])*cum[i]/T:NaN]));continue;}
  if(a[0]===b[0]){const R=G.routes[a[0]],lo=Math.min(a[1],b[1]),hi=Math.max(a[1],b[1]);let seg=R.p.filter(q=>q[2]>=lo&&q[2]<=hi);if(a[1]>b[1])seg=seg.slice().reverse();
   const rr0=(seg[0]||[0,0,0,1])[3];push([a[2],a[3],rr0,a[0],a[1]]);seg.forEach(q=>push([q[0],q[1],q[3],a[0],q[2]]));push([b[2],b[3],(seg[seg.length-1]||[0,0,0,1])[3],a[0],b[1]]);}
  else{push([a[2],a[3],1,a[0],a[1]]);push([b[2],b[3],1,b[0],b[1]]);}}
 return out;}
function plan(){const o=PL[st.o],d=PL[st.d];if(!o||!d||o===d)return null;const p=path(o[2],d[2]);if(!p)return null;
 const pts=geom(p.nodes),segs=[];for(let i=0;i<pts.length-1;i++){const L=km(pts[i],pts[i+1]);if(L>0)segs.push({a:pts[i],b:pts[i+1],L,rr:(pts[i][2]+pts[i+1][2])/2,r:pts[i][3],k0:pts[i][4],k1:pts[i+1][4]});}
 if(segs.reduce((s,x)=>s+x.L,0)<3)return {short:true};
 return {o,d,p,segs,acc:p.acc0+p.acc1,hw:segs.reduce((s,x)=>s+x.L,0)};}
function sim(P,h0){const v=st.vh==='trk'?80:100,wx=wxf(st.wx);let t=(P.p.acc0)/50,drive=t,S=0,Sf=0,Sr=0,Wt=0,T0=0,T1=0,used=new Set();const rests=[],run=[];
 for(const s of P.segs){const R=G.routes[s.r];
  if(st.rest&&st.vh==='trk'&&drive>=1.6&&s.r===(s.b[3])){const lo=Math.min(s.k0,s.k1),hi=Math.max(s.k0,s.k1);const ra=R.r.find(q=>q[0]>=lo-0.3&&q[0]<=hi+0.3&&!used.has(s.r+':'+q[1]));
   if(ra){used.add(s.r+':'+ra[1]);rests.push({n:ra[1],ty:ra[2],t,drive,ll:[s.a[0],s.a[1]]});t+=0.25;drive=0;}}
  const dt=s.L/v,tm=t+dt/2,c=h0+tm,day=Math.floor(c/24),hr=Math.floor(c-24*day)%24,wdn=(st.wd+day)%7,f=D.fh[wdn>=5?1:0][hr],m=f*wx*s.rr;
  S+=m*s.L;Sf+=f*s.L;Sr+=s.rr*s.L;Wt+=s.L;const tb=D.taas[Math.floor(hr/2)];T0+=tb[0]*s.L;T1+=tb[1]*s.L;run.push({s,m,c,hr});t+=dt;drive+=dt;}
 t+=P.p.acc1/50;return {avg:S/Wt,f:Sf/Wt,rr:Sr/Wt,wx,t,rests,run,taas:[T0/Wt,T1/Wt],maxDrive:0};}
function worst(run){let best=null;for(let i=0;i<run.length;i++){let L=0,S=0,j=i;while(j<run.length&&L<10){L+=run[j].s.L;S+=run[j].m*run[j].s.L;j++;}if(L>=5){const v=S/L;if(!best||v>best.v)best={v,i,j};}}return best;}
const E=(sv,t,a,x)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);if(x!=null)e.textContent=x;sv.appendChild(e);return e;};
function drawMap(P,S,W){const sv=$('mp');sv.innerHTML='';const xs=P.segs.flatMap(s=>[s.a[0],s.b[0]]),ys=P.segs.flatMap(s=>[s.a[1],s.b[1]]);
 let x0=Math.min(...xs,P.o[3],P.d[3]),x1=Math.max(...xs,P.o[3],P.d[3]),y0=Math.min(...ys,P.o[4],P.d[4]),y1=Math.max(...ys,P.o[4],P.d[4]);
 const cx=(x0+x1)/2,cy=(y0+y1)/2,span=Math.max((x1-x0)*CL,(y1-y0)*1.25,0.8)*1.18;const Wd=500,Ht=330,k=Math.min(Wd/(span/CL*CL),Ht/(span/1.25))*0.98;
 const X=l=>Wd/2+(l-cx)*CL*k,Y=l=>Ht/2-(l-cy)*k;sv.setAttribute('viewBox',`0 0 ${Wd} ${Ht}`);
 G.routes.forEach(R=>{let d='';R.p.forEach((q,i)=>{d+=(i===0||q[2]-R.p[i-1][2]>6?'M':'L')+X(q[0]).toFixed(1)+' '+Y(q[1]).toFixed(1);});E(sv,'path',{d,fill:'none',stroke:'#3a404a','stroke-width':1.4});});
 E(sv,'line',{x1:X(P.o[3]),y1:Y(P.o[4]),x2:X(P.segs[0].a[0]),y2:Y(P.segs[0].a[1]),stroke:'#9aa3ad','stroke-width':2,'stroke-dasharray':'3 4'});
 const L=P.segs[P.segs.length-1];E(sv,'line',{x1:X(P.d[3]),y1:Y(P.d[4]),x2:X(L.b[0]),y2:Y(L.b[1]),stroke:'#9aa3ad','stroke-width':2,'stroke-dasharray':'3 4'});
 S.run.forEach(r=>E(sv,'line',{x1:X(r.s.a[0]),y1:Y(r.s.a[1]),x2:X(r.s.b[0]),y2:Y(r.s.b[1]),stroke:level(r.m)[1],'stroke-width':5,'stroke-linecap':'round'}));
 if(W){const a=S.run[W.i].s.a,b=S.run[W.j-1].s.b;E(sv,'circle',{cx:(X(a[0])+X(b[0]))/2,cy:(Y(a[1])+Y(b[1]))/2,r:13,fill:'none',stroke:'#fff','stroke-width':2.5});}
 S.rests.forEach((r,i)=>{const g=E(sv,'g',{});E(g,'rect',{x:X(r.ll[0])-9,y:Y(r.ll[1])-9,width:18,height:18,rx:4,fill:'#0ea5e9',stroke:'#0f1115','stroke-width':1.5});E(g,'text',{x:X(r.ll[0]),y:Y(r.ll[1])+4.5,'text-anchor':'middle','font-size':12,'font-weight':800,fill:'#fff'},String(i+1));});
 [[P.o,'출발'],[P.d,'도착']].forEach(([p,t])=>{E(sv,'circle',{cx:X(p[3]),cy:Y(p[4]),r:7,fill:'#fff',stroke:'#0f1115','stroke-width':2});E(sv,'text',{x:X(p[3])+11,y:Y(p[4])+5,fill:'#fff','font-size':14,'font-weight':800,'paint-order':'stroke',stroke:'#0f1115','stroke-width':4},`${t} ${p[0]}`);});}
function drawDep(P,cur){const sv=$('dp');sv.innerHTML='';const W=640,H=230,L=40,B=26,T=14;const vals=[...Array(24)].map((_,h)=>sim(P,h).avg),mx=Math.max(2,...vals)*1.12,bw=(W-L)/24,Y=v=>H-B-(v/mx)*(H-B-T);
 E(sv,'line',{x1:L,x2:W,y1:Y(1),y2:Y(1),stroke:'#6b7280','stroke-dasharray':'5 5'});E(sv,'text',{x:L-6,y:Y(1)+4,fill:'#9aa3ad','font-size':12,'text-anchor':'end'},'×1');
 vals.forEach((v,h)=>{E(sv,'rect',{x:L+h*bw+2,y:Y(v),width:bw-4,height:Y(0)-Y(v),fill:level(v)[1],opacity:h===st.h?1:.42,rx:2,style:'cursor:pointer','data-h':h});if(h%3===0)E(sv,'text',{x:L+h*bw+bw/2,y:H-8,fill:'#9aa3ad','font-size':12,'text-anchor':'middle'},h+'시');});
 const bh=vals.indexOf(Math.min(...vals));E(sv,'text',{x:L+bh*bw+bw/2,y:Y(vals[bh])-5,fill:'#86efac','font-size':12,'font-weight':800,'text-anchor':'middle'},'최저');
 E(sv,'text',{x:L+st.h*bw+bw/2,y:Y(vals[st.h])-6,fill:'#fff','font-size':13,'font-weight':800,'text-anchor':'middle'},fx(vals[st.h]));
 sv.querySelectorAll('rect').forEach(r=>r.addEventListener('click',()=>{st.h=+r.dataset.h;$('hh').value=st.h;draw();}));
 const red=1-vals[bh]/cur;$('best').innerHTML=bh===st.h?`지금 고른 <b>${bh}시 출발</b>이 이 경로에서 가장 덜 위험합니다.`:`<b>${bh}시에 출발</b>하면 평균 ${fx(vals[bh])} — 지금(${st.h}시 출발)보다 위험이 <b>${Math.round(red*100)}% 낮습니다</b>. 막대를 누르면 그 시각으로 바뀝니다.`;
 $('dpt').textContent=`출발 시각별 이 경로의 평균 위험 (${WD[st.wd]}, ${st.wx})`;}
function drawStrip(P,S,W){const sv=$('sp');sv.innerHTML='';const Wd=1000,L=10,R=10,tot=P.hw,X=x=>L+x/tot*(Wd-L-R);let x=0;
 S.run.forEach(r=>{E(sv,'rect',{x:X(x),y:40,width:Math.max(0.6,X(x+r.s.L)-X(x)+0.4),height:26,fill:level(r.m)[1]});x+=r.s.L;});
 // hour ticks
 x=0;let lastH=null;S.run.forEach(r=>{const hh=Math.floor(r.c);if(lastH!==null&&hh!==lastH){E(sv,'line',{x1:X(x),x2:X(x),y1:30,y2:40,stroke:'#9aa3ad'});E(sv,'text',{x:X(x),y:24,fill:'#9aa3ad','font-size':12,'text-anchor':'middle'},String(((hh%24)+24)%24).padStart(2,'0')+'시');}lastH=hh;x+=r.s.L;});
 // route labels: one per leg, centred, if wide enough
 const legs=[];x=0;S.run.forEach(r=>{const l=legs[legs.length-1];if(l&&l.r===r.s.r)l.L+=r.s.L;else legs.push({r:r.s.r,x0:x,L:r.s.L});x+=r.s.L;});
 const mg=[];legs.forEach(l=>{const m=mg[mg.length-1];if(m&&m.r===l.r)m.L=l.x0+l.L-m.x0;else if(l.L<4&&m)m.L+=l.L;else mg.push({...l});});
 mg.forEach(l=>{const w=X(l.x0+l.L)-X(l.x0);E(sv,'line',{x1:X(l.x0),x2:X(l.x0),y1:66,y2:90,stroke:'#4b5563'});if(w<64)return;const nm=G.routes[l.r].n.split(',')[0].replace(/\(.*\)/,'').replace(/의 지선$/,'지선');E(sv,'text',{x:X(l.x0)+w/2,y:84,fill:'#d1d5db','font-size':12.5,'text-anchor':'middle'},w<110?nm.replace(/선$/,''):nm);});
 // rests
 let cum=[];x=0;S.run.forEach(r=>{cum.push(x);x+=r.s.L;});
 S.rests.forEach((rs,i)=>{let j=S.run.findIndex(r=>r.s.a[0]===rs.ll[0]&&r.s.a[1]===rs.ll[1]);if(j<0)return;const xx=X(cum[j]);E(sv,'rect',{x:xx-9,y:44,width:18,height:18,rx:4,fill:'#0ea5e9',stroke:'#0f1115'});E(sv,'text',{x:xx,y:57.5,'text-anchor':'middle','font-size':12,'font-weight':800,fill:'#fff'},String(i+1));});
 if(W){const a=X(cum[W.i]),b=X(cum[W.j-1]+S.run[W.j-1].s.L);E(sv,'rect',{x:a,y:37,width:Math.max(4,b-a),height:32,fill:'none',stroke:'#fff','stroke-width':2.5,rx:3});E(sv,'text',{x:Math.min(a,Wd-140),y:110,fill:'#fff','font-size':12.5,'font-weight':800},'가장 위험한 10km');}
 E(sv,'text',{x:Wd-R,y:110,fill:'#9aa3ad','font-size':12,'text-anchor':'end'},`${Math.round(tot)}km`);}
function draw(){$('hho').value=String(st.h).padStart(2,'0')+'시';$('o').value=st.o;$('d').value=st.d;
 const P=plan();$('o').classList.toggle('bad',!PL[st.o]);$('d').classList.toggle('bad',!PL[st.d]);
 const dim=v=>['.res','.row2','.strip'].forEach(c=>{const e=document.querySelector(c);if(e)e.style.opacity=v;});
 if(!P||P.short){dim(.3);$('er').textContent=P&&P.short?'두 곳이 너무 가까워 지나는 고속도로 구간이 거의 없습니다.':!PL[st.o]||!PL[st.d]?`"${!PL[st.o]?st.o:st.d}"을(를) 찾지 못했습니다. 도시나 IC 이름을 다시 쳐 보세요 (예: 원주, 판교).`:'두 곳을 잇는 고속도로 경로를 찾지 못했습니다.';return;}$('er').textContent='';dim(1);
 const S=sim(P,st.h),m=S.avg,[lv,col]=level(m),W=worst(S.run);
 $('lvl').textContent='위험 '+lv;
 $('vs').innerHTML=`<b>고속도로 전체 평균</b>(2023~2025년, 차 100만 대당 사고 ${D.R0.toFixed(2)}건)보다 <b>${m>=1?fx(m).slice(1)+'배 높음':Math.round((1-m)*100)+'% 낮음'}</b><br><small>낮음 ×0.75 미만 · 보통 ×1.5 미만 · 높음 ×3 미만 · 매우 높음 ×3 이상</small>`;$('lvl').style.background=col;$('lvl').style.color=m<1.5?'#111':'#fff';
 $('trip').textContent=`${P.o[0]} → ${P.d[0]} · ${WD[st.wd]} ${String(st.h).padStart(2,'0')}시 출발 · ${st.wx}`;
 $('mult').textContent=fx(m);$('mult').style.color=col;
 $('base').innerHTML=`이 운행 조건이면 차 100만 대당 사고 약 <b style="color:#fff">${(D.R0*m).toFixed(2)}건</b> (평균 ${D.R0.toFixed(2)}건 × ${fx(m).slice(1)})`;
 $('sum').innerHTML=`고속도로 <b>${Math.round(P.hw)}km</b>${P.acc>2?` (+ 일반도로 약 ${Math.round(P.acc)}km)`:''} · 약 <b>${hm(S.t)}</b>${S.rests.length?` (휴게 ${S.rests.length}회 포함)`:''} · 도착 <b>${clock(st.wd,st.h+S.t)}</b>`;
 if(W){const a=S.run[W.i],b=S.run[W.j-1],R=G.routes[a.s.r].n.split(',')[0].replace(/\(.*\)/,'');const k0=Math.round(Math.min(a.s.k0,b.s.k1)),k1=Math.round(Math.max(a.s.k0,b.s.k1)),kk=isFinite(k0)&&isFinite(k1)?` ${k0}~${k1}km`:'';
  $('wst').innerHTML=`가장 위험한 곳: <b style="color:#fff">${R}${kk} 부근</b>, ${clock(st.wd,a.c).slice(2)} 통과 · <b style="color:${level(W.v)[1]}">${fx(W.v)}</b>`;}
 const pos=Math.max(0,Math.min(1,(Math.log2(m)+2)/5));$('pin').style.left=`calc(${pos*100}% - 2px)`;
 $('p1').textContent=fx(S.f);$('p2').textContent=fx(S.wx);$('p3').textContent=fx(S.rr);$('p4').textContent=fx(m);
 const vb=$('vbox');vb.className='big'+(st.vh==='trk'?' trk':'');
 if(st.vh==='trk'){const rl=S.rests.length?`<ul class="rest">${S.rests.map((r,i)=>`<li><b>${i+1}. ${r.n}</b> <span class="mute">· 출발 후 ${hm(r.t)} (${clock(st.wd,st.h+r.t).slice(2)})</span></li>`).join('')}</ul>`:(S.t>2&&!st.rest?'<p style="color:#fca5a5">2시간 넘게 쉬지 않고 달리는 일정입니다. 휴게를 켜 보세요.</p>':'');
  vb.innerHTML=`<span class="lvl" style="background:#ef4444;color:#fff">화물차 운전자라면</span><div class="n2"><div><b>${fx(S.taas[0])}</b><span class="mute">통행량 대비 가해 사고<br>(승용차 대비, 운행 시간대 평균)</span></div><div><b>${fx(S.taas[1])}</b><span class="mute">그 사고의 사망자<br>(승용차 대비)</span></div></div><p style="margin-top:4px">${S.rests.length?'<b>추천 휴게</b> (2시간 운전마다 15분)':'이 운행은 2시간 안쪽이라 정해진 휴게가 없습니다.'}</p>${rl}`;}
 else vb.innerHTML=`<span class="lvl" style="background:#60a5fa;color:#111">승용차 등</span><p style="font-size:16.5px">같은 경로·시각이라도 <b>화물차가 낀 사고는 사망자가 통행량 대비 약 4배</b>입니다(TAAS). 대형차 사각지대와 긴 제동거리를 고려해 <b>충분한 차간거리</b>를 두세요.</p><p class="mute">평균 위험은 차종을 구분하지 않은 전체 교통류 기준입니다. 속도는 100km/h로 가정했습니다.</p>`;
 drawMap(P,S,W);drawDep(P,m);drawStrip(P,S,W);}
// 이름을 줄여 쳐도 찾는다: '원주' → 원주시, '판교' → 판교IC, '서울특별시' → 서울
const NAMES=G.P.map(p=>p[0]);
function resolve(t){t=(t||'').replace(/\s+/g,'');if(!t)return t;if(PL[t])return t;
 const b=t.replace(/(특별자치시|특별시|광역시|나들목|톨게이트|TG|IC|시)$/i,'');
 for(const c of [b,b+'시',b+'IC',b+'TG'])if(PL[c])return c;
 const pre=NAMES.filter(n=>n.startsWith(b));if(pre.length){pre.sort((x,y)=>(PL[x][1]==='c'?0:1)-(PL[y][1]==='c'?0:1)||x.length-y.length);return pre[0];}
 const inc=NAMES.filter(n=>n.includes(b));if(b.length>=2&&inc.length){inc.sort((x,y)=>(PL[x][1]==='c'?0:1)-(PL[y][1]==='c'?0:1)||x.length-y.length);return inc[0];}
 return t;}
const setOD=()=>{st.o=resolve($('o').value);st.d=resolve($('d').value);draw();};
['o','d'].forEach(id=>{$(id).addEventListener('change',setOD);$(id).addEventListener('keydown',e=>{if(e.key==='Enter')setOD();});});
$('sw').onclick=()=>{[st.o,st.d]=[st.d,st.o];draw();};
document.querySelectorAll('#pre button').forEach(b=>b.onclick=()=>{[st.o,st.d]=PRE[+b.dataset.i];draw();});
$('wd').onchange=e=>{st.wd=+e.target.value;draw();};$('hh').oninput=e=>{st.h=+e.target.value;draw();};$('rs').onchange=e=>{st.rest=e.target.checked;draw();};
document.querySelectorAll('#wx button').forEach(b=>b.onclick=()=>{st.wx=b.dataset.v;document.querySelectorAll('#wx button').forEach(x=>x.setAttribute('aria-pressed',x===b));draw();});
document.querySelectorAll('#vh button').forEach(b=>b.onclick=()=>{st.vh=b.dataset.v;document.querySelectorAll('#vh button').forEach(x=>x.setAttribute('aria-pressed',x===b));draw();});
const q=new URLSearchParams(location.search);if(q.get('embed'))document.body.classList.add('embed');
if(q.get('o')&&PL[resolve(q.get('o'))])st.o=resolve(q.get('o'));if(q.get('d')&&PL[resolve(q.get('d'))])st.d=resolve(q.get('d'));if(q.get('h'))st.h=Math.max(0,Math.min(23,+q.get('h')||0));
$('wd').value=st.wd;$('hh').value=st.h;draw();
</script></body></html>'''
open('risk.html', 'w').write(html.replace('__RK__', RK).replace('__OD__', OD))
print('ok')
