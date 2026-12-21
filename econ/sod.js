/* 🤖 AI › 📺 SOD 언급 기업: 유튜브 '에스오디 SOD'(이공계 석박사 기술 채널) 영상 전체를 읽고, 언급된 회사를 모아
   ① SOD가 왜 언급했나(영상 링크·날짜·자막 한 줄)  ② Claude가 본 근거(사업·재무·위험·출처) 두 칸으로 보여 줌.
   자료: econ/news/sod.json (자막 수집·정리는 Claude, 수치는 출처 링크가 있는 공개 자료만). 사라는 추천 아님. */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let SO=null,FT=null;let D=null,VIEW='both',FIL='전체',SORT='last',Q='',OPEN=null,PX=null,PFIL='all',PSORT='last',POPEN=null,RMORE=false,CH='sod',XP=null,XD=null,CATF='전체',TF=null;
const LS={g:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
async function load(){if(D)return D;try{D=await fetch('econ/news/sod.json?t='+Math.floor(Date.now()/3e5)).then(r=>r.ok?r.json():null)}catch(e){D=null}return D}
const MK={KS:'한국',KQ:'한국',US:'미국',HK:'중국·홍콩',SZ:'중국',SS:'중국',T:'일본',TW:'대만',DE:'유럽',PA:'유럽',AS:'유럽',X:'비상장'};
function mkt(tk){if(!tk||tk==='비상장')return'X';const m=tk.match(/\.([A-Z]+)$/);return m?m[1]:'US'}
function tvSym(tk){const m=mkt(tk);if(m==='KS'||m==='KQ')return'KRX:'+tk.split('.')[0];if(m==='T')return'TSE:'+tk.split('.')[0];if(m==='HK')return'HKEX:'+tk.split('.')[0].replace(/^0+/,'');if(m==='TW')return'TWSE:'+tk.split('.')[0];if(m==='SZ')return'SZSE:'+tk.split('.')[0];if(m==='SS')return'SSE:'+tk.split('.')[0];if(m==='DE')return'XETR:'+tk.split('.')[0];if(m==='PA')return'EURONEXT:'+tk.split('.')[0];if(m==='AS')return'EURONEXT:'+tk.split('.')[0];return tk}
function quoteUrl(tk){const m=mkt(tk);if(m==='KS'||m==='KQ')return'https://finance.naver.com/item/main.naver?code='+tk.split('.')[0];return'https://finance.yahoo.com/quote/'+encodeURIComponent(tk)}
/* 종목 이름 누르면: 화면 가득 차트(TradingView 공개 위젯) + 네이버 증권/야후 링크. ESC·뒤로·✕로 닫힘 */
function chart(o){const ov=document.createElement('div');ov.className='asmodal sodmodal';
 if(!o.tk||o.tk==='비상장'){ov.innerHTML=`<div class="asmbox" style="max-width:420px"><div class="asmhd"><b>${E(o.n)}</b><button class="asmx" aria-label="닫기">✕</button></div><p style="line-height:1.6">아직 주식시장에 없는 회사(비상장)라 차트가 없어요.${o.cl&&o.cl.how?' 🧭 투자하려면: '+E(o.cl.how):''}</p></div>`}
 else{const kr=['KS','KQ'].includes(mkt(o.tk));
 ov.innerHTML=`<div class="asmbox sodbox"><div class="asmhd"><b>${E(o.n)} <small>${E(o.tk)}</small></b><span class="sodpxnow"></span><a href="${E(quoteUrl(o.tk))}" target="_blank" rel="noopener">${kr?'네이버 증권':'야후 파이낸스'} ↗</a>${kr?'':`<a href="https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tvSym(o.tk))}" target="_blank" rel="noopener">TradingView ↗</a>`}<button class="asmx" aria-label="닫기">✕</button></div>
 <div class="whty sodrg">${[['3m','3개월'],['6m','6개월'],['1y','1년'],['3y','3년'],['all','전체']].map(([k,n])=>`<button data-rg="${k}" class="${k==='1y'?'on':''}">${n}</button>`).join('')}<label class="sodbmck"><input type="checkbox" checked> 시장 지수 같이</label></div>
 <div class="sodcv"><div class="t2empty">차트 불러오는 중…</div></div>
 <p class="t2fine">빨간 점 = 유튜버가 이 종목을 다룬 영상(누르면 영상 열림) · 회색 점선 = 같은 기간 시장 지수 · 일봉 종가(Yahoo Finance, 지연 시세) · ESC·뒤로 가기로 닫기</p></div>`;}
 document.body.appendChild(ov);const close=()=>{ov.remove();removeEventListener('keydown',k);removeEventListener('popstate',pp);removeEventListener('resize',rz)};const k=e=>{if(e.key==='Escape')close()};const pp=()=>close();let rz=()=>{};
 history.pushState({sod:1},'');addEventListener('keydown',k);addEventListener('popstate',pp);ov.onclick=e=>{if(e.target===ov||e.target.closest('.asmx')){if(history.state&&history.state.sod)history.back();else close()}};
 if(!o.tk||o.tk==='비상장')return;
 const sf=t=>t.replace('^','_').replace('=','_');const bmk=(()=>{const m=mkt(o.tk);return{KS:'^KS11',KQ:'^KQ11',HK:'^HSI',SZ:'000001.SS',SS:'000001.SS'}[m]||'^GSPC'})();
 const xo=(XD&&XD.co&&XD.co.find(x=>x.n===o.n))||o;const vids=(xo.vids||o.vids||[]);
 const get=t=>fetch('econ/news/chart/'+encodeURIComponent(sf(t))+'.json?t='+Math.floor(Date.now()/36e5)).then(r=>r.ok?r.json():null).catch(()=>null);
 Promise.all([get(o.tk),get(bmk)]).then(([A,B])=>{const box=ov.querySelector('.sodcv');if(!box)return;
  if(!A){ownChart(box,o).then(ok=>{if(ok)return;box.innerHTML=mkt(o.tk)==='KS'||mkt(o.tk)==='KQ'?`<div class="t2empty">이 종목 주가 파일을 아직 만드는 중이에요(1시간 안에 자동). 지금은 위 <b>네이버 증권 ↗</b>에서 볼 수 있어요.</div>`:`<iframe class="sodtv" src="https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(tvSym(o.tk))}&interval=D&theme=light&style=1&locale=kr&withdateranges=1&allow_symbol_change=0" loading="lazy"></iframe>`});return}
  const P=(A.w||[]).concat(A.d||[]);const BP=B?(B.w||[]).concat(B.d||[]):[];const last=P[P.length-1];
  ov.querySelector('.sodpxnow').innerHTML=`<b>${fmtP(last[1],A.cur)}</b> <small>${E(last[0])}</small>`;
  let RG='1y',SBM=true;
  const draw=()=>{const W=Math.max(300,box.clientWidth||800),H=Math.max(260,Math.min(520,Math.round(W*0.5)));const end=Date.parse(last[0]);const back={'3m':92,'6m':183,'1y':366,'3y':1096,all:1e6}[RG]*864e5;
   const pts=P.filter(p=>Date.parse(p[0])>=end-back);if(pts.length<2){box.innerHTML='<div class="t2empty">자료가 부족해요</div>';return}
   const t0=Date.parse(pts[0][0]),t1=end;const p0=pts[0][1];let bp=SBM?BP.filter(p=>Date.parse(p[0])>=t0&&Date.parse(p[0])<=t1):[];const b0=bp.length?bp[0][1]:1;
   const vals=pts.map(p=>p[1]).concat(bp.map(p=>p[1]/b0*p0));const mn=Math.min(...vals),mx=Math.max(...vals);const L=56,Rr=12,T=14,Bt=26;
   const X=t=>L+(t-t0)/(t1-t0||1)*(W-L-Rr),Y=v=>T+(1-(v-mn)/((mx-mn)||1))*(H-T-Bt);
   const path=a=>a.map((p,i)=>(i?'L':'M')+X(Date.parse(p[0])).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('');
   const up=last[1]>=p0;const col=up?'#f04452':'#3182f6';
   const ticks=[0,.25,.5,.75,1].map(f=>mn+(mx-mn)*f);const nd=v=>v>=1000?Math.round(v).toLocaleString():v.toFixed(v<10?2:1);
   const xt=[0,.25,.5,.75,1].map(f=>t0+(t1-t0)*f);
   const ev=vids.filter(v=>{const t=Date.parse(v.d);return t>=t0&&t<=t1}).map(v=>{const t=Date.parse(v.d);const q=pts.find(p=>Date.parse(p[0])>=t)||last;return{v,x:X(t),y:Y(q[1])}});
   const chg=(last[1]/p0-1)*100;
   box.innerHTML=`<div class="sodchg">이 기간 <b class="${up?'up':'dn'}">${chg>=0?'+':''}${chg.toFixed(1)}%</b>${bp.length?` · 시장 ${((bp[bp.length-1][1]/b0-1)*100).toFixed(1)}%`:''} · 영상 ${ev.length}개</div><svg class="sodsvg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${ticks.map(v=>`<line x1="${L}" x2="${W-Rr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#f2f4f6"/><text x="${L-6}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end" font-size="11" fill="#8b95a1">${nd(v)}</text>`).join('')}
    ${xt.map((t,i)=>`<text x="${X(t).toFixed(1)}" y="${H-8}" text-anchor="${i===0?'start':i===4?'end':'middle'}" font-size="11" fill="#8b95a1">${new Date(t).toISOString().slice(0,RG==='3m'||RG==='6m'?10:7)}</text>`).join('')}
    <path d="${path(pts)} L${X(t1).toFixed(1)} ${H-Bt} L${L} ${H-Bt} Z" fill="${col}" opacity=".07"/>
    ${bp.length?`<path d="${path(bp.map(p=>[p[0],p[1]/b0*p0]))}" fill="none" stroke="#b0b8c1" stroke-width="1.2" stroke-dasharray="4 3"/>`:''}
    <path d="${path(pts)}" fill="none" stroke="${col}" stroke-width="2"/>
    ${ev.map(e=>`<a href="https://www.youtube.com/watch?v=${E(e.v.v)}" target="_blank" rel="noopener"><circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="5" fill="#ff4d4f" stroke="#fff" stroke-width="1.5"><title>${E(e.v.d+' '+e.v.t)}</title></circle></a>`).join('')}
    <line class="sodxh" x1="0" x2="0" y1="${T}" y2="${H-Bt}" stroke="#191f28" stroke-width=".6" opacity="0"/></svg><div class="sodtip"></div>`;
   const sv=box.querySelector('svg'),xh=box.querySelector('.sodxh'),tip=box.querySelector('.sodtip');
   sv.onmousemove=e=>{const r=sv.getBoundingClientRect();const x=(e.clientX-r.left)*(W/r.width);const t=t0+(x-L)/(W-L-Rr)*(t1-t0);let q=pts[0];for(const p of pts){if(Date.parse(p[0])<=t)q=p;else break}
    xh.setAttribute('x1',X(Date.parse(q[0])));xh.setAttribute('x2',X(Date.parse(q[0])));xh.setAttribute('opacity','.5');tip.style.display='block';tip.style.left=Math.min(r.width-150,Math.max(0,(X(Date.parse(q[0]))*r.width/W)+8))+'px';tip.innerHTML=`<b>${E(q[0])}</b><br>${fmtP(q[1],A.cur)} <small>(${((q[1]/p0-1)*100).toFixed(1)}%)</small>`};
   sv.onmouseleave=()=>{xh.setAttribute('opacity','0');tip.style.display='none'}};
  ov.querySelectorAll('[data-rg]').forEach(b=>b.onclick=()=>{RG=b.dataset.rg;ov.querySelectorAll('[data-rg]').forEach(x=>x.classList.toggle('on',x===b));draw()});
  const ck=ov.querySelector('.sodbmck input');ck.onchange=()=>{SBM=ck.checked;draw()};
  rz=()=>draw();addEventListener('resize',rz);draw()})}
/* 예비 차트(KC): sod-px.json 종가 + 언급 날 표시 — 종목 차트 파일이 아직 없을 때 */
async function ownChart(box,o){await loadPx();const c=PX&&PX.co&&PX.co[o.n];if(!c||!c.w||c.w.length<5||!window.KC||!box.isConnected)return false;let p=c.w[0][1];
 const rows=c.w.map(([t,v])=>{const r={t,o:p,h:Math.max(p,v),l:Math.min(p,v),c:v,v:0};p=v;return r});box.innerHTML='';let kc;
 kc=KC.mount(box,{tf:'d',height:Math.min(520,Math.max(320,innerHeight-260)),only:['d','w','m','y'],onTf:tf=>kc.set(KC.agg(rows,tf),tf)});kc.set(rows,'d');kc.src('Yahoo 종가(지연)');
 const ms=(c.ev||[]).map(e=>({t:e.d0,side:'buy'}));if(c.first&&c.first.d0)ms.push({t:c.first.d0,side:'buy'});if(ms.length)kc.marks(ms);return true}
function vidRow(v){const u='https://www.youtube.com/watch?v='+v.v;return`<li><a href="${E(u)}" target="_blank" rel="noopener"><b>${E(v.d||'')}</b> ${E(v.t)}</a>${v.q?`<q>${E(v.q)}</q>`:''}</li>`}
function ytCol(o){const y=o.yt||{};return`<div class="sodcol sodyt"><h4>📺 SOD가 왜 언급했나</h4>
 <p class="sodwhy">${E(y.why||'')}</p>${y.pts&&y.pts.length?`<ul class="sodpts">${y.pts.map(p=>`<li>${E(p)}</li>`).join('')}</ul>`:''}
 <div class="sodtone">말투: <b class="t-${E(y.tone||'중립')}">${E(y.tone||'중립')}</b> · 언급 영상 ${o.nv}개${o.ns?` (쇼츠 ${o.ns}개 포함)`:''} · 처음 ${E(o.first||'')} · 최근 ${E(o.last||'')}</div>
 <details class="sodvd"${OPEN===o.n?' open':''}><summary>근거 영상 ${(o.vids||[]).length}개 보기 (날짜 · 제목 · 자막 한 줄)</summary><ul>${(o.vids||[]).map(vidRow).join('')}</ul></details></div>`}
function finDD(o){const g=o.slug&&window.GFIN&&GFIN.c&&GFIN.c[o.slug];if(!g)return'';const rv=(g[0]||[]).slice(-3),pf=(g[1]||[]).slice(-3);const f=v=>(Math.abs(v)>=100?v.toFixed(0):v.toFixed(1));
 return`<dt>💵 숫자로 보면 <small>(10억 달러, 연간 보고서)</small></dt><dd><div class="sodfin">${rv.map(([y,v])=>{const p=pf.find(x=>x[0]===y);return`<span><b>${y}</b> 매출 ${f(v)}${p?` · 세전이익 <i class="${p[1]<0?'dn':''}">${f(p[1])}</i>`:''}</span>`}).join('')}${g[4]!=null?`<span>PER(주가÷이익) ${g[4].toFixed(1)}배</span>`:''}</div></dd>`}
function clCol(o){const c=o.cl||{};return`<div class="sodcol sodcl"><h4>🧠 Claude가 본 근거</h4>
 <p class="sodwhy">${E(c.view||'')}</p>
 <dl class="soddl">${c.biz?`<dt>🛠 무엇으로 돈 버나</dt><dd>${E(c.biz)}</dd>`:''}${finDD(o)}${(c.good||[]).length?`<dt>👍 좋은 점</dt><dd><ul>${c.good.map(x=>`<li>${E(x)}</li>`).join('')}</ul></dd>`:''}${(c.risk||[]).length?`<dt>⚠️ 위험</dt><dd><ul>${c.risk.map(x=>`<li>${E(x)}</li>`).join('')}</ul></dd>`:''}${c.how?`<dt>🧭 투자하려면</dt><dd>${E(c.how)}</dd>`:''}</dl>
 ${(c.src||[]).length?`<p class="sodsrc">출처: ${c.src.map(s=>`<a href="${E(s.u)}" target="_blank" rel="noopener">${E(s.t)}</a>`).join(' · ')}</p>`:''}</div>`}
function card(o,i){const m=mkt(o.tk);return`<details class="sodco" data-n="${E(o.n)}"${OPEN===o.n?' open':''}><summary><b class="sodr">${i+1}</b><button class="sodfav" data-fv="${E(o.n)}" title="관심 표시">${new Set(LS.g('sod-fav',[])).has(o.n)?'⭐':'☆'}</button><div class="sodn"><a href="#" class="sodnm" data-c="${E(o.n)}" title="누르면 차트">${E(o.n)}</a><small>${E(MK[m]||'')} · ${E(o.tk||'')} · ${E(o.cat||'')}</small><span class="sodone">${E(o.one||'')}</span></div>
 <div class="sodbar"><i style="width:${Math.min(100,o.nv/Math.max(1,D.max)*100).toFixed(1)}%"></i><em>${o.nv}개 영상</em></div></summary>
 <div class="sodgrid v-${VIEW}">${VIEW!=='cl'?ytCol(o):''}${VIEW!=='yt'?clCol(o):''}</div></details>`}
async function loadPx(){if(PX)return PX;try{PX=await fetch('econ/news/sod-px.json?t='+Math.floor(Date.now()/3e5)).then(r=>r.ok?r.json():null)}catch(e){PX=null}return PX}
const KST=d=>{try{return new Date(d).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){return d}};
function recentStrip(){const R=(D.recent||[]);if(!R.length)return`<div class="sodnew"><b>🆕 SOD 최신 영상</b> <small>SOD가 영상을 올리면 1시간 안에 자동으로 여기 맨 위에 붙어요</small></div>`;
 const today=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);const age=d=>(Date.parse(today)-Date.parse(d))/864e5;
 return`<div class="sodnew"><b>🆕 SOD 최신 영상 <small>누르면 바로 재생 · 새 영상은 1시간 안에 자동 추가 · ${E(D.upd||'')} 확인</small></b><div class="sodvg">${R.map(r=>`<div class="sodvc"><button class="sodplay" data-pv="${E(r.v)}" data-pt="${E(r.t)}" title="재생"><img loading="lazy" src="https://i.ytimg.com/vi/${E(r.v)}/mqdefault.jpg" alt=""><span class="sodpi">▶</span>${age(r.d)<=3?'<i class="sodnb">NEW</i>':''}${r.sh?'<i class="sodsh">쇼츠</i>':''}</button><div class="sodvt"><a href="https://www.youtube.com/watch?v=${E(r.v)}" target="_blank" rel="noopener">${E(r.t)}</a><small>${E(r.d)}</small>${(r.cos||[]).length?`<span>${r.cos.map(n=>`<a href="#" class="sodchip" data-go="${E(n)}">${E(n)}</a>`).join('')}</span>`:''}</div></div>`).join('')}</div></div>`}
/* 화면 안 유튜브 플레이어(ESC·뒤로·✕로 닫기) */
function play(v,t){const ov=document.createElement('div');ov.className='asmodal sodmodal';ov.innerHTML=`<div class="asmbox sodpbox"><div class="asmhd"><b>${E(t||'')}</b><a href="https://www.youtube.com/watch?v=${E(v)}" target="_blank" rel="noopener">유튜브에서 열기 ↗</a><button class="asmx" aria-label="닫기">✕</button></div><div class="sodpw"><iframe src="https://www.youtube-nocookie.com/embed/${E(v)}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div></div>`;
 document.body.appendChild(ov);const close=()=>{ov.remove();removeEventListener('keydown',k);removeEventListener('popstate',pp)};const k=e=>{if(e.key==='Escape')close()};const pp=()=>close();
 history.pushState({sod:1},'');addEventListener('keydown',k);addEventListener('popstate',pp);ov.onclick=e=>{if(e.target===ov||e.target.closest('.asmx')){if(history.state&&history.state.sod)history.back();else close()}}}
async function ui(el){el.innerHTML='<div class="t2empty">SOD 분석 불러오는 중…</div>';await load();if(VIEW==='px'){return pxUI(el,true)}
 if(!D||!D.co){el.innerHTML='<div class="t2empty">분석 자료를 아직 만드는 중이에요.</div>';return}
 D.max=Math.max(...D.co.map(o=>o.nv),1);
 const fav=new Set(LS.g('sod-fav',[]));if(!SO)SO=LS.g('sod-sort',{k:'last',d:-1});if(!FT)FT=LS.g('sod-flt',{mk:[],tone:[],min:0,rec:0,fav:false,open:false});
 const MKG=o=>{const m=mkt(o.tk);return m==='KS'||m==='KQ'?'한국':m==='US'?'미국':m==='X'?'비상장':'그 외'};const TG=o=>({긍정:'rec',기대:'rec',중립:'neu',우려:'bad'}[(o.yt||{}).tone]||'neu');
 const ago=d=>{const t=new Date();t.setDate(t.getDate()-d);return t.toISOString().slice(0,10)};
 let L=D.co.filter(o=>(!FT.mk.length||FT.mk.includes(MKG(o)))&&(!FT.tone.length||FT.tone.includes(TG(o)))&&(o.nv>=FT.min)&&(!FT.rec||(o.last||'')>=ago(FT.rec))&&(!FT.fav||fav.has(o.n)));
 if(TF&&TF!=='min'){const T2={긍정:'rec',기대:'rec',중립:'neu',우려:'bad'};L=L.filter(o=>(T2[(o.yt||{}).tone]||'neu')===TF)}if(TF==='min')L=[];
 const q=Q.trim().toLowerCase();if(q)L=L.filter(o=>(o.n+' '+o.tk+' '+o.cat+' '+o.one+' '+((o.yt||{}).why||'')).toLowerCase().includes(q));
 {const K={last:o=>o.last||'',n:o=>o.nv,first:o=>o.first||'',name:o=>o.n}[SO.k]||(o=>o.last||'');L=L.slice().sort((a,b)=>{const x=K(a),y=K(b);return (typeof x==='number'?x-y:String(x).localeCompare(String(y),'ko'))*SO.d})}
 if(OPEN&&!L.some(o=>o.n===OPEN)){const o=D.co.find(x=>x.n===OPEN);if(o)L.unshift(o)}
 const nCond=FT.mk.length+FT.tone.length+(FT.min?1:0)+(FT.rec?1:0)+(FT.fav?1:0);
 el.innerHTML=`<section class="t2card sodwrap"><h3>📺 SOD(에스오디) 영상에 나온 기업 <small><a href="${E(D.ch.url)}" target="_blank" rel="noopener">${E(D.ch.name)} ↗</a> · 영상 ${D.scan.v}개 + 쇼츠 ${D.scan.s}개 전부 확인 (자막 ${D.scan.tx}개) · ${E(D.at)} 기준</small></h3>
 <p class="sodlead">${E(D.lead||'')}</p>${recentStrip()}
 <div class="whty sodtabs">${[['both','📺+🧠 나란히'],['yt','📺 SOD가 왜 언급했나'],['cl','🧠 Claude가 본 근거'],['px','📈 추천 종목 따라가기 (올랐나?)']].map(([k,n])=>`<button data-vw="${k}" class="${VIEW===k?'on':''}">${n}</button>`).join('')}</div>
 <div class="pxlay sodlay"><aside class="pxside">${(()=>{const T2={긍정:'rec',기대:'rec',중립:'neu',우려:'bad'};const G=[['rec','👍 좋게 본',D.co.filter(o=>T2[(o.yt||{}).tone]==='rec')],['bad','⚠️ 걱정한',D.co.filter(o=>T2[(o.yt||{}).tone]==='bad')],['neu','😐 중립',D.co.filter(o=>(T2[(o.yt||{}).tone]||'neu')==='neu')],['min','📎 잠깐 언급',D.minor||[]]];
 const tot=G.reduce((a,g)=>a+g[2].length,0),lst=G.reduce((a,g)=>a+g[2].filter(o=>o.tk&&o.tk!=='비상장').length,0);let no=0;
 return`<div class="pxtot"><small>SOD 영상에 나온 기업</small><b>${tot}<i>곳</i></b><em>카드 ${D.co.length}곳 · 잠깐 언급 ${(D.minor||[]).length}곳 · 상장 ${lst} · 비상장 ${tot-lst}</em></div>
 <div class="pxgsum">${G.map(([k,n,LL])=>`<button data-tf="${k}" class="${TF===k?'on':''}"><span>${n}</span><b>${LL.length}</b><small>상장 ${LL.filter(o=>o.tk&&o.tk!=='비상장').length}</small></button>`).join('')}</div>
 <div class="pxnames">${G.map(([k,n,LL])=>`<details${k!=='min'?' open':''}><summary>${n} <b>${LL.length}</b></summary><ol start="${no+1}">${LL.map(o=>{no++;return`<li><a href="#" class="pxgo sodgo${o.tk&&o.tk!=='비상장'?'':' unl'}${OPEN===o.n?' on':''}" data-go="${E(o.n)}">${E(o.n)}</a>${o.tk==='비상장'?'<i class="na">비상장</i>':`<i class="na">${o.nv}개</i>`}</li>`}).join('')}</ol></details>`).join('')}</div>`})()}</aside><div class="pxmain">
 <div class="sfbar"><span class="sflab">정렬</span>${[['last','최근 언급'],['n','많이 나온'],['first','처음 언급'],['name','가나다']].map(([k,n])=>`<button data-sk="${k}" class="${SO.k===k?'on':''}" title="${SO.k===k?'한 번 더 누르면 순서 뒤집기':''}">${n} 순${SO.k===k?`<i>${SO.d<0?'▼':'▲'}</i>`:''}</button>`).join('')}<input class="sodq" placeholder="회사·주제 찾기 (예: HBM, 로봇)" value="${E(Q)}"></div>
 <details class="sfpanel"${FT.open?' open':''}><summary>☑ 세부 조건 골라 보기${nCond?` <b>${nCond}개 켜짐</b>`:''} <em>조건에 맞는 곳 <b>${L.length}</b> / 카드 ${D.co.length}곳</em></summary>
 <div class="sfgrid"><div><h6>시장</h6>${['한국','미국','그 외','비상장'].map(k=>`<label><input type="checkbox" data-fmk="${k}"${FT.mk.includes(k)?' checked':''}> ${k} <small>${D.co.filter(o=>MKG(o)===k).length}</small></label>`).join('')}</div>
 <div><h6>SOD 말투</h6>${[['rec','👍 좋게 봄'],['neu','😐 중립'],['bad','⚠️ 걱정함']].map(([k,n])=>`<label><input type="checkbox" data-ftn="${k}"${FT.tone.includes(k)?' checked':''}> ${n} <small>${D.co.filter(o=>TG(o)===k).length}</small></label>`).join('')}</div>
 <div><h6>나온 영상 수</h6>${[[0,'상관없음'],[10,'10개 이상'],[30,'30개 이상'],[100,'100개 이상']].map(([v,n])=>`<label><input type="radio" name="sfmin" data-fmin="${v}"${FT.min===v?' checked':''}> ${n} <small>${D.co.filter(o=>o.nv>=v).length}</small></label>`).join('')}</div>
 <div><h6>최근 언급</h6>${[[0,'상관없음'],[30,'1개월 안'],[90,'3개월 안'],[365,'1년 안']].map(([v,n])=>`<label><input type="radio" name="sfrec" data-frec="${v}"${FT.rec===v?' checked':''}> ${n} <small>${v?D.co.filter(o=>(o.last||'')>=ago(v)).length:D.co.length}</small></label>`).join('')}</div>
 <div><h6>그 밖에</h6><label><input type="checkbox" data-ffav="1"${FT.fav?' checked':''}> ⭐ 관심 표시한 회사만 <small>${fav.size}</small></label><button class="sfreset" data-freset="1">조건 모두 끄기</button></div></div></details>
 <div class="sodlist">${L.map(card).join('')||'<div class="t2empty">맞는 회사가 없어요</div>'}</div>
 ${(D.minor||[]).length&&FIL==='전체'&&!q&&(!TF||TF==='min')?`<details class="sodminor"${TF==='min'?' open':''}><summary>그 밖에 잠깐 스친 회사 ${D.minor.length}곳 (지나가며 한두 번 나오거나, 이름이 다른 뜻으로 잡혔을 수 있어 카드는 만들지 않았어요)</summary><p>${D.minor.map(m=>`<a href="#" class="sodnm2" data-c="${E(m.n)}">${E(m.n)} <small>${m.nv}</small></a>`).join(' ')}</p></details>`:''}</div></div>
 <p class="t2fine">${E(D.note||'')} 이 화면은 공부용 정리이고 사라·팔아라 추천이 아니에요. 투자는 본인 판단·책임이에요.</p></section>`;
 el.querySelectorAll('[data-vw]').forEach(b=>b.onclick=()=>{VIEW=b.dataset.vw;LS.s('sod-view',VIEW);ui(el)});
 el.querySelectorAll('[data-fl]').forEach(b=>b.onclick=()=>{FIL=b.dataset.fl;ui(el)});
 el.querySelectorAll('[data-sk]').forEach(b=>b.onclick=()=>{const k=b.dataset.sk;SO=SO.k===k?{k,d:-SO.d}:{k,d:k==='name'?1:-1};LS.s('sod-sort',SO);ui(el)});
 const svF=()=>{LS.s('sod-flt',FT);OPEN=null;ui(el)};
 el.querySelectorAll('.sfpanel').forEach(d=>d.ontoggle=()=>{FT.open=d.open;LS.s('sod-flt',FT)});
 el.querySelectorAll('[data-fmk]').forEach(c=>c.onchange=()=>{const k=c.dataset.fmk;FT.mk=c.checked?[...FT.mk,k]:FT.mk.filter(x=>x!==k);svF()});
 el.querySelectorAll('[data-ftn]').forEach(c=>c.onchange=()=>{const k=c.dataset.ftn;FT.tone=c.checked?[...FT.tone,k]:FT.tone.filter(x=>x!==k);svF()});
 el.querySelectorAll('[data-fmin]').forEach(c=>c.onchange=()=>{FT.min=+c.dataset.fmin;svF()});
 el.querySelectorAll('[data-frec]').forEach(c=>c.onchange=()=>{FT.rec=+c.dataset.frec;svF()});
 el.querySelectorAll('[data-ffav]').forEach(c=>c.onchange=()=>{FT.fav=c.checked;svF()});
 el.querySelectorAll('[data-freset]').forEach(b=>b.onclick=e=>{e.preventDefault();FT={mk:[],tone:[],min:0,rec:0,fav:false,open:true};svF()});
 el.querySelectorAll('[data-tf]').forEach(b=>b.onclick=()=>{TF=TF===b.dataset.tf?null:b.dataset.tf;ui(el)});
 el.querySelectorAll('.sodgo').forEach(a=>a.onclick=e=>{e.preventDefault();const n=a.dataset.go;const o=D.co.find(x=>x.n===n);if(!o){const m=(D.minor||[]).find(x=>x.n===n);if(m)chart(m);return}FIL='전체';Q='';TF=null;OPEN=n;ui(el).then(()=>{const d=el.querySelector(`details.sodco[data-n="${CSS.escape(n)}"]`);if(d)d.scrollIntoView({block:'start',behavior:'smooth'})})});
 el.querySelectorAll('.sodplay').forEach(b=>b.onclick=()=>play(b.dataset.pv,b.dataset.pt));
 el.querySelectorAll('.sodchip').forEach(a=>a.onclick=e=>{e.preventDefault();const n=a.dataset.go;const o=D.co.find(x=>x.n===n);if(!o){const m=(D.minor||[]).find(x=>x.n===n);if(m)chart(m);return}FIL='전체';Q='';OPEN=n;ui(el).then(()=>{const d=el.querySelector(`details.sodco[data-n="${CSS.escape(n)}"]`);if(d)d.scrollIntoView({block:'start',behavior:'smooth'})})});
 const qi=el.querySelector('.sodq');qi.oninput=()=>{Q=qi.value;clearTimeout(qi._t);qi._t=setTimeout(()=>{ui(el).then(()=>{const n=el.querySelector('.sodq');n.focus();n.setSelectionRange(n.value.length,n.value.length)})},350)};
 el.querySelectorAll('.sodnm,.sodnm2').forEach(a=>a.onclick=e=>{e.preventDefault();e.stopPropagation();const o=D.co.find(x=>x.n===a.dataset.c)||(D.minor||[]).find(x=>x.n===a.dataset.c);if(o)chart(o)});
 el.querySelectorAll('details.sodco').forEach(d=>d.ontoggle=()=>{if(d.open){OPEN=d.dataset.n;el.querySelectorAll('details.sodco[open]').forEach(x=>{if(x!==d)x.open=false});d.scrollIntoView({block:'start',behavior:'smooth'})}});
 el.querySelectorAll('.sodfav').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const n=b.dataset.fv;const s=new Set(LS.g('sod-fav',[]));s.has(n)?s.delete(n):s.add(n);LS.s('sod-fav',[...s]);ui(el)});
}

/* 📈 SOD 추천 종목 따라가기: 영상이 올라온 날 샀다면 그 뒤 올랐나? (자료 econ/news/sod-px.json, 매일 자동) */
const TONE={긍정:'rec',기대:'rec',중립:'neu',우려:'bad','잠깐 언급':'min'};const GN={rec:'👍 좋게 본 종목(긍정·기대)',neu:'😐 중립으로 다룬 종목',bad:'⚠️ 걱정한 종목(우려)'};
const HZN=[['r1','1개월 뒤','b1'],['r3','3개월 뒤','b3'],['r6','6개월 뒤','b6'],['r12','1년 뒤','b12'],['rn','오늘까지','bn']];
const pc=v=>v==null?'<span class="sodna">—</span>':`<b class="${v>=0?'up':'dn'}">${v>=0?'+':''}${v.toFixed(1)}%</b>`;
function stats(g){const E2=[];Object.entries(XP.co).forEach(([n,c])=>{if((TONE[c.tone]||'neu')===g)(c.ev||[]).forEach(e=>E2.push(e))});
 return HZN.map(([k,lab,b])=>{const L=E2.filter(e=>e[k]!=null);const n=L.length;if(!n)return{k,lab,n:0};const up=L.filter(e=>e[k]>0).length;const Lb=L.filter(e=>e[b]!=null);const beat=Lb.filter(e=>e[k]>e[b]).length;const avg=L.reduce((a,e)=>a+e[k],0)/n;const so=L.map(e=>e[k]).sort((x,y)=>x-y);const med=n%2?so[(n-1)/2]:(so[n/2-1]+so[n/2])/2;const bavg=Lb.length?Lb.reduce((a,e)=>a+e[b],0)/Lb.length:null;
 return{k,lab,n,up,med,upr:up/n*100,beat,beatr:Lb.length?beat/Lb.length*100:null,nb:Lb.length,avg,bavg}})}
function spark(c,bw){const w=c.w||[];if(w.length<2)return'';const W=150,H=34;const p0=w[0][1];const xs=w.map((x,i)=>i/(w.length-1)*W);const vals=w.map(x=>x[1]/p0);
 let bl='';const B=bw&&bw.w;if(B){const d0=w[0][0];const b0=B.find(x=>x[0]>=d0);if(b0){const bb=B.filter(x=>x[0]>=d0).map(x=>[x[0],x[1]/b0[1]]);vals.push(...bb.map(x=>x[1]));const t0=Date.parse(d0),t1=Date.parse(w[w.length-1][0]);bl=bb.map(x=>[(Date.parse(x[0])-t0)/(t1-t0)*W,x[1]])}}
 const mn=Math.min(...vals),mx=Math.max(...vals);const y=v=>H-2-(v-mn)/((mx-mn)||1)*(H-4);
 const t0=Date.parse(w[0][0]),t1=Date.parse(w[w.length-1][0]);const dots=(c.ev||[]).map(e=>{const x=(Date.parse(e.d0)-t0)/(t1-t0)*W;const pt=w.reduce((a,q)=>Math.abs(Date.parse(q[0])-Date.parse(e.d0))<Math.abs(Date.parse(a[0])-Date.parse(e.d0))?q:a,w[0]);return x>=0&&x<=W?`<circle cx="${x.toFixed(1)}" cy="${y(pt[1]/p0).toFixed(1)}" r="2.6" fill="#ff4d4f"/>`:''}).join('');
 const up=w[w.length-1][1]>=p0;
 return`<svg class="sodsp" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-label="처음 언급 뒤 주가 흐름">${bl?`<polyline fill="none" stroke="#b0b8c1" stroke-dasharray="3 2" stroke-width="1" points="${bl.map(q=>q[0].toFixed(1)+','+y(q[1]).toFixed(1)).join(' ')}"/>`:''}<polyline fill="none" stroke="${up?'#f04452':'#3182f6'}" stroke-width="1.6" points="${w.map((q,i)=>xs[i].toFixed(1)+','+y(q[1]/p0).toFixed(1)).join(' ')}"/>${dots}</svg>`}
function evRows(c){return`<table class="sodev"><thead><tr><th>영상(날짜·제목)</th><th>산 날·값</th>${HZN.map(h=>`<th>${h[1]}</th>`).join('')}<th>시장보다?</th></tr></thead><tbody>${(c.ev||[]).map(e=>{const hit3=e.r3==null?null:e.r3>0;const beat=e.rn!=null&&e.bn!=null?e.rn>e.bn:null;
 return`<tr><td><a href="https://www.youtube.com/watch?v=${E(e.v)}" target="_blank" rel="noopener"><b>${E(e.d)}</b> ${E(e.t)}</a></td><td><small>${E(e.d0)}</small><br>${fmtP(e.p0,c.cur)}</td>${HZN.map(([k,lab,b])=>`<td title="같은 기간 시장 ${e[b]==null?'—':(e[b]>=0?'+':'')+(e[b]||0).toFixed(1)+'%'}">${pc(e[k])}${k==='r3'&&hit3!=null?(hit3?' ✅':' ❌'):''}</td>`).join('')}<td>${beat==null?'—':beat?'🟢 앞섬':'🔴 뒤짐'}<br><small>시장 ${e.bn==null?'—':(e.bn>=0?'+':'')+e.bn.toFixed(1)+'%'}</small></td></tr>`}).join('')}</tbody></table>`}
function fmtP(p,cur){if(p==null)return'';const k=cur==='KRW';return(k?Math.round(p).toLocaleString('ko-KR')+'원':p.toLocaleString('en-US',{maximumFractionDigits:2})+(cur?' '+cur:''))}
let PBASE='avg',PSK='rn',PSD=-1;
const COLS=[['r1','1개월'],['r3','3개월'],['r6','6개월'],['r12','1년'],['rn','오늘까지']];
function valOf(c,k){if(PBASE==='first')return c.first?c.first[k]:null;if(PBASE==='last'){const e=(c.ev||[])[0];return e?e[k]:null}
 if(!(c.ev||[]).length)return c.last?c.last[k]:null;const L=(c.ev||[]).map(e=>e[k]).filter(v=>v!=null);return L.length?L.reduce((a,b)=>a+b,0)/L.length:null}
function bmOf(c,k){const b='b'+k.slice(1);if(PBASE==='first')return c.first?c.first[b]:null;if(PBASE==='last'){const e=(c.ev||[])[0];return e?e[b]:null}
 if(!(c.ev||[]).length)return c.last?c.last[b]:null;const L=(c.ev||[]).map(e=>e[b]).filter(v=>v!=null);return L.length?L.reduce((a,x)=>a+x,0)/L.length:null}
function heat(v,x){x=x||'';if(v==null)return`<td class="pxn${x}"><span class="pxna">—</span></td>`;const a=Math.min(1,Math.abs(v)/60)*.16+.04;const bg=v>=0?`rgba(240,68,82,${a.toFixed(3)})`:`rgba(49,130,246,${a.toFixed(3)})`;
 return`<td class="pxn${x}"><span class="pxv ${v>=0?'up':'dn'}" style="background:${bg}">${v>=0?'+':''}${Math.abs(v)>=1000?Math.round(v).toLocaleString():v.toFixed(1)}%</span></td>`}

/* 넓은 분야: 세부 분야(cat) 글자로 나눔 */
const BC=[['반도체',/칩|메모리|HBM|파운드리|반도체|낸드|CPU|장비|D램|웨이퍼/],['AI·클라우드',/AI|클라우드|검색|데이터|SNS|플랫폼|소프트|모델/],['자동차·로봇',/자동차|전기차|로봇|자율|휴머노이드|모빌리티/],['에너지·배터리',/배터리|원전|발전|에너지|2차전지|전력|소재|제련|철강|비철/],['우주·방산',/우주|위성|방산|항공/],['바이오·헬스',/약|바이오|헬스|의료|비만|당뇨|진단/],['기기·통신',/스마트폰|기기|가전|통신|디스플레이|게임|콘텐츠|스트리밍/]];
function bcat(c){c=c||'';for(const [n,r] of BC)if(r.test(c))return n;return'기타'}
const CATX={};function catOf(n,c){if(c)return c;if(CATX[n]!=null)return CATX[n];let v='';try{const P=window.PEER&&PEER._D;if(P&&P.co&&P.co[n])v=P.co[n].cat||''}catch(e){}return CATX[n]=v}
/* 다른 채널(peer.json) 자료를 SOD 화면과 같은 모양으로 바꿈 */
const TN={rec:'긍정',bad:'우려',neu:'중립'};
function peerModel(k){const M=(PEER.mentions(k)||[]);const P=PEER._D||{};const by={};
 M.forEach(m=>{(by[m.n]=by[m.n]||[]).push(m)});const co={},list=[];
 Object.entries(by).forEach(([n,L])=>{L.sort((a,b)=>b.d.localeCompare(a.d));const cnt={rec:0,neu:0,bad:0};L.forEach(m=>cnt[m.tone]=(cnt[m.tone]||0)+1);
  const tone=cnt.rec>cnt.bad&&cnt.rec>=1&&cnt.rec>=cnt.neu*0.5?'긍정':cnt.bad>cnt.rec&&cnt.bad>=cnt.neu*0.5?'우려':'중립';
  const ev=L.map(m=>{const e={v:m.v,d:m.d,t:m.t,d0:m.d,tone:m.tone};if(m.r)['r1','r3','r6','r12','rn'].forEach((h,i)=>{if(m.r[i]!=null)e[h]=m.r[i]});if(m.b)['b1','b3','b6','b12','bn'].forEach((h,i)=>{if(m.b[i]!=null)e[h]=m.b[i]});return e});
  const tk=(P.co&&P.co[n]&&P.co[n].tk)||L[0].tk||'비상장';const cat=(P.co&&P.co[n]&&P.co[n].cat)||'';const sp=PX&&PX.co&&PX.co[n];
  list.push({n,tk,cat,one:'',yt:{tone,why:''},first:L[L.length-1].d,last:L[0].d,nv:L.length,vids:L.map(m=>({v:m.v,d:m.d,t:m.t}))});
  if(tk&&tk!=='비상장')co[n]={tk,tone,ev,first:ev[ev.length-1],last:ev[0],w:sp?sp.w:null,bm:sp?sp.bm:null,cur:sp?sp.cur:null,px:sp?sp.px:null,pxd:sp?sp.pxd:null}});
 list.sort((a,b)=>b.nv-a.nv);
 return{XP:{co,bm:PX?PX.bm:{},at:(PEER._PX&&PEER._PX.at)||(PX&&PX.at)||'',src:'Yahoo Finance 일봉 종가(지연 시세) · 영상 제목 말투 기준'},XD:{co:list,minor:[]}}}
/* 유튜버들의 공통 의견: 최근 3개월 모든 채널 언급을 모아 규칙으로 정리(매번 최신 자료로 다시 계산) */
function consensus(){const P=window.PEER&&PEER._D;if(!P||!P.co)return'';const chs=PEER.channels()||[];const cut=new Date(Date.now()-90*864e5).toISOString().slice(0,10);
 const R=[];const th={};Object.entries(P.co).forEach(([n,c])=>{let nch=0;const t={rec:0,neu:0,bad:0};Object.entries(c.ch||{}).forEach(([k,L])=>{const R2=L.filter(v=>v[1]>=cut);if(R2.length)nch++;R2.forEach(v=>t[v[3]]=(t[v[3]]||0)+1)});
  const tot=t.rec+t.neu+t.bad;if(!tot)return;R.push({n,nch,t,tot,cat:c.cat});const b=bcat(c.cat);th[b]=th[b]||{rec:0,neu:0,bad:0,tot:0};['rec','neu','bad'].forEach(x=>th[b][x]+=t[x]);th[b].tot+=tot});
 if(!R.length)return'';const all=R.reduce((a,r)=>a+r.tot,0);R.sort((a,b)=>b.nch-a.nch||b.tot-a.tot);const top=R.slice(0,4);
 const TH=Object.entries(th).filter(([k])=>k!=='기타').sort((a,b)=>b[1].tot-a[1].tot);const t1=TH[0],t2=TH[1];
 const net=x=>(x.rec-x.bad)/Math.max(1,x.tot);const pos=TH.filter(([k,x])=>x.tot>=15).sort((a,b)=>net(b[1])-net(a[1]));
 const good=R.filter(r=>r.nch>=2&&r.t.rec>=3&&r.t.rec>r.t.bad).sort((a,b)=>(b.t.rec-b.t.bad)-(a.t.rec-a.t.bad)).slice(0,3).map(r=>r.n);
 const worry=R.filter(r=>r.nch>=2&&r.t.bad>=3&&r.t.bad>r.t.rec).sort((a,b)=>(b.t.bad-b.t.rec)-(a.t.bad-a.t.rec)).slice(0,3).map(r=>r.n);
 const pct=x=>Math.round(x*100);const lk=n=>`<a href="#" class="pxgo" data-go="${E(n)}">${E(n)}</a>`;
 const s1=`최근 3개월 ${chs.length}개 채널이 가장 많이 같이 다룬 건 ${top.map(r=>`${lk(r.n)}(${r.nch}곳)`).join('·')}이고, 전체 이야기의 ${pct(((t1?t1[1].tot:0)+(t2?t2[1].tot:0))/all)}%가 ${t1?t1[0]:''}${t2?'·'+t2[0]:''} 얘기예요.`;
 const s2=pos.length>=2?`분위기는 <b class="up">${pos[0][0]}</b> 쪽이 가장 좋고 <b class="dn">${pos[pos.length-1][0]}</b> 쪽은 걱정이 더 많아요${good.length?` — 여러 채널이 같이 좋게 본 곳은 ${good.map(lk).join('·')}`:''}${worry.length?`, 같이 걱정한 곳은 ${worry.map(lk).join('·')}`:''}.`:'';
 return`<div class="pxcons"><span class="pxbadge">유튜버들의 공통 의견</span><p>${s1} ${s2}</p><small>Claude가 ${chs.length}개 채널 최근 3개월 영상 ${all.toLocaleString()}건의 회사·분야·제목 말투를 모아 정리 · 새 영상이 들어오면 자동으로 다시 계산</small></div>`}
/* 🏆 📡 분석 채널 전체 중 3개월 적중률 상위 5개 (12/21 대표 요청). 표본이 너무 적으면(10건 미만) 운일 수 있어 빼고, 같으면 표본 많은 쪽 먼저 */
function top5(){const chs=(window.PEER&&PEER.channels&&PEER.channels())||[];if(!chs.length)return'';const R=[];
 chs.forEach(c=>{let sc=null;try{sc=PEER.score(c.k,1)}catch(e){}if(sc&&sc.hit!=null&&sc.nt>=10)R.push({c,sc})});
 if(!R.length)return'';R.sort((a,b)=>b.sc.hit-a.sc.hit||b.sc.nt-a.sc.nt);const T=R.slice(0,5);const pc2=v=>v==null?'–':(v>0?'+':'')+v.toFixed(1)+'%';
 return`<div class="pxtop5"><div class="pxt5h"><b>🏆 3개월 적중률 TOP 5</b><small>분석 채널 ${chs.length}개 중 채점된 ${R.length}개(좋다·걱정 영상 10건 이상)에서 · 누르면 그 채널 추천 종목</small></div>
 <div class="pxt5l">${T.map((x,i)=>`<button data-ch="${E(x.c.k)}" class="${CH===x.c.k?'on':''}" title="좋게 말한 ${x.sc.recN}건 중 ${x.sc.recUp}건 오름 · 걱정한 ${x.sc.badN}건 중 ${x.sc.badDn}건 내림"><span class="pxt5n">${i+1}</span><span class="pxt5c"><b>${E(String(x.c.short||x.c.name).replace(/\s*\[[^\]]*$/,""))}</b><small>${E(x.c.kind||'')}${x.c.sub?' · ⭐내 구독':''}</small></span><span class="pxt5v"><b class="${x.sc.hit>=50?'up':'dn'}">${Math.round(x.sc.hit)}%</b><small>${x.sc.nt}건 채점 · 추천 뒤 3개월 ${pc2(x.sc.recAvg)}</small></span></button>`).join('')}</div>
 <p class="t2fine">적중률 = 좋게 말한 영상 뒤 3개월 동안 주가가 오르고, 걱정한 영상 뒤 내린 비율(Yahoo Finance 종가). 지난 성적이라 앞으로도 맞는다는 보장은 없어요. 사라는 추천 아님.</p></div>`}
function chStrip(){const chs=(window.PEER&&PEER.channels&&PEER.channels())||[];if(!chs.length)return'';
 const cf=new Set(LS.g('yt-chfav',[]));const L=chs.slice().sort((a,b)=>(cf.has(b.k)?1:0)-(cf.has(a.k)?1:0));
 return`<div class="pxchs">${L.map(c=>{let sc=null;try{sc=PEER.score(c.k,1)}catch(e){}const h=sc&&sc.hit!=null?Math.round(sc.hit):null;
  return`<button data-ch="${E(c.k)}" class="${CH===c.k?'on':''}"><b><span class="pxchf" data-chf="${E(c.k)}" title="${cf.has(c.k)?'즐겨찾기 빼기':'유튜버 즐겨찾기 추가'}">${cf.has(c.k)?'⭐':'☆'}</span> ${E(c.short||c.name)}</b><small>${c.subs!=null?E(c.subs)+'만 구독':''}${c.sub?' · ⭐내 구독':''}</small><em>${E(c.kind||'')}</em>${h!=null?`<i>3개월 적중 ${h}%</i>`:'<i class="na">적중률 계산 중</i>'}</button>`}).join('')}</div>`}
async function pxUI(el,inAI){if(!el.firstChild)el.innerHTML='<div class="t2empty">유튜버 추천 종목 불러오는 중…</div>';const [,,pr]=await Promise.all([load(),loadPx(),window.PEER&&PEER.load?PEER.load().catch(()=>null):null]);if(pr&&window.PEER){PEER._D=pr.D;PEER._PX=pr.PX}
 CH=LS.g('yt-ch','sod');const CHS=(window.PEER&&PEER.channels&&PEER.channels())||[];if(CH!=='sod'&&!CHS.some(c=>c.k===CH))CH='sod';
 if(CH==='sod'){XP=PX;XD=D}else{const m=peerModel(CH);XP=m.XP;XD=m.XD}
 const CHO=CHS.find(c=>c.k===CH)||{k:'sod',name:'에스오디 SOD',short:'SOD'};const CHN=CHO.short||CHO.name;
 if(!XP||!XP.co){el.innerHTML=`<section class="t2card sodwrap"><h3>📺 유튜버 추천 종목 성적표</h3>${inAI?viewTabs():''}${consensus()}${top5()}${chStrip()}<div class="t2empty">주가 자료를 처음 모으는 중이에요(1시간 안에 자동으로 채워져요).</div></section>`;bindTabs(el);return}
 const fav=new Set(LS.g('sod-fav',[]));
 const S={rec:stats('rec'),neu:stats('neu'),bad:stats('bad')};const r3=S.rec.find(x=>x.k==='r3'),b3=S.bad.find(x=>x.k==='r3'),rn=S.rec.find(x=>x.k==='rn'),bn=S.bad.find(x=>x.k==='rn');
 const ALL=Object.entries(XP.co).map(([n,c])=>{const mi=(XD.minor||[]).find(x=>x.n===n);return Object.assign({n},c,{g:TONE[c.tone]||'neu',o:XD.co.find(x=>x.n===n),mlast:mi&&mi.last})});
 XD.co.concat((XD.minor||[]).map(m=>Object.assign({},m,{yt:{tone:'잠깐 언급'},mi:1}))).forEach(o=>{if(XP.co[o.n])return;ALL.push({n:o.n,tk:o.tk||'비상장',tone:(o.yt||{}).tone||'중립',g:TONE[(o.yt||{}).tone]||'neu',o:o.mi?null:o,mlast:o.mi?o.last:null,ev:[],unl:o.tk==='비상장'||!o.tk})});
 const cnt=g=>g==='all'?ALL.length:g==='fav'?ALL.filter(c=>fav.has(c.n)).length:ALL.filter(c=>c.g===g).length;
 ALL.forEach(c=>{c.cat=catOf(c.n,(c.o&&c.o.cat)||(XD.co.find(x=>x.n===c.n)||{}).cat||'');c.bc=bcat(c.cat)});
 const CATS=['전체',...BC.map(x=>x[0]),'기타'].filter(k=>k==='전체'||ALL.some(c=>c.bc===k));if(!CATS.includes(CATF))CATF='전체';
 let L=PFIL==='fav'?ALL.filter(c=>fav.has(c.n)):PFIL==='all'?ALL:ALL.filter(c=>c.g===PFIL);if(CATF!=='전체')L=L.filter(c=>c.bc===CATF);
 const lastEv=c=>(c.ev&&c.ev[0]&&c.ev[0].d)||(c.unl&&c.o?c.o.last:'')||c.mlast||'';
 const key=c=>PSK==='last'?lastEv(c):PSK==='vs'?(valOf(c,'rn')==null||bmOf(c,'rn')==null?null:valOf(c,'rn')-bmOf(c,'rn')):PSK==='hit'?(()=>{const a=(c.ev||[]).filter(e=>e.r3!=null);return a.length?a.filter(e=>e.r3>0).length/a.length:null})():valOf(c,PSK);
 L=L.slice().sort((a,b)=>{const x=key(a),y=key(b);if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return-1;return(x<y?-1:x>y?1:0)*PSD});
 const hit=c=>{const a=(c.ev||[]).filter(e=>e.r3!=null);if(!a.length)return'<span class="pxna">—</span>';const u=a.filter(e=>e.r3>0).length;return`<span class="pxhit"><i style="width:${(u/a.length*100).toFixed(0)}%"></i></span><small>${u}/${a.length}</small>`};
 const SEL=['r1','r3','r6','r12','rn','vs'].includes(PSK)?PSK:'rn';const pc2=k=>' pxc'+(k===SEL?' sel':'');
 const th=(k,lab,cls)=>`<th class="pxs ${cls||''}${['r1','r3','r6','r12','rn','vs'].includes(k)?pc2(k):''}${PSK===k?' on':''}" data-sk="${k}">${lab}<i>${PSK===k?(PSD<0?'▼':'▲'):'↕'}</i></th>`;
 const sg=(v,d=0)=>v==null?'—':(v>=0?'+':'')+v.toFixed(d)+'%';
 const kpi=(lab,big,sub,good)=>`<div class="pxk"><small>${lab}</small><b class="${good?'g':''}">${big}</b><em>${sub}</em></div>`;
 el.innerHTML=`<section class="sodwrap pxw">${consensus()}${top5()}${chStrip()}
 <div class="pxhero"><div class="pxhd"><span class="pxbadge">${E(CHN)} TRACK RECORD</span><h3>${E(CHO.name||CHN)} 추천 종목 성적표</h3><p>${E(CHN)} 영상이 나온 다음 날 샀다면 — 그 뒤 실제로 올랐을까요? · 주가 ${E(XP.at)} 기준 · 매일 자동, 새 영상 나오면 바로 추가</p></div>
 <div class="pxkpis">${kpi('👍 좋게 본 종목 · 3개월 뒤 오른 비율',r3&&r3.n?r3.upr.toFixed(0)+'%':'—',r3&&r3.n?`${r3.up}/${r3.n}건 · 가운데값 ${sg(r3.med,1)} · 시장 평균 ${sg(r3.bavg,1)}`:'',r3&&r3.upr>=50)}
 ${kpi('👍 좋게 본 종목 · 오늘까지 오른 비율',rn&&rn.n?rn.upr.toFixed(0)+'%':'—',rn&&rn.n?`${rn.up}/${rn.n}건 · 시장보다 더 오른 비율 ${rn.beatr==null?'—':rn.beatr.toFixed(0)+'%'}`:'',rn&&rn.upr>=50)}
 ${kpi('⚠️ 걱정한 종목 · 오늘까지 오른 비율',bn&&bn.n?bn.upr.toFixed(0)+'%':'—',bn&&bn.n?`${bn.up}/${bn.n}건 · 낮을수록 ${E(CHN)} 경고가 맞음 (3개월 ${b3&&b3.n?b3.upr.toFixed(0)+'%':'—'})`:'',false)}</div></div>
 ${inAI?viewTabs():CH==='sod'?`<p class="pxback"><a href="#ai?s=sod" class="sodback">← 📺 SOD 언급 기업 카드(왜 언급했나·Claude 근거)</a></p>`:`<p class="pxback t2fine">${E(CHO.why||'')} · <a href="https://www.youtube.com/channel/${E(CHO.id||'')}" target="_blank" rel="noopener">채널 열기 ↗</a> · 말투는 영상 제목으로 판단(자막까지 읽은 건 SOD뿐)</p>`}
 <div class="pxlay"><aside class="pxside">${(()=>{const G=[['rec','👍 좋게 본 종목',XD.co.filter(o=>TONE[(o.yt||{}).tone]==='rec')],['bad','⚠️ 걱정한 종목',XD.co.filter(o=>TONE[(o.yt||{}).tone]==='bad')],['neu','😐 중립으로 다룬 종목',XD.co.filter(o=>(TONE[(o.yt||{}).tone]||'neu')==='neu')],['min','📎 잠깐 언급',(XD.minor||[])]];
 const tot=G.reduce((a,g)=>a+g[2].length,0),lst=G.reduce((a,g)=>a+g[2].filter(o=>o.tk&&o.tk!=='비상장').length,0);let no=0;
 return`<div class="pxtot"><small>${E(CHN)}가 언급한 종목</small><b>${tot}<i>곳</i></b><em>주가 추적 ${lst}곳 · 비상장 ${tot-lst}곳</em></div>
 <div class="pxgsum">${G.map(([k,n,L])=>`<button data-pf="${k}" class="${PFIL===k?'on':''}"><span>${n}</span><b>${L.length}</b><small>상장 ${L.filter(o=>o.tk&&o.tk!=='비상장').length}</small></button>`).join('')}</div>
 <div class="pxnames">${G.map(([k,n,L])=>`<details${k!=='min'||PFIL==='min'?' open':''}><summary>${n} <b>${L.length}</b></summary><ol start="${no+1}">${L.map(o=>{no++;const ls=o.tk&&o.tk!=='비상장';const r=ls&&XP.co[o.n]?valOf(Object.assign({n:o.n},XP.co[o.n]),'rn'):null;return`<li><a href="#" class="pxgo${ls?'':' unl'}${POPEN===o.n?' on':''}" data-go="${E(o.n)}">${E(o.n)}</a>${ls?(r==null?'':`<i class="${r>=0?'up':'dn'}">${r>=0?'+':''}${Math.abs(r)>=1000?Math.round(r).toLocaleString():r.toFixed(0)}%</i>`):'<i class="na">비상장</i>'}</li>`}).join('')}</ol></details>`).join('')}</div>`})()}</aside><div class="pxmain">
 <div class="pxbar"><div class="pxseg">${[['all','전체'],['rec','👍 좋게 본 종목'],['bad','⚠️ 걱정한 종목'],['neu','😐 중립'],['min','📎 잠깐 언급'],['fav','⭐ 즐겨찾기만']].map(([k,n])=>`<button data-pf="${k}" class="${PFIL===k?'on':''}">${n}<small>${cnt(k)}</small></button>`).join('')}</div>
 <div class="pxseg pxseg2"><span>수익률 기준</span>${[['avg','영상마다 평균'],['first','처음 언급부터'],['last','최근 영상부터']].map(([k,n])=>`<button data-pb="${k}" class="${PBASE===k?'on':''}">${n}</button>`).join('')}</div></div>
 <div class="pxcats"><span>분야</span>${CATS.map(k=>`<button data-cat="${E(k)}" class="${CATF===k?'on':''}">${E(k)}<small>${k==='전체'?ALL.length:ALL.filter(c=>c.bc===k).length}</small></button>`).join('')}</div>
 <div class="pxmsort"><span>정렬</span>${[['rn','오늘까지'],['r1','1개월'],['r3','3개월'],['r6','6개월'],['r12','1년'],['vs','시장 대비'],['hit','적중'],['last','최근 영상']].map(([k,n])=>`<button data-sk="${k}" class="${PSK===k?'on':''}">${n}${PSK===k?(PSD<0?' ▼':' ▲'):''}</button>`).join('')}</div>
 <div class="pxtw"><table class="pxt"><thead><tr><th class="pxst">종목</th>${th('last','최근 영상','pxdt')}${COLS.map(([k,n])=>th(k,n)).join('')}${th('vs','시장 대비')}${th('hit','3개월 적중',PSK==='hit'?'':'pxh')}<th class="pxsp">흐름</th></tr></thead><tbody>
 ${L.map(c=>{const vs=valOf(c,'rn')!=null&&bmOf(c,'rn')!=null?valOf(c,'rn')-bmOf(c,'rn'):null;return`<tr class="pxr${POPEN===c.n?' open':''}" data-n="${E(c.n)}"><td class="pxst"><button class="sodfav" data-fv="${E(c.n)}" title="${fav.has(c.n)?'즐겨찾기 빼기':'즐겨찾기 추가'}">${fav.has(c.n)?'⭐':'☆'}</button><div><a href="#" class="sodnm" data-c="${E(c.n)}" title="누르면 차트">${E(c.n)}</a><small><b class="pxtone t-${E(c.tone)}">${E(c.tone)}</b> <span class="pxcat">${E(c.cat||c.bc)}</span> ${c.unl?'<b class="pxunl">비상장 · 주가 없음</b>':E(c.tk)+' · '+fmtP(c.px,c.cur)}</small></div></td>
 <td class="pxdt">${(()=>{const xo=XD.co.find(x=>x.n===c.n);const v=(c.ev&&c.ev[0]&&c.ev[0].v)||(xo&&xo.vids&&xo.vids[0]&&xo.vids[0].v);return v?`<a class="pxyt" href="https://www.youtube.com/watch?v=${E(v)}" target="_blank" rel="noopener" title="이 종목을 언급한 최근 영상 열기">▶ ${E(lastEv(c))}</a>`:E(lastEv(c))})()}${c.ev&&c.ev[0]&&c.ev[0].new?' <i class="sodnb">NEW</i>':''}</td>${COLS.map(([k])=>heat(valOf(c,k),pc2(k))).join('')}${heat(vs,pc2('vs'))}<td class="pxn${PSK==='hit'?'':' pxh'}">${hit(c)}</td><td class="pxsp">${spark(c,(XP.bm||{})[c.bm])}</td></tr>
 ${POPEN===c.n?`<tr class="pxdet"><td colspan="${COLS.length+5}"><div class="pxdd"><p class="t2fine">빨간 점 = ${E(CHN)} 영상이 나온 때 · 회색 점선 = 같은 기간 ${E(((XP.bm||{})[c.bm]||{}).n||'시장')} · 처음 언급(${E((c.first||{}).d0||'')}) ${fmtP((c.first||{}).p0,c.cur)} → 지금 ${fmtP(c.px,c.cur)}(${E(c.pxd)})${(c.first||{}).pre?' · 처음 언급 때는 상장 전이라 상장 첫날 값 기준':''}</p>${c.unl?`<p class="sodwhy">🔒 아직 주식시장에 없는 회사(비상장)라 주가를 따라갈 수 없어요. ${c.o&&c.o.cl&&c.o.cl.how?'🧭 투자하려면: '+E(c.o.cl.how):''}</p>`:(c.ev||[]).length?evRows(c):`<p class="sodwhy">📎 SOD가 지나가며 ${((XD.minor||[]).find(x=>x.n===c.n)||{}).nv||''}번 언급한 회사예요(핵심 영상 없음). 표의 숫자는 마지막 언급(${E(c.mlast||'')}) 다음 거래일 ${fmtP((c.last||{}).p0,c.cur)}에 샀다고 친 값이에요.</p>`}${c.o&&c.o.yt?`<p class="sodwhy">📺 SOD: ${E(c.o.yt.why||'')}</p>`:''}<p>${c.o?`<a href="#" class="sodcard" data-c="${E(c.n)}">SOD 이유·Claude 근거 카드 →</a> · `:''}<a href="#" class="sodnm" data-c="${E(c.n)}">큰 차트 →</a></p></div></td></tr>`:''}`}).join('')||`<tr><td colspan="${COLS.length+5}"><div class="t2empty">맞는 종목이 없어요 (⭐ 즐겨찾기는 종목 옆 ☆를 눌러 추가)</div></td></tr>`}</tbody></table></div></div></div>
 <details class="sodtbl"><summary>그룹별 기간 성적표 (좋게 본 · 중립 · 걱정한)</summary><table class="sodev pxmx"><thead><tr><th>영상 뒤</th>${['rec','neu','bad'].map(g=>`<th>${GN[g]}</th>`).join('')}</tr></thead><tbody>${HZN.map((h,i)=>`<tr><th>${h[1]}</th>${['rec','neu','bad'].map(g=>{const st=S[g][i];return st.n?`<td><b class="${st.upr>=50?'up':'dn'}">${st.upr.toFixed(0)}%</b> 오름 <small>${st.up}/${st.n}건</small><br><small>가운데값 ${sg(st.med,1)} · 시장보다 나음 ${st.beatr==null?'—':st.beatr.toFixed(0)+'%'}</small></td>`:'<td><span class="pxna">아직 기간이 안 됨</span></td>'}).join('')}</tr>`).join('')}</tbody></table></details>
 <p class="t2fine">열 제목(▲▼)을 누르면 그 기간으로 정렬, 한 번 더 누르면 반대로. "영상마다 평균" = 그 회사를 다룬 핵심 영상 각각에서 다음 거래일 종가에 샀다고 치고 낸 수익률의 평균. "시장 대비" = 오늘까지 수익률 − 같은 기간 ${Object.values(XP.bm||{}).map(b=>E(b.n)).join(' · ')}. "3개월 적중" = 3개월 뒤 오른 영상 수/3개월 지난 영상 수. 빨강 = 오름, 파랑 = 내림(진할수록 큼). "좋게 본 종목" = Claude가 영상 말투를 긍정·기대로 판단한 상장 회사. 표본이 작고, 과거 결과가 앞으로를 보장하지 않아요. 공부용이지 투자 권유가 아니에요. 가격: ${E(XP.src)}.</p></section>`;
 bindTabs(el);
 el.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{PFIL=b.dataset.pf;pxUI(el,inAI)});
 const fo=n=>XD.co.find(x=>x.n===n)||(XD.minor||[]).find(x=>x.n===n)||D.co.find(x=>x.n===n)||(D.minor||[]).find(x=>x.n===n);
 el.querySelectorAll('.pxgo').forEach(a=>a.onclick=e=>{e.preventDefault();const n=a.dataset.go;PFIL='all';CATF='전체';POPEN=n;pxUI(el,inAI).then(()=>{const t=el.querySelector(`tr.pxr[data-n="${CSS.escape(n)}"]`);if(t)t.scrollIntoView({block:'center',behavior:'smooth'})})});
 el.querySelectorAll('[data-chf]').forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.chf;const st=new Set(LS.g('yt-chfav',[]));st.has(k)?st.delete(k):st.add(k);LS.s('yt-chfav',[...st]);pxUI(el,inAI)});
 el.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{CH=b.dataset.ch;LS.s('yt-ch',CH);POPEN=null;CATF='전체';PFIL='all';pxUI(el,inAI)});
 el.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{CATF=b.dataset.cat;pxUI(el,inAI)});
 el.querySelectorAll('[data-pb]').forEach(b=>b.onclick=()=>{PBASE=b.dataset.pb;pxUI(el,inAI)});
 el.querySelectorAll('[data-sk]').forEach(b=>b.onclick=()=>{const k=b.dataset.sk;if(PSK===k)PSD=-PSD;else{PSK=k;PSD=-1}pxUI(el,inAI)});
  el.querySelectorAll('.sodnm').forEach(a=>a.onclick=e=>{e.preventDefault();e.stopPropagation();const o=fo(a.dataset.c);if(o)chart(o)});
 el.querySelectorAll('.sodfav').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const n=b.dataset.fv;const s=new Set(LS.g('sod-fav',[]));s.has(n)?s.delete(n):s.add(n);LS.s('sod-fav',[...s]);pxUI(el,inAI)});
 el.querySelectorAll('.sodsp').forEach(sv=>sv.onclick=e=>{e.stopPropagation();const n=sv.closest('tr').dataset.n;const o=fo(n);if(o)chart(o)});
 el.querySelectorAll('tr.pxr').forEach(r=>r.onclick=e=>{if(e.target.closest('a,button'))return;POPEN=POPEN===r.dataset.n?null:r.dataset.n;pxUI(el,inAI).then(()=>{const t=el.querySelector('tr.pxr.open');if(t)t.scrollIntoView({block:'nearest'})})});
 el.querySelectorAll('.sodcard').forEach(a=>a.onclick=e=>{e.preventDefault();VIEW='both';LS.s('sod-view','both');OPEN=a.dataset.c;FIL='전체';Q='';if(inAI)ui(el).then(()=>{const d=el.querySelector(`details.sodco[data-n="${CSS.escape(OPEN)}"]`);if(d)d.scrollIntoView({block:'start'})});else{try{localStorage.setItem('sub-ai','sod')}catch(_){}location.hash='#ai?s=sod'}});
}
function viewTabs(){return`<div class="whty sodtabs">${[['both','📺+🧠 나란히'],['yt','📺 SOD가 왜 언급했나'],['cl','🧠 Claude가 본 근거'],['px','📈 추천 종목 따라가기 (올랐나?)']].map(([k,n])=>`<button data-vw="${k}" class="${VIEW===k?'on':''}">${n}</button>`).join('')}</div>`}
function bindTabs(el){el.querySelectorAll('[data-vw]').forEach(b=>b.onclick=()=>{VIEW=b.dataset.vw;LS.s('sod-view',VIEW);ui(el)})}
VIEW=LS.g('sod-view','both');if(VIEW==='px')VIEW='both';
{const st=document.createElement('style');st.textContent=`.sfbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}.sflab{font-size:12px;color:#8b95a1;margin-right:2px}.sfbar button{all:unset;cursor:pointer;font-size:13px;font-weight:700;padding:6px 12px;border-radius:999px;border:1px solid #e5e8eb;color:#4e5968}.sfbar button.on{background:#191f28;border-color:#191f28;color:#fff}.sfbar button i{font-style:normal;margin-left:4px}
.sfpanel{background:#f9fafb;border-radius:14px;padding:8px 12px;margin:6px 0 10px}.sfpanel summary{cursor:pointer;font-weight:700;font-size:14px;color:#333d4b}.sfpanel summary b{color:#3182f6}.sfpanel summary em{font-style:normal;font-weight:400;color:#6b7684;font-size:13px;margin-left:8px}.sfpanel summary em b{color:#191f28}
.sfgrid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-top:8px}.sfgrid h6{margin:0 0 4px;font-size:12px;color:#6b7684}.sfgrid label{display:flex;align-items:center;gap:6px;font-size:13px;padding:3px 0;cursor:pointer}.sfgrid label small{color:#b0b8c1;margin-left:auto}.sfreset{all:unset;cursor:pointer;margin-top:6px;font-size:12px;color:#f04452;font-weight:700}
@media(max-width:760px){.sfgrid{grid-template-columns:1fr 1fr}}body.mob .sfgrid{grid-template-columns:1fr 1fr}
.sodwrap h3{display:block!important}.sodwrap h3 small{display:block;font-weight:400;color:#8b95a1;font-size:13px;margin-top:4px}.sodlead{color:#333d4b;font-size:15px;line-height:1.6;margin:6px 0 10px}
.sodtabs button{font-weight:700}.sodq{all:unset;border:1px solid #e5e8eb;border-radius:999px;padding:6px 12px;font-size:14px;min-width:200px;flex:1}
.sodco{border-top:1px solid #f2f4f6}.sodco>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:12px 4px;cursor:pointer}.sodco>summary::-webkit-details-marker{display:none}
.sodr{width:26px;text-align:center;color:#8b95a1}.sodfav{all:unset;cursor:pointer;font-size:16px}.sodn{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.sodnm{font-weight:800;font-size:16px;color:#191f28;text-decoration:none;border-bottom:1px dashed #b0b8c1;align-self:flex-start}.sodnm:hover{color:#3182f6}
.sodn small{color:#8b95a1;font-size:12px}.sodone{color:#4e5968;font-size:14px}
.sodbar{width:150px;display:flex;align-items:center;gap:6px}.sodbar i{display:block;height:8px;border-radius:4px;background:#3182f6;min-width:3px}.sodbar em{font-style:normal;font-size:12px;color:#4e5968;white-space:nowrap}
.sodgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:4px 4px 16px}.sodgrid.v-yt,.sodgrid.v-cl{grid-template-columns:1fr}
.sodcol{background:#f9fafb;border-radius:16px;padding:14px 16px}.sodyt{border-left:4px solid #ff4d4f}.sodcl{border-left:4px solid #7048e8}
.sodcol h4{margin:0 0 6px;font-size:15px}.sodwhy{margin:0 0 8px;line-height:1.6;font-size:14px;color:#191f28}.sodpts,.soddl ul{margin:0 0 8px;padding-left:18px;font-size:14px;line-height:1.55}
.sodtone{font-size:12px;color:#6b7684;margin-bottom:6px}.t-긍정{color:#12b886}.t-우려{color:#f03e3e}.t-중립{color:#4e5968}.t-기대{color:#3182f6}
.sodvd summary{cursor:pointer;font-size:13px;color:#3182f6;font-weight:700}.sodvd ul{list-style:none;padding:0;margin:6px 0 0;max-height:420px;overflow:auto}
.sodvd li{padding:6px 0;border-bottom:1px solid #eef0f3;font-size:13px}.sodvd li a{color:#191f28;text-decoration:none}.sodvd li a:hover{color:#3182f6}.sodvd li b{color:#8b95a1;font-weight:500;margin-right:4px}
.sodvd q{display:block;color:#6b7684;font-size:12px;margin-top:2px}.soddl{margin:0}.soddl dt{font-weight:700;font-size:13px;margin-top:6px}.soddl dd{margin:2px 0 0;font-size:14px;line-height:1.55}
.sodfin{display:flex;flex-direction:column;gap:2px;font-size:13px}.sodfin i{font-style:normal;color:#12b886}.sodfin i.dn{color:#f03e3e}.sodminor{margin-top:12px;font-size:13px;color:#6b7684}.sodminor summary{cursor:pointer}.sodnm2{display:inline-block;margin:3px 6px 3px 0;padding:4px 10px;border-radius:999px;background:#f2f4f6;color:#333d4b;text-decoration:none}.sodnm2 small{color:#8b95a1}.sodsrc{font-size:12px;color:#8b95a1;margin:8px 0 0}.sodsrc a{color:#3182f6}
.sodbox{width:min(1400px,100%);height:94vh;display:flex;flex-direction:column}.sodbox .asmhd{display:flex;gap:12px;align-items:center}.sodbox .asmhd b{flex:1}.sodcv{position:relative;flex:1;min-height:280px}.sodsvg{display:block;width:100%;height:auto}.sodchg{font-size:14px;color:#4e5968;margin:2px 0 6px}.sodchg .up{color:#d6293a}.sodchg .dn{color:#1b64da}.sodtip{display:none;position:absolute;top:30px;background:#191f28;color:#fff;font-size:12px;padding:6px 8px;border-radius:8px;pointer-events:none;white-space:nowrap}.sodpxnow{font-size:15px}.sodpxnow small{color:#8b95a1}.sodrg{align-items:center}.sodbmck{font-size:13px;color:#6b7684;margin-left:8px}.sodbox{height:auto!important;max-height:96vh}.sodtv{flex:1;width:100%;border:0;border-radius:12px;min-height:300px}
@media(max-width:760px){.sodgrid{grid-template-columns:1fr}.sodbar{width:80px}.sodq{min-width:0}}
body.mob .sodgrid{grid-template-columns:1fr}
.sodnew{background:#fff7f7;border:1px solid #ffe3e3;border-radius:16px;padding:10px 14px;margin:0 0 10px}.sodnew>b{display:block;font-size:15px}.sodnew>b small,.sodnew>small{font-weight:400;color:#8b95a1;font-size:12px;margin-left:6px}.sodnew ul{list-style:none;padding:0;margin:6px 0 0}.sodnew li{padding:5px 0;border-top:1px solid #ffecec;font-size:14px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.sodnew li>a{color:#191f28;text-decoration:none;flex:1;min-width:220px}.sodnew li>a b{color:#8b95a1;font-weight:500}.sodnew li>a small{color:#ff4d4f}
.sodchip{display:inline-block;margin-left:4px;padding:2px 8px;border-radius:999px;background:#fff;border:1px solid #ffd0d0;color:#c92a2a;font-size:12px;text-decoration:none}.sodnb{font-style:normal;background:#ff4d4f;color:#fff;border-radius:6px;font-size:10px;padding:1px 5px;font-weight:800;margin-right:4px}.sodmore{all:unset;cursor:pointer;color:#3182f6;font-size:13px;margin-top:4px}
.sodkpi{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:8px 0}.sodkpi>div{background:#f9fafb;border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:2px}.sodkpi small{color:#6b7684;font-size:12px}.sodkpi b{font-size:26px}.sodkpi em{font-style:normal;font-size:12px;color:#6b7684}
.sodpx .up{color:#f04452}.sodpx .dn{color:#3182f6}.sodna{color:#b0b8c1}.sodtbl summary{cursor:pointer;color:#3182f6;font-weight:700;font-size:14px;margin:6px 0}
.sodev{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0}.sodev th,.sodev td{border-bottom:1px solid #eef0f3;padding:6px 6px;text-align:left;vertical-align:top}.sodev th{color:#6b7684;font-weight:600;white-space:nowrap}.sodev td a{color:#191f28;text-decoration:none}.sodev td a:hover{color:#3182f6}
.sodpr{border-top:1px solid #f2f4f6}.sodpr>summary{list-style:none;display:flex;align-items:center;gap:12px;padding:10px 4px;cursor:pointer;flex-wrap:wrap}.sodpr>summary::-webkit-details-marker{display:none}.sodm{display:flex;flex-direction:column;min-width:96px;font-size:14px}.sodm small{color:#8b95a1;font-size:11px}.sodsp{cursor:pointer;flex:none}.sodpd{padding:4px 4px 14px;overflow-x:auto}.sodback{color:#3182f6;text-decoration:none;font-weight:700}
@media(max-width:760px){.sodkpi{grid-template-columns:1fr}.sodkpi b{font-size:22px}.sodm{min-width:80px}.sodpr .sodn{flex-basis:100%}}
body.mob .sodkpi{grid-template-columns:1fr}
.pxw{background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.04),0 10px 30px rgba(11,27,58,.08);margin-bottom:14px;padding:0 0 14px}
.pxw>*:not(.pxhero){margin-left:20px;margin-right:20px}
.pxhero{background:radial-gradient(1200px 300px at 0% 0%,#1d3b72 0%,transparent 60%),linear-gradient(135deg,#0a1630 0%,#10234a 55%,#0d1b3a 100%);color:#fff;padding:24px 24px 20px}
.pxbadge{display:inline-block;font-size:11px;letter-spacing:2px;font-weight:800;color:#e9c46a;border:1px solid rgba(233,196,106,.45);border-radius:999px;padding:3px 10px}
.pxhero h3{display:block!important;font-size:24px!important;margin:10px 0 4px!important;color:#fff;letter-spacing:-.5px}.pxhero p{margin:0;color:#aab6cc;font-size:13px}
.pxkpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:18px}
.pxk{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:4px;backdrop-filter:blur(6px)}
.pxk small{color:#aab6cc;font-size:12px}.pxk b{font-size:34px;font-weight:800;letter-spacing:-1px;color:#fff;font-variant-numeric:tabular-nums}.pxk b.g{color:#ff8a94}.pxk em{font-style:normal;color:#8d9bb5;font-size:12px}
.pxback{margin-top:12px}.pxw .sodtabs{margin-top:14px}
.pxbar{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;margin-top:14px;margin-bottom:10px}
.pxseg{display:inline-flex;background:#f2f4f6;border-radius:14px;padding:4px;gap:2px;flex-wrap:wrap}.pxseg button{all:unset;cursor:pointer;padding:8px 14px;border-radius:10px;font-size:14px;font-weight:700;color:#6b7684;display:inline-flex;gap:6px;align-items:center}
.pxseg button small{font-size:11px;font-weight:700;color:#8b95a1;background:#e5e8eb;border-radius:999px;padding:1px 7px}.pxseg button.on{background:#fff;color:#0a1630;box-shadow:0 1px 3px rgba(0,0,0,.1)}.pxseg button.on small{background:#0a1630;color:#e9c46a}
.pxseg2 span{font-size:12px;color:#8b95a1;padding:0 6px 0 8px;align-self:center}.pxseg2 button{font-size:13px;padding:6px 11px}
.pxtw{overflow-x:auto;border:1px solid #eef0f3;border-radius:16px}
.pxt{width:100%;border-collapse:separate;border-spacing:0;font-size:14px;font-variant-numeric:tabular-nums;min-width:860px}
.pxt thead th{position:sticky;top:0;background:#f9fafb;color:#6b7684;font-weight:700;font-size:12px;text-align:right;padding:10px 8px;border-bottom:1px solid #eef0f3;white-space:nowrap;z-index:1}
.pxt th.pxs{cursor:pointer;user-select:none}.pxt th.pxs i{font-style:normal;margin-left:3px;color:#c4cad1;font-size:11px}.pxt th.pxs.on{color:#0a1630}.pxt th.pxs.on i{color:#c9a227}.pxt th.pxs:hover{color:#0a1630}
.pxt th.pxst,.pxt td.pxst{text-align:left;position:sticky;left:0;background:#fff;z-index:2}.pxt thead th.pxst{background:#f9fafb;z-index:3}
.pxt td{padding:10px 8px;border-bottom:1px solid #f2f4f6;vertical-align:middle}.pxr{cursor:pointer;transition:background .15s}.pxr:hover td{background:#fafbff}.pxr.open td{background:#f5f7ff}
.pxt td.pxst{display:flex;gap:8px;align-items:center;min-width:170px}.pxt td.pxst div{display:flex;flex-direction:column;gap:2px}.pxt td.pxst small{font-size:11px;color:#8b95a1}
.pxunl{font-size:11px;color:#8b95a1;background:#eef0f3;border-radius:4px;padding:0 5px}.pxtone{font-weight:700;font-size:11px;padding:0 5px;border-radius:4px;background:#f2f4f6}
.pxdt{text-align:right;color:#6b7684;font-size:12px;white-space:nowrap}.pxn{text-align:right;white-space:nowrap}
.pxv{display:inline-block;min-width:64px;text-align:right;padding:4px 8px;border-radius:8px;font-weight:700}.pxv.up{color:#d6293a}.pxv.dn{color:#1b64da}.pxna{color:#c4cad1}
.pxhit{display:inline-block;width:42px;height:6px;border-radius:3px;background:#eef0f3;vertical-align:middle;margin-right:6px;overflow:hidden}.pxhit i{display:block;height:100%;background:linear-gradient(90deg,#c9a227,#e9c46a)}
.pxsp{text-align:right}.pxdet td{background:#fbfcfe;padding:12px 16px 16px}.pxmx td,.pxmx th{text-align:left}
@media(max-width:760px){.pxkpis{grid-template-columns:1fr}.pxk b{font-size:28px}.pxhero{padding:20px 16px}.pxw>*:not(.pxhero){margin-left:12px;margin-right:12px}.pxseg{width:100%}.pxseg button{flex:1;justify-content:center;padding:8px 8px}}
.sodvg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(220px,1fr);gap:12px;overflow-x:auto;padding:8px 0 4px;scroll-snap-type:x mandatory}.sodvc{scroll-snap-align:start;display:flex;flex-direction:column;gap:6px;min-width:0}
.sodplay{all:unset;cursor:pointer;position:relative;display:block;border-radius:12px;overflow:hidden;aspect-ratio:16/9;background:#000}.sodplay img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .2s}.sodplay:hover img{transform:scale(1.04)}
.sodpi{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px}.sodplay .sodnb{position:absolute;left:6px;top:6px}.sodsh{position:absolute;right:6px;top:6px;font-style:normal;font-size:10px;background:#ff0033;color:#fff;border-radius:6px;padding:1px 5px;font-weight:800}
.sodvt{display:flex;flex-direction:column;gap:3px}.sodvt>a{color:#191f28;text-decoration:none;font-size:14px;font-weight:700;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.sodvt small{color:#8b95a1;font-size:12px}.sodvt span .sodchip{margin:2px 4px 0 0}
.sodpbox{width:min(1100px,100%)}.sodpw{position:relative;aspect-ratio:16/9;background:#000;border-radius:12px;overflow:hidden}.sodpw iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
@media(max-width:760px){.sodvg{grid-auto-columns:72%}}
body.mob .pxkpis{grid-template-columns:1fr}
.pxlay{display:grid;grid-template-columns:250px minmax(0,1fr);gap:16px;margin-top:14px;align-items:start}.pxmain .pxbar{margin-top:0}.sodlay{margin-top:4px}.sodlay .pxmain>.whty:first-child{margin-top:0}
.pxside{position:sticky;top:8px;background:#f9fafb;border:1px solid #eef0f3;border-radius:16px;padding:14px;max-height:calc(100vh - 24px);overflow:auto}
.pxtot{background:linear-gradient(135deg,#0a1630,#13284f);color:#fff;border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:2px}.pxtot small{color:#aab6cc;font-size:12px}.pxtot b{font-size:36px;font-weight:800;color:#e9c46a;letter-spacing:-1px}.pxtot b i{font-style:normal;font-size:16px;margin-left:2px;color:#fff}.pxtot em{font-style:normal;font-size:12px;color:#aab6cc}
.pxgsum{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:10px 0}.pxgsum button{all:unset;cursor:pointer;background:#fff;border:1px solid #eef0f3;border-radius:12px;padding:8px 10px;display:flex;flex-direction:column}.pxgsum button span{font-size:11px;color:#6b7684}.pxgsum button b{font-size:22px;color:#0a1630}.pxgsum button small{font-size:10px;color:#8b95a1}.pxgsum button.on{border-color:#c9a227;box-shadow:0 0 0 2px rgba(201,162,39,.25)}
.pxnames details{margin-top:6px}.pxnames summary{cursor:pointer;font-weight:800;font-size:13px;color:#191f28;padding:4px 0}.pxnames summary b{color:#c9a227;margin-left:4px}
.pxnames ol{margin:2px 0 6px;padding-left:30px;font-size:13px;line-height:1.5}.pxnames li{padding:1px 0}.pxnames li::marker{color:#b0b8c1;font-size:11px}
.pxgo{color:#191f28;text-decoration:none}.pxgo:hover,.pxgo.on{color:#1b64da;font-weight:700}.pxgo.unl{color:#8b95a1}.pxnames li i{font-style:normal;font-size:11px;margin-left:6px;font-weight:700}.pxnames li i.up{color:#d6293a}.pxnames li i.dn{color:#1b64da}.pxnames li i.na{color:#b0b8c1;font-weight:400}
@media(max-width:1000px){.pxlay{grid-template-columns:1fr}.pxside{position:static;max-height:none}.pxnames{max-height:260px;overflow:auto}.pxgsum{grid-template-columns:repeat(4,1fr)}}
body.mob .pxlay{grid-template-columns:1fr}body.mob .pxside{position:static;max-height:none}body.mob .pxnames{max-height:260px;overflow:auto}
.pxcons{margin:14px 20px 0;background:linear-gradient(135deg,#fffaf0,#fff);border:1px solid #f3e3b5;border-radius:18px;padding:14px 18px}.pxcons .pxbadge{color:#9a7412;border-color:#e9c46a}.pxcons p{margin:8px 0 6px;font-size:16px;line-height:1.65;color:#191f28;font-weight:500}.pxcons p .pxgo{font-weight:800;color:#0a1630;border-bottom:1px dashed #c9a227;text-decoration:none}.pxcons p b.up{color:#d6293a}.pxcons p b.dn{color:#1b64da}.pxcons small{color:#8b95a1;font-size:12px}
.pxchs{display:flex;gap:8px;overflow-x:auto;margin:12px 20px 14px;padding-bottom:4px}.pxchs button{all:unset;cursor:pointer;flex:none;min-width:128px;border:1px solid #eef0f3;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;background:#fff}.pxchs button b{font-size:14px;color:#191f28}.pxchs button small{font-size:11px;color:#8b95a1}.pxchs button em{font-style:normal;font-size:11px;color:#6b7684;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}.pxchs button i{font-style:normal;font-size:11px;font-weight:800;color:#9a7412}.pxchs button i.na{color:#b0b8c1;font-weight:400}.pxchs button.on{background:#0a1630;border-color:#0a1630}.pxchs button.on b{color:#fff}.pxchs button.on small,.pxchs button.on em{color:#aab6cc}.pxchs button.on i{color:#e9c46a}
.pxcats{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 10px}.pxcats span{font-size:12px;color:#8b95a1;margin-right:2px}.pxcats button{all:unset;cursor:pointer;font-size:13px;font-weight:700;padding:5px 11px;border-radius:999px;border:1px solid #e5e8eb;color:#4e5968;display:inline-flex;gap:5px}.pxcats button small{color:#b0b8c1;font-weight:700}.pxcats button.on{border-color:#c9a227;background:#fffaf0;color:#0a1630}
.pxcat{font-size:11px;color:#6b7684}.pxyt{color:#d6293a;text-decoration:none;font-weight:700}.pxyt:hover{text-decoration:underline}
@media(max-width:760px){.pxcons{margin:10px 12px 0;padding:12px 14px}.pxcons p{font-size:15px}.pxchs{margin:10px 12px}.pxcats{flex-wrap:nowrap;overflow-x:auto}.pxcats button{flex:none}}
.pxmsort{display:none}
@media(max-width:760px){.pxkpis{grid-template-columns:repeat(3,1fr);gap:6px;margin-top:12px}.pxk{padding:8px 8px;border-radius:12px}.pxk small{font-size:10px;line-height:1.3}.pxk b{font-size:22px}.pxk em{display:none}.pxhero p{display:none}.pxhero h3{font-size:19px!important}.pxhero{padding:14px 14px}
 .pxmsort{display:flex;gap:6px;overflow-x:auto;padding:2px 0 10px;align-items:center}.pxmsort span{font-size:12px;color:#8b95a1;flex:none}.pxmsort button{all:unset;flex:none;cursor:pointer;font-size:13px;font-weight:700;padding:6px 11px;border-radius:999px;background:#f2f4f6;color:#4e5968}.pxmsort button.on{background:#0a1630;color:#e9c46a}
 .pxt{min-width:0}.pxt .pxc:not(.sel),.pxt .pxdt,.pxt .pxsp,.pxt .pxh{display:none}.pxt td{padding:7px 6px}.pxt td.pxst{min-width:0}.pxt td.pxst small{font-size:10px}.pxv{min-width:54px;padding:3px 6px;font-size:13px}.pxdet td{display:table-cell!important}.pxdd{width:calc(100vw - 72px);overflow-x:auto}.pxseg{flex-wrap:nowrap;overflow-x:auto;width:100%}.pxseg button{flex:none!important;white-space:nowrap}.pxback{font-size:13px}.pxseg2 span{display:none}}
body.mob .pxt .pxc:not(.sel),body.mob .pxt .pxdt,body.mob .pxt .pxsp,body.mob .pxt .pxh{display:none}body.mob .pxt{min-width:0}body.mob .pxmsort{display:flex;gap:6px;overflow-x:auto}`;document.head.appendChild(st)}
window.SOD={ui,chart,follow:el=>pxUI(el,false)};
})();
