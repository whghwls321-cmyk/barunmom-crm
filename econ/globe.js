/* 첫 화면: 3D 지구본 — 경제 규모 상위 20개 나라 · 시가총액 1,000조 원 넘는 회사 · 랜드마크 · 굵직한 사업
   globe.gl(three.js, MIT) + NASA Blue Marble 사진. 모두 이 저장소 안 파일(econ/vendor)이라 무료·키 없음. */
(function(){
const $=s=>document.querySelector(s);
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=(v,d=0)=>v==null||!isFinite(v)?'—':(+v).toLocaleString('ko-KR',{minimumFractionDigits:d,maximumFractionDigits:d});
const S={g:null,geo:null,metric:'gdp',sel:null,tab:'c',fx:null,fxAt:null,usdt:null,lay:{co:1,lm:1,pj:1},tm:[],yr:null,far:true};
const V='econ/vendor/';
const ld=src=>new Promise((res,rej)=>{if([...document.scripts].some(s=>s.src.includes(src)))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
const flag=i2=>i2?String.fromCodePoint(...[...i2].map(c=>127397+c.charCodeAt(0))):'';
const IM=(code,iso,y)=>{const s=window.ED&&ED.imf&&ED.imf[code];return s&&s.d[iso]?s.d[iso][y]:null};
const YR=()=>{const y=new Date().getFullYear();return IM('NGDPD','USA',y)!=null?y:y-1};
const M={gdp:['경제 규모','NGDPD','조 원',v=>v*1e9*GLD.FX/1e12,'나라 전체가 한 해 동안 번 돈(GDP)'],grow:['성장률','NGDP_RPCH','%',v=>v,'작년보다 경제가 얼마나 커졌나(물가 뺀 실질)'],infl:['물가','PCPIPCH','%',v=>v,'물가가 작년보다 몇 % 올랐나'],unemp:['실업률','LUR','%',v=>v,'일하고 싶은데 일자리가 없는 사람 비율'],debt:['나라 빚','GGXWDG_NGDP','%',v=>v,'정부 빚이 GDP의 몇 %인가']};
function top20(){const y=S.yr;return Object.keys(GLD.C).map(k=>({k,v:IM('NGDPD',k,y)})).filter(o=>o.v!=null).sort((a,b)=>b.v-a.v).slice(0,20).map((o,i)=>({...o,r:i+1}))}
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

async function boot(){const m=$('#m');document.body.classList.add('globemode');
  m.innerHTML=`<div class="gl"><div id="glb" class="glb"><div class="glload">지구를 불러오는 중…</div></div>
   <div class="glhud"><div class="gltitle"><b>세계 경제 지도</b><span id="glsub"></span></div>
    <div class="glchips">${Object.entries(M).map(([k,x])=>`<button data-m="${k}" class="${S.metric===k?'on':''}">${x[0]}</button>`).join('')}</div>
    <div class="gllay"><label><input type="checkbox" data-l="co" ${S.lay.co?'checked':''}> 1,000조 넘는 회사</label><label><input type="checkbox" data-l="lm" ${S.lay.lm?'checked':''}> 랜드마크</label><label><input type="checkbox" data-l="pj" ${S.lay.pj?'checked':''}> 큰 사업</label></div>
    <div id="gllg" class="gllg"></div></div>
   <aside id="glp" class="glp"></aside>
   <div id="glfx" class="glfx"></div>
   <div class="glhint">끌어서 돌리기 · 휠·두 손가락으로 확대 · 나라·건물을 누르면 자세히</div></div>`;
  S.yr=YR();S.top=top20();$('#glsub').textContent=`경제 규모 상위 20개 나라 · ${S.yr}년 (IMF 세계경제전망 ${S.yr>=2026?'추정':''})`;
  panel();fxLoad();S.tm.push(setInterval(fxLoad,600000));usdt();S.tm.push(setInterval(usdt,10000));
  m.onclick=e=>{const t=e.target.closest('[data-m],[data-ck],[data-co],[data-pt],[data-tab],[data-back],[data-fly]');if(!t)return;
    if(t.dataset.m){S.metric=t.dataset.m;document.querySelectorAll('.glchips button').forEach(b=>b.classList.toggle('on',b===t));paint();panel();return}
    if(t.dataset.ck){sel(t.dataset.ck);return}if(t.dataset.co){selCo(+t.dataset.co);return}if(t.dataset.tab){S.tab=t.dataset.tab;S.sel=null;panel();return}
    if(t.dataset.back){S.sel=null;panel();S.g&&S.g.pointOfView({altitude:2.4},1000);return}
    if(t.dataset.fly){const[a,b,c]=t.dataset.fly.split(',').map(Number);S.g&&S.g.pointOfView({lat:a,lng:b,altitude:c||.35},1400)}};
  m.onchange=e=>{const l=e.target.dataset&&e.target.dataset.l;if(l){S.lay[l]=e.target.checked?1:0;layers()}};
  try{await ld(V+'globe.gl.min.js');await ld(V+'topojson-client.min.js');const tj=await fetch(V+'countries-110m.json').then(r=>r.json());S.geo=topojson.feature(tj,tj.objects.countries).features.filter(f=>f.properties.name!=='Antarctica')}
  catch(e){$('#glb').innerHTML='<div class="glload">지구본 파일을 못 불러왔어요. 새로고침해 주세요.</div>';return}
  if(!$('#glb'))return;make()}
function make(){const el=$('#glb');el.innerHTML='';const byN={};Object.entries(GLD.C).forEach(([k,c])=>byN[c.n]=k);S.geo.forEach(f=>f.k=byN[f.id]||null);
  const g=Globe({animateIn:true})(el).globeImageUrl(V+'earth-blue-marble.jpg').bumpImageUrl(V+'earth-topology.png').backgroundImageUrl(V+'night-sky.png')
   .showAtmosphere(true).atmosphereColor('#6aa8ff').atmosphereAltitude(.2).width(el.clientWidth).height(el.clientHeight)
   .polygonsData(S.geo).polygonSideColor(()=> 'rgba(40,80,160,.25)').polygonStrokeColor(f=>isTop(f.k)?'rgba(255,255,255,.55)':'rgba(255,255,255,.12)')
   .polygonLabel(f=>{if(!f.k)return'';const c=GLD.C[f.k],t=S.top.find(o=>o.k===f.k);return`<div class="gltip"><b>${flag(c.i2)} ${E(c.ko)}</b>${t?`<span>경제 규모 ${t.r}위</span>`:''}<span>${M[S.metric][0]}: ${fmt(S.metric,mval(f.k,S.metric))}</span></div>`})
   .onPolygonClick(f=>{if(f.k&&isTop(f.k))sel(f.k)}).onPolygonHover(f=>{el.style.cursor=f&&isTop(f.k)?'pointer':'grab'})
   .polygonsTransitionDuration(600);
  g.controls().autoRotate=true;g.controls().autoRotateSpeed=.35;g.controls().enableDamping=true;g.pointOfView({lat:30,lng:127,altitude:2.4});
  el.addEventListener('pointerdown',()=>{g.controls().autoRotate=false});
  g.onZoom&&g.onZoom(p=>{const far=p.altitude>.9;if(far!==S.far){S.far=far;el.classList.toggle('near',!far)}});
  S.g=g;paint();layers();const ro=new ResizeObserver(()=>{if(S.g&&$('#glb'))S.g.width($('#glb').clientWidth).height($('#glb').clientHeight)});ro.observe(el)}
const isTop=k=>!!k&&S.top.some(o=>o.k===k);
function paint(){if(!S.g)return;const mx=Math.max(...S.top.map(o=>o.v));
  S.g.polygonCapColor(f=>isTop(f.k)?color(f.k,S.metric):'rgba(0,0,0,0)').polygonAltitude(f=>{if(!isTop(f.k))return .004;if(S.metric==='gdp'){const t=S.top.find(o=>o.k===f.k);return .01+.09*Math.sqrt(t.v/mx)}return f.k===S.sel?.04:.012});
  const lg=$('#gllg');if(lg){const x=M[S.metric];lg.innerHTML=`<b>${x[0]}</b> · ${x[4]}<div class="glbar ${S.metric}"></div><div class="glbl"><span>${S.metric==='gdp'?'작음':S.metric==='grow'?'낮음':'낮음'}</span><span>${S.metric==='gdp'?'큼':'높음'}</span></div>`}}
function layers(){if(!S.g)return;const pts=[],html=[];
  if(S.lay.co)GLD.CO.forEach((c,i)=>{pts.push({lat:c[4],lng:c[5],alt:.02+.28*c[3]/GLD.CO[0][3],col:c[2]==='KOR'?'#ff6b81':'#ffd24a',i});html.push({lat:c[4],lng:c[5],t:'co',i,c})});
  Object.entries(GLD.C).filter(([k])=>isTop(k)).forEach(([k,c])=>{html.push({lat:c.cap[0],lng:c.cap[1],t:'cn',k,c});if(S.lay.lm)c.lm.forEach(x=>html.push({lat:x[1],lng:x[2],t:'lm',x,k}));if(S.lay.pj)c.pj.forEach(x=>html.push({lat:x[1],lng:x[2],t:'pj',x,k}))});
  S.g.pointsData(pts).pointLat('lat').pointLng('lng').pointAltitude('alt').pointRadius(.22).pointColor('col').pointsMerge(false).pointLabel(p=>{const c=GLD.CO[p.i];return`<div class="gltip"><b>${E(c[0])}</b><span>시가총액 ${N(coJo(c),0)}조 원</span><span>${E(c[7])}</span></div>`}).onPointClick(p=>selCo(p.i));
  S.g.htmlElementsData(html).htmlLat('lat').htmlLng('lng').htmlAltitude(d=>d.t==='co'?.02+.28*d.c[3]/GLD.CO[0][3]:.01).htmlElement(d=>{const e=document.createElement('div');
    if(d.t==='cn'){e.className='glm cn';e.innerHTML=`${flag(d.c.i2)} ${E(d.c.ko)}`;e.onclick=()=>sel(d.k)}
    else if(d.t==='co'){e.className='glm co'+(d.c[2]==='KOR'?' kr':'');e.innerHTML=`${ico(d.c[6],16)}<span>${E(d.c[0])}</span>`;e.onclick=()=>selCo(d.i)}
    else{e.className='glm '+d.t;e.innerHTML=`<i>${d.t==='lm'?'🏛':'🏗'}</i><span>${E(d.x[0])}</span>`;e.title=d.x[3];e.onclick=()=>{S.g.pointOfView({lat:d.x[1],lng:d.x[2],altitude:.6},1200);toastG(`${d.t==='lm'?'랜드마크':'진행 중 사업'} · ${d.x[0]} — ${d.x[3]}`)}}
    e.style.pointerEvents='auto';return e})}
function toastG(t){let d=$('#gltoast');if(!d){d=document.createElement('div');d.id='gltoast';d.className='gltoast';$('.gl').appendChild(d)}d.textContent=t;d.classList.add('on');clearTimeout(toastG.t);toastG.t=setTimeout(()=>d.classList.remove('on'),6000)}
function sel(k){S.sel=k;S.tab='c';panel();paint();const c=GLD.C[k];if(S.g){S.g.controls().autoRotate=false;S.g.pointOfView({lat:c.cap[0],lng:c.cap[1],altitude:1.5},1200)}}
function selCo(i){S.tab='co';S.sel='co'+i;panel();const c=GLD.CO[i];if(S.g){S.g.controls().autoRotate=false;S.g.pointOfView({lat:c[4],lng:c[5],altitude:.25},1500)}}
function spark(k){const pts=[];for(let y=2000;y<=Math.min(S.yr+1,2031);y++){const v=IM('NGDP_RPCH',k,y);if(v!=null)pts.push([y,v])}if(pts.length<3)return'';const W=320,H=80,lo=Math.min(0,...pts.map(p=>p[1])),hi=Math.max(...pts.map(p=>p[1])),x=i=>i/(pts.length-1)*W,y=v=>H-6-(v-lo)/((hi-lo)||1)*(H-12);
  return`<svg viewBox="0 0 ${W} ${H}" class="glsp"><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="rgba(255,255,255,.2)" stroke-dasharray="3 3"/>${pts.map((p,i)=>`<rect x="${x(i)-3}" y="${Math.min(y(0),y(p[1]))}" width="6" height="${Math.max(1,Math.abs(y(p[1])-y(0)))}" rx="2" fill="${p[0]===S.yr?'#4da3ff':p[0]>S.yr?'rgba(77,163,255,.35)':p[1]<0?'#ff6b6b':'rgba(255,255,255,.45)'}"><title>${p[0]}년 ${N(p[1],1)}%</title></rect>`).join('')}</svg><div class="glspl"><span>${pts[0][0]}</span><span>성장률 해마다 (연한 막대는 IMF 전망)</span><span>${pts[pts.length-1][0]}</span></div>`}
function idxHtml(c){if(!c.ix)return'';const r=(window.ED&&ED.yo&&ED.yo[c.ix])||null;let last=null,prev=null;if(r){const rr=r.filter(x=>x[4]!=null);last=rr[rr.length-1];prev=rr[rr.length-2]}
  if(!last){const y=window.ED&&ED.yh&&ED.yh[c.ix];if(y){const ks=Object.keys(y).sort();last=[ks[ks.length-1],0,0,0,y[ks[ks.length-1]]];prev=ks.length>1?[ks[ks.length-2],0,0,0,y[ks[ks.length-2]]]:null}}
  if(!last)return'';const ch=prev?(last[4]/prev[4]-1)*100:null;return`<div class="glrow"><span>${E(c.ixn)}</span><b>${N(last[4],2)}</b><em class="${ch>0?'up':ch<0?'dn':''}">${ch==null?'':(ch>0?'+':'')+N(ch,2)+'%'}</em><small>${E(String(last[0]).slice(0,10))} 마감</small></div>`}
function fxHtml(c){if(c.cur==='KRW'){return S.usdt?`<div class="glrow"><span>1달러</span><b>${N(S.usdt,0)}원</b><small>코인 시장 실시간 추정(테더)</small></div>`:''}const r=S.fx;if(!r||!r[c.cur]||!r.KRW)return'';const krw=r.KRW/r[c.cur];
  return`<div class="glrow"><span>1 ${c.cur}</span><b>${N(krw,krw<10?2:0)}원</b><small>${c.cur==='USD'?'':'1달러 = '+N(r[c.cur],2)+' '+c.cur+' · '}${E(S.fxAt||'')}</small></div>`}
function panel(){const p=$('#glp');if(!p)return;const T=S.top;
  if(S.tab==='co'&&S.sel&&S.sel.startsWith('co')){const i=+S.sel.slice(2),c=GLD.CO[i],cn=GLD.C[c[2]];p.innerHTML=`<button class="glbk" data-back="1">← 목록</button>
    <div class="glcoh"><span class="glcoi">${ico(c[6],40)}</span><div><div class="glnm">${E(c[0])}</div><div class="glsm">${E(c[1])} · ${flag(cn.i2)} ${E(cn.ko)}</div></div></div>
    <div class="glbig">${N(coJo(c),0)}조 원</div><div class="glsm">시가총액 ${i+1}위 (1,000조 넘는 20곳 중) · ${N(c[3]*1000,0)}억 달러</div>
    <div class="glcard"><b>${E(c[7])}</b><p>${E(c[8])}</p><button class="glbtn" data-fly="${c[4]},${c[5]},.12">본사 가까이 보기</button></div>
    <p class="glfine">시가총액: <a href="https://companiesmarketcap.com/" target="_blank" rel="noopener">companiesmarketcap.com ↗</a> (${GLD.at}, 1달러=${N(GLD.FX)}원). 비상장 회사는 투자받을 때 매긴 몸값.</p>`;return}
  if(S.sel&&GLD.C[S.sel]){const k=S.sel,c=GLD.C[k],t=T.find(o=>o.k===k),y=S.yr,g=k2=>IM(k2,k,y),gp=k2=>IM(k2,k,y-1);const mine=GLD.CO.map((x,i)=>[x,i]).filter(([x])=>x[2]===k);
    const st=(lab,code,u,good)=>{const v=g(code),pv=gp(code);return`<div class="glst"><span>${lab}</span><b>${v==null?'—':(code==='NGDP_RPCH'&&v>0?'+':'')+N(v,1)+u}</b><em>${pv==null?'':'작년 '+N(pv,1)+u}</em></div>`};
    p.innerHTML=`<button class="glbk" data-back="1">← 20개 나라</button><div class="glcoh"><span class="glflag">${flag(c.i2)}</span><div><div class="glnm">${E(c.ko)}</div><div class="glsm">경제 규모 세계 ${t?t.r:'—'}위 · 인구 ${N(g('LP'),1)}백만 명</div></div></div>
     <div class="glbig">${N(g('NGDPD')*1e9*GLD.FX/1e12,0)}조 원</div><div class="glsm">${y}년 GDP (IMF 추정) · ${N(g('NGDPD')/1000,2)}조 달러 · 1인당 ${N(g('NGDPDPC'),0)}달러</div>
     <div class="glsts">${st('성장률','NGDP_RPCH','%')}${st('물가','PCPIPCH','%')}${st('실업률','LUR','%')}${st('나라 빚 (GDP 대비)','GGXWDG_NGDP','%')}${st('경상수지 (GDP 대비)','BCA_NGDPD','%')}${st('세계 경제 비중','PPPSH','%')}</div>
     ${spark(k)}<div class="glsec">지금 시장</div>${fxHtml(c)||''}${idxHtml(c)||(c.ix?'':'<div class="glfine">이 나라 주가지수는 아직 자료에 없어요.</div>')}
     ${mine.length?`<div class="glsec">1,000조 넘는 회사 ${mine.length}곳</div>${mine.map(([x,i])=>`<button class="glli" data-co="${i}">${ico(x[6],20)}<span>${E(x[0])}</span><b>${N(coJo(x),0)}조</b></button>`).join('')}`:''}
     <div class="glsec">랜드마크 · 큰 사업</div>${[...c.lm.map(x=>['🏛',x]),...c.pj.map(x=>['🏗',x])].map(([ic,x])=>`<button class="glli" data-fly="${x[1]},${x[2]},.6"><i>${ic}</i><span><b>${E(x[0])}</b><small>${E(x[3])}</small></span></button>`).join('')}
     <p class="glfine">경제 숫자: <a href="https://www.imf.org/external/datamapper/profile/${k}" target="_blank" rel="noopener">IMF 세계경제전망 ↗</a> (${y}년은 전망치) · 환율: <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">ExchangeRate-API ↗</a> · 사업 진행 상황은 바뀔 수 있어요.</p>`;return}
  p.innerHTML=`<div class="gltabs"><button data-tab="c" class="${S.tab==='c'?'on':''}">나라 20</button><button data-tab="co" class="${S.tab==='co'?'on':''}">1,000조 회사 20</button></div>`+
   (S.tab==='co'?GLD.CO.map((x,i)=>`<button class="glli" data-co="${i}"><em>${i+1}</em>${ico(x[6],20)}<span>${E(x[0])}<small>${flag(GLD.C[x[2]].i2)} ${E(x[7])}</small></span><b>${N(coJo(x),0)}조</b></button>`).join('')
   :T.map(o=>{const c=GLD.C[o.k],v=mval(o.k,S.metric);return`<button class="glli" data-ck="${o.k}"><em>${o.r}</em><span class="glflag sm">${flag(c.i2)}</span><span>${E(c.ko)}</span><b class="${S.metric==='grow'?(v>0?'up':'dn'):''}">${fmt(S.metric,v)}</b></button>`}).join(''))}
async function fxLoad(){try{const r=await fetch('https://open.er-api.com/v6/latest/USD').then(r=>r.json());if(r&&r.rates){S.fx=r.rates;S.fxAt=new Date(r.time_last_update_unix*1000).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' 기준';fxBar();if(S.sel)panel()}}catch(e){}}
async function usdt(){if(!$('#glfx')){S.tm.forEach(clearInterval);S.tm=[];return}try{const r=await fetch('https://api.bithumb.com/v1/ticker?markets=KRW-USDT').then(r=>r.json());S.usdt=r[0].trade_price;fxBar()}catch(e){}}
function fxBar(){const b=$('#glfx');if(!b)return;const r=S.fx,it=[];if(S.usdt)it.push(`<span><i class="lv"></i>원/달러 <b>${N(S.usdt,0)}</b><small>실시간(테더)</small></span>`);
  if(r&&r.KRW)[['EUR','유로'],['JPY','엔(100)'],['CNY','위안'],['GBP','파운드']].forEach(([c,n])=>{const v=r.KRW/r[c]*(c==='JPY'?100:1);it.push(`<span>${n} <b>${N(v,c==='CNY'?1:0)}원</b></span>`)});
  ['^GSPC','^KS11','^N225','000001.SS'].forEach(s=>{const R=window.ED&&ED.yo&&ED.yo[s];if(!R)return;const rr=R.filter(x=>x[4]!=null),L=rr[rr.length-1],P=rr[rr.length-2];if(!L||!P)return;const ch=(L[4]/P[4]-1)*100;it.push(`<span>${({'^GSPC':'S&P 500','^KS11':'코스피','^N225':'닛케이','000001.SS':'상하이'})[s]} <b>${N(L[4],0)}</b><em class="${ch>0?'up':'dn'}">${ch>0?'+':''}${N(ch,2)}%</em></span>`)});
  b.innerHTML=it.join('')}
window.GL={boot,stop(){S.tm.forEach(clearInterval);S.tm=[];document.body.classList.remove('globemode');if(S.g){try{S.g.pauseAnimation();S.g._destructor&&S.g._destructor()}catch(e){}S.g=null}}};
})();
