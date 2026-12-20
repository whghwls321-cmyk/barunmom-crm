/* 🤖 AI › 📺 SOD 언급 기업: 유튜브 '에스오디 SOD'(이공계 석박사 기술 채널) 영상 전체를 읽고, 언급된 회사를 모아
   ① SOD가 왜 언급했나(영상 링크·날짜·자막 한 줄)  ② Claude가 본 근거(사업·재무·위험·출처) 두 칸으로 보여 줌.
   자료: econ/news/sod.json (자막 수집·정리는 Claude, 수치는 출처 링크가 있는 공개 자료만). 사라는 추천 아님. */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let D=null,VIEW='both',FIL='전체',SORT='last',Q='',OPEN=null,PX=null,PFIL='rec',PSORT='last',POPEN=null,RMORE=false;
const LS={g:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
async function load(){if(D)return D;try{D=await fetch('econ/news/sod.json?t='+Math.floor(Date.now()/3e5)).then(r=>r.ok?r.json():null)}catch(e){D=null}return D}
const MK={KS:'한국',KQ:'한국',US:'미국',HK:'중국·홍콩',SZ:'중국',SS:'중국',T:'일본',TW:'대만',DE:'유럽',PA:'유럽',AS:'유럽',X:'비상장'};
function mkt(tk){if(!tk||tk==='비상장')return'X';const m=tk.match(/\.([A-Z]+)$/);return m?m[1]:'US'}
function tvSym(tk){const m=mkt(tk);if(m==='KS'||m==='KQ')return'KRX:'+tk.split('.')[0];if(m==='T')return'TSE:'+tk.split('.')[0];if(m==='HK')return'HKEX:'+tk.split('.')[0].replace(/^0+/,'');if(m==='TW')return'TWSE:'+tk.split('.')[0];if(m==='SZ')return'SZSE:'+tk.split('.')[0];if(m==='SS')return'SSE:'+tk.split('.')[0];if(m==='DE')return'XETR:'+tk.split('.')[0];if(m==='PA')return'EURONEXT:'+tk.split('.')[0];if(m==='AS')return'EURONEXT:'+tk.split('.')[0];return tk}
function quoteUrl(tk){const m=mkt(tk);if(m==='KS'||m==='KQ')return'https://finance.naver.com/item/main.naver?code='+tk.split('.')[0];return'https://finance.yahoo.com/quote/'+encodeURIComponent(tk)}
/* 종목 이름 누르면: 화면 가득 차트(TradingView 공개 위젯) + 네이버 증권/야후 링크. ESC·뒤로·✕로 닫힘 */
function chart(o){const ov=document.createElement('div');ov.className='asmodal sodmodal';
 if(!o.tk||o.tk==='비상장'){ov.innerHTML=`<div class="asmbox" style="max-width:420px"><div class="asmhd"><b>${E(o.n)}</b><button class="asmx" aria-label="닫기">✕</button></div><p style="line-height:1.6">아직 주식시장에 없는 회사(비상장)라 차트가 없어요. 카드의 🧭 "투자하려면" 칸에 간접 투자 방법을 적어 두었어요.</p></div>`}
 else{const sym=tvSym(o.tk);
 ov.innerHTML=`<div class="asmbox sodbox"><div class="asmhd"><b>${E(o.n)} <small>${E(o.tk)}</small></b><a href="${E(quoteUrl(o.tk))}" target="_blank" rel="noopener">${mkt(o.tk)==='KS'||mkt(o.tk)==='KQ'?'네이버 증권':'야후 파이낸스'} ↗</a><button class="asmx" aria-label="닫기">✕</button></div>
 <iframe class="sodtv" src="https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(sym)}&interval=D&theme=light&style=1&locale=kr&withdateranges=1&hide_side_toolbar=0&allow_symbol_change=0" loading="lazy"></iframe>
 <p class="t2fine">차트: TradingView 공개 위젯(지연 시세일 수 있음). 휠로 확대, 끌어서 이동 · ESC·뒤로 가기로 닫기</p></div>`;}
 document.body.appendChild(ov);const close=()=>{ov.remove();removeEventListener('keydown',k);removeEventListener('popstate',pp)};const k=e=>{if(e.key==='Escape')close()};const pp=()=>close();
 history.pushState({sod:1},'');addEventListener('keydown',k);addEventListener('popstate',pp);ov.onclick=e=>{if(e.target===ov||e.target.closest('.asmx')){if(history.state&&history.state.sod)history.back();else close()}}}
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
function recentStrip(){const R=(D.recent||[]);if(!R.length)return`<div class="sodnew"><b>🆕 SOD 최신 영상</b> <small>SOD가 영상을 올리면 1시간 안에 자동으로 여기 맨 위에 붙어요(매시 23분 확인)</small></div>`;
 const today=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);const age=d=>(Date.parse(today)-Date.parse(d))/864e5;
 const L=RMORE?R:R.slice(0,5);
 return`<div class="sodnew"><b>🆕 SOD 최신 영상 <small>새 것이 위 · 영상 올라오면 1시간 안에 자동 반영 · 마지막 확인 ${E(D.upd||'')}</small></b><ul>${L.map(r=>`<li>${age(r.d)<=3?'<i class="sodnb">NEW</i>':''}<a href="https://www.youtube.com/watch?v=${E(r.v)}" target="_blank" rel="noopener"><b>${E(r.d)}</b> ${r.sh?'<small>쇼츠</small> ':''}${E(r.t)}</a>${(r.cos||[]).length?`<span>${r.cos.map(n=>`<a href="#" class="sodchip" data-go="${E(n)}">${E(n)}</a>`).join('')}</span>`:''}</li>`).join('')}</ul>${R.length>5?`<button class="sodmore">${RMORE?'접기':'최신 영상 '+R.length+'개 모두 보기'}</button>`:''}</div>`}
async function ui(el){el.innerHTML='<div class="t2empty">SOD 분석 불러오는 중…</div>';await load();if(VIEW==='px'){return pxUI(el,true)}
 if(!D||!D.co){el.innerHTML='<div class="t2empty">분석 자료를 아직 만드는 중이에요.</div>';return}
 D.max=Math.max(...D.co.map(o=>o.nv),1);
 const cats=['전체','한국','미국','그 외','비상장','⭐ 관심'];const fav=new Set(LS.g('sod-fav',[]));
 let L=D.co.filter(o=>{const m=mkt(o.tk);if(FIL==='한국')return m==='KS'||m==='KQ';if(FIL==='미국')return m==='US';if(FIL==='비상장')return m==='X';if(FIL==='그 외')return!['KS','KQ','US','X'].includes(m);if(FIL==='⭐ 관심')return fav.has(o.n);return true});
 const q=Q.trim().toLowerCase();if(q)L=L.filter(o=>(o.n+' '+o.tk+' '+o.cat+' '+o.one+' '+((o.yt||{}).why||'')).toLowerCase().includes(q));
 L=L.slice().sort(SORT==='last'?(a,b)=>(b.last||'').localeCompare(a.last||''):(a,b)=>b.nv-a.nv);
 el.innerHTML=`<section class="t2card sodwrap"><h3>📺 SOD(에스오디) 영상에 나온 기업 <small><a href="${E(D.ch.url)}" target="_blank" rel="noopener">${E(D.ch.name)} ↗</a> · 영상 ${D.scan.v}개 + 쇼츠 ${D.scan.s}개 전부 확인 (자막 ${D.scan.tx}개) · ${E(D.at)} 기준</small></h3>
 <p class="sodlead">${E(D.lead||'')}</p>${recentStrip()}
 <div class="whty sodtabs">${[['both','📺+🧠 나란히'],['yt','📺 SOD가 왜 언급했나'],['cl','🧠 Claude가 본 근거'],['px','📈 추천 종목 따라가기 (올랐나?)']].map(([k,n])=>`<button data-vw="${k}" class="${VIEW===k?'on':''}">${n}</button>`).join('')}</div>
 <div class="whty">${cats.map(k=>`<button data-fl="${E(k)}" class="${FIL===k?'on':''}">${E(k)}</button>`).join('')}<button data-so="${SORT==='n'?'last':'n'}">${SORT==='n'?'정렬: 많이 나온 순 ⇄':'정렬: 최근 언급 순(새 것 위) ⇄'}</button><input class="sodq" placeholder="회사·주제 찾기 (예: HBM, 로봇)" value="${E(Q)}"></div>
 <div class="sodlist">${L.map(card).join('')||'<div class="t2empty">맞는 회사가 없어요</div>'}</div>
 ${(D.minor||[]).length&&FIL==='전체'&&!q?`<details class="sodminor"><summary>그 밖에 잠깐 스친 회사 ${D.minor.length}곳 (지나가며 한두 번 나오거나, 이름이 다른 뜻으로 잡혔을 수 있어 카드는 만들지 않았어요)</summary><p>${D.minor.map(m=>`<a href="#" class="sodnm2" data-c="${E(m.n)}">${E(m.n)} <small>${m.nv}</small></a>`).join(' ')}</p></details>`:''}
 <p class="t2fine">${E(D.note||'')} 이 화면은 공부용 정리이고 사라·팔아라 추천이 아니에요. 투자는 본인 판단·책임이에요.</p></section>`;
 el.querySelectorAll('[data-vw]').forEach(b=>b.onclick=()=>{VIEW=b.dataset.vw;LS.s('sod-view',VIEW);ui(el)});
 el.querySelectorAll('[data-fl]').forEach(b=>b.onclick=()=>{FIL=b.dataset.fl;ui(el)});
 el.querySelectorAll('[data-so]').forEach(b=>b.onclick=()=>{SORT=b.dataset.so;ui(el)});
 {const mb=el.querySelector('.sodmore');if(mb)mb.onclick=()=>{RMORE=!RMORE;ui(el)}}
 el.querySelectorAll('.sodchip').forEach(a=>a.onclick=e=>{e.preventDefault();const n=a.dataset.go;const o=D.co.find(x=>x.n===n);if(!o){const m=(D.minor||[]).find(x=>x.n===n);if(m)chart(m);return}FIL='전체';Q='';OPEN=n;ui(el).then(()=>{const d=el.querySelector(`details.sodco[data-n="${CSS.escape(n)}"]`);if(d)d.scrollIntoView({block:'start',behavior:'smooth'})})});
 const qi=el.querySelector('.sodq');qi.oninput=()=>{Q=qi.value;clearTimeout(qi._t);qi._t=setTimeout(()=>{ui(el).then(()=>{const n=el.querySelector('.sodq');n.focus();n.setSelectionRange(n.value.length,n.value.length)})},350)};
 el.querySelectorAll('.sodnm,.sodnm2').forEach(a=>a.onclick=e=>{e.preventDefault();e.stopPropagation();const o=D.co.find(x=>x.n===a.dataset.c)||(D.minor||[]).find(x=>x.n===a.dataset.c);if(o)chart(o)});
 el.querySelectorAll('details.sodco').forEach(d=>d.ontoggle=()=>{if(d.open){OPEN=d.dataset.n;el.querySelectorAll('details.sodco[open]').forEach(x=>{if(x!==d)x.open=false});d.scrollIntoView({block:'start',behavior:'smooth'})}});
 el.querySelectorAll('.sodfav').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const n=b.dataset.fv;const s=new Set(LS.g('sod-fav',[]));s.has(n)?s.delete(n):s.add(n);LS.s('sod-fav',[...s]);ui(el)});
}

/* 📈 SOD 추천 종목 따라가기: 영상이 올라온 날 샀다면 그 뒤 올랐나? (자료 econ/news/sod-px.json, 매일 자동) */
const TONE={긍정:'rec',기대:'rec',중립:'neu',우려:'bad'};const GN={rec:'👍 좋게 본 종목(긍정·기대)',neu:'😐 중립으로 다룬 종목',bad:'⚠️ 걱정한 종목(우려)'};
const HZN=[['r1','1개월 뒤','b1'],['r3','3개월 뒤','b3'],['r6','6개월 뒤','b6'],['r12','1년 뒤','b12'],['rn','오늘까지','bn']];
const pc=v=>v==null?'<span class="sodna">—</span>':`<b class="${v>=0?'up':'dn'}">${v>=0?'+':''}${v.toFixed(1)}%</b>`;
function stats(g){const E2=[];Object.entries(PX.co).forEach(([n,c])=>{if((TONE[c.tone]||'neu')===g)(c.ev||[]).forEach(e=>E2.push(e))});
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
async function pxUI(el,inAI){el.innerHTML='<div class="t2empty">SOD 추천 종목 주가 불러오는 중…</div>';await Promise.all([load(),loadPx()]);
 if(!PX||!PX.co){el.innerHTML=`<section class="t2card sodwrap"><h3>📈 SOD 추천 종목 따라가기</h3>${inAI?viewTabs():''}<div class="t2empty">주가 자료를 처음 모으는 중이에요(1시간 안에 자동으로 채워져요).</div></section>`;bindTabs(el);return}
 const fav=new Set(LS.g('sod-fav',[]));
 const S={rec:stats('rec'),neu:stats('neu'),bad:stats('bad')};const r3=S.rec.find(x=>x.k==='r3'),b3=S.bad.find(x=>x.k==='r3'),rn=S.rec.find(x=>x.k==='rn');
 let L=Object.entries(PX.co).map(([n,c])=>Object.assign({n},c,{g:TONE[c.tone]||'neu',o:D.co.find(x=>x.n===n)}));
 if(PFIL==='fav')L=L.filter(c=>fav.has(c.n));else if(PFIL!=='all')L=L.filter(c=>c.g===PFIL);
 const lastEv=c=>(c.ev&&c.ev[0]&&c.ev[0].d)||'';
 L.sort(PSORT==='last'?(a,b)=>lastEv(b).localeCompare(lastEv(a)):PSORT==='up'?(a,b)=>((b.first||{}).rn||0)-((a.first||{}).rn||0):(a,b)=>((a.first||{}).rn||0)-((b.first||{}).rn||0));
 const hit=c=>{const L3=(c.ev||[]).filter(e=>e.r3!=null);return L3.length?`${L3.filter(e=>e.r3>0).length}/${L3.length}`:'—'};
 const cell=(st)=>st.n?`<td><b class="${st.upr>=50?'up':'dn'}">${st.upr.toFixed(0)}%</b> <small>${st.up}/${st.n}건</small><br><small>가운데값 ${(st.med>=0?'+':'')+st.med.toFixed(1)}% · 평균 ${(st.avg>=0?'+':'')+st.avg.toFixed(1)}% · 시장 ${st.bavg==null?'—':(st.bavg>=0?'+':'')+st.bavg.toFixed(1)+'%'}</small><br><small>시장보다 나음 ${st.beatr==null?'—':st.beatr.toFixed(0)+'%'}</small></td>`:'<td><span class="sodna">아직 기간이 안 됨</span></td>';
 el.innerHTML=`<section class="t2card sodwrap sodpx"><h3>📈 SOD 추천 종목 따라가기 <small>SOD 영상이 올라온 날 샀다면 그 뒤 올랐나? · 주가 ${E(PX.at)} 기준(${E(PX.src)}) · 매일 자동, 새 영상 나오면 그 종목 바로 추가</small></h3>
 ${inAI?viewTabs():`<p class="sodlead"><a href="#ai?s=sod" class="sodback">← 📺 SOD 언급 기업 카드(왜 언급했나·Claude 근거)로</a></p>`}
 <div class="sodkpi"><div><small>👍 SOD가 좋게 본 종목, 영상 3개월 뒤 오른 비율</small><b class="${r3&&r3.upr>=50?'up':'dn'}">${r3&&r3.n?r3.upr.toFixed(0)+'%':'—'}</b><em>${r3&&r3.n?`${r3.up}/${r3.n}건 · 평균 ${(r3.avg>=0?'+':'')+r3.avg.toFixed(1)}% · 가운데값 ${(r3.med>=0?'+':'')+r3.med.toFixed(1)}% (같은 기간 시장 ${r3.bavg==null?'—':(r3.bavg>=0?'+':'')+r3.bavg.toFixed(1)+'%'})`:''}</em></div>
 <div><small>👍 좋게 본 종목, 영상 날 → 오늘까지 오른 비율</small><b class="${rn&&rn.upr>=50?'up':'dn'}">${rn&&rn.n?rn.upr.toFixed(0)+'%':'—'}</b><em>${rn&&rn.n?`${rn.up}/${rn.n}건 · 가운데값 ${(rn.med>=0?'+':'')+rn.med.toFixed(1)}% · 시장보다 더 오른 비율 ${rn.beatr==null?'—':rn.beatr.toFixed(0)+'%'}`:''}</em></div>
 <div><small>⚠️ SOD가 걱정한 종목, 3개월 뒤 오른 비율</small><b class="${b3&&b3.upr>=50?'up':'dn'}">${b3&&b3.n?b3.upr.toFixed(0)+'%':'—'}</b><em>${b3&&b3.n?`${b3.up}/${b3.n}건 · 낮을수록 SOD 경고가 맞았다는 뜻`:''}</em></div></div>
 <details class="sodtbl"><summary>기간별 성적표 펼치기 (1개월·3개월·6개월·1년·오늘까지)</summary><table class="sodev"><thead><tr><th>영상 뒤</th>${['rec','neu','bad'].map(g=>`<th>${GN[g]}</th>`).join('')}</tr></thead><tbody>${HZN.map((h,i)=>`<tr><th>${h[1]}</th>${['rec','neu','bad'].map(g=>cell(S[g][i])).join('')}</tr>`).join('')}</tbody></table>
 <p class="t2fine">한 줄 = SOD가 그 회사를 중심으로 다룬 핵심 영상 1개. "오른 비율"은 영상 다음 거래일 종가에 샀다고 치고 그 기간 뒤 주가가 산 값보다 높았던 비율, "시장보다 나음"은 같은 기간 ${Object.values(PX.bm||{}).map(b=>E(b.n)).join(' · ')} 보다 더 오른 비율이에요(수수료·환율·배당 제외).</p></details>
 <div class="whty">${[['rec','👍 좋게 본 종목'],['bad','⚠️ 걱정한 종목'],['neu','😐 중립'],['all','전체'],['fav','⭐ 팔로우']].map(([k,n])=>`<button data-pf="${k}" class="${PFIL===k?'on':''}">${n}</button>`).join('')}<button data-ps="${PSORT==='last'?'up':PSORT==='up'?'dn':'last'}">${PSORT==='last'?'정렬: 최근 영상 순(새 것 위) ⇄':PSORT==='up'?'정렬: 많이 오른 순 ⇄':'정렬: 많이 내린 순 ⇄'}</button></div>
 <div class="sodpl">${L.map(c=>{const f=c.first||{},l=c.last||{};return`<details class="sodpr" data-n="${E(c.n)}"${POPEN===c.n?' open':''}><summary><button class="sodfav" data-fv="${E(c.n)}" title="팔로우(⭐ 관심)">${fav.has(c.n)?'⭐':'☆'}</button>
 <div class="sodn"><a href="#" class="sodnm" data-c="${E(c.n)}" title="누르면 차트">${E(c.n)}</a><small>${E(c.tk)} · 말투 <b class="t-${E(c.tone)}">${E(c.tone)}</b> · 지금 ${fmtP(c.px,c.cur)} (${E(c.pxd)})</small></div>
 <div class="sodm"><small>처음 언급(${E((c.o||{}).first||f.d0||'')}) 뒤</small>${pc(f.rn)}<small>시장 ${f.bn==null?'—':(f.bn>=0?'+':'')+f.bn.toFixed(1)+'%'}</small></div>
 <div class="sodm"><small>최근 영상(${E(lastEv(c))}) 뒤</small>${pc(c.ev&&c.ev[0]?c.ev[0].rn:null)}${c.ev&&c.ev[0]&&c.ev[0].new?'<i class="sodnb">NEW</i>':''}</div>
 <div class="sodm"><small>3개월 뒤 오름</small><b>${hit(c)}</b></div>${spark(c,(PX.bm||{})[c.bm])}</summary>
 <div class="sodpd"><p class="t2fine">빨간 점 = SOD 핵심 영상이 나온 때 · 회색 점선 = 같은 기간 ${E(((PX.bm||{})[c.bm]||{}).n||'시장')} · 처음 언급 뒤 값: ${fmtP(f.p0,c.cur)}(${E(f.d0||'')}) → ${fmtP(c.px,c.cur)}(${E(c.pxd)})${f.pre?' · 처음 언급 때는 상장 전이라 상장 첫날 값 기준':''}</p>${evRows(c)}
 ${c.o&&c.o.yt?`<p class="sodwhy">📺 SOD: ${E(c.o.yt.why||'')}</p>`:''}<p><a href="#" class="sodcard" data-c="${E(c.n)}">카드에서 SOD 이유·Claude 근거 보기 →</a> · <a href="#" class="sodnm" data-c="${E(c.n)}">큰 차트 →</a></p></div></details>`}).join('')||'<div class="t2empty">맞는 종목이 없어요 (⭐ 팔로우는 ☆를 눌러 추가)</div>'}</div>
 <p class="t2fine">"좋게 본 종목" = SOD 영상 전체를 읽고 Claude가 말투를 긍정·기대로 판단한 상장 회사(영상마다 말투가 다를 수 있음). 핵심 영상 수가 적어 표본이 작아요 — 새 영상이 쌓일수록 정확해져요. 과거 결과가 앞으로의 수익을 보장하지 않으며, 공부용이지 사라·팔아라 추천이 아니에요.</p></section>`;
 bindTabs(el);
 el.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{PFIL=b.dataset.pf;pxUI(el,inAI)});
 el.querySelectorAll('[data-ps]').forEach(b=>b.onclick=()=>{PSORT=b.dataset.ps;pxUI(el,inAI)});
 el.querySelectorAll('.sodnm').forEach(a=>a.onclick=e=>{e.preventDefault();e.stopPropagation();const o=D.co.find(x=>x.n===a.dataset.c);if(o)chart(o)});
 el.querySelectorAll('.sodfav').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const n=b.dataset.fv;const s=new Set(LS.g('sod-fav',[]));s.has(n)?s.delete(n):s.add(n);LS.s('sod-fav',[...s]);pxUI(el,inAI)});
 el.querySelectorAll('.sodsp').forEach(sv=>sv.onclick=e=>{e.preventDefault();const n=sv.closest('details').dataset.n;const o=D.co.find(x=>x.n===n);if(o)chart(o)});
 el.querySelectorAll('details.sodpr').forEach(d=>d.ontoggle=()=>{if(d.open){POPEN=d.dataset.n;el.querySelectorAll('details.sodpr[open]').forEach(x=>{if(x!==d)x.open=false})}});
 el.querySelectorAll('.sodcard').forEach(a=>a.onclick=e=>{e.preventDefault();VIEW='both';LS.s('sod-view','both');OPEN=a.dataset.c;FIL='전체';Q='';if(inAI)ui(el).then(()=>{const d=el.querySelector(`details.sodco[data-n="${CSS.escape(OPEN)}"]`);if(d)d.scrollIntoView({block:'start'})});else{try{localStorage.setItem('sub-ai','sod')}catch(_){}location.hash='#ai?s=sod'}});
}
function viewTabs(){return`<div class="whty sodtabs">${[['both','📺+🧠 나란히'],['yt','📺 SOD가 왜 언급했나'],['cl','🧠 Claude가 본 근거'],['px','📈 추천 종목 따라가기 (올랐나?)']].map(([k,n])=>`<button data-vw="${k}" class="${VIEW===k?'on':''}">${n}</button>`).join('')}</div>`}
function bindTabs(el){el.querySelectorAll('[data-vw]').forEach(b=>b.onclick=()=>{VIEW=b.dataset.vw;LS.s('sod-view',VIEW);ui(el)})}
VIEW=LS.g('sod-view','both');
{const st=document.createElement('style');st.textContent=`.sodwrap h3{display:block!important}.sodwrap h3 small{display:block;font-weight:400;color:#8b95a1;font-size:13px;margin-top:4px}.sodlead{color:#333d4b;font-size:15px;line-height:1.6;margin:6px 0 10px}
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
.sodbox{width:min(1400px,100%);height:94vh;display:flex;flex-direction:column}.sodbox .asmhd{display:flex;gap:12px;align-items:center}.sodbox .asmhd b{flex:1}.sodtv{flex:1;width:100%;border:0;border-radius:12px;min-height:300px}
@media(max-width:760px){.sodgrid{grid-template-columns:1fr}.sodbar{width:80px}.sodq{min-width:0}}
body.mob .sodgrid{grid-template-columns:1fr}
.sodnew{background:#fff7f7;border:1px solid #ffe3e3;border-radius:16px;padding:10px 14px;margin:0 0 10px}.sodnew>b{display:block;font-size:15px}.sodnew>b small,.sodnew>small{font-weight:400;color:#8b95a1;font-size:12px;margin-left:6px}.sodnew ul{list-style:none;padding:0;margin:6px 0 0}.sodnew li{padding:5px 0;border-top:1px solid #ffecec;font-size:14px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.sodnew li>a{color:#191f28;text-decoration:none;flex:1;min-width:220px}.sodnew li>a b{color:#8b95a1;font-weight:500}.sodnew li>a small{color:#ff4d4f}
.sodchip{display:inline-block;margin-left:4px;padding:2px 8px;border-radius:999px;background:#fff;border:1px solid #ffd0d0;color:#c92a2a;font-size:12px;text-decoration:none}.sodnb{font-style:normal;background:#ff4d4f;color:#fff;border-radius:6px;font-size:10px;padding:1px 5px;font-weight:800;margin-right:4px}.sodmore{all:unset;cursor:pointer;color:#3182f6;font-size:13px;margin-top:4px}
.sodkpi{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:8px 0}.sodkpi>div{background:#f9fafb;border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:2px}.sodkpi small{color:#6b7684;font-size:12px}.sodkpi b{font-size:26px}.sodkpi em{font-style:normal;font-size:12px;color:#6b7684}
.sodpx .up{color:#f04452}.sodpx .dn{color:#3182f6}.sodna{color:#b0b8c1}.sodtbl summary{cursor:pointer;color:#3182f6;font-weight:700;font-size:14px;margin:6px 0}
.sodev{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0}.sodev th,.sodev td{border-bottom:1px solid #eef0f3;padding:6px 6px;text-align:left;vertical-align:top}.sodev th{color:#6b7684;font-weight:600;white-space:nowrap}.sodev td a{color:#191f28;text-decoration:none}.sodev td a:hover{color:#3182f6}
.sodpr{border-top:1px solid #f2f4f6}.sodpr>summary{list-style:none;display:flex;align-items:center;gap:12px;padding:10px 4px;cursor:pointer;flex-wrap:wrap}.sodpr>summary::-webkit-details-marker{display:none}.sodm{display:flex;flex-direction:column;min-width:96px;font-size:14px}.sodm small{color:#8b95a1;font-size:11px}.sodsp{cursor:pointer;flex:none}.sodpd{padding:4px 4px 14px;overflow-x:auto}.sodback{color:#3182f6;text-decoration:none;font-weight:700}
@media(max-width:760px){.sodkpi{grid-template-columns:1fr}.sodkpi b{font-size:22px}.sodm{min-width:80px}.sodpr .sodn{flex-basis:100%}}
body.mob .sodkpi{grid-template-columns:1fr}`;document.head.appendChild(st)}
window.SOD={ui,chart,follow:el=>pxUI(el,false)};
})();
