/* 첫 화면: 3D 지구본 — 경제 규모 상위 20개 나라 · 시가총액 1,000조 원 넘는 회사 · 랜드마크 · 굵직한 사업
   globe.gl(three.js, MIT) + NASA Blue Marble 사진. 모두 이 저장소 안 파일(econ/vendor)이라 무료·키 없음. */
(function(){
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=(v,d=0)=>v==null||!isFinite(v)?'—':(+v).toLocaleString('ko-KR',{minimumFractionDigits:d,maximumFractionDigits:d});
const S={g:null,geo:null,metric:'gdp',sel:null,tab:'c',fx:null,fxAt:null,usdt:null,lay:{co:1,lm:1,pj:1,tr:0,m3:1},tile:localStorage.getItem('gl-tile')||'sat',hk:null,ht:null,alt:2.4,tm:[],yr:null,far:true};
const V='econ/vendor/';
const ld=src=>new Promise((res,rej)=>{if([...document.scripts].some(s=>s.src.includes(src)))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
const flag=i2=>i2?String.fromCodePoint(...[...i2].map(c=>127397+c.charCodeAt(0))):'';
const IM=(code,iso,y)=>{const s=window.ED&&ED.imf&&ED.imf[code];return s&&s.d[iso]?s.d[iso][y]:null};
const YR=()=>{const y=new Date().getFullYear();return IM('NGDPD','USA',y)!=null?y:y-1};
const M={gdp:['경제 규모','NGDPD','조 원',v=>v*1e9*GLD.FX/1e12,'나라 전체가 한 해 동안 번 돈(GDP)'],grow:['성장률','NGDP_RPCH','%',v=>v,'작년보다 경제가 얼마나 커졌나(물가 뺀 실질)'],infl:['물가','PCPIPCH','%',v=>v,'물가가 작년보다 몇 % 올랐나'],unemp:['실업률','LUR','%',v=>v,'일하고 싶은데 일자리가 없는 사람 비율'],debt:['나라 빚','GGXWDG_NGDP','%',v=>v,'정부 빚이 GDP의 몇 %인가']};
function top20(){const y=S.yr;return Object.keys(GLD.C).map(k=>({k,v:IM('NGDPD',k,y)})).filter(o=>o.v!=null).sort((a,b)=>b.v-a.v).slice(0,100).map((o,i)=>({...o,r:i+1}))}
function mval(k,m){const x=M[m];const v=IM(x[1],k,S.yr);return v==null?null:x[3](v)}
function color(k,m){const T=S.top;const v=mval(k,m);if(v==null)return'rgba(120,130,150,.35)';
  const vs=T.map(o=>mval(o.k,m)).filter(x=>x!=null),lo=Math.min(...vs),hi=Math.max(...vs);let t=(v-lo)/((hi-lo)||1);
  if(m==='gdp'){t=Math.sqrt(t);return`rgba(${Math.round(60+40*t)},${Math.round(150+60*t)},255,${.28+.3*t})`}
  if(m==='grow')return t>.5?`rgba(${Math.round(60-40*(t-.5))},${Math.round(200+40*(t-.5))},${Math.round(140)},.55)`:`rgba(255,${Math.round(120+140*t)},80,.55)`;
  return`rgba(255,${Math.round(210-160*t)},${Math.round(90-60*t)},${.35+.3*t})`}
const fmt=(m,v)=>v==null?'자료 없음':m==='gdp'?N(v,0)+'조 원':(m==='debt'||m==='unemp'?N(v,1)+'%':(v>0&&m==='grow'?'+':'')+N(v,1)+'%');
const ICON={ring:'<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="3.2"/>',tri:'<path d="M12 3 L22 20 L2 20 Z" fill="currentColor"/>',sphere:'<circle cx="7" cy="14" r="5" fill="currentColor"/><circle cx="15" cy="10" r="6" fill="currentColor" opacity=".8"/><circle cx="18" cy="17" r="4" fill="currentColor" opacity=".65"/>',
 rocket:'<path d="M12 2 C15 5 15 10 15 16 L9 16 C9 10 9 5 12 2Z" fill="currentColor"/><path d="M9 13 L6 18 L9 17Z M15 13 L18 18 L15 17Z" fill="currentColor"/><path d="M10.5 17 L12 22 L13.5 17Z" fill="#ffb020"/>',
 grid:'<rect x="3" y="3" width="8" height="8" fill="currentColor"/><rect x="13" y="3" width="8" height="8" fill="currentColor" opacity=".8"/><rect x="3" y="13" width="8" height="8" fill="currentColor" opacity=".8"/><rect x="13" y="13" width="8" height="8" fill="currentColor" opacity=".6"/>',
 tent:'<path d="M2 19 Q6 6 10 19 Q14 6 18 19 Q20 12 22 19Z" fill="currentColor"/>',fab:'<rect x="2" y="11" width="20" height="9" fill="currentColor"/><path d="M2 11 L7 7 L7 11 L12 7 L12 11 L17 7 L17 11Z" fill="currentColor" opacity=".8"/>',
 roof:'<rect x="2" y="12" width="20" height="7" fill="currentColor"/><rect x="2" y="9" width="20" height="3" fill="#3ecf6e"/>',tank:'<rect x="3" y="9" width="7" height="11" rx="3" fill="currentColor"/><rect x="13" y="6" width="8" height="14" rx="3" fill="currentColor" opacity=".8"/>',
 tower:'<rect x="8" y="2" width="8" height="20" fill="currentColor"/><rect x="10" y="5" width="4" height="2" fill="#0b1220"/><rect x="10" y="10" width="4" height="2" fill="#0b1220"/><rect x="10" y="15" width="4" height="2" fill="#0b1220"/>',
 tower3:'<rect x="2" y="6" width="6" height="16" fill="currentColor"/><rect x="9" y="2" width="6" height="20" fill="currentColor" opacity=".9"/><rect x="16" y="8" width="6" height="14" fill="currentColor" opacity=".8"/>',box:'<rect x="4" y="7" width="16" height="14" fill="currentColor"/><rect x="7" y="4" width="10" height="3" fill="currentColor" opacity=".7"/>'};
const ico=(sh,sz)=>`<svg viewBox="0 0 24 24" width="${sz||18}" height="${sz||18}">${ICON[sh]||ICON.box}</svg>`;
const coJo=c=>c[3]*1e12*GLD.FX/1e12;

async function boot(){const bt=S.bt=(S.bt||0)+1;const m=$('#m');document.body.classList.add('globemode');
  m.innerHTML=`<div class="gl"><div id="glb" class="glb"><div class="glload">지구를 불러오는 중…</div></div>
   <div class="glhud"><div class="gltitle"><b>세계 경제 지도</b><span id="glsub"></span></div>
    <div class="glchips">${Object.entries(M).map(([k,x])=>`<button data-m="${k}" class="${S.metric===k?'on':''}">${x[0]}</button>`).join('')}</div>
    <div class="gllay"><label><input type="checkbox" data-l="co" ${S.lay.co?'checked':''}> 세계 100대 회사</label><label><input type="checkbox" data-l="lm" ${S.lay.lm?'checked':''}> 랜드마크</label><label><input type="checkbox" data-l="pj" ${S.lay.pj?'checked':''}> 큰 사업</label><label><input type="checkbox" data-l="m3" ${S.lay.m3?'checked':''}> 3D 건물</label><label class="gltr"><input type="checkbox" data-l="tr" ${S.lay.tr?'checked':''}> ➶ 나라 사이 무역</label></div>
    <div class="gltile"><button data-tile="sat" class="${S.tile==='sat'?'on':''}">🛰 위성 사진</button><button data-tile="map" class="${S.tile==='map'?'on':''}">🗺 지명 지도</button></div>
    <div id="gllg" class="gllg"></div><button class="glcity" data-city="1">🏙 도시 3D로 보기 (건물·지형)</button></div>
   <aside id="glp" class="glp"></aside>
   <div id="glfx" class="glfx"></div><div id="glnews" class="glnews"></div>
   <div class="glhint">끌어서 돌리기 · 휠로 확대하면 위성 사진·지명이 자세히 · 나라에 마우스를 올리면 오늘 뉴스 · 누르면 자세히</div></div>`;
  S.yr=YR();S.top=top20();$('#glsub').textContent=`경제 규모 상위 ${S.top.length}개 나라 · ${S.yr}년 (IMF 세계경제전망 ${S.yr>=2026?'추정':''})`;
  panel();fxLoad();S.tm.push(setInterval(fxLoad,600000));usdt();S.tm.push(setInterval(usdt,10000));
  if(window.FN&&!m._fnb){m._fnb=1;let lastCo=null;m.addEventListener('mouseover',e=>{const t=document.body.classList.contains('globemode')&&e.target.closest('[data-co]');if(!t){if(lastCo){lastCo=null;FN.hide()}return}if(t===lastCo)return;lastCo=t;const i=+t.dataset.co,c=GLD.CO[i];if(c)FN.show(e,{name:c[0],en:c[1],rank:i,cap:N(coJo(c),0)+'조 원',sub:c[8]})});m.addEventListener('mouseleave',()=>{lastCo=null;FN.hide()})}
  m.onclick=e=>{{const r=e.target.closest('[data-rks]');if(r){S.rks=r.dataset.rks;panel();return}const x=e.target.closest('[data-rkx]');if(x){e.stopPropagation();const d=document.getElementById('rkx-'+x.dataset.rkx);if(d){d.hidden=!d.hidden;x.textContent=x.textContent.replace(/[▾▴]/,d.hidden?'▾':'▴')}return}}const t=e.target.closest('[data-m],[data-ck],[data-co],[data-pt],[data-tab],[data-back],[data-fly],[data-tile],[data-trf],[data-go],[data-whs],[data-city],[data-kr]');if(!t)return;
    if(t.dataset.city){const p=S.g?S.g.pointOfView():{lat:37.57,lng:126.98,altitude:1};const z=Math.max(4,Math.min(16,Math.log2(2.6/Math.max(.004,p.altitude))+4.2));window.CT&&CT.open({lat:p.lat,lng:p.lng,zoom:t.dataset.z?+t.dataset.z:z,name:t.dataset.nm||''});return}
    if(t.dataset.kr){selKr(+t.dataset.kr);return}
    if(t.dataset.tile){S.tile=t.dataset.tile;localStorage.setItem('gl-tile',S.tile);document.querySelectorAll('.gltile button').forEach(b=>b.classList.toggle('on',b===t));tiles();return}
    if(t.dataset.trf){selTr(+t.dataset.trf);return}
    if(t.dataset.whs){sessionStorage.setItem('wh-stock',t.dataset.whs);location.hash='#whale';return}
    if(t.dataset.go){const g=t.dataset.go;if(g.startsWith('KRW-')){localStorage.setItem('t2-cs',JSON.stringify(g));location.hash='#coin'}else{localStorage.setItem('t2-ss',JSON.stringify(g));location.hash='#kstock'}return}
    if(t.dataset.m){S.metric=t.dataset.m;document.querySelectorAll('.glchips button').forEach(b=>b.classList.toggle('on',b===t));paint();panel();return}
    if(t.dataset.ck){sel(t.dataset.ck);return}if(t.dataset.co){selCo(+t.dataset.co);return}if(t.dataset.tab){S.tab=t.dataset.tab;S.sel=null;panel();return}
    if(t.dataset.back){untilt();S.sel=null;if(S.tab==='pin')S.tab='c';panel();if(S.lay.tr)arcs();S.g&&S.g.pointOfView({altitude:2.4},1000);return}
    if(t.dataset.fly){const[a,b,c]=t.dataset.fly.split(',').map(Number);if(c<=.1)tilt(a,b);else{untilt();S.g&&S.g.pointOfView({lat:a,lng:b,altitude:c||.35},1400)}}};
  m.onchange=e=>{const l=e.target.dataset&&e.target.dataset.l;if(l){S.lay[l]=e.target.checked?1:0;layers();objs();arcs()}};
  try{merge();await ld(V+'globe.gl.min.js');ld(V+'../globe3d.js').then(()=>import('./vendor/three.module.min.js')).then(T=>{G3D.init(T);S.T=T;if(S.g){objs();layers();clouds()}}).catch(()=>{});await ld(V+'topojson-client.min.js');const tj=await fetch(V+'countries-110m.json').then(r=>r.json());S.geo=topojson.feature(tj,tj.objects.countries).features.filter(f=>f.properties.name!=='Antarctica')}
  catch(e){$('#glb').innerHTML='<div class="glload">지구본 파일을 못 불러왔어요. 새로고침해 주세요.</div>';return}
  if(!$('#glb')||bt!==S.bt)return;make()}
function make(){const el=$('#glb');el.innerHTML='';const byN={};Object.entries(GLD.C).forEach(([k,c])=>byN[String(c.n).padStart(3,'0')]=k);S.geo.forEach(f=>f.k=byN[f.id]||null);
  const g=Globe({animateIn:true})(el).globeImageUrl(V+'earth-blue-marble.jpg').globeTileEngineMaxLevel(17).bumpImageUrl(V+'earth-topology.png').backgroundImageUrl(V+'night-sky.png')
   .showAtmosphere(true).atmosphereColor('#6aa8ff').atmosphereAltitude(.2).width(el.clientWidth).height(el.clientHeight)
   .polygonsData(S.geo).polygonSideColor(()=> 'rgba(40,80,160,.25)').polygonStrokeColor(f=>isTop(f.k)?'rgba(255,255,255,.55)':'rgba(255,255,255,.12)')
   .polygonLabel(f=>{if(!f.k)return'';const c=GLD.C[f.k],t=S.top.find(o=>o.k===f.k);return`<div class="gltip"><b>${flag(c.i2)} ${E(c.ko)}</b>${t?`<span>경제 규모 ${t.r}위</span>`:''}<span>${M[S.metric][0]}: ${fmt(S.metric,mval(f.k,S.metric))}</span></div>`})
   .onPolygonClick(f=>{if(f.k&&isTop(f.k))sel(f.k)}).onPolygonHover(f=>{el.style.cursor=f&&isTop(f.k)?'pointer':'grab';hoverNews(f&&isTop(f.k)?f.k:null)})
   .polygonsTransitionDuration(600);
  g.controls().autoRotate=true;g.controls().autoRotateSpeed=.35;g.controls().enableDamping=true;g.pointOfView({lat:30,lng:127,altitude:2.4});
  el.addEventListener('pointerdown',()=>{g.controls().autoRotate=false});
  const onAlt=p=>{if(S.g!==g)return;S.alt=p.altitude;const far=p.altitude>.9;if(far!==S.far){S.far=far;el.classList.toggle('near',!far)}el.classList.toggle('mid',p.altitude<1.2);el.classList.toggle('close',p.altitude<.35);{const fl=p.altitude<.7;if(fl!==S.flat){S.flat=fl;paint()}}zoomObjs()};g.onZoom&&g.onZoom(onAlt);S.tm.push(setInterval(()=>{if(!S.g)return;const p=S.g.pointOfView();if(Math.abs(p.altitude-(S.alt||0))>.005)onAlt(p)},400));
  S.g=g;tiles();paint();layers();objs();arcs();clouds();{const fl=sessionStorage.getItem('gl-fly');if(fl){sessionStorage.removeItem('gl-fly');if(GLD.C[fl])setTimeout(()=>sel(fl),900);else if(/^co\d+$/.test(fl))setTimeout(()=>{selCo(+fl.slice(2))},900);else if(/^kr\d+$/.test(fl))setTimeout(()=>selKr(+fl.slice(2)),900);else if(fl.startsWith('pt:'))setTimeout(()=>selPin(JSON.parse(fl.slice(3))),900)}}const ro=new ResizeObserver(()=>{if(S.g&&$('#glb'))S.g.width($('#glb').clientWidth).height($('#glb').clientHeight)});ro.observe(el)}
const isTop=k=>!!k&&S.top.some(o=>o.k===k);
function paint(){if(!S.g)return;const mx=Math.max(...S.top.map(o=>o.v));
  if(S.flat){S.g.polygonCapColor(f=>f.k===S.sel?'rgba(77,163,255,.12)':'rgba(0,0,0,0)').polygonAltitude(.001).polygonSideColor(()=>'rgba(0,0,0,0)');return}S.g.polygonSideColor(()=>'rgba(40,80,160,.25)');
  S.g.polygonCapColor(f=>isTop(f.k)?color(f.k,S.metric):'rgba(0,0,0,0)').polygonAltitude(f=>{if(!isTop(f.k))return .004;if(S.metric==='gdp'){const t=S.top.find(o=>o.k===f.k);return .01+.09*Math.sqrt(t.v/mx)}return f.k===S.sel?.04:.012});
  const lg=$('#gllg');if(lg){const x=M[S.metric];lg.innerHTML=`<b>${x[0]}</b> · ${x[4]}<div class="glbar ${S.metric}"></div><div class="glbl"><span>${S.metric==='gdp'?'작음':S.metric==='grow'?'낮음':'낮음'}</span><span>${S.metric==='gdp'?'큼':'높음'}</span></div>`}}
function layers(){if(!S.g)return;const pts=[],html=[];
  if(S.lay.co)GLD.CO.forEach((c,i)=>{if(i<20&&!(S.lay.m3&&S.T))pts.push({lat:c[4],lng:c[5],alt:.02+.28*c[3]/GLD.CO[0][3],col:c[2]==='KOR'?'#ff6b81':'#ffd24a',i});html.push({lat:c[4],lng:c[5],t:'co',i,c})});
  if(S.pin)html.push({lat:S.pin.lat,lng:S.pin.lng,t:'pin',x:S.pin});
  if(window.GKR&&S.lay.co)GKR.forEach((x,i)=>html.push({lat:x[2],lng:x[3],t:'kr',i,x}));
  Object.entries(GLD.C).filter(([k])=>isTop(k)).forEach(([k,c])=>{html.push({lat:c.cap[0],lng:c.cap[1],t:'cn',k,c,r:(S.top.find(o=>o.k===k)||{}).r||99});if(S.lay.lm)c.lm.forEach(x=>html.push({lat:x[1],lng:x[2],t:'lm',x,k}));if(S.lay.pj)c.pj.forEach(x=>html.push({lat:x[1],lng:x[2],t:'pj',x,k}))});
  S.g.pointsData(pts).pointLat('lat').pointLng('lng').pointAltitude('alt').pointRadius(.22).pointColor('col').pointsMerge(false).pointLabel(p=>{const c=GLD.CO[p.i];return`<div class="gltip"><b>${E(c[0])}</b><span>시가총액 ${N(coJo(c),0)}조 원</span><span>${E(c[7])}</span></div>`}).onPointClick(p=>selCo(p.i));
  S.g.htmlElementsData(html).htmlLat('lat').htmlLng('lng').htmlAltitude(d=>d.t==='co'?(d.i<20?.02+.28*d.c[3]/GLD.CO[0][3]:.01):.01).htmlElement(d=>{const e=document.createElement('div');
    if(d.t==='cn'){e.className='glm cn'+(d.r>20?' r2':'')+(d.r>50?' r3':'');e.innerHTML=`${flag(d.c.i2)} ${E(d.c.ko)}`;e.onclick=()=>sel(d.k)}
    else if(d.t==='pin'){e.className='glm pin';e.innerHTML=`<i>📍</i><span>${E(d.x.nm)}</span>`;e.onclick=()=>selPin(d.x)}
    else if(d.t==='kr'){e.className='glm kr2 '+d.x[4];e.textContent=d.x[0];e.onclick=()=>selKr(d.i);window.FN&&FN.bind(e,()=>({name:d.x[0],code:d.x[1],sub:d.x[5]}))}
    else if(d.t==='co'){e.className='glm co'+(d.c[2]==='KOR'?' kr':'')+(d.i>=20?' c2':'');e.innerHTML=`${ico(d.c[6],16)}<span>${E(d.c[0])}</span>`;e.onclick=()=>{selCo(d.i);setTimeout(()=>tilt(d.c[4],d.c[5]),1500)};window.FN&&FN.bind(e,()=>({name:d.c[0],en:d.c[1],rank:d.i,cap:N(coJo(d.c),0)+'조 원',sub:d.c[8]}))}
    else{e.className='glm '+d.t;e.innerHTML=`<i>${d.t==='lm'?'🏛':'🏗'}</i><span>${E(d.x[0])}</span>`;e.title=d.x[3];e.onclick=()=>{if(d.t==='lm'&&window.G3D&&G3D.has(d.x[0]))tilt(d.x[1],d.x[2]);else S.g.pointOfView({lat:d.x[1],lng:d.x[2],altitude:.6},1200);toastG(`${d.t==='lm'?'랜드마크':'진행 중 사업'} · ${d.x[0]} — ${d.x[3]}`)}}
    e.style.pointerEvents='auto';return e})}
function toastG(t){let d=$('#gltoast');if(!d){d=document.createElement('div');d.id='gltoast';d.className='gltoast';$('.gl').appendChild(d)}d.textContent=t;d.classList.add('on');clearTimeout(toastG.t);toastG.t=setTimeout(()=>d.classList.remove('on'),6000)}
function sel(k){S.sel=k;S.tab='c';panel();paint();if(S.lay.tr)arcs();const c=GLD.C[k];if(S.g){S.g.controls().autoRotate=false;S.g.pointOfView({lat:c.cap[0],lng:c.cap[1],altitude:1.5},1200)}}
function selCo(i){S.tab='co';S.sel='co'+i;panel();const c=GLD.CO[i];if(S.g){S.g.controls().autoRotate=false;S.g.pointOfView({lat:c[4],lng:c[5],altitude:.25},1500)}}
function spark(k){const pts=[];for(let y=2000;y<=Math.min(S.yr+1,2031);y++){const v=IM('NGDP_RPCH',k,y);if(v!=null)pts.push([y,v])}if(pts.length<3)return'';const W=320,H=80,lo=Math.min(0,...pts.map(p=>p[1])),hi=Math.max(...pts.map(p=>p[1])),x=i=>i/(pts.length-1)*W,y=v=>H-6-(v-lo)/((hi-lo)||1)*(H-12);
  return`<svg viewBox="0 0 ${W} ${H}" class="glsp"><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="rgba(255,255,255,.2)" stroke-dasharray="3 3"/>${pts.map((p,i)=>`<rect x="${x(i)-3}" y="${Math.min(y(0),y(p[1]))}" width="6" height="${Math.max(1,Math.abs(y(p[1])-y(0)))}" rx="2" fill="${p[0]===S.yr?'#4da3ff':p[0]>S.yr?'rgba(77,163,255,.35)':p[1]<0?'#ff6b6b':'rgba(255,255,255,.45)'}"><title>${p[0]}년 ${N(p[1],1)}%</title></rect>`).join('')}</svg><div class="glspl"><span>${pts[0][0]}</span><span>성장률 해마다 (연한 막대는 IMF 전망)</span><span>${pts[pts.length-1][0]}</span></div>`}
function idxHtml(c){if(!c.ix)return'';const r=(window.ED&&ED.yo&&ED.yo[c.ix])||null;let last=null,prev=null;if(r){const rr=r.filter(x=>x[4]!=null);last=rr[rr.length-1];prev=rr[rr.length-2]}
  if(!last){const y=window.ED&&ED.yh&&ED.yh[c.ix];if(y){const ks=Object.keys(y).sort();last=[ks[ks.length-1],0,0,0,y[ks[ks.length-1]]];prev=ks.length>1?[ks[ks.length-2],0,0,0,y[ks[ks.length-2]]]:null}}
  if(!last)return'';const ch=prev?(last[4]/prev[4]-1)*100:null;return`<div class="glrow"><span>${E(c.ixn)}</span><b>${N(last[4],2)}</b><em class="${ch>0?'up':ch<0?'dn':''}">${ch==null?'':(ch>0?'+':'')+N(ch,2)+'%'}</em><small>${E(String(last[0]).slice(0,10))} 마감</small></div>`}
function fxHtml(c){if(c.cur==='KRW'){return S.usdt?`<div class="glrow"><span>1달러</span><b>${N(S.usdt,0)}원</b><small>코인 시장 실시간 추정(테더)</small></div>`:''}const r=S.fx;if(!r||!r[c.cur]||!r.KRW)return'';const krw=r.KRW/r[c.cur];
  return`<div class="glrow"><span>1 ${c.cur}</span><b>${N(krw,krw<10?2:0)}원</b><small>${c.cur==='USD'?'':'1달러 = '+N(r[c.cur],2)+' '+c.cur+' · '}${E(S.fxAt||'')}</small></div>`}
function panel(){const p=$('#glp');if(!p)return;const T=S.top;
  if(S.tab==='tr'&&S.sel&&S.sel.startsWith('tr')){p.innerHTML=trPanel(+S.sel.slice(2));return}
  if(S.tab==='co'&&S.sel&&S.sel.startsWith('co')){const i=+S.sel.slice(2),c=GLD.CO[i],cn=GLD.C[c[2]];p.innerHTML=`<button class="glbk" data-back="1">← 목록</button>
    <div class="glcoh"><span class="glcoi">${ico(c[6],40)}</span><div><div class="glnm">${E(c[0])}</div><div class="glsm">${E(c[1])} · ${flag(cn.i2)} ${E(cn.ko)}</div></div></div>
    <div class="glbig">${N(coJo(c),0)}조 원</div><div class="glsm">시가총액 ${i+1}위 (세계 100대 중) · ${N(c[3]*1000,0)}억 달러</div>
    <div class="glcard"><b>${E(c[7])}</b><p>${E(c[8])}</p><div class="gllinks"><button class="glbtn" data-fly="${c[4]},${c[5]},.05">본사 3D 모형</button><button class="glbtn" data-city="1" data-z="16" data-nm="${E(c[0])}" onclick="S_city(${c[4]},${c[5]})">🏙 실제 거리 3D</button><a class="glbtn" href="https://www.google.com/maps/search/?api=1&query=${c[4]},${c[5]}" target="_blank" rel="noopener">구글 지도 ↗</a></div></div>${window.CB?CB.box({name:c[0],rank:i,cu:CB.cuOf(i)||'',q:c[0],en:c[1]}):''}${bizHtml(c)}
    <p class="glfine">시가총액: <a href="https://companiesmarketcap.com/" target="_blank" rel="noopener">companiesmarketcap.com ↗</a> (${GLD.at}, 1달러=${N(GLD.FX)}원). 비상장 회사는 투자받을 때 매긴 몸값.</p>`;return}
  if(S.sel&&GLD.C[S.sel]){const k=S.sel,c=GLD.C[k],t=T.find(o=>o.k===k),y=S.yr,g=k2=>IM(k2,k,y),gp=k2=>IM(k2,k,y-1);const mine=GLD.CO.map((x,i)=>[x,i]).filter(([x])=>x[2]===k);
    const st=(lab,code,u,good)=>{const v=g(code),pv=gp(code);return`<div class="glst"><span>${lab}</span><b>${v==null?'—':(code==='NGDP_RPCH'&&v>0?'+':'')+N(v,1)+u}</b><em>${pv==null?'':'작년 '+N(pv,1)+u}</em></div>`};
    p.innerHTML=`<button class="glbk" data-back="1">← ${S.top.length}개 나라</button><div class="glcoh"><span class="glflag">${flag(c.i2)}</span><div><div class="glnm">${E(c.ko)}</div><div class="glsm">경제 규모 세계 ${t?t.r:'—'}위 · 인구 ${N(g('LP'),1)}백만 명</div></div></div>
     <div class="glbig">${N(g('NGDPD')*1e9*GLD.FX/1e12,0)}조 원</div><div class="glsm">${y}년 GDP (IMF 추정) · ${N(g('NGDPD')/1000,2)}조 달러 · 1인당 ${N(g('NGDPDPC'),0)}달러</div>
     <div class="glsts">${st('성장률','NGDP_RPCH','%')}${st('물가','PCPIPCH','%')}${st('실업률','LUR','%')}${st('나라 빚 (GDP 대비)','GGXWDG_NGDP','%')}${st('경상수지 (GDP 대비)','BCA_NGDPD','%')}${st('세계 경제 비중','PPPSH','%')}</div>
     ${spark(k)}<div class="glsec">지금 시장</div>${fxHtml(c)||''}${idxHtml(c)||(c.ix?'':'<div class="glfine">이 나라 주가지수는 아직 자료에 없어요.</div>')}
     ${mine.length?`<div class="glsec">세계 100대 회사 ${mine.length}곳</div>${mine.map(([x,i])=>`<button class="glli" data-co="${i}">${ico(x[6],20)}<span>${E(x[0])}</span><b>${N(coJo(x),0)}조</b></button>`).join('')}`:''}
     ${k==='KOR'?`<div class="gllinks"><button class="glbtn" data-kr="0">🏭 우리나라 기업 지도 (${GKR.length}곳)</button><button class="glbtn" data-go="005930.KS">📈 한국 주식 화면</button><button class="glbtn" data-go="KRW-BTC">🪙 코인 화면</button></div>`:''}
     <div class="glsec">오늘 이 나라 뉴스 <small>지난 24시간</small></div><div id="glpn" class="glpn"><div class="glfine">불러오는 중…</div></div>
     ${trCountry(k)}
     <div class="glsec">랜드마크 · 큰 사업</div>${[...c.lm.map(x=>['🏛',x]),...c.pj.map(x=>['🏗',x])].map(([ic,x])=>`<button class="glli" data-fly="${x[1]},${x[2]},.6"><i>${ic}</i><span><b>${E(x[0])}</b><small>${E(x[3])}</small></span></button>`).join('')}
     ${c.lm.length+c.pj.length?'':'<div class="glfine">이 나라 랜드마크는 아직 넣지 않았어요.</div>'}
     <p class="glfine">경제 숫자: <a href="https://www.imf.org/external/datamapper/profile/${k}" target="_blank" rel="noopener">IMF 세계경제전망 ↗</a> (${y}년은 전망치) · 환율: <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">ExchangeRate-API ↗</a> · 사업 진행 상황은 바뀔 수 있어요.</p>`;panelNews(k);return}
  p.innerHTML=`<div class="gltabs"><button data-tab="c" class="${S.tab==='c'?'on':''}">나라 ${S.top.length}</button><button data-tab="tr" class="${S.tab==='tr'?'on':''}">무역</button><button data-tab="co" class="${S.tab==='co'?'on':''}">회사 100</button><button data-tab="rk" class="${S.tab==='rk'?'on':''}">순위</button></div>`+
   (S.tab==='tr'?trList():S.tab==='rk'?rkList():S.tab==='co'?GLD.CO.map((x,i)=>`<button class="glli" data-co="${i}"><em>${i+1}</em>${ico(x[6],20)}<span>${E(x[0])}<small>${flag(GLD.C[x[2]].i2)} ${E(x[7])}</small></span><b>${N(coJo(x),0)}조</b></button>`).join('')
   :T.map(o=>{const c=GLD.C[o.k],v=mval(o.k,S.metric);return`<button class="glli" data-ck="${o.k}"><em>${o.r}</em><span class="glflag sm">${flag(c.i2)}</span><span>${E(c.ko)}</span><b class="${S.metric==='grow'?(v>0?'up':'dn'):''}">${fmt(S.metric,v)}</b></button>`}).join(''))}
function rkList(){if(!window.CB)return'';return CB.rankHtml(S.rks).html}
async function fxLoad(){try{const r=await fetch('https://open.er-api.com/v6/latest/USD').then(r=>r.json());if(r&&r.rates){S.fx=r.rates;S.fxAt=new Date(r.time_last_update_unix*1000).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' 기준';fxBar();if(S.sel)panel()}}catch(e){}}
async function usdt(){if(!$('#glfx')){S.tm.forEach(clearInterval);S.tm=[];return}try{const r=await fetch('https://api.bithumb.com/v1/ticker?markets=KRW-USDT').then(r=>r.json());S.usdt=r[0].trade_price;fxBar()}catch(e){}}
function fxBar(){const b=$('#glfx');if(!b)return;const r=S.fx,it=[];if(S.usdt)it.push(`<span><i class="lv"></i>원/달러 <b>${N(S.usdt,0)}</b><small>실시간(테더)</small></span>`);
  if(r&&r.KRW)[['EUR','유로'],['JPY','엔(100)'],['CNY','위안'],['GBP','파운드']].forEach(([c,n])=>{const v=r.KRW/r[c]*(c==='JPY'?100:1);it.push(`<span>${n} <b>${N(v,c==='CNY'?1:0)}원</b></span>`)});
  ['^GSPC','^KS11','^N225','000001.SS'].forEach(s=>{const R=window.ED&&ED.yo&&ED.yo[s];if(!R)return;const rr=R.filter(x=>x[4]!=null),L=rr[rr.length-1],P=rr[rr.length-2];if(!L||!P)return;const ch=(L[4]/P[4]-1)*100;it.push(`<span>${({'^GSPC':'S&P 500','^KS11':'코스피','^N225':'닛케이','000001.SS':'상하이'})[s]} <b>${N(L[4],0)}</b><em class="${ch>0?'up':'dn'}">${ch>0?'+':''}${N(ch,2)}%</em></span>`)});
  b.innerHTML=it.join('');if(window.FG)FG.chip().then(h=>{const b=$('#glfx');if(b&&h&&!b.querySelector('.fgchip'))b.insertAdjacentHTML('afterbegin','<span>'+h+'</span>')})}

/* ===== 12/18 추가: 나라 100 · 위성 타일 · 3D 모형 · 무역 화살표 · 뉴스 · 회사 매출 ===== */
const CUR={USA:'USD',CHN:'CNY',DEU:'EUR',JPN:'JPY',GBR:'GBP',IND:'INR',FRA:'EUR',RUS:'RUB',ITA:'EUR',BRA:'BRL',CAN:'CAD',KOR:'KRW',MEX:'MXN',AUS:'AUD',ESP:'EUR',TUR:'TRY',IDN:'IDR',NLD:'EUR',SAU:'SAR',CHE:'CHF',POL:'PLN',TWN:'TWD',BEL:'EUR',ARG:'ARS',ISR:'ILS',SWE:'SEK',IRL:'EUR',SGP:'SGD',ARE:'AED',NOR:'NOK',AUT:'EUR',THA:'THB',COL:'COP',MYS:'MYR',VNM:'VND',BGD:'BDT',PHL:'PHP',DNK:'DKK',ZAF:'ZAR',ROU:'RON',HKG:'HKD',PAK:'PKR',EGY:'EGP',CZE:'CZK',CHL:'CLP',PER:'PEN',KAZ:'KZT',NGA:'NGN',PRT:'EUR',FIN:'EUR',DZA:'DZD',IRN:'IRR',GRC:'EUR',NZL:'NZD',HUN:'HUF',IRQ:'IQD',UKR:'UAH',QAT:'QAR',MAR:'MAD',UZB:'UZS',SVK:'EUR',AGO:'AOA',KEN:'KES',KWT:'KWD',BGR:'BGN',DOM:'DOP',ECU:'USD',PRI:'USD',GTM:'GTQ',GHA:'GHS',ETH:'ETB',VEN:'VES',COD:'CDF',OMN:'OMR',HRV:'EUR',CRI:'CRC',SRB:'RSD',LKA:'LKR',CIV:'XOF',LUX:'EUR',BLR:'BYN',LTU:'EUR',PAN:'PAB',TZA:'TZS',URY:'UYU',AZE:'AZN',SVN:'EUR',MMR:'MMK',TKM:'TMT',UGA:'UGX',ZWE:'ZWG',JOR:'JOD',CMR:'XAF',PRY:'PYG',TUN:'TND',LBY:'LYD',MAC:'MOP',KHM:'KHR',BOL:'BOB',LVA:'EUR',EST:'EUR',BHR:'BHD',NPL:'NPR',GEO:'GEL',CYP:'EUR'};
const XLM={CHN:[['자금성',39.916,116.397,'명·청 황제가 살던 궁궐. 방이 9천 개 넘어요.'],['천단',39.882,116.406,'황제가 하늘에 풍년을 빌던 제단.']],EGY:[['기자 피라미드',29.979,31.134,'4,500년 전 파라오의 무덤. 고대 7대 불가사의 중 유일하게 남은 것.']],ARE:[['부르즈 할리파',25.197,55.274,'높이 828m, 세계에서 가장 높은 건물.']],SGP:[['마리나 베이 샌즈',1.283,103.86,'세 건물 위에 배 모양 수영장을 얹은 호텔.']],MYS:[['페트로나스 트윈 타워',3.158,101.712,'452m 쌍둥이 빌딩. 국영 석유회사 본사.']],GRC:[['파르테논 신전',37.971,23.726,'2,400년 전 아테네 신전.']],PER:[['마추픽추',-13.163,-72.545,'잉카 제국의 산꼭대기 도시.']],KHM:[['앙코르와트',13.412,103.867,'세계에서 가장 큰 종교 건축물.']]};
function merge(){if(merge.ok)return;merge.ok=1;if(window.GCO2&&GLD.CO.length<=20)GLD.CO.push(...GCO2);if(!window.GC100)return;for(const[k,g]of Object.entries(GC100)){const c=GLD.C[k];if(c){c.cur=c.cur||CUR[k];if(XLM[k])c.lm=[...c.lm,...XLM[k].filter(x=>!c.lm.some(y=>y[0]===x[0]))];continue}
  GLD.C[k]={ko:(window.CN_KO&&CN_KO[k])||g[6],i2:g[0],n:String(g[1]).padStart(3,'0'),cap:[g[4],g[5]],capn:g[3],cur:CUR[k],ix:null,ixn:'',lm:XLM[k]||[],pj:[]}}}
function tiles(){if(!S.g)return;if(tiles.ok===undefined){tiles.ok=null;const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{tiles.ok=true;tiles()};im.onerror=()=>{tiles.ok=false;toastG('위성 사진 서버에 연결이 안 돼서 기본 지구 사진으로 보여요.')};im.src='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/1/0/1';return}if(!tiles.ok)return;const sat=(x,y,l)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${l}/${y}/${x}`,map=(x,y,l)=>`https://${'abcd'[(x+y)%4]}.basemaps.cartocdn.com/rastertiles/voyager/${l}/${x}/${y}.png`;
  S.g.globeTileEngineUrl(S.tile==='map'?map:sat);try{S.g.globeTileEngineClearCache&&S.g.globeTileEngineClearCache()}catch(e){}}
/* 3D 모형 */
function objs(){if(!S.g||!S.T||!window.G3D)return;const D=[];
  if(S.lay.m3){if(S.lay.co)GLD.CO.slice(0,20).forEach((c,i)=>D.push({lat:c[4],lng:c[5],nm:c[0],sh:c[6],co:i,sz:.7+.5*Math.sqrt(c[3]/GLD.CO[0][3])}));
   if(S.lay.lm)Object.entries(GLD.C).filter(([k])=>isTop(k)).forEach(([k,c])=>c.lm.forEach(x=>{if(G3D.has(x[0]))D.push({lat:x[1],lng:x[2],nm:x[0],lm:x,sz:1})}))}
  S.g.objectsData(D).objectLat('lat').objectLng('lng').objectAltitude(0).objectFacesSurface(true).objectThreeObject(d=>{const o=G3D.make(d.nm,d.sh);o.userData.sz=d.sz;o.userData.d=d;return o});
  S.g.onObjectClick&&S.g.onObjectClick(d=>{if(d.co!=null){selCo(d.co);setTimeout(()=>view3d({nm:d.nm,sh:d.sh,lat:d.lat,lng:d.lng,sub:GLD.CO[d.co][7]}),1500)}else if(d.lm){tilt(d.lat,d.lng);toastG('랜드마크 · '+d.lm[0]+' — '+d.lm[3])}});
  S.g.objectLabel&&S.g.objectLabel(d=>`<div class="gltip"><b>${E(d.nm)}</b><span>${d.co!=null?'본사 · 누르면 자세히':'랜드마크'}</span></div>`);setTimeout(zoomObjs,50)}
function zoomObjs(){if(!S.g)return;const a=S.alt||2.4,base=Math.max(.15,Math.min(6,a*6));S.g.scene().traverse(o=>{if(o.userData&&o.userData.sz&&o.userData.d){const s=base*o.userData.sz;o.scale.set(s,s,s)}});
  if(S.g.pointsData)S.g.pointsData().length&&S.g.pointAltitude(p=>S.lay.m3&&S.T?0:p.alt)}

/* 3D로 보기: 지구본은 위에서 내려다보는 시점이라, 누른 건물은 작은 3D 창에서 돌려 보게 함 */
function nearObj(lat,lng){let best=null,bd=1e9;GLD.CO.forEach((c,i)=>{const d=Math.hypot(c[4]-lat,c[5]-lng);if(d<bd){bd=d;best={nm:c[0],sh:c[6],lat:c[4],lng:c[5],sub:c[7]}}});Object.values(GLD.C).forEach(c=>c.lm.forEach(x=>{const d=Math.hypot(x[1]-lat,x[2]-lng);if(d<bd){bd=d;best={nm:x[0],lat:x[1],lng:x[2],sub:x[3]}}}));return bd<.3?best:null}
function tilt(lat,lng){const g=S.g;if(!g)return;g.controls().autoRotate=false;g.pointOfView({lat,lng,altitude:.06},1400);const o=nearObj(lat,lng);if(o&&window.G3D&&S.T)setTimeout(()=>view3d(o),900)}
function untilt(){const v=$('#gl3v');if(v)v.remove()}
function view3d(o){untilt();const w=document.createElement('div');w.id='gl3v';w.className='gl3v';w.innerHTML=`<div class="gl3h"><b>${E(o.nm)}</b><small>${E(o.sub||'')}</small><button>✕</button></div><div class="gl3c"></div><div class="gl3f">끌어서 돌려 보기 · 휠로 확대 · 실제 모양을 본뜬 모형이에요(크기 비율은 실제와 달라요)</div>`;$('.gl').appendChild(w);w.querySelector('button').onclick=untilt;
  const T=S.T,el=w.querySelector('.gl3c'),W=el.clientWidth||340,H=el.clientHeight||260,r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,devicePixelRatio));r.setSize(W,H);el.appendChild(r.domElement);
  const sc=new T.Scene();sc.add(new T.HemisphereLight(0xffffff,0x445566,1.6));const dl=new T.DirectionalLight(0xffffff,2.2);dl.position.set(2,4,3);sc.add(dl);
  const cam=new T.PerspectiveCamera(35,W/H,.01,50);const m=G3D.make(o.nm,o.sh);m.children[0].rotation.x-=Math.PI/2;sc.add(m);
  const bb=new T.Box3().setFromObject(m),sz=bb.getSize(new T.Vector3()),ctr=bb.getCenter(new T.Vector3());m.position.sub(new T.Vector3(ctr.x,bb.min.y,ctr.z));const R=Math.max(sz.x,sz.y,sz.z);
  const z=16,n=2**z,tx=Math.floor((o.lng+180)/360*n),ty=Math.floor((1-Math.log(Math.tan(o.lat*Math.PI/180)+1/Math.cos(o.lat*Math.PI/180))/Math.PI)/2*n);
  const gm=new T.MeshStandardMaterial({color:0x8a9a7a,roughness:1});const ground=new T.Mesh(new T.CircleGeometry(R*1.6,48),gm);ground.rotation.x=-Math.PI/2;sc.add(ground);
  if(tiles.ok!==false)new T.TextureLoader().load(`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${ty}/${tx}`,t=>{t.colorSpace=T.SRGBColorSpace;gm.map=t;gm.color.set(0xffffff);gm.needsUpdate=true});
  let th=.7,ph=.5,dist=R*2.4,drag=null,auto=true;const place=()=>{cam.position.set(Math.sin(th)*Math.cos(ph)*dist,Math.sin(ph)*dist+sz.y*.35,Math.cos(th)*Math.cos(ph)*dist);cam.lookAt(0,sz.y*.4,0)};
  r.domElement.onpointerdown=e=>{drag=[e.clientX,e.clientY];auto=false;r.domElement.setPointerCapture(e.pointerId)};r.domElement.onpointermove=e=>{if(!drag)return;th-=(e.clientX-drag[0])*.01;ph=Math.max(.05,Math.min(1.4,ph+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY]};r.domElement.onpointerup=()=>drag=null;
  r.domElement.onwheel=e=>{e.preventDefault();dist=Math.max(R*.8,Math.min(R*6,dist*(e.deltaY>0?1.1:.9)))};
  (function loop(){if(!document.body.contains(w)){r.dispose();return}if(auto)th+=.006;place();r.render(sc,cam);requestAnimationFrame(loop)})()}

window.S_city=(a,b)=>{if(S.g)S.g.pointOfView({lat:a,lng:b,altitude:.01},0)};
function selPin(o){S.pin=o;S.tab='pin';S.sel='pin';layers();const p=$('#glp');if(S.g){S.g.controls().autoRotate=false;S.g.pointOfView({lat:o.lat,lng:o.lng,altitude:.1},1800)}
  p.innerHTML=`<button class="glbk" data-back="1">← 목록</button><div class="glnm" style="margin:6px 0">📍 ${E(o.nm)}</div><div class="glsm">본사 · ${E(o.place)} (도시 위치)</div>${o.d?`<div class="glcard"><p>${E(o.d)}</p></div>`:''}
   <div class="gllinks"><button class="glbtn" data-city="1" data-z="14" data-nm="${E(o.nm)}" onclick="S_city(${o.lat},${o.lng})">🏙 실제 거리 3D</button>${o.cu?`<button class="glbtn" data-whs="${E(o.cu)}">🐋 큰손 화면</button>`:o.fk?`<button class="glbtn" onclick="sessionStorage.setItem('wh-fund','${E(o.fk)}');location.hash='#whale'">🐋 큰손 화면</button>`:''}<a class="glbtn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.nm)}" target="_blank" rel="noopener">구글 지도 ↗</a></div>${window.CB?CB.box({name:o.nm,cu:o.cu||'',q:o.q||o.nm,en:o.en||''}):''}`}
function selKr(i){const x=GKR[i];if(!(window.ED&&ED.yo)&&window.TRX&&!selKr.ld){selKr.ld=1;TRX.loadYo().then(()=>{if(S.sel==='kr'+i)selKr(i)}).catch(()=>{})}S.tab='kr';S.sel='kr'+i;const p=$('#glp');if(S.g){S.g.controls().autoRotate=false;S.g.pointOfView({lat:x[2],lng:x[3],altitude:.08},1200)}
  const R=x[1]&&window.ED&&ED.yo&&ED.yo[x[1]];let px='';if(R){const r=R.filter(z=>z[4]!=null),a=r[r.length-1],b=r[r.length-2];if(a){const ch=b?(a[4]/b[4]-1)*100:0;px=`<div class="glbig">${N(a[4],0)}원</div><div class="glsm"><span class="${ch>0?'up':'dn'}">${ch>0?'+':''}${N(ch,2)}%</span> · ${E(String(a[0]).slice(0,10))} 마감</div>`}}
  const same=GKR.map((y,j)=>[y,j]).filter(([y,j])=>j!==i&&y[1]&&y[1]===x[1]);
  p.innerHTML=`<button class="glbk" data-back="1">← 목록</button><div class="glnm" style="margin:6px 0">${E(x[0])}</div><div class="glsm">${({hq:'본사',fab:'공장',park:'산업단지',lab:'연구소'})[x[4]]} · ${E(x[5])}</div>${px}
   <div class="gllinks">${x[1]?`<button class="glbtn" data-go="${x[1]}">📈 주식 화면</button>`:''}<button class="glbtn" data-city="1" data-z="15.5" data-nm="${E(x[0])}" onclick="S_city(${x[2]},${x[3]})">🏙 실제 거리 3D</button><a class="glbtn" href="https://map.naver.com/p/search/${encodeURIComponent(x[0].replace(/\(.*\)/,''))}" target="_blank" rel="noopener">네이버 지도 ↗</a></div>${window.CB&&x[1]?CB.box({name:x[0].replace(/\s.*$/,''),code:x[1],en:((window.GFIN&&GFIN.krc[x[1].replace(/\..*$/,'')])||'').replace(/-/g,' '),q:x[0].replace(/\s.*$/,'').replace(/\(.*\)/,'')}):''}
   ${same.length?`<div class="glsec">같은 회사 다른 곳</div>${same.map(([y,j])=>`<button class="glli" data-kr="${j}"><span>${E(y[0])}<small>${E(y[5])}</small></span></button>`).join('')}`:''}
   <div class="glsec">우리나라 기업 지도 전체</div>${GKR.map((y,j)=>`<button class="glli" data-kr="${j}"><span>${E(y[0])}<small>${E(y[5])}</small></span></button>`).join('')}`}

/* 구름층: 무료 이미지 없이 그려 만든 구름이 천천히 돌아요(가까이 가면 사라짐) */
function clouds(){if(!S.g||!S.T||S.cl===S.g)return;S.cl=S.g;const T=S.T,c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d');
  let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  for(let i=0;i<1400;i++){const lat=(rnd()-.5)*2,band=Math.abs(lat)<.12||Math.abs(Math.abs(lat)-.55)<.15?1.6:1;if(rnd()>.55*band)continue;const px=rnd()*2048,py=(lat*.5+.5)*1024,r=8+rnd()*46*band;
    for(let j=0;j<5;j++){const gx=px+(rnd()-.5)*r*2.6,gy=py+(rnd()-.5)*r*.9,g=x.createRadialGradient(gx,gy,0,gx,gy,r);g.addColorStop(0,'rgba(255,255,255,'+(.1+rnd()*.18)+')');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.beginPath();x.ellipse(gx,gy,r*1.6,r*.7,0,0,7);x.fill()}}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.SphereGeometry(S.g.getGlobeRadius()*1.012,96,64),new T.MeshLambertMaterial({map:tex,transparent:true,opacity:.5,depthWrite:false}));m.renderOrder=2;S.g.scene().add(m);S.clm=m;
  (function spin(){if(S.cl!==S.g||!S.g)return;m.rotation.y+=.00012;const a=S.alt||2.4;m.material.opacity=a<.6?0:Math.min(.5,(a-.6)*.6);m.visible=a>=.6;requestAnimationFrame(spin)})()}
/* 무역 화살표 */
const TRC=k=>({USA:'#4da3ff',CHN:'#ff5a5a',KOR:'#ff8fa0',JPN:'#ffffff',DEU:'#ffd24a',MEX:'#4ade80',CAN:'#f97316'})[k]||'#c4b5fd';
function arcs(){if(!S.g||!window.GTR)return;const on=!!S.lay.tr;const F=on?GTR.F.map((f,i)=>({f,i})).filter(o=>GLD.C[o.f[0]]&&GLD.C[o.f[1]]):[];const mx=Math.max(...GTR.F.map(f=>f[2]));
  /* 3D 무역망: 흐름마다 ①은은한 빛줄기(바탕 아치) ②빛 알갱이 2개가 파는 나라 → 사는 나라로 날아감. 큰 흐름일수록 굵고 높고 빠름. 고른 흐름만 밝게 */
  const selI=S.sel&&S.sel.startsWith('tr')?+S.sel.slice(2):null,selC=S.sel&&GLD.C[S.sel]?S.sel:null;
  const hi=o=>selI==null&&!selC?1:(o.i===selI||o.f[0]===selC||o.f[1]===selC)?1:.12;
  const dist=o=>{const a=GLD.C[o.f[0]].cap,b=GLD.C[o.f[1]].cap,r=Math.PI/180;return Math.acos(Math.min(1,Math.sin(a[0]*r)*Math.sin(b[0]*r)+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.cos((a[1]-b[1])*r)))};
  const rgba=(h,a)=>{const n=parseInt(h.slice(1),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
  const D=[];F.forEach(o=>{const w=o.f[2]/mx,al=.08+.42*dist(o)/Math.PI+.06*w,h=hi(o);
    const big=(selI!=null||selC)&&h===1?1.8:1;D.push({...o,k:'base',al,st:(.35+1.5*w)*big,col:[rgba(TRC(o.f[0]),.85*h),rgba('#ffffff',.45*h),rgba(TRC(o.f[1]),.85*h)],dl:1,dg:0,at:0});
    for(let n=0;n<2;n++)D.push({...o,k:'comet',al:al+.002,st:(.7+2*w)*big,col:[rgba(TRC(o.f[0]),0),rgba(TRC(o.f[0]),.95*h),rgba('#ffffff',h)],dl:.07+.05*w,dg:1.2,at:Math.round(3800-1800*w),ph:n*.5})});
  S.g.arcsData(D).arcStartLat(o=>GLD.C[o.f[0]].cap[0]).arcStartLng(o=>GLD.C[o.f[0]].cap[1]).arcEndLat(o=>GLD.C[o.f[1]].cap[0]).arcEndLng(o=>GLD.C[o.f[1]].cap[1])
   .arcAltitude('al').arcColor('col').arcStroke('st').arcCurveResolution(96).arcCircularResolution(10).arcDashLength('dl').arcDashGap('dg').arcDashInitialGap(o=>o.ph||0).arcDashAnimateTime('at').arcsTransitionDuration(600)
   .arcLabel(o=>`<div class="gltip"><b>${E(GLD.C[o.f[0]].ko)} → ${E(GLD.C[o.f[1]].ko)}</b><span>${trW(o.f[2])} (${GTR.at})</span><span>${E(o.f[3])}</span></div>`).onArcClick(o=>selTr(o.i));
  /* 나라 마디: 무역이 많은 나라일수록 크게 퍼지는 빛 고리 */
  const tot={};F.forEach(o=>{tot[o.f[0]]=(tot[o.f[0]]||0)+o.f[2];tot[o.f[1]]=(tot[o.f[1]]||0)+o.f[2]});const tm=Math.max(1,...Object.values(tot));
  const R=Object.entries(tot).map(([k,v])=>({k,lat:GLD.C[k].cap[0],lng:GLD.C[k].cap[1],r:1.2+4.2*Math.sqrt(v/tm),c:TRC(k),h:!selC&&selI==null?1:(k===selC||(selI!=null&&(GTR.F[selI][0]===k||GTR.F[selI][1]===k)))?1:.2}));
  if(S.g.ringsData)S.g.ringsData(R).ringLat('lat').ringLng('lng').ringAltitude(.004).ringMaxRadius('r').ringPropagationSpeed(1.6).ringRepeatPeriod(o=>1400-500*o.r/5.4).ringColor(o=>t=>rgba(o.c,(1-t)*.8*o.h));
  const lg=$('.gltr');if(lg)lg.classList.toggle('on',on)}
const trW=v=>{const w=v*1e8*GLD.FX;return w>=1e12?N(w/1e12,0)+'조 원':N(w/1e8,0)+'억 원'};
function selTr(i){S.tab='tr';S.sel='tr'+i;if(!S.lay.tr){S.lay.tr=1;const c=document.querySelector('[data-l=tr]');if(c)c.checked=true}arcs();panel();const f=GTR.F[i],a=GLD.C[f[0]],b=GLD.C[f[1]];if(S.g){S.g.controls().autoRotate=false;S.g.pointOfView({lat:(a.cap[0]+b.cap[0])/2,lng:(a.cap[1]+b.cap[1])/2+((Math.abs(a.cap[1]-b.cap[1])>180)?180:0),altitude:2},1200)}}
function trList(){const F=GTR.F.map((f,i)=>[f,i]).sort((a,b)=>b[0][2]-a[0][2]);return`<div class="glfine" style="margin:4px 0 8px">${GTR.at} 상품 무역, 큰 순서 · 누르면 지구본에 화살표로 보여요</div>`+F.map(([f,i])=>`<button class="glli" data-trf="${i}"><span class="glflag sm">${flag(GLD.C[f[0]].i2)}</span><span>${E(GLD.C[f[0]].ko)} → ${E(GLD.C[f[1]].ko)}<small>${E(f[3])}</small></span><b>${trW(f[2])}</b></button>`).join('')}
function trPanel(i){const f=GTR.F[i],a=GLD.C[f[0]],b=GLD.C[f[1]],rv=GTR.F.findIndex(x=>x[0]===f[1]&&x[1]===f[0]),r=rv>=0?GTR.F[rv]:null,bal=r?f[2]-r[2]:null;
  return`<button class="glbk" data-tab="tr">← 무역 목록</button><div class="glnm" style="margin:6px 0">${flag(a.i2)} ${E(a.ko)} → ${flag(b.i2)} ${E(b.ko)}</div><div class="glbig">${trW(f[2])}</div><div class="glsm">${GTR.at} ${E(a.ko)}이(가) ${E(b.ko)}에 판 물건 값 · ${N(f[2]/10,0)}억 달러</div>
   <div class="glcard"><b>주로 파는 것</b><p>${E(f[3])}</p></div>
   ${r?`<div class="glcard"><b>반대로 ${E(b.ko)} → ${E(a.ko)}</b><p>${trW(r[2])} · ${E(r[3])}</p><button class="glbtn" data-trf="${rv}">반대 방향 보기</button></div><div class="glsec">두 나라 사이 남는 장사</div><div class="glcard"><p>${bal>0?`${E(a.ko)}이(가) <b class="up">${trW(bal)}</b> 더 팔았어요 (무역 흑자).`:`${E(b.ko)}이(가) <b class="up">${trW(-bal)}</b> 더 팔았어요.`}</p></div>`:''}
   <p class="glfine">출처: ${E(GTR.src)}. 상품만 센 값이고 반올림했어요. 두 나라 통계가 서로 조금 달라요.</p>`}
function trCountry(k){const out=GTR.F.map((f,i)=>[f,i]).filter(([f])=>f[0]===k||f[1]===k);if(!out.length)return'';return`<div class="glsec">주요 무역 <small>➶ 누르면 화살표</small></div>`+out.map(([f,i])=>`<button class="glli" data-trf="${i}"><span>${f[0]===k?'수출 → '+E(GLD.C[f[1]].ko):'수입 ← '+E(GLD.C[f[0]].ko)}<small>${E(f[3])}</small></span><b class="${f[0]===k?'up':'dn'}">${trW(f[2])}</b></button>`).join('')}
/* 회사: 어디서 돈을 버나 */
function bars(arr,cols){return`<div class="glbars">${arr.map((x,j)=>`<div class="glbr"><span>${E(x[0])}${x[2]?`<small>${E(x[2])}</small>`:''}</span><i><i style="width:${x[1]}%;background:${cols[j%cols.length]}"></i></i><b>${x[1]}%</b></div>`).join('')}</div>`}
function bizHtml(c){const b=window.GBIZ&&GBIZ[c[0]];if(!b)return'';const C1=['#4da3ff','#7c5cff','#22c55e','#f59e0b','#ef4444','#06b6d4','#a3a3a3'];const rev=b.rev*1e8*GLD.FX;
  return`<div class="glsec">어디서 돈을 버나 <small>${E(b.y)} 매출 ${N(rev/1e12,0)}조 원</small></div>${bars(b.seg,C1)}<div class="glsec">어느 지역에서</div>${bars(b.geo.map(x=>[x[0],x[1]]),['#93c5fd','#60a5fa','#3b82f6','#2563eb','#1d4ed8','#1e40af'])}
   <div class="gllinks">${b.tk&&b.tk.endsWith('.KS')?`<button class="glbtn" data-go="${b.tk}">📈 주식 화면에서 보기</button>`:''}${b.cu?`<button class="glbtn" data-whs="${b.cu}">🐋 큰손 누가 샀나</button>`:''}${b.tk&&!b.tk.endsWith('.KS')?`<a class="glbtn" href="https://finance.yahoo.com/quote/${b.tk}" target="_blank" rel="noopener">주가 ↗</a>`:''}</div>
   <p class="glfine">${b.note?E(b.note)+' · ':''}회사 연간 보고서 기준, 반올림한 비중이에요.</p>`}
/* 뉴스: 마우스 올린 나라 + 패널 */
function hoverNews(k){clearTimeout(S.ht);if(!k||!window.NW){return}if(k===S.hk&&$('#glnews').classList.contains('on'))return;S.ht=setTimeout(async()=>{S.hk=k;const b=$('#glnews');if(!b)return;const c=GLD.C[k];b.classList.add('on');b.innerHTML=`<div class="glnh">${flag(c.i2)} <b>${E(c.ko)}</b> 오늘 뉴스 <button onclick="this.parentNode.parentNode.classList.remove('on')">✕</button></div><div class="glfine">불러오는 중…</div>`;
  const city=S.alt<.4&&window.GC100&&GC100[k]?GC100[k][3]:null;try{const v=await NW.live(k,city?{city}:{});if(S.hk!==k||!$('#glnews'))return;b.innerHTML=`<div class="glnh">${flag(c.i2)} <b>${E(city||c.ko)}</b> 오늘 뉴스 <small>지난 24시간</small><button onclick="this.parentNode.parentNode.classList.remove('on')">✕</button></div>${v.slice(0,5).map(n=>`<a class="glni" href="${E(n.u)}" target="_blank" rel="noopener"><i>${n.e}</i><span>${E(n.t)}<small>${E(n.d)} · ${E(n.w)}</small></span></a>`).join('')||'<div class="glfine">지난 하루 잡힌 뉴스가 없어요.</div>'}`}catch(e){b.innerHTML=`<div class="glnh"><b>${E(c.ko)}</b><button onclick="this.parentNode.parentNode.classList.remove('on')">✕</button></div><div class="glfine">뉴스 서버가 잠깐 바빠요. 다시 올려 보세요.</div>`;S.hk=null}},S.alt<1.8?450:900)}
async function panelNews(k){const b=$('#glpn');if(!b||!window.NW)return;try{const v=await NW.live(k);const d=$('#glpn');if(d&&S.sel===k)d.innerHTML=v.slice(0,6).map(n=>`<a class="glni" href="${E(n.u)}" target="_blank" rel="noopener"><i>${n.e}</i><span>${E(n.t)}<small>${E(n.d)} · ${E(n.w)}</small></span></a>`).join('')||'<div class="glfine">지난 하루 잡힌 뉴스가 없어요.</div>'}catch(e){const d=$('#glpn');if(d)d.innerHTML='<div class="glfine">뉴스 서버가 잠깐 바빠요.</div>'}}
window.GL={st:()=>({alt:S.alt,flat:S.flat,tile:tiles.ok,pov:S.g&&S.g.pointOfView()}),tilt:(a,b)=>tilt(a,b),pov:(a,b,c)=>{if(S.g){S.g.controls().autoRotate=false;S.g.pointOfView({lat:a,lng:b,altitude:c},0)}},boot,stop(){S.bt=(S.bt||0)+1;S.tm.forEach(clearInterval);S.tm=[];document.body.classList.remove('globemode');if(S.g){try{S.g.pauseAnimation();S.g._destructor&&S.g._destructor()}catch(e){}S.g=null}}};
})();
