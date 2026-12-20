/* 🤖 AI › 📺 SOD 언급 기업: 유튜브 '에스오디 SOD'(이공계 석박사 기술 채널) 영상 전체를 읽고, 언급된 회사를 모아
   ① SOD가 왜 언급했나(영상 링크·날짜·자막 한 줄)  ② Claude가 본 근거(사업·재무·위험·출처) 두 칸으로 보여 줌.
   자료: econ/news/sod.json (자막 수집·정리는 Claude, 수치는 출처 링크가 있는 공개 자료만). 사라는 추천 아님. */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let D=null,VIEW='both',FIL='전체',SORT='n',Q='',OPEN=null;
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
async function ui(el){el.innerHTML='<div class="t2empty">SOD 분석 불러오는 중…</div>';await load();
 if(!D||!D.co){el.innerHTML='<div class="t2empty">분석 자료를 아직 만드는 중이에요.</div>';return}
 D.max=Math.max(...D.co.map(o=>o.nv),1);
 const cats=['전체','한국','미국','그 외','비상장','⭐ 관심'];const fav=new Set(LS.g('sod-fav',[]));
 let L=D.co.filter(o=>{const m=mkt(o.tk);if(FIL==='한국')return m==='KS'||m==='KQ';if(FIL==='미국')return m==='US';if(FIL==='비상장')return m==='X';if(FIL==='그 외')return!['KS','KQ','US','X'].includes(m);if(FIL==='⭐ 관심')return fav.has(o.n);return true});
 const q=Q.trim().toLowerCase();if(q)L=L.filter(o=>(o.n+' '+o.tk+' '+o.cat+' '+o.one+' '+((o.yt||{}).why||'')).toLowerCase().includes(q));
 L=L.slice().sort(SORT==='last'?(a,b)=>(b.last||'').localeCompare(a.last||''):(a,b)=>b.nv-a.nv);
 el.innerHTML=`<section class="t2card sodwrap"><h3>📺 SOD(에스오디) 영상에 나온 기업 <small><a href="${E(D.ch.url)}" target="_blank" rel="noopener">${E(D.ch.name)} ↗</a> · 영상 ${D.scan.v}개 + 쇼츠 ${D.scan.s}개 전부 확인 (자막 ${D.scan.tx}개) · ${E(D.at)} 기준</small></h3>
 <p class="sodlead">${E(D.lead||'')}</p>
 <div class="whty sodtabs">${[['both','📺+🧠 나란히'],['yt','📺 SOD가 왜 언급했나'],['cl','🧠 Claude가 본 근거']].map(([k,n])=>`<button data-vw="${k}" class="${VIEW===k?'on':''}">${n}</button>`).join('')}</div>
 <div class="whty">${cats.map(k=>`<button data-fl="${E(k)}" class="${FIL===k?'on':''}">${E(k)}</button>`).join('')}<button data-so="${SORT==='n'?'last':'n'}">${SORT==='n'?'정렬: 많이 나온 순 ⇄':'정렬: 최근 언급 순 ⇄'}</button><input class="sodq" placeholder="회사·주제 찾기 (예: HBM, 로봇)" value="${E(Q)}"></div>
 <div class="sodlist">${L.map(card).join('')||'<div class="t2empty">맞는 회사가 없어요</div>'}</div>
 ${(D.minor||[]).length&&FIL==='전체'&&!q?`<details class="sodminor"><summary>그 밖에 잠깐 스친 회사 ${D.minor.length}곳 (지나가며 한두 번 나오거나, 이름이 다른 뜻으로 잡혔을 수 있어 카드는 만들지 않았어요)</summary><p>${D.minor.map(m=>`<a href="#" class="sodnm2" data-c="${E(m.n)}">${E(m.n)} <small>${m.nv}</small></a>`).join(' ')}</p></details>`:''}
 <p class="t2fine">${E(D.note||'')} 이 화면은 공부용 정리이고 사라·팔아라 추천이 아니에요. 투자는 본인 판단·책임이에요.</p></section>`;
 el.querySelectorAll('[data-vw]').forEach(b=>b.onclick=()=>{VIEW=b.dataset.vw;LS.s('sod-view',VIEW);ui(el)});
 el.querySelectorAll('[data-fl]').forEach(b=>b.onclick=()=>{FIL=b.dataset.fl;ui(el)});
 el.querySelectorAll('[data-so]').forEach(b=>b.onclick=()=>{SORT=b.dataset.so;ui(el)});
 const qi=el.querySelector('.sodq');qi.oninput=()=>{Q=qi.value;clearTimeout(qi._t);qi._t=setTimeout(()=>{ui(el).then(()=>{const n=el.querySelector('.sodq');n.focus();n.setSelectionRange(n.value.length,n.value.length)})},350)};
 el.querySelectorAll('.sodnm,.sodnm2').forEach(a=>a.onclick=e=>{e.preventDefault();e.stopPropagation();const o=D.co.find(x=>x.n===a.dataset.c)||(D.minor||[]).find(x=>x.n===a.dataset.c);if(o)chart(o)});
 el.querySelectorAll('details.sodco').forEach(d=>d.ontoggle=()=>{if(d.open){OPEN=d.dataset.n;el.querySelectorAll('details.sodco[open]').forEach(x=>{if(x!==d)x.open=false});d.scrollIntoView({block:'start',behavior:'smooth'})}});
 el.querySelectorAll('.sodfav').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const n=b.dataset.fv;const s=new Set(LS.g('sod-fav',[]));s.has(n)?s.delete(n):s.add(n);LS.s('sod-fav',[...s]);ui(el)});
}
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
body.mob .sodgrid{grid-template-columns:1fr}`;document.head.appendChild(st)}
window.SOD={ui,chart};
})();
