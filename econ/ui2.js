/* 경제 프로그램 새 디자인 (12/20 대표 지시서): 왼쪽 사이드바 + 위 검색 줄 + 9개 첫 화면.
   - 원래 화면(지구본·주식·코인·부동산·나라 살림 등 32개)은 하나도 지우지 않고 사이드바 "원래 화면 전체"에서 그대로 열림.
   - 숫자는 모두 이미 받아 둔 자료(econ/data.js·yh.js·yo.js·fc/macro.json·news/*.json·news-data.js)에서만 꺼냄. 없으면 "자료 없음".
   - 실시간이 아닌 값은 "종가 기준 · 실시간 아님"과 기준 날짜를 같이 보여 줌.
   - 바른몸 CRM 파일은 읽지도 고치지도 않음. */
(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const nf=(v,dp=0)=>v==null||!isFinite(v)?'—':(+v).toLocaleString('ko-KR',{minimumFractionDigits:dp,maximumFractionDigits:dp});
const sg=(v,dp=2)=>{if(v==null||!isFinite(v))return'—';if(Math.abs(v)<0.5*Math.pow(10,-dp))v=0;return(v>0?'+':'')+nf(v,dp)};
const cl=v=>v==null||!isFinite(v)||Math.abs(v)<1e-9?'fl':v>0?'up':'dn';
const ar=v=>v==null||!isFinite(v)||Math.abs(v)<1e-9?'':v>0?'▲ ':'▼ ';
const won=v=>{if(v==null||!isFinite(v))return'—';const a=Math.abs(v);if(a>=1e12)return nf(v/1e12,2)+'조';if(a>=1e8)return nf(v/1e8,a>=1e10?0:2)+'억';if(a>=1e4)return nf(v/1e4,0)+'만';return nf(v,0)};
const RAW='https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/main/';
const today=()=>{const d=new Date(Date.now()+9*3600e3);return d.toISOString().slice(0,10)}; // 한국 날짜
const md=d=>d?(+d.slice(5,7))+'/'+(+d.slice(8,10)):'';
const ED=()=>window.ED||{};
/* ───────── 이름표 ───────── */
const NM={'^KS11':'코스피','^KQ11':'코스닥','^KS200':'코스피 200','^GSPC':'S&P 500','^IXIC':'나스닥','^DJI':'다우존스','^SOX':'필라델피아 반도체','^N225':'닛케이 225','^HSI':'항셍','000001.SS':'상하이 종합','^TWII':'대만 가권','^FTSE':'영국 FTSE 100','^GDAXI':'독일 DAX','^VIX':'VIX 공포지수',
 'KRW=X':'원/달러','EURKRW=X':'원/유로','JPYKRW=X':'원/엔 (1엔)','CNYKRW=X':'원/위안','DX-Y.NYB':'달러 인덱스',
 'GC=F':'금','SI=F':'은','PL=F':'백금','HG=F':'구리','CL=F':'WTI 원유','BZ=F':'브렌트유','NG=F':'천연가스','ZW=F':'밀','ZC=F':'옥수수',
 '^IRX':'미국 3개월 금리','^FVX':'미국 5년 금리','^TNX':'미국 10년 금리','^TYX':'미국 30년 금리',
 'TLT':'미국 20년+ 국채 ETF (TLT)','HYG':'미국 하이일드 회사채 ETF (HYG)','VNQ':'미국 리츠 ETF (VNQ)','114260.KS':'KODEX 국고채3년','148070.KS':'KOSEF 국고채10년','132030.KS':'KODEX 골드선물(H)','329200.KS':'TIGER 리츠부동산인프라',
 '005930.KS':'삼성전자','000660.KS':'SK하이닉스','373220.KS':'LG에너지솔루션','207940.KS':'삼성바이오로직스','005380.KS':'현대차','000270.KS':'기아','068270.KS':'셀트리온','105560.KS':'KB금융','055550.KS':'신한지주','035420.KS':'NAVER','012450.KS':'한화에어로스페이스','005490.KS':'POSCO홀딩스','028260.KS':'삼성물산','032830.KS':'삼성생명','006400.KS':'삼성SDI','051910.KS':'LG화학','012330.KS':'현대모비스','066570.KS':'LG전자','086790.KS':'하나금융지주','035720.KS':'카카오','000810.KS':'삼성화재','017670.KS':'SK텔레콤','015760.KS':'한국전력','034020.KS':'두산에너빌리티','009540.KS':'HD한국조선해양','329180.KS':'HD현대중공업','267260.KS':'HD현대일렉트릭','042660.KS':'한화오션','010130.KS':'고려아연','011200.KS':'HMM','033780.KS':'KT&G','003550.KS':'LG','096770.KS':'SK이노베이션','259960.KS':'크래프톤','352820.KS':'하이브','323410.KS':'카카오뱅크','138040.KS':'메리츠금융지주','128940.KS':'한미약품','090430.KS':'아모레퍼시픽','000100.KS':'유한양행','003670.KS':'포스코퓨처엠','028300.KQ':'HLB','196170.KQ':'알테오젠','247540.KQ':'에코프로비엠'};
const UNIT={'KRW=X':'원','EURKRW=X':'원','JPYKRW=X':'원','CNYKRW=X':'원','GC=F':'달러/온스','SI=F':'달러/온스','PL=F':'달러/온스','HG=F':'달러/파운드','CL=F':'달러/배럴','BZ=F':'달러/배럴','NG=F':'달러/MMBtu','ZW=F':'센트/부셸','ZC=F':'센트/부셸','^IRX':'%','^FVX':'%','^TNX':'%','^TYX':'%'};
const ETF=['114260.KS','148070.KS','132030.KS','329200.KS','TLT','HYG','VNQ'];
const ETFI={'114260.KS':['삼성자산운용','국고채 3년물','https://www.samsungfund.com/etf/product/view.do?id=2ETF04'],'148070.KS':['키움투자자산운용','국고채 10년물','https://www.kiwoomam.com/'],'132030.KS':['삼성자산운용','금 선물 (환헤지)','https://www.samsungfund.com/etf/product/view.do?id=2ETF56'],'329200.KS':['미래에셋자산운용','국내 상장 리츠·인프라','https://investments.miraeasset.com/tigeretf/ko/product/search/detail/index.do?ksdFund=KR7329200006'],'TLT':['iShares (블랙록)','미국 20년 이상 국채','https://www.ishares.com/us/products/239454/'],'HYG':['iShares (블랙록)','미국 하이일드 회사채','https://www.ishares.com/us/products/239565/'],'VNQ':['Vanguard (뱅가드)','미국 리츠','https://investor.vanguard.com/investment-products/etfs/profile/vnq']};
const isStock=t=>/\.(KS|KQ)$/.test(t)&&!ETF.includes(t);
const nmOf=t=>NM[t]||((ED().yh||{})[t]&&ED().yh[t].m.n)||t;
const dpOf=t=>/=X$/.test(t)&&t!=='KRW=X'&&t!=='EURKRW=X'?3:(UNIT[t]==='%'?3:(/\.(KS|KQ)$/.test(t)?0:2));
/* ───────── 시세 꺼내기 (종가) ───────── */
function q(t){const o=(ED().yh||{})[t];if(!o)return null;const d=(o.d||[]).filter(x=>x[1]!=null);if(!d.length)return{t,n:nmOf(t),p:o.m.p,dt:null,pct:null,ch:null,s:[]};
  const L=d[d.length-1],P=d.length>1?d[d.length-2]:null;return{t,n:nmOf(t),p:L[1],dt:L[0],ch:P?L[1]-P[1]:null,pct:P?(L[1]/P[1]-1)*100:null,s:d,u:UNIT[t]||''}}
function chgOver(s,days){if(!s||s.length<2)return null;const L=s[s.length-1],cut=new Date(new Date(L[0]).getTime()-days*864e5).toISOString().slice(0,10);let b=null;for(const x of s){if(x[0]>=cut){b=x;break}}if(!b||b===L)return null;return(L[1]/b[1]-1)*100}
function cut(s,days){if(!s||!s.length)return[];if(!days)return s;const L=s[s.length-1],c=new Date(new Date(L[0]).getTime()-days*864e5).toISOString().slice(0,10);return s.filter(x=>x[0]>=c)}
const yhAt=()=>{const a=ED().at||{};return a.yh||''};
function lastClose(){let m='';for(const t of ['^KS11','^GSPC','KRW=X']){const x=q(t);if(x&&x.dt&&x.dt>m)m=x.dt}return m}
function asof(extra){return`<span class="u2asof">📅 종가 기준 <b>${E(lastClose())}</b> · 자료 받은 날 ${E(yhAt())} · 실시간 아님${extra?' · '+extra:''}</span>`}
function staleDays(){const a=yhAt();if(!a)return 99;return Math.round((new Date(today())-new Date(a))/864e5)}
/* ───────── 차트 (SVG, 축 1개, 마우스 올리면 값) ───────── */
const COL=['var(--s1)','var(--s2)','var(--s3)','var(--s4)'];const COLH=['#257de0','#f47230','#00b894','#6a4ce2'];
function spark(arr,up){const v=(arr||[]).map(x=>Array.isArray(x)?x[1]:x).filter(x=>x!=null&&isFinite(x));if(v.length<2)return'<svg viewBox="0 0 100 30"></svg>';
  const mn=Math.min(...v),mx=Math.max(...v),r=mx-mn||1,pts=v.map((y,i)=>[i/(v.length-1)*100,28-(y-mn)/r*26]);const c=up==null?(v[v.length-1]>=v[0]?'#e5383b':'#1f6feb'):(up?'#e5383b':'#1f6feb');
  const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join('');
  return`<svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="${d} L100 30 L0 30Z" fill="${c}" opacity=".08"/><path d="${d}" fill="none" stroke="${c}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`}
const CH=new Map();let chId=0;
function tickFmt(v,r){const a=Math.abs(r);if(a>=1e4)return nf(v,0);if(a>=100)return nf(v,0);if(a>=10)return nf(v,1);if(a>=1)return nf(v,2);return nf(v,3)}
/* series: [{n, pts:[[YYYY-MM-DD, v]], c}] opts:{h, fmt:(v)=>str, area, ref} */
function lineChart(el,series,opts={}){if(!el)return;const id=el.dataset.cid||('c'+(++chId));el.dataset.cid=id;CH.set(id,()=>lineChart(el,series,opts));
  series=series.filter(s=>s.pts&&s.pts.length>1);el.classList.add('u2ch');if(!series.length){el.innerHTML='<div class="u2empty">이 기간에는 자료가 없어요</div>';return}
  const W=Math.max(260,el.clientWidth||600),H=opts.h||240,pl=8,pr=54,pt=10,pb=24,iw=W-pl-pr,ih=H-pt-pb;
  const T=s=>new Date(s).getTime();let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const s of series)for(const p of s.pts){const t=T(p[0]);if(t<x0)x0=t;if(t>x1)x1=t;if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]}
  if(opts.ref!=null){y0=Math.min(y0,opts.ref);y1=Math.max(y1,opts.ref)}const pad=(y1-y0)*.08||1;y0-=pad;y1+=pad;
  const X=t=>pl+(t-x0)/((x1-x0)||1)*iw,Yv=v=>pt+(1-(v-y0)/((y1-y0)||1))*ih;const fmt=opts.won?(v=>(y1-y0)<2e6?nf(v/1e4,(y1-y0)<2e4?1:0)+'만':won(v)):(opts.fmt||(v=>tickFmt(v,y1-y0)));
  let g='';for(let i=0;i<=4;i++){const v=y0+(y1-y0)*i/4,y=Yv(v);g+=`<line class="gr" x1="${pl}" x2="${pl+iw}" y1="${y}" y2="${y}"/><text class="ax" x="${pl+iw+6}" y="${y+4}">${E(fmt(v))}</text>`}
  const nx=Math.min(6,Math.max(2,Math.floor(iw/90)));for(let i=0;i<=nx;i++){const t=x0+(x1-x0)*i/nx,d=new Date(t);const lab=(x1-x0)>400*864e5?((x1-x0)>3000*864e5?`${d.getFullYear()}`:`${String(d.getFullYear()).slice(2)}년 ${d.getMonth()+1}월`):`${d.getMonth()+1}/${d.getDate()}`;g+=`<text class="ax" x="${X(t)}" y="${H-6}" text-anchor="${i===0?'start':i===nx?'end':'middle'}">${lab}</text>`}
  if(opts.ref!=null)g+=`<line x1="${pl}" x2="${pl+iw}" y1="${Yv(opts.ref)}" y2="${Yv(opts.ref)}" stroke="#b8c2d6" stroke-dasharray="3 3"/>`;
  series.forEach((s,i)=>{const c=s.c||COLH[i%4];const d=s.pts.map((p,j)=>(j?'L':'M')+X(T(p[0])).toFixed(1)+' '+Yv(p[1]).toFixed(1)).join('');
    if(opts.area&&series.length===1)g+=`<path d="${d} L${X(T(s.pts[s.pts.length-1][0])).toFixed(1)} ${pt+ih} L${X(T(s.pts[0][0])).toFixed(1)} ${pt+ih}Z" fill="${c}" opacity=".08"/>`;
    g+=`<path d="${d}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`});
  g+=`<line class="cx" x1="0" x2="0" y1="${pt}" y2="${pt+ih}" stroke="#94a3b8" stroke-dasharray="3 3" opacity="0"/>`+series.map((s,i)=>`<circle class="cd" r="4" fill="${s.c||COLH[i%4]}" stroke="#fff" stroke-width="2" opacity="0"/>`).join('');
  const lg=series.length>1?`<div class="u2lg">${series.map((s,i)=>`<span><i style="background:${s.c||COLH[i%4]}"></i>${E(s.n)}</span>`).join('')}</div>`:'';
  el.innerHTML=lg+`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${E(series.map(s=>s.n).join(', '))} 그래프">${g}<rect x="${pl}" y="${pt}" width="${iw}" height="${ih}" fill="transparent"/></svg><div class="tip"></div>`;
  const sv=el.querySelector('svg'),tip=el.querySelector('.tip'),cx=sv.querySelector('.cx'),cds=[...sv.querySelectorAll('.cd')];
  const at=(s,t)=>{let b=null;for(const p of s.pts){if(T(p[0])<=t)b=p;else break}return b||s.pts[0]};
  const mv=e=>{const r=sv.getBoundingClientRect(),px=(e.touches?e.touches[0].clientX:e.clientX)-r.left,sx=px*W/r.width;if(sx<pl||sx>pl+iw){out();return}const t=x0+(sx-pl)/iw*(x1-x0);
    let html='',ty=H;series.forEach((s,i)=>{const p=at(s,t);const yy=Yv(p[1]);cds[i].setAttribute('cx',X(T(p[0])));cds[i].setAttribute('cy',yy);cds[i].setAttribute('opacity',1);ty=Math.min(ty,yy);if(!i)html+=`<div style="color:#a8b8dc">${E(p[0])}</div>`;html+=`<div><i style="background:${s.c||COLH[i%4]}"></i>${E(s.n)} <b>${E((opts.tfmt||fmt)(p[1]))}</b></div>`});
    cx.setAttribute('x1',sx);cx.setAttribute('x2',sx);cx.setAttribute('opacity',1);tip.innerHTML=html;tip.style.opacity=1;tip.style.left=Math.min(Math.max(px,70),r.width-70)+'px';tip.style.top=(ty*r.height/H+(lg?28:0))+'px'};
  const out=()=>{tip.style.opacity=0;cx.setAttribute('opacity',0);cds.forEach(c=>c.setAttribute('opacity',0))};
  sv.addEventListener('mousemove',mv);sv.addEventListener('touchmove',mv,{passive:true});sv.addEventListener('mouseleave',out)}
/* 봉 차트 + 거래량: rows [[date,o,h,l,c,v]] */
function candle(el,rows,opts={}){if(!el)return;const id=el.dataset.cid||('c'+(++chId));el.dataset.cid=id;CH.set(id,()=>candle(el,rows,opts));el.classList.add('u2ch');
  rows=(rows||[]).filter(r=>r&&r[4]!=null);if(rows.length<2){el.innerHTML='<div class="u2empty">봉 차트 자료가 없어요</div>';return}
  const W=Math.max(280,el.clientWidth||600),H=opts.h||320,pl=6,pr=60,pt=10,vh=60,gap=10,pb=22,ih=H-pt-pb-vh-gap,iw=W-pl-pr;
  let lo=Infinity,hi=-Infinity,vm=0;for(const r of rows){lo=Math.min(lo,r[3]);hi=Math.max(hi,r[2]);vm=Math.max(vm,r[5]||0)}const pd=(hi-lo)*.05||1;lo-=pd;hi+=pd;
  const n=rows.length,bw=iw/n,Y=v=>pt+(1-(v-lo)/(hi-lo))*ih,vy0=pt+ih+gap;
  let g='';for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,y=Y(v);g+=`<line class="gr" x1="${pl}" x2="${pl+iw}" y1="${y}" y2="${y}"/><text class="ax" x="${pl+iw+6}" y="${y+4}">${E(tickFmt(v,hi-lo))}</text>`}
  rows.forEach((r,i)=>{const x=pl+i*bw+bw/2,up=r[4]>=r[1],c=up?'#e5383b':'#1f6feb',w=Math.max(1,bw*.64);
    g+=`<line x1="${x}" x2="${x}" y1="${Y(r[2])}" y2="${Y(r[3])}" stroke="${c}" stroke-width="1"/><rect x="${x-w/2}" y="${Math.min(Y(r[1]),Y(r[4]))}" width="${w}" height="${Math.max(1,Math.abs(Y(r[1])-Y(r[4])))}" fill="${c}"/>`;
    if(vm)g+=`<rect x="${x-w/2}" y="${vy0+vh-(r[5]||0)/vm*vh}" width="${w}" height="${(r[5]||0)/vm*vh}" fill="${c}" opacity=".35"/>`});
  g+=`<text class="ax" x="${pl+iw+6}" y="${vy0+10}">거래량</text>`;const step=Math.max(1,Math.floor(n/6));for(let i=0;i<n;i+=step)g+=`<text class="ax" x="${pl+i*bw+bw/2}" y="${H-6}" text-anchor="middle">${md(rows[i][0])}</text>`;
  g+=`<line class="cx" y1="${pt}" y2="${vy0+vh}" stroke="#94a3b8" stroke-dasharray="3 3" opacity="0"/>`;
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="봉 차트">${g}<rect x="${pl}" y="${pt}" width="${iw}" height="${vy0+vh-pt}" fill="transparent"/></svg><div class="tip"></div>`;
  const sv=el.querySelector('svg'),tip=el.querySelector('.tip'),cx=sv.querySelector('.cx');
  sv.addEventListener('mousemove',e=>{const r=sv.getBoundingClientRect(),sx=(e.clientX-r.left)*W/r.width;const i=Math.max(0,Math.min(n-1,Math.floor((sx-pl)/bw)));const R=rows[i],x=pl+i*bw+bw/2;cx.setAttribute('x1',x);cx.setAttribute('x2',x);cx.setAttribute('opacity',1);
    const P=i?rows[i-1][4]:null,pc=P?(R[4]/P-1)*100:null;tip.innerHTML=`<div style="color:#a8b8dc">${E(R[0])}</div>시가 ${nf(R[1],opts.dp||0)} · 고가 ${nf(R[2],opts.dp||0)}<br>저가 ${nf(R[3],opts.dp||0)} · 종가 <b>${nf(R[4],opts.dp||0)}</b>${pc!=null?` <span style="color:${pc>=0?'#ff8a8c':'#8ab4ff'}">${sg(pc)}%</span>`:''}<br>거래량 ${nf(R[5])}`;tip.style.opacity=1;tip.style.left=Math.min(Math.max(x*r.width/W,90),r.width-90)+'px';tip.style.top=(Y(R[2])*r.height/H)+'px'});
  sv.addEventListener('mouseleave',()=>{tip.style.opacity=0;cx.setAttribute('opacity',0)})}
function donut(items){const tot=items.reduce((s,x)=>s+Math.max(0,x.v),0)||1;let a=-Math.PI/2,g='';const R=70,r=46,cx=85,cy=85;
  items.forEach(x=>{const f=Math.max(0,x.v)/tot;if(f<=0)return;const a2=a+f*Math.PI*2-(f<1?0.025:0);const lg=a2-a>Math.PI?1:0;const p=(rr,an)=>[cx+rr*Math.cos(an),cy+rr*Math.sin(an)];
    if(f>=0.999){g+=`<circle cx="${cx}" cy="${cy}" r="${(R+r)/2}" fill="none" stroke="${x.c}" stroke-width="${R-r}"/>`}else{const[a1x,a1y]=p(R,a),[a2x,a2y]=p(R,a2),[b2x,b2y]=p(r,a2),[b1x,b1y]=p(r,a);g+=`<path d="M${a1x} ${a1y}A${R} ${R} 0 ${lg} 1 ${a2x} ${a2y}L${b2x} ${b2y}A${r} ${r} 0 ${lg} 0 ${b1x} ${b1y}Z" fill="${x.c}"><title>${E(x.n)} ${(f*100).toFixed(1)}%</title></path>`}a+=f*Math.PI*2});
  return`<div class="u2dn"><svg viewBox="0 0 170 170">${g}<text x="85" y="80" text-anchor="middle" font-size="11" fill="#8a94a9">합계</text><text x="85" y="98" text-anchor="middle" font-size="15" font-weight="800" fill="#0f1b33">${won(tot)}원</text></svg><ul>${items.map(x=>`<li><span><i style="background:${x.c}"></i>${E(x.n)}</span><b>${(Math.max(0,x.v)/tot*100).toFixed(1)}%</b></li>`).join('')}</ul></div>`}
let rzT=0;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{for(const[id,f]of CH){if(document.querySelector(`[data-cid="${id}"]`))f();else CH.delete(id)}},150)});
/* ───────── 메뉴 ───────── */
const IC={home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',dash:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>',mkt:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',pf:'<path d="M12 3v9l7 4"/><circle cx="12" cy="12" r="9"/>',ind:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',stk:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',news:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',ai:'<path d="M12 2l2.4 5.6L20 10l-5.6 2.4L12 18l-2.4-5.6L4 10l5.6-2.4z"/>',old:'<path d="M4 6h16M4 12h16M4 18h16"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]||''}</svg>`;
const PAGES=[['x-home','홈 (지구본)','home'],['x-dash','경제 대시보드','dash'],['x-mkt','글로벌 시장 동향','mkt'],['x-pf','내 자산·포트폴리오','pf'],['x-ind','경제 지표','ind'],['x-stk','주식·ETF 분석','stk'],['x-news','경제 뉴스','news'],['x-cal','경제 캘린더','cal'],['x-ai','AI 경제 전략가','ai']];
const CAT=[['today','🧭','오늘의 판단',[['today','오늘의 판단 보드']]],
 ['stock','📈','주식·코인',[['kiwoom','내 계좌 (키움)'],['screen','자동 매매'],['perf','🏆 성과표'],['kstock','주식 매매'],['coin','코인 거래소'],['bot','자동 투자'],['ihome','투자 홈'],['whale','큰손 (13F)'],['stocks','증권 지수'],['hts','HTS 화면 (전문가)'],['stockpro','주식 봉 차트 (전문가)'],['coinpro','코인 호가창 (전문가)'],['botpro','자동 매매 실험실 (전문가)']]],
 ['re','🏠','부동산',[['re?s=all','부동산 한눈에'],['re?s=hank','행크옥션식 경매']]],
 ['bond','📜','채권',[['bond?s=ov','한눈에'],['bond?s=curve','금리 곡선'],['bond?s=calc','채권값 계산기'],['bond?s=etf','채권 ETF'],['bond?s=kr','한국 금리 흐름'],['bond?s=basic','채권 기초']]],
 ['spot','🥇','현물',[['spot?s=gold','금'],['spot?s=metal','은·백금·구리'],['spot?s=energy','원유·가스'],['spot?s=grain','곡물·커피'],['spot?s=all','전체 시세']]],
 ['nx','📰','뉴스·유튜브',[['nx?s=top','놓친 것 10'],['nx?s=my','내 구독 전체'],['nx?s=yt','경제 유튜버'],['nx?s=ai','AI 뉴스'],['nx?s=co','AI 기업'],['nx?s=tech','기술'],['nx?s=eco','경제 뉴스'],['news','세계 뉴스 지도']]],
 ['fc','🔮','예측 검증',[['fc?s=tl','시간순 기록'],['fc?s=cls','자산별'],['fc?s=eq','누적 흐름'],['fc?s=vs','대표 vs Claude'],['fc?s=det','예측마다 자세히']]],
 ['ana','🌏','경제 분석',[['home','경제 지표 타일'],['budget','나라 살림'],['charts','그래프 겹쳐 보기'],['two','두 해 비교'],['net','연결망'],['world','나라 비교'],['month','월별 최근 흐름'],['center','우리 센터와 연결']]],
 ['etc','📝','기타',[['log','요청 기록'],['gloss','용어 사전'],['src','출처']]]];
const OLD=CAT.map(c=>[c[2],c[3].map(([h,n])=>[h.split('?')[0],n])]);
const catOf=t=>CAT.find(c=>c[3].some(([h])=>h.split('?')[0]===t));
const has=t=>PAGES.some(p=>p[0]===t);
function shell(){if($('#u2side'))return;document.body.classList.add('ui2');
  const sd=document.createElement('aside');sd.id='u2side';const st=staleDays();
  sd.innerHTML=`<a class="lg" href="#globe"><i>🌐</i><span><b>경제 프로그램</b><small>Global Economy Lab</small></span></a>
   <nav>${PAGES.map(p=>p[0]==='x-home'?['globe','홈 (지구본)','home']:p).map(p=>`<a class="it" data-p="${p[0]}" href="#${p[0]}">${svg(p[2])}<span>${p[1]}</span></a>`).join('')}</nav>
   <div class="grp2">카테고리</div>
   <nav id="u2cat">${CAT.map(c=>c[3].length===1?`<a class="it u2ct" data-c="${c[0]}" data-p="${c[3][0][0]}" href="#${c[3][0][0]}"><span class="u2ce">${c[1]}</span><span>${c[2]}</span></a>`:`<div class="u2cg" data-c="${c[0]}"><a class="it u2ct" data-c="${c[0]}" href="#${c[3][0][0]}"><span class="u2ce">${c[1]}</span><span>${c[2]}</span><i class="u2cv">›</i></a><div class="u2cs">${c[3].map(([h,n])=>`<a data-p="${h.split('?')[0]}" data-s="${(h.split('?s=')[1])||''}" href="#${h}">${E(n)}</a>`).join('')}</div></div>`).join('')}</nav>
   <div class="ft2"><span class="dot ${st>2?'st':''}"></span>${st>2?`자료가 ${st}일 지났어요`:'자료 정상 (매일 06:00 갱신)'}<br>시세 종가 ${E(lastClose())}<br><a href="./hub/">내 프로그램 모음</a> · <a href="#src">출처</a></div>`;
  document.body.prepend(sd);const dim=document.createElement('div');dim.id='u2dim';document.body.appendChild(dim);dim.onclick=()=>document.body.classList.remove('u2open');
  sd.addEventListener('click',e=>{if(e.target.closest('a'))document.body.classList.remove('u2open')});
  sd.querySelectorAll('.u2cg>.u2ct').forEach(x=>x.addEventListener('click',e=>{const g=x.parentNode;if(g.classList.contains('u2op')&&g.classList.contains('u2cur')){e.preventDefault();g.classList.remove('u2op')}else g.classList.add('u2op')}));
  const bar=document.createElement('div');bar.id='u2bar';
  bar.innerHTML=`<button class="mb" aria-label="메뉴 열기">☰</button><div class="sr"><input id="u2q" placeholder="지표·종목·화면 찾기 (예: 금리, 삼성전자, 부동산)" autocomplete="off"><div id="u2sr"></div></div><div class="sp"></div>
   <div class="vm" title="화면 모양 고르기"><button data-v="a" title="자동">자동</button><button data-v="m" title="모바일 화면">📱<span> 모바일</span></button><button data-v="d" title="데스크톱 화면">🖥<span> 데스크톱</span></button></div>
   <button class="ib" id="u2bell" aria-label="알림">🔔<em></em></button><div id="u2pop"></div>`;
  const eh=$('header.eh');eh.parentNode.insertBefore(bar,eh);
  bar.querySelector('.mb').onclick=()=>document.body.classList.toggle('u2open');
  const vm=localStorage.getItem('vmode')||'a';bar.querySelectorAll('.vm button').forEach(b=>{b.classList.toggle('on',b.dataset.v===vm);b.onclick=()=>{const o=document.querySelector(`#vmsw button[data-v="${b.dataset.v}"]`);if(o)o.click();else{localStorage.setItem('vmode',b.dataset.v);location.reload()}bar.querySelectorAll('.vm button').forEach(x=>x.classList.toggle('on',x===b))}});
  searchInit();bellInit()}
function markNav(t){const sv=params().get('s')||'';const c=catOf(t);
  $$('#u2side nav:first-of-type [data-p]').forEach(a=>a.classList.toggle('on',a.dataset.p===t));document.body.classList.toggle('u2x',has(t));
  $$('#u2cat .u2cs a').forEach(a=>{const ok=a.dataset.p===t&&(!a.dataset.s||!sv||a.dataset.s===sv);a.classList.toggle('on',ok)});
  $$('#u2cat .u2cs').forEach(cs=>{const on=[...cs.querySelectorAll('a.on')];if(on.length>1)on.slice(1).forEach(x=>x.classList.remove('on'))});
  $$('#u2cat [data-c]').forEach(x=>{if(x.classList.contains('u2cg')){x.classList.toggle('u2cur',!!c&&x.dataset.c===c[0]);if(c&&x.dataset.c===c[0])x.classList.add('u2op')}else if(x.classList.contains('u2ct')&&!x.closest('.u2cg'))x.classList.toggle('on',!!c&&x.dataset.c===c[0])})}
/* ───────── 검색 ───────── */
const IND=[['rate','한국 기준금리'],['cpi','물가 (소비자물가)'],['job','실업률·고용'],['fx','환율'],['gdp','GDP 성장률'],['bond','국채 금리']];
function searchInit(){const inp=$('#u2q'),box=$('#u2sr');let sel=0,items=[];
  const all=()=>[...PAGES.map(p=>({t:p[1],s:'새 화면',h:'#'+p[0]})),...OLD.flatMap(g=>g[1].map(([k,n])=>({t:n,s:'원래 화면 · '+g[0],h:'#'+k}))),
    ...Object.keys(ED().yh||{}).map(t=>({t:nmOf(t),s:(isStock(t)?'주식 '+t.replace(/\..*/,''):ETF.includes(t)?'ETF':'시장 지표')+' · 종가',h:isStock(t)||ETF.includes(t)?'#x-stk?c='+encodeURIComponent(t):'#x-mkt?c='+encodeURIComponent(t)})),
    ...IND.map(([k,n])=>({t:n,s:'경제 지표',h:'#x-ind?k='+k}))];
  const draw=()=>{const v=inp.value.trim().toLowerCase();if(!v){box.classList.remove('on');return}items=all().filter(x=>(x.t+' '+x.s).toLowerCase().includes(v)).slice(0,12);sel=0;
    box.innerHTML=items.length?items.map((x,i)=>`<a href="${E(x.h)}" class="${i?'':'sel'}"><span>${E(x.t)}</span><small>${E(x.s)}</small></a>`).join(''):'<div class="u2empty">찾는 이름이 없어요</div>';box.classList.add('on')};
  inp.addEventListener('input',draw);inp.addEventListener('focus',draw);
  inp.addEventListener('keydown',e=>{const a=[...box.querySelectorAll('a')];if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:-1)+a.length)%a.length;a.forEach((x,i)=>x.classList.toggle('sel',i===sel))}else if(e.key==='Enter'&&a[sel]){location.hash=a[sel].getAttribute('href');inp.value='';box.classList.remove('on');inp.blur()}else if(e.key==='Escape'){box.classList.remove('on');inp.blur()}});
  box.addEventListener('click',e=>{if(e.target.closest('a')){inp.value='';box.classList.remove('on')}});
  document.addEventListener('click',e=>{if(!e.target.closest('#u2bar .sr'))box.classList.remove('on')})}
/* ───────── 일정 (캘린더·알림·대시보드 공통) ───────── */
function events(){const C=window.U2CAL||{bok:[],ev:[],src:{}};const B=(ED().bok||[]).slice().sort((a,b)=>a[0]<b[0]?-1:1);const at=d=>{let v=null;for(const[x,r]of B){if(x<=d)v=r;else break}return v};
  const out=[];for(const d of C.bok){const prev=at(new Date(new Date(d).getTime()-864e5).toISOString().slice(0,10)),after=at(d),done=d<=today()&&d<=((ED().at||{}).bok||'');
    out.push({d,tm:'10:00',c:'KR',k:'rate',n:'한국은행 기준금리 결정 (금통위)',imp:3,src:C.src.bok,note:'통화정책방향 결정회의',res:done&&after!=null?{v:after,p:prev,u:'%',txt:after>prev?'올림':after<prev?'내림':'동결'}:null})}
  for(const e of C.ev)out.push({d:e[0],tm:e[1],c:e[2],k:e[3],n:e[4],imp:e[5],src:C.src[e[6]],note:e[7]});
  return out.sort((a,b)=>(a.d+a.tm)<(b.d+b.tm)?-1:1)}
const imp=n=>`<span class="u2imp" title="중요도 ${n}/3">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</span>`;
const flag=c=>c==='KR'?'🇰🇷':c==='US'?'🇺🇸':'🌐';
function bellInit(){const b=$('#u2bell'),p=$('#u2pop');const t=today(),lim=new Date(new Date(t).getTime()+3*864e5).toISOString().slice(0,10);
  const soon=events().filter(e=>e.d>=t&&e.d<=lim);const st=staleDays();b.classList.toggle('has',soon.length>0||st>2);
  b.onclick=e=>{e.stopPropagation();p.innerHTML=`<h4>알림</h4>${st>2?`<div class="r" data-h="#src"><b>⚠ 자료</b><span>시세 자료가 ${st}일 지났어요 (마지막 ${E(yhAt())}). 자동 갱신이 실패했을 수 있어요.</span></div>`:''}${soon.length?soon.map(e=>`<div class="r" data-h="#x-cal?d=${e.d}"><b>${md(e.d)} ${E(e.tm)}</b><span>${flag(e.c)} ${E(e.n)}</span></div>`).join(''):'<div class="em">3일 안에 큰 경제 일정이 없어요.</div>'}<div class="r" data-h="#x-cal"><b>→</b><span>경제 캘린더 전체 보기</span></div>`;p.classList.toggle('on')};
  p.onclick=e=>{const r=e.target.closest('[data-h]');if(r){location.hash=r.dataset.h;p.classList.remove('on')}};document.addEventListener('click',e=>{if(!e.target.closest('#u2pop'))p.classList.remove('on')})}
/* ───────── 공통 자료 (늦게 받는 것) ───────── */
const CACHE={};
async function getJSON(rel,ttlMin=10){const k=rel;const c=CACHE[k];if(c&&Date.now()-c.t<ttlMin*6e4)return c.v;let v=null,err=null;
  try{const r=await fetch(RAW+rel+'?t='+Math.floor(Date.now()/(ttlMin*6e4)),{signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error(r.status);v=await r.json()}catch(e){err=e;try{const r=await fetch(rel+'?t='+Math.floor(Date.now()/6e5));if(r.ok)v=await r.json()}catch(e2){}}
  CACHE[k]={t:Date.now(),v};return v}
function loadYo(){if(ED().yo)return Promise.resolve(true);if(window._u2yo)return window._u2yo;return window._u2yo=new Promise(res=>{const s=document.createElement('script');const v=(document.querySelector('script[src*="econ/ui2.js"]')||{}).src||'';s.src='econ/yo.js'+(v.includes('?')?'?'+v.split('?')[1]:'');s.onload=()=>res(true);s.onerror=()=>res(false);document.head.appendChild(s)})}
const params=()=>new URLSearchParams((location.hash.split('?')[1])||'');
let TOK=0;
/* ═════════ 화면 1. 지구본 메인 ═════════ */
const CTR=[['^GSPC','뉴욕','USA',40.71,-74.0,'미국'],['^FTSE','런던','GBR',51.51,-0.13,'영국'],['^GDAXI','프랑크푸르트','DEU',50.11,8.68,'독일'],['^N225','도쿄','JPN',35.68,139.69,'일본'],['^HSI','홍콩','HKG',22.32,114.17,'홍콩'],['000001.SS','상하이','CHN',31.23,121.47,'중국'],['^KS11','서울','KOR',37.57,126.98,'한국'],['^TWII','타이베이','TWN',25.03,121.56,'대만']];
const imfV=(k,c,y)=>{const o=((ED().imf||{})[k]||{}).d||{};const r=o[c];if(!r)return null;return r[String(y)]};
let G=null,gMode='idx';
function pgHome(m){const k=q('^KS11'),f=q('KRW=X'),g=q('GC=F');
  const kk=(x,lab,dp,h)=>x?`<div class="kk" data-h="${h}"><div class="l">${lab}</div><div class="v">${nf(x.p,dp)}</div><div class="d ${cl(x.pct)}">${ar(x.pct)}${sg(x.ch,dp)} (${sg(x.pct)}%)</div>${spark(cut(x.s,90),x.pct==null?null:x.pct>=0)}</div>`:'';
  m.innerHTML=`<section class="u2hero" id="u2hero"><div class="tx"><h1>세계가 움직이는 지금,<br><em>경제</em>의 흐름을 한눈에</h1>
   <p class="s">데이터로 읽는 시장, 자료로 근거를 대는 판단.<br>지구본의 도시를 누르면 그 나라 증시·성장률·물가가 나와요.</p>
   <div><a class="u2btn" href="#x-dash">경제 대시보드 보기 →</a> <a class="u2btn w" href="#globe" style="background:transparent;color:#cfe0ff;border-color:rgba(255,255,255,.25)">3D 지구본 전체 기능</a></div>
   <div class="ks">${kk(k,'코스피',2,'#x-mkt?c=%5EKS11')}${kk(f,'원/달러',1,'#x-mkt?c=KRW%3DX')}${kk(g,'금 (달러/온스)',1,'#x-mkt?c=GC%3DF')}</div>
   <div class="asof">● 종가 기준 ${E(lastClose())} · 실시간 아님 · 출처 Yahoo Finance 종가, IMF 세계경제전망(2026년 10월)</div></div>
   <div class="gw"><div id="u2globe"><div class="glb">지구본 불러오는 중…</div></div>
    <div class="cpan" id="u2cp"></div>
    <div class="gtl"><button data-gm="idx" class="on">증시 하루 등락</button><button data-gm="gdp">2026 성장률</button><button data-gm="cpi">2026 물가</button></div>
    <button class="u2fsb" id="u2gfs" title="전체 화면 (ESC로 닫기)">⛶ 전체 화면</button></div></section>
   <div class="u2ctr" id="u2ctr">${CTR.map(c=>{const x=q(c[0]);return`<button data-ci="${c[0]}">${c[1]} · ${E(nmOf(c[0]))} <b class="${cl(x&&x.pct)}">${x?sg(x.pct)+'%':'—'}</b></button>`}).join('')}</div>
   <div id="u2hm" style="margin-top:16px"></div>`;
  m.querySelectorAll('[data-h]').forEach(x=>x.onclick=()=>location.hash=x.dataset.h);
  m.querySelectorAll('[data-gm]').forEach(b=>b.onclick=()=>{gMode=b.dataset.gm;m.querySelectorAll('[data-gm]').forEach(x=>x.classList.toggle('on',x===b));if(G)globePts()});
  m.querySelectorAll('[data-ci]').forEach(b=>b.onclick=()=>{const c=CTR.find(x=>x[0]===b.dataset.ci);ctrPanel(c);if(G){G.controls().autoRotate=false;G.pointOfView({lat:c[3],lng:c[4],altitude:1.7},900)}$('#u2hero').scrollIntoView({behavior:'smooth',block:'start'})});
  $('#u2gfs').onclick=()=>fsToggle($('#u2hero'));
  homeBoard($('#u2hm'));
  globeInit()}

/* 홈 한눈에: 프로그램의 모든 기능을 칸마다 요약, 누르면 그 화면으로 */
function homeBoard(el){if(!el)return;const my=TOK;const N=window.NWD||{};
  const mini=(t,dp)=>{const x=q(t);return x?`<div class="u2hr" data-h="${isStock(t)||ETF.includes(t)?'#x-stk?c=':'#x-mkt?c='}${encodeURIComponent(t)}"><span>${E(nmOf(t))}</span><b>${nf(x.p,dp==null?dpOf(t):dp)}</b><em class="${cl(x.pct)}">${x.pct==null?'—':sg(x.pct)+'%'}</em></div>`:''};
  const box=(h,ic,ti,body,foot,cls)=>`<div class="u2c u2k u2hb ${cls||''}" data-h="${h}"><h3><span>${ic} ${ti}</span><span class="lk">›</span></h3>${body}${foot?`<div class="u2src">${foot}</div>`:''}</div>`;
  /* 연결 고리 */
  const t10=q('^TNX'),dx=q('DX-Y.NYB'),fx=q('KRW=X'),ks=q('^KS11'),rt=q('329200.KS'),gd=q('GC=F'),bk=bokNow();
  const node=(h,lab,v,ch,u)=>`<a class="u2cn" href="${h}"><span>${lab}</span><b>${v}</b><em class="${cl(ch)}">1달 ${ch==null?'—':sg(ch)+(u||'%')}</em></a>`;
  const t10c=t10?t10.p-((cut(t10.s,30)[0]||[0,t10.p])[1]):null;
  const chain=`<div class="u2c u2hchain"><h3><span>🔗 지금 경제 연결 고리 <small style="font-weight:400;color:#8a94a9;font-size:12px">금리가 움직이면 → 환율 → 주식 → 부동산·금 순서로 번져요 · 누르면 그 화면</small></span></h3><div class="u2cr">
    ${node('#x-ind?k=rate','🇰🇷 기준금리',bk?nf(bk.v,2)+'%':'—',null)}<i>→</i>${node('#x-mkt?c=%5ETNX','🇺🇸 10년 금리',t10?nf(t10.p,2)+'%':'—',t10c,'%p')}<i>→</i>${node('#x-mkt?c=DX-Y.NYB','달러 힘',dx?nf(dx.p,1):'—',dx&&chgOver(dx.s,30))}<i>→</i>${node('#x-mkt?c=KRW%3DX','원/달러',fx?nf(fx.p,0)+'원':'—',fx&&chgOver(fx.s,30))}<i>→</i>${node('#x-mkt?c=%5EKS11','코스피',ks?nf(ks.p,0):'—',ks&&chgOver(ks.s,30))}<i>→</i>${node('#re','리츠(부동산)',rt?nf(rt.p,0)+'원':'—',rt&&chgOver(rt.s,30))}<i>→</i>${node('#spot?s=gold','금',gd?'$'+nf(gd.p,0):'—',gd&&chgOver(gd.s,30))}
    </div><div class="u2src">값은 마지막 종가(실시간 아님) · 화살표는 경제 교과서의 일반적인 전달 순서이고, 오늘 실제로 그렇게 움직였다는 뜻은 아니에요</div></div>`;
  const ev=events().filter(e=>e.d>=today()).slice(0,3);const W=LS.get('u2-watch',['005930.KS','000660.KS','035420.KS']).slice(0,4);
  const A=window.ASD||{},dev=(A.dev||[]).slice(0,3),WH=window.WHD||{},wf=Object.values(WH.f||{});const brk=(WH.f||{}).brk;
  el.innerHTML=chain+`<div class="u2g g4 u2hgrid">
   ${box('#today','🧭','오늘의 판단','<div id="hbai" class="u2hs">불러오는 중…</div>','AI 아침 브리핑','u2hai')}
   ${box('#x-dash','📊','시장 한눈에',mini('^KS11',2)+mini('^KQ11',2)+mini('^GSPC',2)+mini('^IXIC',2),'종가 · Yahoo Finance')}
   ${box('#x-mkt?c=KRW%3DX','💱','환율·금리',mini('KRW=X',1)+mini('JPYKRW=X',3)+mini('^TNX',3)+`<div class="u2hr" data-h="#x-ind?k=rate"><span>한국 기준금리</span><b>${bk?nf(bk.v,2)+'%':'—'}</b><em>${E(bk&&bk.d||'')}</em></div>`,'종가 · 한국은행')}
   ${box('#x-pf','💼','내 연습 투자','<div id="hbpf" class="u2hs">불러오는 중…</div>','연습 · 진짜 돈 아님')}
   ${box('#kiwoom','📈','주식·코인 매매',`<div class="u2hs">키움 계좌 · 자동 매매 · 성과표 · 코인 거래소 · HTS</div>`+mini('005930.KS')+mini('000660.KS'),'키움은 맥북 프로그램이 켜져 있을 때 연결')}
   ${box('#re','🏠','부동산·경매',dev.map(d=>`<div class="u2hr"><span>${E(d.n)}</span><em style="color:#5b6782">${E(d.s||d.k||'')}</em></div>`).join('')+mini('329200.KS')+mini('VNQ'),'개발 소식 · 경매 검색 · 리츠')}
   ${box('#bond','📜','채권',mini('148070.KS')+mini('114260.KS')+mini('TLT')+mini('^TYX',3),'금리 곡선 · 채권값 계산기')}
   ${box('#spot','🥇','현물 (금·원자재)',mini('GC=F',1)+mini('SI=F',2)+mini('CL=F',2)+mini('HG=F',2),'국제 시세 종가')}
   ${box('#x-cal','📅','다가오는 일정',ev.map(e=>`<div class="u2hr" data-h="#x-cal?d=${e.d}"><span>${flag(e.c)} ${E(e.n)}</span><em style="color:#1f5eff">${md(e.d)}</em></div>`).join('')||'<div class="u2hs">일정 없음</div>','한국 시간 · 공식 일정')}
   ${box('#x-news','📰','오늘 뉴스',(N.three||[]).slice(0,3).map(t=>`<div class="u2hs" style="margin:4px 0">• ${E(t)}</div>`).join('')||'<div class="u2hs">없음</div>',E(N.at||'')+' 아침 정리')}
   ${box('#x-ai','🤖','AI 전략 신호','<div id="hbsig" class="u2hs">불러오는 중…</div>','과거 되돌려 보기 기준 · 추론')}
   ${box('#whale','🐋','큰손 (13F)',brk?`<div class="u2hs">${wf.length}곳 · ${E(WH.at||'')} 기준</div>`+(brk.h||[]).slice(0,3).map(h=>`<div class="u2hr"><span>버핏 · ${E(h[0])}</span><b>${won(h[4]*(fx?fx.p:1350))}원</b></div>`).join(''):'<div class="u2hs">자료 없음</div>','미국 SEC 공시 (분기마다)')}
   ${box('#x-stk','⭐','관심 종목',W.map(t=>mini(t)).join('')||'<div class="u2hs">없음</div>','이 기기에 저장')}
   ${box('#budget','🏛','나라 살림','<div class="u2hs">2027 정부 예산 · 분야별 쓴 돈 · 번 돈 · 해마다 흐름</div>','기획재정부 열린재정')}
   ${box('#x-ind','📉','경제 지표',`<div class="u2hr" data-h="#x-ind?k=gdp"><span>한국 성장률 2026</span><b>${(v=>v==null?'—':nf(v,1)+'%')(imfV('NGDP_RPCH','KOR',2026))}</b></div><div class="u2hr" data-h="#x-ind?k=cpi"><span>한국 물가 2026</span><b>${(v=>v==null?'—':nf(v,1)+'%')(imfV('PCPIPCH','KOR',2026))}</b></div><div class="u2hr" data-h="#x-ind?k=job"><span>한국 실업률</span><b>${(s=>s.length?nf(s[s.length-1][1],1)+'%':'—')(fmS('LRHUTTTTKRM156S'))}</b></div>`,'IMF 추정 · OECD')}
   ${box('#fc','🔮','예측 검증','<div class="u2hs">Claude와 대표님 예측이 실제로 맞았는지 시간순 기록</div>','기록 자동 채점')}
  </div>`;
  bindH(el);
  getJSON('econ/news/brief.json',30).then(b=>{if(my!==TOK)return;const x=$('#hbai');if(x)x.textContent=b&&b.headline?b.headline:'오늘 브리핑을 못 불러왔어요'});
  getJSON('econ/fc/macro.json',10).then(M=>{if(my!==TOK)return;const x=$('#hbpf'),y=$('#hbsig');if(!M||!M.stats){if(x)x.textContent='자료를 못 불러왔어요';if(y)y.textContent='자료를 못 불러왔어요';return}const s=M.stats;
    if(x)x.innerHTML=`<div style="font-size:20px;font-weight:800;color:#0f1b33">${nf(s.equity)}원</div><div class="${cl(s.ret)}" style="font-weight:700">${sg(s.ret)}% · 종목 ${(M.open||[]).reduce((n,o)=>n+(o.hold||[]).length,0)}개 · 현금 ${won(M.cash)}원</div>`;
    const on=(M.rules||[]).filter(r=>r.on);if(y)y.innerHTML=on.length?on.slice(0,3).map(r=>`<div class="u2hr"><span>${E(r.name)}</span>${r.bt&&r.bt.n?`<em>이긴 비율 ${nf(r.bt.win,0)}%</em>`:''}</div>`).join(''):'지금 켜진 신호 없음'})}
const DESC={'x-dash':'오늘 시장 요약·주요 지표·일정·뉴스·AI 요약','x-mkt':'나라별 증시·환율·원자재·금리 비교','x-pf':'연습 계좌·키움 계좌 자산과 수익률','x-ind':'기준금리·물가·고용·환율·GDP 추이','x-stk':'종목 검색·봉 차트·재무·ETF·관심 종목','x-news':'국내외 경제 뉴스·중요도·관련 자산','x-cal':'금리 결정·물가·고용 발표 일정','x-ai':'사실과 추론을 나눈 시장 분석·시나리오'};
function fsToggle(el){const on=!el.classList.contains('u2fs');el.classList.toggle('u2fs',on);document.body.style.overflow=on?'hidden':'';if(on){history.pushState({u2fs:1},'',location.href)}setTimeout(()=>{dispatchEvent(new Event('resize'));if(G){const w=$('#u2globe');G.width(w.clientWidth).height(w.clientHeight)}},60)}
addEventListener('keydown',e=>{if(e.key==='Escape'){const f=$('.u2fs');if(f){fsToggle(f)}}});
addEventListener('popstate',()=>{const f=$('.u2fs');if(f)fsToggle(f)});
function ctrPanel(c){const p=$('#u2cp');if(!p)return;const x=q(c[0]);const y=2026;const gdp=imfV('NGDP_RPCH',c[2],y),cpi=imfV('PCPIPCH',c[2],y),ur=imfV('LUR',c[2],y),gd=imfV('NGDPD',c[2],y);
  p.innerHTML=`<h4><span>${flag(c[2]==='KOR'?'KR':c[2]==='USA'?'US':'')} ${c[1]} · ${c[5]}</span><button aria-label="닫기">✕</button></h4>
   <div class="row"><span>${E(nmOf(c[0]))}</span><b>${x?nf(x.p,2):'—'}</b></div><div class="row"><span>하루 등락 (${E(x&&x.dt||'')})</span><b class="${cl(x&&x.pct)}" style="color:${x&&x.pct>=0?'#ff8a8c':'#8ab4ff'}!important">${x?sg(x.pct)+'%':'—'}</b></div>
   <div class="row"><span>1달 / 1년 등락</span><b>${x?sg(chgOver(x.s,30))+'% / '+sg(chgOver(x.s,365))+'%':'—'}</b></div>
   <div class="row"><span>2026 경제 성장률</span><b>${gdp!=null?nf(gdp,1)+'%':'자료 없음'}</b></div><div class="row"><span>2026 물가 상승률</span><b>${cpi!=null?nf(cpi,1)+'%':'자료 없음'}</b></div>
   <div class="row"><span>2026 실업률</span><b>${ur!=null?nf(ur,1)+'%':'자료 없음'}</b></div><div class="row"><span>경제 규모 GDP</span><b>${gd!=null?nf(gd/1000,2)+'조 달러':'자료 없음'}</b></div>
   <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><a class="u2chip" href="#x-mkt?c=${encodeURIComponent(c[0])}">증시 차트 →</a><a class="u2chip" href="#world">나라 비교 →</a><a class="u2chip" href="#globe">3D 지구본 →</a></div>
   <div class="src">증시: Yahoo Finance 종가(실시간 아님). 성장률·물가·실업률·GDP(Gross Domestic Product, 국내총생산): IMF(International Monetary Fund, 국제통화기금) 세계경제전망 2026년 10월판 추정치.${c[2]==='HKG'?' 홍콩은 IMF 표에 없어 경제 숫자가 비어 있어요.':''}</div>`;
  p.classList.add('on');p.querySelector('button').onclick=()=>p.classList.remove('on')}
function globePts(){if(!G)return;const val=c=>{if(gMode==='idx'){const x=q(c[0]);return x&&x.pct}return imfV(gMode==='gdp'?'NGDP_RPCH':'PCPIPCH',c[2],2026)};
  const lab=c=>{const v=val(c);return gMode==='idx'?`${c[1]} ${v==null?'':sg(v)+'%'}`:`${c[1]} ${v==null?'자료 없음':nf(v,1)+'%'}`};
  const col=c=>{const v=val(c);if(v==null)return'#94a3b8';if(gMode==='idx')return v>=0?'#ff5a5f':'#4d8dff';if(gMode==='gdp')return v>=2?'#34d399':v>=0?'#fbbf24':'#f87171';return v>3?'#f87171':v>=1?'#fbbf24':'#60a5fa'};
  G.pointsData(CTR).pointLat(c=>c[3]).pointLng(c=>c[4]).pointColor(col).pointAltitude(c=>{const v=val(c);return 0.02+Math.min(0.25,Math.abs(v||0)*(gMode==='idx'?0.06:0.03))}).pointRadius(0.55).pointLabel(c=>`<div style="background:rgba(8,20,50,.9);padding:6px 9px;border-radius:8px;font-size:12px;color:#fff">${E(lab(c))}<br><span style="color:#a8b8dc">${E(nmOf(c[0]))} · 누르면 자세히</span></div>`)
   .htmlElementsData(CTR).htmlLat(c=>c[3]).htmlLng(c=>c[4]).htmlAltitude(0.02).htmlElement(c=>{const v=val(c),d=document.createElement('div');d.className='u2gl';d.innerHTML=`<b>${E(c[1])}</b> <span style="color:${col(c)}">${v==null?'—':gMode==='idx'?sg(v)+'%':nf(v,1)+'%'}</span>`;d.style.pointerEvents='auto';d.style.cursor='pointer';d.onclick=()=>{ctrPanel(c);if(G){G.controls().autoRotate=false;G.pointOfView({lat:c[3],lng:c[4],altitude:1.7},900)}};return d})
   .ringsData(CTR).ringLat(c=>c[3]).ringLng(c=>c[4]).ringColor(c=>()=>col(c)).ringMaxRadius(3).ringPropagationSpeed(1.2).ringRepeatPeriod(1800);
  const lg=$('#u2hero .gtl');if(lg){let l=lg.querySelector('.lgd');if(!l){l=document.createElement('span');l.className='lgd';l.style.cssText='font-size:11.5px;color:#a8b8dc;align-self:center;margin-left:6px';lg.appendChild(l)}
    l.innerHTML=gMode==='idx'?'<b style="color:#ff5a5f">●</b> 오름 <b style="color:#4d8dff">●</b> 내림 · 높이 = 등락 크기':gMode==='gdp'?'<b style="color:#34d399">●</b> 2% 이상 <b style="color:#fbbf24">●</b> 0~2% <b style="color:#f87171">●</b> 마이너스':'<b style="color:#f87171">●</b> 3% 넘음 <b style="color:#fbbf24">●</b> 1~3% <b style="color:#60a5fa">●</b> 1% 아래'}}
function globeInit(){const my=TOK;const el=$('#u2globe');const go=()=>{if(my!==TOK||!el.isConnected)return;try{el.innerHTML='';
    G=Globe({animateIn:true})(el).width(el.clientWidth).height(el.clientHeight).backgroundColor('rgba(0,0,0,0)').globeImageUrl('econ/vendor/earth-blue-marble.jpg').bumpImageUrl('econ/vendor/earth-topology.png').showAtmosphere(true).atmosphereColor('#3b82f6').atmosphereAltitude(0.22)
     .onPointClick(c=>{ctrPanel(c);G.controls().autoRotate=false;G.pointOfView({lat:c[3],lng:c[4],altitude:1.7},900)});
    G.controls().autoRotate=true;G.controls().autoRotateSpeed=0.45;G.controls().enableZoom=true;G.pointOfView({lat:30,lng:120,altitude:2.1});globePts();
    const ro=new ResizeObserver(()=>{if(G&&el.isConnected)G.width(el.clientWidth).height(el.clientHeight)});ro.observe(el);
  }catch(e){el.innerHTML='<div class="glb">이 기기에서는 3D 지구본을 그릴 수 없어요 (WebGL 꺼짐). 아래 도시 버튼으로 볼 수 있어요.</div>'}};
  if(window.Globe)go();else{const s=document.createElement('script');s.src='econ/vendor/globe.gl.min.js';s.onload=go;s.onerror=()=>{el.innerHTML='<div class="glb">지구본 파일을 못 불러왔어요. 아래 도시 버튼으로 볼 수 있어요.</div>'};document.head.appendChild(s)}}
function globeStop(){if(G){try{G.pauseAnimation();G._destructor&&G._destructor()}catch(e){}G=null}}
/* ═════════ 화면 2. 경제 대시보드 ═════════ */
function kpi(t,lab,dp,h,sub){const x=q(t);if(!x)return`<div class="u2c u2k"><div class="l">${lab}</div><div class="v">—</div><div class="t">자료 없음</div></div>`;
  return`<div class="u2c u2k" data-h="${h||'#x-mkt?c='+encodeURIComponent(t)}"><div class="l"><span>${lab}</span><span>${E(sub||'')}</span></div><div class="v">${nf(x.p,dp)}${x.u&&x.u!=='%'&&x.u!=='원'?'':x.u==='%'?'<small>%</small>':x.u==='원'?'<small>원</small>':''}</div><div class="d ${cl(x.pct)}">${ar(x.pct)}${sg(x.ch,dp)} (${sg(x.pct)}%)</div>${spark(cut(x.s,90),x.pct==null?null:x.pct>=0)}<div class="t">${E(x.dt)} 종가</div></div>`}
function bokNow(){const B=(ED().bok||[]).slice().sort((a,b)=>a[0]<b[0]?-1:1);const L=B[B.length-1];return L?{v:L[1],d:L[0],n:B.length}:null}
function pgDash(m){const ev=events().filter(e=>e.d>=today()).slice(0,6);const bk=bokNow();const nx=events().find(e=>e.k==='rate'&&e.c==='KR'&&e.d>=today());const N=window.NWD||{};
  m.innerHTML=`<div class="u2h"><div><h1>경제 대시보드</h1><p>한눈에 보는 시장 흐름과 경제 상황 · 카드를 누르면 자세히</p></div>${asof()}</div>
  <div class="u2g g6">${kpi('^KS11','코스피',2)}${kpi('^KQ11','코스닥',2)}${kpi('^GSPC','S&P 500',2)}${kpi('^IXIC','나스닥',2)}${kpi('KRW=X','원/달러',1)}${kpi('^TNX','미국 10년 금리',3,null,'%')}</div>
  <div class="u2g g21"><div class="u2c"><h3><span>시장 추세 <small style="font-weight:400;color:#8a94a9;font-size:12px">시작일 = 100으로 맞춘 비교</small></span><span class="u2seg" id="dsr">${[['1달',30],['3달',90],['6달',180],['1년',365],['2년',0]].map(([n,d])=>`<button data-d="${d}" class="${d===180?'on':''}">${n}</button>`).join('')}</span></h3><div id="dsc"></div><div class="u2src">출처: Yahoo Finance 일별 종가 (실시간 아님)</div></div>
   <div class="u2c"><h3>금리·공포 <a href="#x-ind?k=rate">자세히 →</a></h3>
    <div class="u2ev" data-h="#x-ind?k=rate"><div class="dt">한국</div><div class="nm">기준금리 <b style="color:#1f5eff">${bk?nf(bk.v,2)+'%':'—'}</b><small>마지막 변경 ${E(bk&&bk.d)} · 다음 결정 ${nx?E(nx.d):'일정 없음'}</small></div></div>
    ${(()=>{const t=q('^TNX'),v=q('^VIX'),d=q('DX-Y.NYB');return`<div class="u2ev" data-h="#x-mkt?c=%5ETNX"><div class="dt">미국</div><div class="nm">10년 국채 금리 <b>${t?nf(t.p,3)+'%':'—'}</b><small>하루 ${t?sg(t.ch,3)+'%p':'—'} · ${E(t&&t.dt)}</small></div></div>
     <div class="u2ev" data-h="#x-mkt?c=%5EVIX"><div class="dt">공포</div><div class="nm">VIX(Volatility Index, 변동성 지수) <b>${v?nf(v.p,2):'—'}</b><small>${v?(v.p>=30?'매우 불안 (30 이상)':v.p>=20?'다소 불안 (20~30)':'차분함 (20 아래)'):''} · ${E(v&&v.dt)}</small></div></div>
     <div class="u2ev" data-h="#x-mkt?c=DX-Y.NYB"><div class="dt">달러</div><div class="nm">달러 인덱스 <b>${d?nf(d.p,2):'—'}</b><small>하루 ${d?sg(d.pct)+'%':'—'} · 6개 주요 통화 대비 달러 값</small></div></div>`})()}
    <div class="u2src">출처: 한국은행 기준금리 변경 목록, Yahoo Finance 종가</div></div></div>
  <div class="u2g g3"><div class="u2c"><h3>다가오는 경제 일정 <a href="#x-cal">전체 →</a></h3>${ev.length?ev.map(e=>`<div class="u2ev" data-h="#x-cal?d=${e.d}"><div class="dt">${md(e.d)}<br><small style="color:#8a94a9;font-weight:500">${E(e.tm)}</small></div><div class="nm">${flag(e.c)} ${E(e.n)}${imp(e.imp)}<small>${E(e.note||'')}</small></div></div>`).join(''):'<div class="u2empty">등록된 다가오는 일정이 없어요</div>'}<div class="u2src">한국 시간 · 출처: 한국은행·미국 연준·미국 노동통계국 공식 일정</div></div>
   <div class="u2c"><h3>핵심 뉴스 <a href="#x-news">더보기 →</a></h3>${N.head?`<div style="font-weight:700;font-size:14.5px;line-height:1.5;margin-bottom:6px">${E(N.head)}</div>`:''}${(N.three||[]).map(t=>`<div class="u2ev" style="cursor:default"><div class="nm" style="font-weight:500">• ${E(t)}</div></div>`).join('')||'<div class="u2empty">아침 정리 뉴스가 없어요</div>'}<div class="u2src">${E(N.at||'')} 아침 정리 (매일 06:50 자동 작성, 각 기사 출처는 뉴스 화면에)</div></div>
   <div class="u2c u2ai"><h3>AI 분석 요약 <span class="u2pill inf" style="background:rgba(255,255,255,.18);color:#fff">AI 정리 · 추론 포함</span></h3><div id="dsai"><p>불러오는 중…</p></div><a class="u2btn" href="#x-ai">자세히 보기 →</a></div></div>
  <div class="u2g g2"><div class="u2c" id="dspf"><h3>내 연습 투자 <a href="#x-pf">자세히 →</a></h3><div class="u2empty">불러오는 중…</div></div>
   <div class="u2c"><h3>오늘의 상승·하락 (국내 대형주) <a href="#x-stk">종목 분석 →</a></h3><div id="dsmv"></div></div></div>`;
  bindH(m);const drawC=d=>{const S=['^KS11','^GSPC','^IXIC'].map(t=>{const x=q(t);const s=cut(x?x.s:[],d);const b=s[0]&&s[0][1];return{n:nmOf(t),pts:s.map(p=>[p[0],p[1]/b*100])}});lineChart($('#dsc'),S,{h:250,ref:100,tfmt:v=>nf(v,1)})};
  drawC(180);$('#dsr').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#dsr button').forEach(x=>x.classList.toggle('on',x===b));drawC(+b.dataset.d)};
  const mv=Object.keys(ED().yh||{}).filter(isStock).map(q).filter(x=>x&&x.pct!=null).sort((a,b)=>b.pct-a.pct);const sh=[...mv.slice(0,4),...mv.slice(-4)];
  $('#dsmv').innerHTML=sh.length?`<table class="u2tb">${sh.map(x=>`<tr class="ck" data-h="#x-stk?c=${encodeURIComponent(x.t)}"><td class="u2nm">${E(x.n)}<small>${x.t.replace(/\..*/,'')}</small></td><td class="r">${nf(x.p)}원</td><td class="r ${cl(x.pct)}">${ar(x.pct)}${sg(x.pct)}%</td></tr>`).join('')}</table><div class="u2src">${E(sh[0].dt)} 종가 기준 · 출처 Yahoo Finance</div>`:'<div class="u2empty">자료 없음</div>';bindH($('#dsmv'));
  const my=TOK;getJSON('econ/news/brief.json',30).then(b=>{if(my!==TOK)return;const el=$('#dsai');if(!el)return;el.innerHTML=b&&b.headline?`<p>${E(b.headline)}</p><div class="u2src">${E(b.at)} AI 아침 브리핑 (뉴스·영상을 모아 요약한 글, 해석이 섞여 있어요)</div>`:'<p>오늘 AI 요약을 못 불러왔어요. 잠시 뒤 다시 열어 주세요.</p>'});
  getJSON('econ/fc/macro.json',30).then(M=>{if(my!==TOK)return;const el=$('#dspf');if(!el)return;if(!M||!M.stats){el.innerHTML='<h3>내 연습 투자</h3><div class="u2err">연습 계좌 자료를 못 불러왔어요.</div>';return}const s=M.stats;
    el.innerHTML=`<h3><span>내 연습 투자 <span class="u2pill prac">연습 · 진짜 돈 아님</span></span><a href="#x-pf">자세히 →</a></h3><div class="u2stk"><span class="p">${nf(s.equity)}<small style="font-size:15px">원</small></span><span class="${cl(s.ret)}" style="font-weight:700">${ar(s.ret)}${sg(s.ret)}%</span></div><div id="dspfc" style="margin-top:8px"></div><div class="u2src">거시 연습 투자 엔진 · ${E(M.at)} 기준 · 시작 ${E(M.start)} · 1억 원으로 시작</div>`;
    lineChart($('#dspfc'),[{n:'연습 계좌 평가액',pts:(M.eq||[]).map(x=>[x[0].slice(0,10)+(x[0].length>10?'T'+x[0].slice(11)+':00':''),x[1]])}],{h:130,area:true,won:1,tfmt:v=>nf(v)+'원'})})}
function bindH(r){(r||document).querySelectorAll('[data-h]').forEach(x=>{if(x._b)return;x._b=1;x.addEventListener('click',e=>{if(e.target.closest('a'))return;e.stopPropagation();location.hash=x.dataset.h})})}
/* ═════════ 화면 3. 글로벌 시장 동향 ═════════ */
const MK={idx:{n:'주가지수',l:[['^KS11','아시아'],['^KQ11','아시아'],['^N225','아시아'],['^HSI','아시아'],['000001.SS','아시아'],['^TWII','아시아'],['^GSPC','미국'],['^IXIC','미국'],['^DJI','미국'],['^SOX','미국'],['^FTSE','유럽'],['^GDAXI','유럽']]},
 fx:{n:'환율',l:[['KRW=X','원화'],['EURKRW=X','원화'],['JPYKRW=X','원화'],['CNYKRW=X','원화'],['DX-Y.NYB','달러']]},
 cm:{n:'원자재',l:[['GC=F','귀금속'],['SI=F','귀금속'],['PL=F','귀금속'],['HG=F','산업 금속'],['CL=F','에너지'],['BZ=F','에너지'],['NG=F','에너지'],['ZW=F','곡물'],['ZC=F','곡물']]},
 rt:{n:'금리',l:[['^IRX','미국'],['^FVX','미국'],['^TNX','미국'],['^TYX','미국'],['^VIX','변동성']]}};
let mkCat='idx',mkSel=null,mkD=365;
function pgMkt(m){const c=params().get('c');if(c){for(const k in MK)if(MK[k].l.some(x=>x[0]===c)){mkCat=k;break}mkSel=[c]}
  if(!mkSel)mkSel=['^KS11','^GSPC','^N225'];const N=window.NWD||{};
  m.innerHTML=`<div class="u2h"><div><h1>글로벌 시장 동향</h1><p>세계 증시·환율·원자재·금리를 한곳에서 · 이름을 누르면 아래 비교 차트에 더해져요</p></div>${asof()}</div>
  <div class="u2g g32"><div class="u2c"><div class="u2tabs" id="mkt">${Object.entries(MK).map(([k,v])=>`<button data-k="${k}" class="${k===mkCat?'on':''}">${v.n}</button>`).join('')}</div><div id="mktb"></div><div class="u2src">하루 = 바로 전 거래일 대비, 1달·1년 = 그만큼 전 종가 대비 · 출처 Yahoo Finance 종가 (실시간 아님)</div></div>
   <div class="u2c"><h3>상승·하락 현황 <small style="font-weight:400;color:#8a94a9;font-size:12px">하루 등락</small></h3><div id="mkbar"></div></div></div>
  <div class="u2g"><div class="u2c"><h3><span>글로벌 시장 비교 <small style="font-weight:400;color:#8a94a9;font-size:12px">시작일 = 100 · 최대 4개</small></span><span class="u2seg" id="mkr">${[['1달',30],['3달',90],['6달',180],['1년',365],['2년',0]].map(([n,d])=>`<button data-d="${d}" class="${d===mkD?'on':''}">${n}</button>`).join('')}</span></h3><div id="mkchips" style="margin-bottom:8px;display:flex;gap:6px;flex-wrap:wrap"></div><div id="mkc"></div></div></div>
  <div class="u2g"><div class="u2c"><h3>시장 이슈 <a href="#x-news">경제 뉴스 →</a></h3>${[...(N.mk||[]),...(N.world||[])].slice(0,4).map(nwItem).join('')||'<div class="u2empty">뉴스 없음</div>'}</div></div>`;
  const tb=()=>{const L=MK[mkCat].l;$('#mktb').innerHTML=`<table class="u2tb"><thead><tr><th>이름</th><th class="hm">구분</th><th class="r">현재(종가)</th><th class="r">하루</th><th class="r hm">1달</th><th class="r">1년</th><th class="hm">3달 흐름</th></tr></thead><tbody>${L.map(([t,g])=>{const x=q(t);if(!x)return'';const a=chgOver(x.s,30),y=chgOver(x.s,365);
      return`<tr class="ck" data-t="${E(t)}"><td class="u2nm">${mkSel.includes(t)?'✓ ':''}${E(x.n)}<small>${E(x.u||'')} ${E(x.dt||'')}</small></td><td class="hm">${E(g)}</td><td class="r">${nf(x.p,dpOf(t))}</td><td class="r ${cl(x.pct)}">${x.pct==null?'—':ar(x.pct)+sg(x.pct)+'%'}</td><td class="r hm ${cl(a)}">${a==null?'—':sg(a)+'%'}</td><td class="r ${cl(y)}">${y==null?'—':sg(y)+'%'}</td><td class="hm">${spark(cut(x.s,90))}</td></tr>`}).join('')}</tbody></table>`;
    $$('#mktb tr[data-t]').forEach(r=>r.onclick=()=>{const t=r.dataset.t;if(mkSel.includes(t))mkSel=mkSel.filter(x=>x!==t);else{mkSel.push(t);if(mkSel.length>4)mkSel.shift()}tb();cmp()});
    const xs=L.map(([t])=>q(t)).filter(x=>x&&x.pct!=null).sort((a,b)=>b.pct-a.pct),mx=Math.max(...xs.map(x=>Math.abs(x.pct)),0.01);
    $('#mkbar').innerHTML=xs.map(x=>`<div style="display:grid;grid-template-columns:110px 1fr 62px;gap:8px;align-items:center;padding:6px 0;font-size:13px;cursor:pointer" data-h="#x-mkt?c=${encodeURIComponent(x.t)}"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${E(x.n)}</span><span style="position:relative;height:14px;background:#f1f4f9;border-radius:4px"><i style="position:absolute;top:0;bottom:0;${x.pct>=0?'left:50%':'right:50%'};width:${Math.abs(x.pct)/mx*50}%;background:${x.pct>=0?'#e5383b':'#1f6feb'};border-radius:4px"></i><i style="position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:#b8c2d6"></i></span><b class="${cl(x.pct)}" style="text-align:right">${sg(x.pct)}%</b></div>`).join('')+`<div class="u2src">오름 ${xs.filter(x=>x.pct>0).length}개 · 내림 ${xs.filter(x=>x.pct<0).length}개</div>`;bindH($('#mkbar'))};
  const cmp=()=>{$('#mkchips').innerHTML=mkSel.map((t,i)=>`<span class="u2chip" data-x="${E(t)}" style="border-color:${COLH[i]};color:#0f1b33;background:#fff"><b style="color:${COLH[i]}">●</b> ${E(nmOf(t))} ✕</span>`).join('')||'<span style="color:#8a94a9;font-size:13px">위 표에서 이름을 눌러 더하세요</span>';
    $$('#mkchips [data-x]').forEach(c=>c.onclick=()=>{mkSel=mkSel.filter(x=>x!==c.dataset.x);tb();cmp()});
    lineChart($('#mkc'),mkSel.map(t=>{const x=q(t);const s=cut(x?x.s:[],mkD);const b=s[0]&&s[0][1];return{n:nmOf(t),pts:s.map(p=>[p[0],p[1]/b*100])}}),{h:300,ref:100,tfmt:v=>nf(v,1)})};
  $('#mkt').onclick=e=>{const b=e.target.closest('button');if(!b)return;mkCat=b.dataset.k;$$('#mkt button').forEach(x=>x.classList.toggle('on',x===b));tb()};
  $('#mkr').onclick=e=>{const b=e.target.closest('button');if(!b)return;mkD=+b.dataset.d;$$('#mkr button').forEach(x=>x.classList.toggle('on',x===b));cmp()};
  tb();cmp();if(c)setTimeout(()=>$('#mkc')&&$('#mkc').scrollIntoView({behavior:'smooth',block:'center'}),80)}
/* ═════════ 화면 4. 내 자산·포트폴리오 ═════════ */
const CLC={'주식':'#257de0','채권':'#00b894','현물':'#f2a600','부동산':'#6a4ce2','코인':'#f47230','현금':'#c3ccdb'};
let pfSrc='macro';
async function pfLoad(src){
  if(src==='macro'){const M=await getJSON('econ/fc/macro.json',10);if(!M)return{err:'연습 투자 엔진 자료(econ/fc/macro.json)를 못 불러왔어요. 인터넷 연결을 확인하거나 잠시 뒤 다시 열어 주세요.'};
    const nm=c=>(M.names&&M.names[c]&&M.names[c][0])||c,kd=(c,o)=>(M.names&&M.names[c]&&M.names[c][1])||'주식';const H={};
    for(const o of M.open||[])for(const h of o.hold||[]){const k=h.c;const r=H[k]||(H[k]={n:nm(k),c:k,k:kd(k),q:0,cost:0,val:0,rule:o.name});r.q+=h.q;r.cost+=h.q*h.px;r.val+=h.q*(h.now||h.px)}
    const holds=Object.values(H).map(r=>Object.assign(r,{avg:r.cost/r.q,now:r.val/r.q,ret:(r.val/r.cost-1)*100})).sort((a,b)=>b.val-a.val);
    const tx=[];for(const o of M.open||[])tx.push({d:o.date,s:'매수',n:o.name,a:o.cost,why:(o.path||[]).join(' → ')});for(const o of M.closed||[])tx.push({d:o.out||o.end||o.date,s:'매도',n:o.name,a:o.val||o.cost,why:o.res!=null?'수익률 '+sg(o.res)+'%':(o.why_out||'')});
    tx.sort((a,b)=>a.d<b.d?1:-1);const s=M.stats||{};
    return{t:'거시 연습 투자 엔진',badge:'prac',bd:'연습 · 진짜 돈 아님',tot:s.equity,init:1e8,ret:s.ret,cash:M.cash,holds,eq:(M.eq||[]).map(x=>[x[0].replace(' ','T')+':00',x[1]]),tx,asof:M.at,src:'경제 프로그램 서버의 연습 엔진(3시간마다 자동, econ/fc/macro.json). 1억 원으로 '+M.start+' 시작. 가격은 마지막 종가.'}}
  if(src==='stock'||src==='coin'){const k=src==='stock'?'tr-acct-stock':'tr-acct-coin',a=LS.get(k,null);if(!a||a.cash==null)return{err:`아직 ${src==='stock'?'주식':'코인'} 연습 계좌를 쓴 적이 없어요. <a class="u2a" href="#${src==='stock'?'kstock':'coin'}">${src==='stock'?'주식 매매':'코인 거래소'} 화면</a>에서 연습 주문을 하면 여기 나와요 (각 1,000만 원으로 시작).`};
    let px={},note='';if(src==='coin'){const mk=Object.keys(a.pos||{});if(mk.length){try{const r=await fetch('https://api.bithumb.com/v1/ticker?markets='+mk.join(','),{signal:AbortSignal.timeout(5000)});const j=await r.json();for(const x of j)px[x.market]=x.trade_price;note='코인 값: 빗썸 공개 시세(지금 값)'}catch(e){note='⚠ 코인 지금 값을 못 받아 산 값으로 계산했어요'}}}
    else{for(const s in a.pos){const x=q(s);if(x)px[s]=x.p}note='주식 값: 마지막 종가(실시간 아님)'}
    const holds=Object.entries(a.pos||{}).map(([s,p])=>{const now=px[s]||p.avg;return{n:src==='coin'?s.replace('KRW-',''):nmOf(s),c:s,k:src==='coin'?'코인':'주식',q:p.q,avg:p.avg,now,val:p.q*now,ret:(now/p.avg-1)*100}}).sort((x,y)=>y.val-x.val);
    const tot=a.cash+holds.reduce((s,h)=>s+h.val,0);const tx=(a.hist||[]).slice(0,60).map(h=>({d:new Date(h.t).toISOString().slice(0,16).replace('T',' '),s:h.side==='sell'?'매도':'매수',n:src==='coin'?h.sym.replace('KRW-',''):nmOf(h.sym),a:h.price*h.qty,why:(h.pl!=null?'손익 '+sg(h.pl,0)+'원 · ':'')+(h.why||'')}));
    return{t:src==='stock'?'주식 연습 계좌':'코인 연습 계좌',badge:'prac',bd:'연습 · 진짜 돈 아님',tot,init:a.init,ret:(tot/a.init-1)*100,cash:a.cash,holds,eq:null,tx,asof:'이 기기에 저장된 계좌',src:'이 브라우저에 저장된 연습 계좌. '+note}}
  if(src==='kiwoom'){const U=(localStorage.getItem('kw-srv')||'http://127.0.0.1:8787').replace(/\/+$/,'');let a;try{const r=await fetch(U+'/account',{signal:AbortSignal.timeout(4000)});a=await r.json()}catch(e){return{err:'키움 계좌는 맥북에서 도는 주문 프로그램(127.0.0.1:8787)을 통해서만 볼 수 있어요. 지금 이 기기에서 연결이 안 돼요 (맥북이 아니거나 프로그램이 꺼짐). <a class="u2a" href="#kiwoom">내 계좌 (키움) 화면</a>에서 자세한 상태를 볼 수 있어요.'}}
    if(!a||!a.ok)return{err:'키움 계좌를 못 불러왔어요: '+E(a&&a.err||'알 수 없는 오류')+' <a class="u2a" href="#kiwoom">내 계좌 화면 →</a>'};const cash=a.cash||{};const cv=Math.max(0,cash.d2||cash.entr||0);
    const holds=(a.rows||[]).map(r=>({n:r.name,c:r.code,k:'주식',q:r.qty,avg:r.avg,now:r.eval/(r.qty||1),val:r.eval,ret:r.rt})).sort((x,y)=>y.val-x.val);
    return{t:'키움 실제 계좌',badge:'live',bd:'진짜 돈',tot:a.asset||(a.eval+cv),init:null,ret:a.rt,cash:cv,holds,eq:null,tx:[],asof:new Date(a.t||Date.now()).toLocaleString('ko-KR'),src:'키움증권 REST API (맥북 주문 프로그램 경유). 거래 내역은 내 계좌 화면의 체결 탭에서 보세요.'}}}
async function pgPf(m){const my=TOK;
  m.innerHTML=`<div class="u2h"><div><h1>내 자산·포트폴리오</h1><p>내 계좌의 자산 현황과 수익률 · 연습 계좌와 진짜 계좌를 구분해서 보여 줘요</p></div></div>
  <div class="u2tabs" id="pft">${[['macro','거시 연습 엔진 (1억)'],['stock','주식 연습 계좌'],['coin','코인 연습 계좌'],['kiwoom','키움 실제 계좌']].map(([k,n])=>`<button data-k="${k}" class="${k===pfSrc?'on':''}">${n}</button>`).join('')}</div><div id="pfb"><div class="u2empty">불러오는 중…</div></div>`;
  $('#pft').onclick=e=>{const b=e.target.closest('button');if(!b)return;pfSrc=b.dataset.k;$$('#pft button').forEach(x=>x.classList.toggle('on',x===b));draw()};
  async function draw(){const b=$('#pfb');b.innerHTML='<div class="u2empty">불러오는 중…</div>';const P=await pfLoad(pfSrc);if(my!==TOK||!b.isConnected)return;if(P.err){b.innerHTML=`<div class="u2err">${P.err}</div>`;return}
    const by={};for(const h of P.holds)by[h.k]=(by[h.k]||0)+h.val;if(P.cash>0)by['현금']=P.cash;const parts=Object.entries(by).map(([n,v])=>({n,v,c:CLC[n]||'#94a3b8'})).sort((a,b)=>b.v-a.v);
    b.innerHTML=`<div class="u2g g21"><div class="u2c"><h3><span>${E(P.t)} <span class="u2pill ${P.badge}">${E(P.bd)}</span></span><span style="font-size:12px;color:#8a94a9;font-weight:400">${E(P.asof)} 기준</span></h3>
      <div class="u2stk"><span class="p">${nf(P.tot)}<small style="font-size:16px">원</small></span><span class="${cl(P.ret)}" style="font-weight:700;font-size:16px">${ar(P.ret)}${sg(P.ret)}%${P.init?` (${sg(P.tot-P.init,0)}원)`:''}</span></div>
      <div style="font-size:13px;color:#5b6782;margin-top:4px">${P.init?`시작 금액 ${nf(P.init)}원 · `:''}현금 ${nf(P.cash)}원 · 종목 ${P.holds.length}개</div>
      <div id="pfc" style="margin-top:10px"></div><div class="u2src">${E(P.src)}</div></div>
     <div class="u2c"><h3>자산군별 비중</h3>${parts.length?donut(parts):'<div class="u2empty">담긴 자산이 없어요</div>'}</div></div>
    <div class="u2g"><div class="u2c"><h3>종목별 평가액과 수익률</h3>${P.holds.length?`<table class="u2tb"><thead><tr><th>종목</th><th class="hm">구분</th><th class="r">수량</th><th class="r hm">산 값(평균)</th><th class="r">지금 값</th><th class="r">평가액</th><th class="r">수익률</th></tr></thead><tbody>${P.holds.map(h=>`<tr class="ck" data-h="${/^\d{6}$/.test(h.c)?'#x-stk?c='+h.c+'.KS':(q(h.c)?'#x-stk?c='+encodeURIComponent(h.c):'')}"><td class="u2nm">${E(h.n)}<small>${E(h.c)}${h.rule?' · '+E(h.rule):''}</small></td><td class="hm"><span class="u2pill">${E(h.k)}</span></td><td class="r">${nf(h.q,h.q%1?4:0)}</td><td class="r hm">${nf(h.avg)}</td><td class="r">${nf(h.now)}</td><td class="r"><b>${nf(h.val)}</b></td><td class="r ${cl(h.ret)}">${sg(h.ret)}%</td></tr>`).join('')}</tbody></table>`:'<div class="u2empty">지금 가진 종목이 없어요 (전부 현금)</div>'}</div></div>
    <div class="u2g"><div class="u2c"><h3>거래 및 자산 변동 내역</h3>${P.tx.length?`<table class="u2tb"><thead><tr><th>날짜</th><th>구분</th><th>내용</th><th class="r">금액</th><th class="hm">메모</th></tr></thead><tbody>${P.tx.slice(0,40).map(t=>`<tr><td>${E(t.d)}</td><td class="${t.s==='매수'?'up':'dn'}">${t.s}</td><td>${E(t.n)}</td><td class="r">${nf(t.a)}원</td><td class="hm" style="color:#5b6782;font-size:12.5px">${E(t.why)}</td></tr>`).join('')}</tbody></table>`:'<div class="u2empty">거래 내역이 없어요</div>'}
     <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><a class="u2btn w" href="#fc">예측 검증 →</a><a class="u2btn w" href="#perf">🏆 성과표 →</a><a class="u2btn w" href="#kiwoom">키움 내 계좌 →</a><a class="u2btn w" href="#screen">자동 매매 →</a></div></div></div>`;bindH(b);
    if(P.eq&&P.eq.length>1)lineChart($('#pfc'),[{n:'평가액',pts:P.eq}],{h:200,area:true,won:1,tfmt:v=>nf(v)+'원'});else $('#pfc').innerHTML='<div class="u2empty" style="padding:8px">자산 변동 그래프는 날짜별 기록이 있는 계좌(거시 연습 엔진)에서만 그려요</div>'}
  draw()}
/* ═════════ 화면 5. 경제 지표 ═════════ */
function fmS(k){return((ED().fm||{})[k]||[]).filter(x=>x[1]!=null)}
function yoy(s){const o=[];const m=new Map(s);for(const[d,v]of s){const p=(+d.slice(0,4)-1)+d.slice(4);if(m.has(p))o.push([d,(v/m.get(p)-1)*100])}return o}
function bokSeries(){const B=(ED().bok||[]).slice().sort((a,b)=>a[0]<b[0]?-1:1);if(!B.length)return[];const o=[];for(let i=0;i<B.length;i++){o.push([B[i][0],B[i][1]]);const nx=B[i+1]?B[i+1][0]:today();o.push([new Date(new Date(nx).getTime()-864e5).toISOString().slice(0,10),B[i][1]])}return o}
const toD=s=>s.map(x=>[x[0].length===7?x[0]+'-01':x[0],x[1]]);
const IMFy=(k,c)=>{const o=imfV;const d=(((ED().imf||{})[k]||{}).d||{})[c]||{};return Object.keys(d).sort().map(y=>[y+'-07-01',d[y]])};
function INDS(){return{
 rate:{n:'한국 기준금리',u:'%',dp:2,s:bokSeries(),src:'한국은행 「기준금리 추이」 변경일 목록',d:'한국은행이 정하는 정책 금리. 대출·예금 이자의 기준이에요.'},
 bond:{n:'국채 10년 금리 (한국)',u:'%',dp:2,s:toD(fmS('IRLTLT01KRM156N')),src:'OECD 자료 (미국 세인트루이스 연준 FRED 재배포, 월평균)',d:'나라가 10년 동안 빌리는 돈의 이자. 집 대출 금리와 같이 움직여요.'},
 us10:{n:'미국 10년 국채 금리',u:'%',dp:3,s:(q('^TNX')||{s:[]}).s,src:'Yahoo Finance 종가 (CBOE 지수)',d:'세계 돈값의 기준. 오르면 성장주·집값에 부담이에요.'},
 cpi:{n:'물가 상승률 (한국, 연간)',u:'%',dp:1,s:IMFy('PCPIPCH','KOR'),src:'IMF 세계경제전망 2026년 10월 (2026~ 은 추정치)',d:'장바구니 물건값이 1년 전보다 몇 % 올랐나. 한국은행 목표 2%.',note:'월별 소비자물가 자료(FRED)는 2023년 11월에서 끊겨 연간 IMF 자료를 써요.'},
 job:{n:'실업률 (한국, 월)',u:'%',dp:1,s:toD(fmS('LRHUTTTTKRM156S')),src:'OECD 자료 (FRED 재배포, 계절 조정)',d:'일할 생각이 있는 사람 100명 중 일자리를 못 구한 사람 수.'},
 emp:{n:'고용률 15~64세 (한국, 월)',u:'%',dp:1,s:toD(fmS('LREM64TTKRM156S')),src:'OECD 자료 (FRED 재배포)',d:'일할 나이 사람 중 실제 일하는 사람 비율. 높을수록 좋아요.'},
 fx:{n:'원/달러 환율',u:'원',dp:1,s:(q('KRW=X')||{s:[]}).s,src:'Yahoo Finance 종가',d:'1달러를 사려면 몇 원이 드나. 오르면 수입품이 비싸지고 수출 기업은 유리해요.'},
 fxm:{n:'원/달러 환율 (월평균, 장기)',u:'원',dp:1,s:toD(fmS('EXKOUS')),src:'미국 연준 H.10 (FRED)',d:'1981년부터의 월평균 환율.'},
 gdp:{n:'GDP 성장률 (한국, 연간)',u:'%',dp:1,s:IMFy('NGDP_RPCH','KOR'),src:'IMF 세계경제전망 2026년 10월 (2026~ 은 추정치)',d:'GDP(Gross Domestic Product, 국내총생산)는 한 해 나라 안에서 만든 모든 것의 값. 성장률은 그게 얼마나 늘었나.'},
 gdpus:{n:'GDP 성장률 (미국, 연간)',u:'%',dp:1,s:IMFy('NGDP_RPCH','USA'),src:'IMF 세계경제전망 2026년 10월',d:'미국 경제 성장률.'},
 house:{n:'집값 지수 (한국, 실질)',u:'',dp:1,s:toD(fmS('QKRR628BIS')),src:'국제결제은행 BIS 주택가격 (FRED 재배포, 2010=100, 물가 뺀 값)',d:'물가를 빼고 본 집값. 100보다 크면 2010년보다 비싸요.'}}}
const IGRP=[['all','전체'],['rate','금리',['rate','bond','us10']],['cpi','물가',['cpi','house']],['job','고용',['job','emp']],['fx','환율',['fx','fxm']],['gdp','성장',['gdp','gdpus']]];
let indSel='rate',indCmp=null,indD=0;
function pgInd(m){const k=params().get('k');const I=INDS();if(k){const g=IGRP.find(x=>x[0]===k);indSel=g&&g[2]?g[2][0]:(I[k]?k:indSel)}
  const card=(k,lab)=>{const o=I[k];const s=o.s;if(!s.length)return`<div class="u2c u2k"><div class="l">${lab}</div><div class="v">—</div><div class="t">자료 없음</div></div>`;const L=s[s.length-1];let P=null;for(let i=s.length-2;i>=0;i--){if(s[i][1]!==L[1]||k!=='rate'){P=s[i];break}}
    const ch=P?L[1]-P[1]:null;const est=(k==='cpi'||k==='gdp')&&+L[0].slice(0,4)>=2026;let LL=L;if(k==='cpi'||k==='gdp'){const y=new Date().getFullYear();LL=s.find(x=>+x[0].slice(0,4)===y)||L;const pp=s.find(x=>+x[0].slice(0,4)===y-1);P=pp}
    const c2=P?LL[1]-P[1]:null;return`<div class="u2c u2k ${indSel===k?'on':''}" data-k="${k}" style="${indSel===k?'box-shadow:0 0 0 2px #1f5eff':''}"><div class="l"><span>${lab}</span></div><div class="v">${nf(LL[1],o.dp)}<small>${o.u}</small></div><div class="d ${cl(c2)}">${c2==null?'':ar(c2)+sg(c2,o.dp)+(o.u==='%'?'%p':o.u)} <span style="color:#8a94a9;font-weight:500">${k==='rate'?'지난 변경 대비':'이전 대비'}</span></div>${spark(s.slice(-24).map(x=>x[1]),c2==null?null:c2>=0)}<div class="t">${E(k==='rate'?bokNow().d+' 결정':LL[0].slice(0,k==='cpi'||k==='gdp'?4:7))}${est||(k==='cpi'||k==='gdp')&&+LL[0].slice(0,4)>=2026?' · 추정치':''}</div></div>`};
  m.innerHTML=`<div class="u2h"><div><h1>경제 지표</h1><p>주요 경제지표와 지표 추이 · 카드를 누르면 아래 그래프가 바뀌어요</p></div><span class="u2asof">각 지표마다 기준 날짜가 달라요 · 카드 아래 날짜 확인</span></div>
  <div class="u2g g5">${card('rate','기준금리 (한국)')}${card('cpi','물가 상승률 (한국)')}${card('job','실업률 (한국)')}${card('fx','환율 (원/달러)')}${card('gdp','GDP 성장률 (한국)')}</div>
  <div class="u2g g21"><div class="u2c"><div class="u2tabs" id="igt">${IGRP.slice(1).map(([g,n,l])=>`<button data-g="${g}" class="${l.includes(indSel)?'on':''}">${n}</button>`).join('')}</div>
    <div id="igl" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"></div>
    <h3><span id="ign"></span><span class="u2seg" id="igr">${[['5년',1825],['10년',3650],['20년',7300],['전체',0]].map(([n,d])=>`<button data-d="${d}" class="${d===indD?'on':''}">${n}</button>`).join('')}</span></h3>
    <div id="igc"></div><div class="u2src" id="igs"></div>
    <div style="margin-top:10px;font-size:13px">비교할 지표: <select id="igcmp" style="font:inherit;font-size:13px;padding:4px 8px;border-radius:8px;border:1px solid #e4e9f2"><option value="">없음</option>${Object.entries(I).map(([k,o])=>`<option value="${k}">${E(o.n)}</option>`).join('')}</select> <small style="color:#8a94a9">단위가 같은 것(%·%끼리)만 한 그래프에 그려요. 다르면 아래 따로 그려요.</small></div><div id="igc2" style="margin-top:8px"></div></div>
   <div class="u2c"><h3>이 지표 뜻</h3><div id="igd" style="font-size:14px;line-height:1.7"></div><h3 style="margin-top:16px">경제 지표 일정 <a href="#x-cal">캘린더 →</a></h3>${events().filter(e=>e.d>=today()&&(e.k==='rate'||e.k==='cpi'||e.k==='job')).slice(0,5).map(e=>`<div class="u2ev" data-h="#x-cal?d=${e.d}"><div class="dt">${md(e.d)}</div><div class="nm">${flag(e.c)} ${E(e.n)}${imp(e.imp)}</div></div>`).join('')}
    <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><a class="u2btn w" href="#home">지표 타일 전체 →</a><a class="u2btn w" href="#charts">그래프 겹쳐 보기 →</a><a class="u2btn w" href="#world">나라 비교 →</a></div></div></div>`;
  bindH(m);$$('#m .u2k[data-k]').forEach(c=>c.onclick=()=>{indSel=c.dataset.k;pgInd(m)});
  const lst=()=>{const g=IGRP.find(x=>x[2]&&x[2].includes(indSel));$('#igl').innerHTML=g[2].map(k=>`<span class="u2chip" data-k="${k}" style="${k===indSel?'background:#1f5eff;color:#fff':''}">${E(I[k].n)}</span>`).join('');$$('#igl [data-k]').forEach(c=>c.onclick=()=>{indSel=c.dataset.k;lst();draw()})};
  const draw=()=>{const o=I[indSel];$('#ign').textContent=o.n+(o.u?' ('+o.u+')':'');$('#igs').innerHTML='출처: '+E(o.src)+(o.note?'<br>⚠ '+E(o.note):'');$('#igd').innerHTML=`<b>${E(o.n)}</b><br>${E(o.d)}`;
    const cut2=s=>{if(!indD||!s.length)return s;const c=new Date(new Date(today()).getTime()-indD*864e5).toISOString().slice(0,10);return s.filter(x=>x[0]>=c)};
    const c2=indCmp&&I[indCmp];const same=c2&&c2.u===o.u;lineChart($('#igc'),[{n:o.n,pts:cut2(o.s)},...(same?[{n:c2.n,pts:cut2(c2.s)}]:[])],{h:260,area:!same,tfmt:v=>nf(v,o.dp)+o.u});
    if(c2&&!same)lineChart($('#igc2'),[{n:c2.n,pts:cut2(c2.s),c:COLH[1]}],{h:180,tfmt:v=>nf(v,c2.dp)+c2.u});else $('#igc2').innerHTML=''};
  $('#igt').onclick=e=>{const b=e.target.closest('button');if(!b)return;indSel=IGRP.find(x=>x[0]===b.dataset.g)[2][0];$$('#igt button').forEach(x=>x.classList.toggle('on',x===b));lst();draw()};
  $('#igr').onclick=e=>{const b=e.target.closest('button');if(!b)return;indD=+b.dataset.d;$$('#igr button').forEach(x=>x.classList.toggle('on',x===b));draw()};
  $('#igcmp').value=indCmp||'';$('#igcmp').onchange=e=>{indCmp=e.target.value||null;draw()};lst();draw()}
/* ═════════ 화면 6. 주식·ETF 분석 ═════════ */
let stk='005930.KS',stD=180,stTab='fin';
async function pgStk(m){const c=params().get('c');if(c&&(ED().yh||{})[c])stk=c;const my=TOK;if(LS.get('u2-watch',null)==null)LS.set('u2-watch',['005930.KS','000660.KS','035420.KS','373220.KS']);const W=LS.get('u2-watch',[]);
  const x=q(stk);const isE=ETF.includes(stk);
  m.innerHTML=`<div class="u2h"><div><h1>주식·ETF 분석</h1><p>종목을 찾아 주가·거래량·재무를 보고 관심 종목으로 담아요</p></div>${asof()}</div>
  <div class="u2c" style="margin-bottom:16px;position:relative"><input id="sts" placeholder="종목명 또는 코드 입력 (예: 삼성전자, 000660, 리츠)" style="width:100%;box-sizing:border-box;border:1px solid #e4e9f2;border-radius:12px;padding:12px 14px;font:inherit;font-size:16px" autocomplete="off"><div id="stsr" style="display:none;position:absolute;left:18px;right:18px;top:64px;background:#fff;border:1px solid #e4e9f2;border-radius:12px;box-shadow:0 16px 40px rgba(15,27,51,.14);max-height:320px;overflow:auto;z-index:20"></div></div>
  <div class="u2g g21"><div class="u2c"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start"><div><div style="font-size:18px;font-weight:800">${E(nmOf(stk))} <small style="font-size:13px;color:#8a94a9;font-weight:500">${E(stk.replace(/\.(KS|KQ)$/,''))}${isE?' · ETF':''}</small></div>
     <div class="u2stk" style="margin-top:4px"><span class="p">${x?nf(x.p,dpOf(stk)):'—'}${/\.(KS|KQ)$/.test(stk)?'<small style="font-size:16px">원</small>':''}</span><span class="${cl(x&&x.pct)}" style="font-weight:700">${x?ar(x.pct)+sg(x.ch,dpOf(stk))+' ('+sg(x.pct)+'%)':''}</span></div><div style="font-size:12px;color:#8a94a9">${E(x&&x.dt)} 종가 · 실시간 아님</div></div>
     <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button class="u2star ${W.includes(stk)?'on':''}" id="stw">${W.includes(stk)?'★ 관심 종목':'☆ 관심 종목 담기'}</button><span class="u2seg" id="str">${[['1달',30],['3달',90],['6달',180],['1년',365],['2년',0]].map(([n,d])=>`<button data-d="${d}" class="${d===stD?'on':''}">${n}</button>`).join('')}</span></div></div>
    <div id="stc" style="margin-top:10px"></div><div class="u2src" id="stsrc"></div>
    <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><a class="u2btn w" href="#kstock">키움식 차트·연습 주문 →</a><a class="u2btn w" href="#screen">자동 매매 →</a><a class="u2btn w" href="https://finance.naver.com/item/main.naver?code=${E(stk.replace(/\..*/,''))}" target="_blank" rel="noopener">네이버 증권 ↗</a></div></div>
   <div class="u2c"><h3>관심 종목 <span class="lk" style="font-size:12px">${W.length}개</span></h3><div id="stwl"></div><div class="u2src">이 기기에 저장 · 마지막 종가 기준</div></div></div>
  <div class="u2g g21"><div class="u2c"><div class="u2tabs" id="stt">${[['fin','주요 재무'],['perf','기간 성과'],['etf','ETF 구성·성과']].map(([k,n])=>`<button data-k="${k}" class="${k===stTab?'on':''}">${n}</button>`).join('')}</div><div id="stb"></div></div>
   <div class="u2c u2ai"><h3>AI 종목 점검 <span class="u2pill" style="background:rgba(255,255,255,.18);color:#fff">사실 숫자 → 추론</span></h3><div id="stai"></div></div></div>`;
  bindH(m);
  const wl=()=>{const W2=LS.get('u2-watch',[]);$('#stwl').innerHTML=W2.length?W2.map(t=>{const y=q(t);return`<div class="u2wl" data-t="${E(t)}"><span class="u2nm">${E(nmOf(t))}<small>${E(t.replace(/\..*/,''))}</small></span><span style="text-align:right">${y?nf(y.p,dpOf(t)):'—'}<br><b class="${cl(y&&y.pct)}" style="font-size:12px">${y?sg(y.pct)+'%':''}</b></span><button class="x" data-x="${E(t)}" aria-label="빼기">✕</button></div>`}).join(''):'<div class="u2empty">☆ 버튼으로 종목을 담아 보세요</div>';
    $$('#stwl [data-t]').forEach(r=>r.onclick=e=>{if(e.target.closest('[data-x]')){LS.set('u2-watch',LS.get('u2-watch',[]).filter(z=>z!==e.target.dataset.x));wl();return}location.hash='#x-stk?c='+encodeURIComponent(r.dataset.t)})};wl();
  $('#stw').onclick=()=>{let W2=LS.get('u2-watch',[]);W2=W2.includes(stk)?W2.filter(z=>z!==stk):[...W2,stk];LS.set('u2-watch',W2);$('#stw').classList.toggle('on',W2.includes(stk));$('#stw').textContent=W2.includes(stk)?'★ 관심 종목':'☆ 관심 종목 담기';wl()};
  const si=$('#sts'),sr=$('#stsr');si.oninput=()=>{const v=si.value.trim().toLowerCase();if(!v){sr.style.display='none';return}const L=Object.keys(ED().yh||{}).filter(t=>isStock(t)||ETF.includes(t)).filter(t=>(nmOf(t)+' '+t+' '+(ED().yh[t].m.n||'')).toLowerCase().includes(v)).slice(0,10);
    sr.innerHTML=L.length?L.map(t=>`<a href="#x-stk?c=${encodeURIComponent(t)}" style="display:flex;justify-content:space-between;padding:10px 14px;color:#0f1b33;text-decoration:none;border-bottom:1px solid #f1f4f9"><span>${E(nmOf(t))} <small style="color:#8a94a9">${E(t.replace(/\..*/,''))}</small></span><small style="color:#8a94a9">${ETF.includes(t)?'ETF':'주식'}</small></a>`).join(''):'<div class="u2empty">이 프로그램에 자료가 있는 종목 중엔 없어요. 키움 전체 종목은 <a class="u2a" href="#kstock">주식 매매</a>에서 찾을 수 있어요.</div>';sr.style.display='block'};
  si.onkeydown=e=>{if(e.key==='Enter'){const a=sr.querySelector('a');if(a)location.hash=a.getAttribute('href')}if(e.key==='Escape')sr.style.display='none'};document.addEventListener('click',e=>{if(!e.target.closest('#sts,#stsr'))sr.style.display='none'},{once:true});
  const drawC=async()=>{const el=$('#stc');await loadYo();if(my!==TOK||!el.isConnected)return;const yo=(ED().yo||{})[stk];const days=stD;
    if(yo&&yo.length>5&&(days&&days<=365)){const c0=new Date(new Date(yo[yo.length-1][0]).getTime()-days*864e5).toISOString().slice(0,10);candle(el,yo.filter(r=>r[0]>=c0),{h:330,dp:dpOf(stk)});$('#stsrc').textContent='봉 차트·거래량: Yahoo Finance 일봉 (1년치, 매일 갱신) · 빨강 = 오른 날, 파랑 = 내린 날'}
    else{lineChart(el,[{n:nmOf(stk),pts:cut(x?x.s:[],days)}],{h:300,area:true,tfmt:v=>nf(v,dpOf(stk))});$('#stsrc').textContent='종가 선 그래프: Yahoo Finance (이 종목·기간은 봉·거래량 자료가 없어 종가만 그려요)'}};
  $('#str').onclick=e=>{const b=e.target.closest('button');if(!b)return;stD=+b.dataset.d;$$('#str button').forEach(z=>z.classList.toggle('on',z===b));drawC()};drawC();
  const tabs=()=>{const b=$('#stb');if(stTab==='fin'){const code=stk.replace(/\..*/,'');if(window.FN&&/^\d{6}$/.test(code)&&FN.has({code})){b.innerHTML=`<div class="u2fin">${FN.card({code,name:nmOf(stk)})}</div>`}else b.innerHTML=`<div class="u2empty">${isE?'ETF는 재무제표 대신 "ETF 구성·성과" 탭을 보세요.':'이 종목은 정리된 재무 자료가 아직 없어요.'} <a class="u2a" href="https://finance.naver.com/item/coinfo.naver?code=${E(code)}" target="_blank" rel="noopener">네이버 증권 재무 ↗</a></div>`}
    else if(stTab==='perf'){const P=[['1주',7],['1달',30],['3달',90],['6달',180],['1년',365],['2년',730]];const s=x?x.s:[];const hi=s.length?Math.max(...cut(s,365).map(z=>z[1])):null,lo=s.length?Math.min(...cut(s,365).map(z=>z[1])):null;
      b.innerHTML=`<table class="u2tb"><thead><tr>${P.map(p=>`<th class="r">${p[0]}</th>`).join('')}</tr></thead><tbody><tr>${P.map(p=>{const v=chgOver(s,p[1]);return`<td class="r ${cl(v)}"><b>${v==null?'—':sg(v)+'%'}</b></td>`}).join('')}</tr></tbody></table><div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:12px;font-size:13.5px"><span>1년 최고 <b>${nf(hi,dpOf(stk))}</b></span><span>1년 최저 <b>${nf(lo,dpOf(stk))}</b></span><span>최고 대비 <b class="${cl(x&&hi?x.p/hi-1:null)}">${x&&hi?sg((x.p/hi-1)*100)+'%':'—'}</b></span></div><div class="u2src">종가 기준 계산 · 출처 Yahoo Finance</div>`}
    else{b.innerHTML=`<table class="u2tb"><thead><tr><th>ETF</th><th class="hm">운용사 · 담은 것</th><th class="r">종가</th><th class="r">1달</th><th class="r">1년</th></tr></thead><tbody>${ETF.map(t=>{const y=q(t),i=ETFI[t]||[];if(!y)return'';return`<tr class="ck" data-h="#x-stk?c=${encodeURIComponent(t)}"><td class="u2nm">${E(nmOf(t))}</td><td class="hm" style="font-size:12.5px;color:#5b6782">${E(i[0])} · ${E(i[1])} ${i[2]?`<a class="u2a" href="${E(i[2])}" target="_blank" rel="noopener" onclick="event.stopPropagation()">구성 종목 ↗</a>`:''}</td><td class="r">${nf(y.p,dpOf(t))}</td><td class="r ${cl(chgOver(y.s,30))}">${sg(chgOver(y.s,30))}%</td><td class="r ${cl(chgOver(y.s,365))}">${sg(chgOver(y.s,365))}%</td></tr>`}).join('')}</tbody></table><div class="u2src">ETF(Exchange Traded Fund, 상장지수펀드) 구성 종목 표는 무료로 매일 받을 공개 자료가 없어서, 운용사 공식 페이지로 연결해요 (가짜 비중을 만들지 않음).</div>`;bindH(b)}};
  $('#stt').onclick=e=>{const bt=e.target.closest('button');if(!bt)return;stTab=bt.dataset.k;$$('#stt button').forEach(z=>z.classList.toggle('on',z===bt));tabs()};if(isE&&stTab==='fin')stTab='etf',$$('#stt button').forEach(z=>z.classList.toggle('on',z.dataset.k==='etf'));tabs();
  /* AI 종목 점검: 숫자(사실) 먼저, 해석(추론)은 따로 */
  const s=x?x.s:[];const m1=chgOver(s,30),y1=chgOver(s,365);const ma=n=>{const a=s.slice(-n);return a.length===n?a.reduce((t,z)=>t+z[1],0)/n:null};const m20=ma(20),m60=ma(60),k1=chgOver((q('^KS11')||{}).s,30);
  const facts=[x?`종가 ${nf(x.p,dpOf(stk))} (${x.dt})`:null,m1!=null?`1달 ${sg(m1)}% · 같은 기간 코스피 ${sg(k1)}%`:null,y1!=null?`1년 ${sg(y1)}%`:null,m20&&m60?`20일 평균 ${nf(m20,dpOf(stk))} · 60일 평균 ${nf(m60,dpOf(stk))}`:null].filter(Boolean);
  const inf=[];if(m20&&m60&&x){inf.push(x.p>m20&&m20>m60?'값이 20일·60일 평균보다 위 → 단기 오름 흐름(상승 추세)에 가까워요.':x.p<m20&&m20<m60?'값이 20일·60일 평균보다 아래 → 내림 흐름(하락 추세)에 가까워요.':'평균선이 엇갈려 방향이 뚜렷하지 않아요.')}
  if(m1!=null&&k1!=null)inf.push(m1-k1>3?'최근 1달 시장보다 강했어요.':m1-k1<-3?'최근 1달 시장보다 약했어요.':'최근 1달 시장과 비슷하게 움직였어요.');
  $('#stai').innerHTML=`<div class="u2fact" style="border-color:#86efac"><span class="u2pill fact">사실 데이터</span>${facts.map(f=>`<p style="color:#fff">${E(f)}</p>`).join('')||'<p style="color:#fff">자료 없음</p>'}</div><div class="u2inf" style="border-color:#c4b5fd"><span class="u2pill inf">추론</span>${inf.map(f=>`<p style="color:#e6ecff">${E(f)}</p>`).join('')||'<p style="color:#e6ecff">판단할 자료가 부족해요.</p>'}</div><div class="u2src">평균선 비교로 만든 단순 해석이에요. 사라·팔라는 권유가 아니에요.</div>`}
/* ═════════ 화면 7. 경제 뉴스 ═════════ */
const KW_LINK=[[/금리|연준|FOMC|금통위|기준금리/,'기준금리','#x-ind?k=rate'],[/물가|CPI|인플레/,'물가','#x-ind?k=cpi'],[/환율|달러|원화|엔화/,'원/달러','#x-mkt?c=KRW%3DX'],[/반도체|하이닉스|삼성전자|마이크론|엔비디아/,'삼성전자','#x-stk?c=005930.KS'],[/하이닉스|HBM/,'SK하이닉스','#x-stk?c=000660.KS'],[/유가|원유|석유|OPEC/,'WTI 원유','#x-mkt?c=CL%3DF'],[/금값|금 가격|골드/,'금','#x-mkt?c=GC%3DF'],[/S&P|나스닥|다우|뉴욕 증시|미국 증시/,'S&P 500','#x-mkt?c=%5EGSPC'],[/코스피|코스닥|국내 증시|외국인/,'코스피','#x-mkt?c=%5EKS11'],[/일본|닛케이|일본은행/,'닛케이','#x-mkt?c=%5EN225'],[/중국|위안|상하이/,'상하이 종합','#x-mkt?c=000001.SS'],[/고용|실업|일자리/,'실업률','#x-ind?k=job'],[/부동산|집값|아파트|경매/,'부동산','#re'],[/비트코인|코인|가상자산/,'코인','#coin'],[/GDP|성장률/,'GDP 성장률','#x-ind?k=gdp'],[/현대차|자동차/,'현대차','#x-stk?c=005380.KS'],[/조선|한화오션/,'HD한국조선해양','#x-stk?c=009540.KS']];
function links(t){const o=[],seen=new Set();for(const[r,n,h]of KW_LINK)if(r.test(t)&&!seen.has(n)){seen.add(n);o.push(`<a class="u2chip" href="${h}">${E(n)}</a>`)}return o.slice(0,4).join('')}
function nwItem(x){return`<div class="u2nw"><div class="th">${E(x.e||'📰')}</div><div class="bd"><a class="t" href="${E(x.u||'#')}" target="_blank" rel="noopener">${E(x.t)}</a>${x.s?`<div class="s">${E(x.s)}</div>`:''}<div class="m"><span>${E(x.src||'')}</span>${links((x.t||'')+' '+(x.s||''))}</div></div></div>`}
let nwCat='all',nwSort='imp';
async function pgNews(m){const my=TOK;const N=window.NWD||{};
  m.innerHTML=`<div class="u2h"><div><h1>경제 뉴스</h1><p>가장 중요한 경제 뉴스를 빠르게 · 제목을 누르면 원문, 파란 칩을 누르면 관련 자산·지표로 가요</p></div><span class="u2asof">아침 정리 ${E(N.at||'')} · 기사 모음 <span id="nwat">…</span></span></div>
  <div class="u2tabs" id="nwt">${[['all','전체'],['mk','시장'],['kr','국내 경제·정책'],['world','세계'],['ai','AI·기업'],['tech','산업·기술'],['yt','경제 영상']].map(([k,n])=>`<button data-k="${k}" class="${k===nwCat?'on':''}">${n}</button>`).join('')}<span style="flex:1"></span><span class="u2seg" id="nws"><button data-s="imp" class="${nwSort==='imp'?'on':''}">중요도순</button><button data-s="new" class="${nwSort==='new'?'on':''}">최신순</button></span></div>
  <div class="u2g g12" id="nwg" style="align-items:start"><div class="u2big" style="position:sticky;top:76px"><span class="u2pill" style="background:rgba(255,255,255,.18);color:#fff;align-self:flex-start">오늘의 핵심 · ${E(N.at||'')}</span><h2>${E(N.head||'오늘 아침 정리가 아직 없어요')}</h2>${(N.three||[]).map(t=>`<p>• ${E(t)}</p>`).join('')}<div class="m">매일 06:50 자동 정리 · 기사별 출처는 오른쪽 목록</div></div>
   <div class="u2c"><h3 id="nwh">뉴스</h3><div id="nwl"><div class="u2empty">불러오는 중…</div></div></div></div>`;
  const [F,B]=await Promise.all([getJSON('econ/news/feed.json',20),getJSON('econ/news/brief.json',30)]);if(my!==TOK)return;$('#nwat').textContent=F&&F.at?F.at:'못 불러옴';
  const imp3=(x,v)=>Object.assign({},x,{w:v});
  const L={mk:(N.mk||[]).map(x=>imp3(Object.assign({d:N.at},x),3)),kr:(N.kr||[]).map(x=>imp3(Object.assign({d:N.at},x),3)),world:(N.world||[]).map(x=>imp3(Object.assign({d:N.at},x),3)),
    ai:[...((B&&B.top)||[]).filter(x=>x.type==='ai').map(x=>({t:x.t,s:x.why,u:x.u,src:x.src,d:x.d,w:2.5,e:'🤖'})),...((F&&F.ai)||[]).map(x=>({t:x.tk||x.t,u:x.u,src:x.src,d:x.d,w:Math.min(2,(x.n||1)*0.5+(x.w||0)/10),e:'🤖'}))],
    tech:((F&&F.tech)||[]).map(x=>({t:x.tk||x.t,u:x.u,src:(x.kd?x.kd+' · ':'')+x.src,d:x.d,w:Math.min(2,(x.n||1)*0.5+(x.w||0)/10),e:'🔬'})),
    yt:((F&&F.yt)||[]).slice(0,80).map(x=>({t:x.t,u:x.u,src:'▶ '+x.ch+(x.g==='구독'?' (내 구독)':''),d:x.d,w:(x.g==='구독'?1.5:1)+Math.min(1,(x.views||0)/1e5),e:'▶️'}))};
  const draw=()=>{let a=nwCat==='all'?[...L.mk,...L.kr,...L.world,...L.ai.slice(0,30),...L.tech.slice(0,30)]:L[nwCat]||[];
    a=a.slice().sort((x,y)=>nwSort==='imp'?(y.w-x.w)||((y.d||'')>(x.d||'')?1:-1):((y.d||'')>(x.d||'')?1:-1));
    $('#nwh').innerHTML=`<span>${E($('#nwt button.on').textContent)} 뉴스 <small style="font-weight:400;color:#8a94a9;font-size:12px">${a.length}건</small></span>${!F?'<span class="u2err" style="padding:3px 8px;font-size:12px">기사 모음 불러오기 실패</span>':''}`;
    $('#nwl').innerHTML=a.slice(0,30).map(x=>{const lv=x.w>=3?'<span class="u2pill live">핵심</span>':x.w>=2?'<span class="u2pill prac">중요</span>':'';return`<div class="u2nw"><div class="th">${E(x.e||'📰')}</div><div class="bd"><a class="t" href="${E(x.u||'#')}" target="_blank" rel="noopener">${E(x.t)}</a>${x.s?`<div class="s">${E(x.s)}</div>`:''}<div class="m">${lv}<span>${E(x.src||'')}</span><span>${E(x.d||'')}</span>${links((x.t||'')+' '+(x.s||''))}</div></div></div>`}).join('')||'<div class="u2empty">이 분류에 뉴스가 없어요</div>'+
     '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><a class="u2btn w" href="#nx">뉴스·유튜브·AI 기업 전체 →</a><a class="u2btn w" href="#news">세계 뉴스 지도 →</a></div>'};
  $('#nwt').onclick=e=>{const b=e.target.closest('button[data-k]');if(!b)return;nwCat=b.dataset.k;$$('#nwt button[data-k]').forEach(x=>x.classList.toggle('on',x===b));draw()};
  $('#nws').onclick=e=>{const b=e.target.closest('button');if(!b)return;nwSort=b.dataset.s;$$('#nws button').forEach(x=>x.classList.toggle('on',x===b));draw()};draw()}
/* ═════════ 화면 8. 경제 캘린더 ═════════ */
let calM=null,calSel=null,calF='all';
function pgCal(m){const d0=params().get('d');if(d0){calSel=d0;calM=d0.slice(0,7)}if(!calM)calM=today().slice(0,7);if(!calSel)calSel=today();
  const ALL=events();const F=e=>calF==='all'||(calF==='kr'?e.c==='KR':e.c!=='KR');const fav=LS.get('u2-calfav',[]);
  const[y,mo]=calM.split('-').map(Number);const first=new Date(Date.UTC(y,mo-1,1)),sd=first.getUTCDay(),dim=new Date(Date.UTC(y,mo,0)).getUTCDate();const cells=[];for(let i=0;i<42;i++){const dt=new Date(Date.UTC(y,mo-1,1-sd+i)).toISOString().slice(0,10);cells.push(dt)}
  const evOf=d=>ALL.filter(e=>e.d===d&&F(e));const sel=evOf(calSel);
  const up=ALL.filter(e=>e.d>=today()&&F(e)).slice(0,8);
  m.innerHTML=`<div class="u2h"><div><h1>경제 캘린더</h1><p>주요 경제 이벤트를 미리 확인 · 시각은 모두 한국 시간</p></div><span class="u2asof">공식 발표 일정만 표시 · 예상치는 무료 공개 자료가 없어 비워 둠</span></div>
  <div class="u2tabs" id="cft">${[['all','전체'],['kr','국내'],['world','해외']].map(([k,n])=>`<button data-k="${k}" class="${k===calF?'on':''}">${n}</button>`).join('')}</div>
  <div class="u2g g32"><div class="u2c"><h3><button class="u2star" data-mv="-1">‹</button><span style="font-size:18px">${y}년 ${mo}월</span><span><button class="u2star" data-mv="0">오늘</button> <button class="u2star" data-mv="1">›</button></span></h3>
    <div class="u2cal">${['일','월','화','수','목','금','토'].map(d=>`<div class="hd">${d}</div>`).join('')}${cells.map(dt=>{const es=evOf(dt);return`<div class="dy ${dt.slice(0,7)!==calM?'ot':''} ${dt===today()?'td':''} ${dt===calSel?'sel':''}" data-d="${dt}"><b>${+dt.slice(8)}</b>${es.slice(0,2).map(e=>`<span class="e ${e.c==='KR'?'k':e.imp>=3?'h':''}">${E(e.n.replace(/^(미국|한국은행) /,''))}</span>`).join('')}${es.length>2?`<span class="mo">+${es.length-2}</span>`:''}</div>`}).join('')}</div>
    <div class="u2lg" style="margin-top:10px"><span><i style="background:#0b7a3e"></i>국내</span><span><i style="background:#a34400"></i>해외 중요(●●●)</span><span><i style="background:#1c3e9c"></i>해외 기타</span></div></div>
   <div class="u2c"><h3>${md(calSel)} 일정 <span class="lk">${sel.length}건</span></h3>${sel.length?sel.map(e=>evCard(e,fav)).join(''):'<div class="u2empty">이날은 등록된 일정이 없어요</div>'}
    <h3 style="margin-top:18px">다가오는 주요 일정</h3>${up.map(e=>`<div class="u2ev" data-d2="${e.d}"><div class="dt">${md(e.d)}<br><small style="color:#8a94a9;font-weight:500">${E(e.tm)}</small></div><div class="nm">${flag(e.c)} ${E(e.n)}${imp(e.imp)}${fav.includes(e.d+e.n)?' ⭐':''}</div></div>`).join('')}
    <div class="u2src">출처: <a href="${E(U2CAL.src.bok[1])}" target="_blank" rel="noopener">한국은행</a> · <a href="${E(U2CAL.src.fomc[1])}" target="_blank" rel="noopener">미국 연준</a> · <a href="${E(U2CAL.src.bls[1])}" target="_blank" rel="noopener">미국 노동통계국</a>. 발표 기관이 날짜를 바꿀 수 있어요.</div></div></div>`;
  m.querySelectorAll('[data-d]').forEach(c=>c.onclick=()=>{calSel=c.dataset.d;if(c.dataset.d.slice(0,7)!==calM)calM=c.dataset.d.slice(0,7);history.replaceState(null,'','#x-cal?d='+calSel);pgCal(m)});
  m.querySelectorAll('[data-d2]').forEach(c=>c.onclick=()=>{calSel=c.dataset.d2;calM=calSel.slice(0,7);history.replaceState(null,'','#x-cal?d='+calSel);pgCal(m)});
  m.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>{const v=+b.dataset.mv;if(!v){calM=today().slice(0,7);calSel=today()}else{const d=new Date(Date.UTC(y,mo-1+v,1));calM=d.toISOString().slice(0,7)}history.replaceState(null,'','#x-cal');pgCal(m)});
  $('#cft').onclick=e=>{const b=e.target.closest('button');if(!b)return;calF=b.dataset.k;pgCal(m)};
  m.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>{let f=LS.get('u2-calfav',[]);const k=b.dataset.fav;f=f.includes(k)?f.filter(x=>x!==k):[...f,k];LS.set('u2-calfav',f);pgCal(m)});
  m.querySelectorAll('[data-ics]').forEach(b=>b.onclick=()=>{const e=ALL.find(x=>x.d+x.n===b.dataset.ics);if(e)ics(e)})}
function evCard(e,fav){const k=e.d+e.n,past=e.d<today();const r=e.res;
  return`<div class="u2c" style="padding:12px;margin-bottom:8px;box-shadow:none;border-color:#e4e9f2"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14px">${flag(e.c)} ${E(e.n)}</b>${imp(e.imp)}</div>
   <div style="font-size:12.5px;color:#5b6782;margin-top:4px">${E(e.d)} ${E(e.tm)} (한국 시간) · ${E(e.note||'')}</div>
   <table class="u2tb" style="margin-top:6px"><tr><th>발표 결과</th><th>예상치</th><th>이전</th></tr><tr><td>${r?`<b>${nf(r.v,2)}${r.u}</b> <span class="${r.v>r.p?'up':r.v<r.p?'dn':'fl'}">${r.txt}</span>`:past?'<span style="color:#8a94a9">이 프로그램에 결과 자료 없음 (출처 링크에서 확인)</span>':'<span style="color:#8a94a9">발표 전</span>'}</td><td style="color:#8a94a9">자료 없음</td><td>${r?nf(r.p,2)+r.u:'—'}</td></tr></table>
   <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button class="u2star ${fav.includes(k)?'on':''}" data-fav="${E(k)}">${fav.includes(k)?'⭐ 관심 일정':'☆ 관심 일정'}</button>${past?'':`<button class="u2star" data-ics="${E(k)}">📅 내 캘린더에 추가</button>`}${e.src?`<a class="u2star" style="text-decoration:none;color:inherit" href="${E(e.src[1])}" target="_blank" rel="noopener">출처 ↗</a>`:''}</div></div>`}
function ics(e){const[h,mi]=(e.tm||'09:00').split(':').map(Number);const st=new Date(Date.UTC(+e.d.slice(0,4),+e.d.slice(5,7)-1,+e.d.slice(8,10),(h%24)-9,mi||0));const f=d=>d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';const en=new Date(st.getTime()+30*6e4);
  const t=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//econ//KO','BEGIN:VEVENT','UID:'+e.d+'-'+encodeURIComponent(e.n).slice(0,40)+'@econ','DTSTAMP:'+f(new Date()),'DTSTART:'+f(st),'DTEND:'+f(en),'SUMMARY:'+e.n,'DESCRIPTION:'+(e.note||'')+(e.src?' 출처 '+e.src[1]:''),'BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:'+e.n,'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/calendar'}));a.download=e.d+'_'+e.n.replace(/[^\w가-힣]+/g,'_').slice(0,30)+'.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
/* ═════════ 화면 9. AI 경제 전략가 ═════════ */
let aiSort='win';
async function pgAi(m){const my=TOK;
  const k=q('^KS11'),s=q('^GSPC'),n=q('^IXIC'),fx=q('KRW=X'),t10=q('^TNX'),vix=q('^VIX'),gd=q('GC=F'),oil=q('CL=F'),cu=q('HG=F');
  const facts=[k&&`코스피 ${nf(k.p,2)} · 하루 ${sg(k.pct)}% · 1달 ${sg(chgOver(k.s,30))}% · 1년 ${sg(chgOver(k.s,365))}%`,s&&`S&P 500 ${nf(s.p,2)} · 하루 ${sg(s.pct)}% · 1달 ${sg(chgOver(s.s,30))}%`,n&&`나스닥 ${nf(n.p,2)} · 1달 ${sg(chgOver(n.s,30))}%`,
    fx&&`원/달러 ${nf(fx.p,1)}원 · 1달 ${sg(chgOver(fx.s,30))}%`,t10&&`미국 10년 금리 ${nf(t10.p,3)}% · 1달 전보다 ${sg(t10.p-((cut(t10.s,30)[0]||[0,t10.p])[1]),3)}%p`,vix&&`VIX 공포지수 ${nf(vix.p,2)}`,gd&&`금 ${nf(gd.p,1)}달러 · 1달 ${sg(chgOver(gd.s,30))}%`,oil&&`WTI 원유 ${nf(oil.p,2)}달러 · 1달 ${sg(chgOver(oil.s,30))}%`].filter(Boolean);
  const mov=Object.keys(ED().yh||{}).map(q).filter(x=>x&&x.s.length>20).map(x=>Object.assign(x,{m1:chgOver(x.s,30)})).filter(x=>x.m1!=null).sort((a,b)=>Math.abs(b.m1)-Math.abs(a.m1)).slice(0,6);
  const R=[];const add=(lv,t,s,h)=>R.push({lv,t,s,h});
  if(vix)vix.p>=30?add('h','시장이 매우 불안해요',`VIX ${nf(vix.p,1)} (30 이상이면 큰 흔들림)`,'#x-mkt?c=%5EVIX'):vix.p>=20?add('m','시장 불안이 조금 커졌어요',`VIX ${nf(vix.p,1)} (20~30)`,'#x-mkt?c=%5EVIX'):add('l','시장 불안은 낮은 편',`VIX ${nf(vix.p,1)} (20 아래)`,'#x-mkt?c=%5EVIX');
  if(t10)t10.p>=4.75?add('h','미국 장기 금리가 높아요',`10년 금리 ${nf(t10.p,2)}% · 높으면 성장주·집값·대출에 부담`,'#x-mkt?c=%5ETNX'):t10.p>=4.25?add('m','미국 장기 금리가 다소 높아요',`10년 금리 ${nf(t10.p,2)}%`,'#x-mkt?c=%5ETNX'):add('l','미국 장기 금리 부담은 작은 편',`10년 금리 ${nf(t10.p,2)}%`,'#x-mkt?c=%5ETNX');
  if(fx)fx.p>=1450?add('h','원화가 많이 약해요',`원/달러 ${nf(fx.p,0)}원 · 수입 물가·외국인 매도 부담`,'#x-mkt?c=KRW%3DX'):fx.p>=1380?add('m','원화가 약한 편',`원/달러 ${nf(fx.p,0)}원`,'#x-mkt?c=KRW%3DX'):add('l','환율 부담은 작은 편',`원/달러 ${nf(fx.p,0)}원`,'#x-mkt?c=KRW%3DX');
  if(oil){const o1=chgOver(oil.s,30);o1>=15?add('h','유가가 빠르게 올랐어요',`WTI 1달 ${sg(o1)}% · 물가를 다시 올릴 수 있어요`,'#x-mkt?c=CL%3DF'):o1>=7?add('m','유가가 오르는 중',`WTI 1달 ${sg(o1)}%`,'#x-mkt?c=CL%3DF'):add('l','유가 급등은 없어요',`WTI 1달 ${sg(o1)}%`,'#x-mkt?c=CL%3DF')}
  if(k){const hi=Math.max(...cut(k.s,365).map(z=>z[1])),dd=(k.p/hi-1)*100;dd<=-20?add('h','코스피가 1년 최고점보다 크게 내려와 있어요',`최고 대비 ${sg(dd)}% (20% 넘게 빠지면 약세장)`,'#x-mkt?c=%5EKS11'):dd<=-10?add('m','코스피가 조정 구간',`1년 최고 대비 ${sg(dd)}%`,'#x-mkt?c=%5EKS11'):add('l','코스피는 1년 최고점 가까이',`최고 대비 ${sg(dd)}%`,'#x-mkt?c=%5EKS11')}
  if(gd&&cu){const r1=chgOver(cu.s,30)-chgOver(gd.s,30);r1<-5?add('m','금이 구리보다 강해요 (경기 걱정 신호)',`1달: 구리 ${sg(chgOver(cu.s,30))}% vs 금 ${sg(chgOver(gd.s,30))}%`,'#x-mkt?c=HG%3DF'):null}
  R.sort((a,b)=>'hml'.indexOf(a.lv)-'hml'.indexOf(b.lv));
  m.innerHTML=`<div class="u2h"><div><h1>AI 경제 전략가</h1><p>숫자로 확인된 <span class="u2pill fact">사실</span>과 그걸로 만든 <span class="u2pill inf">추론·전망</span>을 나눠서 보여 줘요</p></div>${asof()}</div>
  <div class="u2g g21"><div class="u2c u2ai"><h3>시장 종합 분석</h3><div id="aib"><p>AI 브리핑 불러오는 중…</p></div>
    <div class="u2fact" style="border-color:#86efac;margin-top:12px"><span class="u2pill fact">사실 데이터 · 종가</span>${facts.map(f=>`<p style="color:#fff;font-size:13px;margin:3px 0">${E(f)}</p>`).join('')}</div><a class="u2btn" href="#today">🧭 오늘의 판단 (원래 화면) →</a></div>
   <div class="u2c"><h3>시나리오별 전망 <span class="u2pill inf">추론</span></h3><div id="aisc"><div class="u2empty">연습 엔진 자료 불러오는 중…</div></div></div></div>
  <div class="u2g g3"><div class="u2c"><h3>주요 경제 변화 <small style="font-weight:400;color:#8a94a9;font-size:12px">최근 1달 크게 움직인 것</small></h3>${mov.map(x=>`<div class="u2ev" data-h="${isStock(x.t)||ETF.includes(x.t)?'#x-stk?c=':'#x-mkt?c='}${encodeURIComponent(x.t)}"><div class="dt ${cl(x.m1)}" style="min-width:64px">${sg(x.m1,1)}%</div><div class="nm">${E(x.n)}<small>${E(x.dt)} 종가 ${nf(x.p,dpOf(x.t))}</small></div></div>`).join('')}<div class="u2src"><span class="u2pill fact">사실</span> Yahoo Finance 종가로 계산</div></div>
   <div class="u2c"><h3>위험 요인 점검 <span class="u2pill inf">규칙으로 판정</span></h3>${R.map(r=>`<div class="u2risk" data-h="${r.h}" style="cursor:pointer"><span class="lv ${r.lv}">${r.lv==='h'?'높음':r.lv==='m'?'보통':'낮음'}</span><div class="tx"><b>${E(r.t)}</b><small>${E(r.s)}</small></div></div>`).join('')}<div class="u2src">기준(예: VIX 20·30, 원/달러 1,380·1,450)은 흔히 쓰는 경험 기준이에요. 숫자는 사실, "높음·낮음"은 판정이에요.</div></div>
   <div class="u2c"><h3>자산 배분 참고 <span class="u2pill prac">연습 엔진</span></h3><div id="aial"><div class="u2empty">불러오는 중…</div></div></div></div>
  <div class="u2g"><div class="u2c"><h3><span>투자 전략 비교 <small style="font-weight:400;color:#8a94a9;font-size:12px">과거에 같은 신호가 떴을 때 4주 성과 (되돌려 보기)</small></span><span class="u2seg" id="aiso"><button data-s="win" class="${aiSort==='win'?'on':''}">이긴 비율순</button><button data-s="avg" class="${aiSort==='avg'?'on':''}">평균 수익순</button><button data-s="n" class="${aiSort==='n'?'on':''}">횟수순</button></span></h3><div id="aist"></div>
   <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><a class="u2btn w" href="#fc">🔮 예측 검증 →</a><a class="u2btn w" href="#botpro">자동 매매 실험실 →</a><a class="u2btn w" href="#perf">🏆 성과표 →</a></div></div></div>
  <div class="u2warn" style="margin-top:16px">이 화면은 공부·연습용 정리예요. 투자 권유가 아니고, 과거 성과가 앞으로를 보장하지 않아요. 진짜 돈 주문은 대표님이 직접 켤 때만 나가요.</div>`;
  bindH(m);
  const [B,M]=await Promise.all([getJSON('econ/news/brief.json',30),getJSON('econ/fc/macro.json',10)]);if(my!==TOK)return;
  $('#aib').innerHTML=B&&B.headline?`<span class="u2pill inf" style="background:rgba(255,255,255,.18);color:#fff">AI 요약 · ${E(B.at)}</span><p style="margin-top:8px">${E(B.headline)}</p>`:'<div class="u2err">오늘 AI 브리핑을 못 불러왔어요 (econ/news/brief.json).</div>';
  if(!M||!M.rules){$('#aisc').innerHTML=$('#aial').innerHTML=$('#aist').innerHTML='<div class="u2err">연습 투자 엔진 자료(econ/fc/macro.json)를 못 불러왔어요.</div>';return}
  const on=M.rules.filter(r=>r.on),opn=(M.open||[]);const base=opn.find(o=>o.exp&&o.exp.n>0);const ex=base?base.exp:(on.find(r=>r.bt&&r.bt.n)||{}).bt;
  if(ex&&ex.n){const nm=base?base.name:on.find(r=>r.bt&&r.bt.n).name;const sc=[['낙관','📈','#e8f7ef','#0b7a3e',ex.p75,'과거 같은 신호 뒤 상위 25% 결과'],['기준','⚖️','#eaf1ff','#1f5eff',ex.avg,'과거 같은 신호 뒤 평균'],['비관','📉','#ffe9e9','#c0262d',ex.p25,'과거 같은 신호 뒤 하위 25% 결과']];
    $('#aisc').innerHTML=`<div style="font-size:13px;color:#5b6782;margin-bottom:6px">지금 켜진 신호: <b style="color:#0f1b33">${E(nm)}</b></div>`+sc.map(s=>`<div class="u2sc"><span class="ic" style="background:${s[2]};color:${s[3]}">${s[1]}</span><span class="nm">${s[0]} 시나리오<small>${s[5]} · 4주</small></span><span class="v ${cl(s[4])}">${sg(s[4])}%</span></div>`).join('')+
     `<div class="u2src"><span class="u2pill fact">사실</span> 과거 ${ex.n}번 같은 신호 · 이긴 비율 ${nf(ex.win,1)}% · 같은 기간 코스피 평균 ${sg(ex.bench)}%<br><span class="u2pill inf">추론</span> 이번에도 비슷한 범위일 거라는 가정이에요. 신호 기록: 경제 프로그램 연습 엔진 (${E(M.at)})</div>`}
  else $('#aisc').innerHTML='<div class="u2empty">지금은 켜진 신호가 없어서 시나리오 범위를 낼 수 없어요. (억지로 숫자를 만들지 않아요)</div>';
  const bc=(M.stats&&M.stats.by_class_open)||{};const parts=Object.entries(bc).map(([n,v])=>({n,v:v.val,c:CLC[n]||'#94a3b8'}));if(M.cash>0)parts.push({n:'현금',v:M.cash,c:CLC['현금']});
  $('#aial').innerHTML=parts.length?donut(parts.sort((a,b)=>b.v-a.v))+`<div class="u2src">거시 연습 엔진이 지금 담아 둔 비중 (${E(M.at)}). 따라 하라는 권유가 아니라 "규칙이 지금 이렇게 판단했다"는 기록이에요. <a class="u2a" href="#x-pf">자세히 →</a></div>`:'<div class="u2empty">담긴 자산 없음</div>';
  const st=()=>{const rs=M.rules.filter(r=>r.bt&&r.bt.n).slice().sort((a,b)=>aiSort==='n'?b.bt.n-a.bt.n:aiSort==='avg'?b.bt.avg-a.bt.avg:b.bt.win-a.bt.win);
    $('#aist').innerHTML=`<table class="u2tb"><thead><tr><th>전략 (신호)</th><th class="hm">흐름</th><th class="r">지금</th><th class="r">횟수</th><th class="r">이긴 비율</th><th class="r">평균</th><th class="r hm">범위 (하위~상위 25%)</th><th class="r hm">같은 기간 코스피</th></tr></thead><tbody>${rs.map(r=>`<tr><td class="u2nm">${E(r.name)}<small>${(r.picks||[]).slice(0,4).map(p=>E(p.n)).join(' · ')}</small></td><td class="hm" style="font-size:12px;color:#5b6782">${(r.path||[]).map(E).join(' → ')}</td><td class="r">${r.on?'<span class="u2pill live">켜짐</span>':'<span class="u2pill">꺼짐</span>'}</td><td class="r">${r.bt.n}번</td><td class="r"><b>${nf(r.bt.win,1)}%</b><div class="u2bar2"><i style="left:0;width:${Math.min(100,r.bt.win)}%;background:${r.bt.win>=55?'#22c55e':r.bt.win>=50?'#f59e0b':'#ef4444'}"></i></div></td><td class="r ${cl(r.bt.avg)}">${sg(r.bt.avg)}%</td><td class="r hm">${sg(r.bt.p25)} ~ ${sg(r.bt.p75)}%</td><td class="r hm ${cl(r.bt.bench)}">${sg(r.bt.bench)}%</td></tr>`).join('')}</tbody></table><div class="u2src"><span class="u2pill fact">사실</span> 지난 자료로 되돌려 본 결과 (연습 엔진 econ/tools/macro.py) · 4주 보유 기준</div>`};
  $('#aiso').onclick=e=>{const b=e.target.closest('button');if(!b)return;aiSort=b.dataset.s;$$('#aiso button').forEach(x=>x.classList.toggle('on',x===b));st()};st()}
/* ───────── 연결 ───────── */
const F={'x-home':pgHome,'x-dash':pgDash,'x-mkt':pgMkt,'x-pf':pgPf,'x-ind':pgInd,'x-stk':pgStk,'x-news':pgNews,'x-cal':pgCal,'x-ai':pgAi};
function page(t,m){if(t==='x-home'){location.replace('#globe');return}TOK++;if(t!=='x-home')globeStop();CH.clear();window.scrollTo(0,0);try{F[t](m)}catch(e){console.error(e);m.innerHTML=`<div class="u2err">화면을 그리다 문제가 생겼어요: ${E(e.message)}. <a class="u2a" href="#globe">홈으로</a></div>`}}
window.UI2={has,page,shell,mark:markNav,leave(){TOK++;globeStop()}};
})();
