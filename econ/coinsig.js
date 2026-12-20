/* 경제 프로그램 — 🪙 코인 "지금 살까?" 판단 (12/20)
   근거 = 시뮬레이션에서 실제로 이긴 규칙(trader-data/perf.json) + 지금 시세(업비트 공개 API, 1분·1시간 봉)
   사라는 추천 아님. 진짜 돈 주문 없음. */
window.CS=(function(){
const UB='https://api.upbit.com/v1/',PF='https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/trader-data/perf.json';
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const PX=v=>v==null||isNaN(v)?'–':v>=100?Math.round(v).toLocaleString():v>=1?(+v).toFixed(2):(+v).toPrecision(3);
const pc=v=>v==null||isNaN(v)?'–':(v>=0?'+':'')+v.toFixed(2)+'%';
const avg=a=>a.reduce((s,x)=>s+x,0)/(a.length||1);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let PR=null,PRt=0,SC=null,SCt=0,SCrun=null;const J={};
async function perf(){if(PR&&Date.now()-PRt<300000)return PR;try{PR=await fetch(PF+'?t='+Math.floor(Date.now()/300000)).then(r=>r.json());PRt=Date.now()}catch(e){}return PR}
/* 시뮬레이션에서 이긴 코인 규칙 → "N봉 평균보다 X%↓" 신호 */
async function rule(){const p=await perf();const L=((p&&p.rules)||[]).filter(r=>r.mk==='coin'&&r.n>=10);
 const mr=L.filter(r=>/평균보다 [\d.]+%↓/.test(r.name)).sort((a,b)=>(b.lo>0)-(a.lo>0)||b.ev-a.ev);const w=mr[0];
 const all=L.filter(r=>r.n>=30),win=all.filter(r=>r.lo>0);
 if(!w)return{bars:20,thr:.3,hold:60,tp:.5,sl:1.2,n:0,wr:null,ev:null,ok:0,win:win.length,all:all.length};
 const m=w.name.match(/(\d+)봉 평균보다 ([\d.]+)%↓.*?(\d+)분/)||[];const d=w.desc||'';
 return{bars:+m[1]||20,thr:+m[2]||.3,hold:+m[3]||60,tp:+((d.match(/\+([\d.]+)% 익절/)||[])[1]||.5),sl:+((d.match(/−([\d.]+)% 손절/)||[])[1]||1.2),n:w.n,wr:w.wr,ev:w.ev,lo:w.lo,ok:w.lo>0&&w.n>=30,name:w.name,codes:w.codes||[],win:win.length,all:all.length}}
/* 업비트는 너무 자주 부르면 429(잠깐 거절) → 한 줄로 세워서 부르고, 거절되면 조금 쉬었다 다시 */
let QL=Promise.resolve(),QT=0;function gate(){const p=QL.then(async()=>{const w=QT+180-Date.now();if(w>0)await sleep(w);QT=Date.now()});QL=p.catch(()=>{});return p}
const BH='https://api.bithumb.com/v1/';let UBX=0;/* 업비트가 계속 거절하면 1분 동안 빗썸 공개 시세(같은 모양)로 */
async function candles(mk,u,n){const one=async B=>{await gate();const r=await fetch(`${B}candles/${u}?market=${mk}&count=${n}`);if(r.ok){const a=await r.json();if(Array.isArray(a)&&a.length)return a.reverse()}return r.status||0};
 if(Date.now()>UBX){for(let i=0;i<2;i++){const a=await one(UB);if(Array.isArray(a))return a;if(a!==429)break;await sleep(500*(i+1))}UBX=Date.now()+60000}
 const b=await one(BH);if(Array.isArray(b))return b;throw b}
function rsi(c,n=14){if(c.length<n+1)return null;let g=0,l=0;for(let i=c.length-n;i<c.length;i++){const d=c[i]-c[i-1];d>0?g+=d:l-=d}return l===0?100:100-100/(1+g/l)}
/* 1분봉만으로 빠른 판단(목록 훑기용) */
function quick(R,a){const c=a.map(x=>x.trade_price),px=c[c.length-1],ma=avg(c.slice(-R.bars-1,-1)),dev=(px/ma-1)*100,buyAt=ma*(1-R.thr/100);return{px,ma,dev,buyAt,trig:dev<=-R.thr}}
async function judge(mk,name){const R=await rule();const[a,h]=await Promise.all([candles(mk,'minutes/1',Math.max(40,R.bars+12)),candles(mk,'minutes/60',30)]);
 const q=quick(R,a),hc=h.map(x=>x.trade_price),r=rsi(hc),maH=avg(hc.slice(-20)),trend=(q.px/maH-1)*100,mom=(q.px/a[Math.max(0,a.length-11)].trade_price-1)*100;
 const v10=avg(a.slice(-5).map(x=>x.candle_acc_trade_price)),v50=avg(a.slice(-35,-5).map(x=>x.candle_acc_trade_price)),vr=v50?v10/v50:1;
 const why=[];let v;
 if(q.trig&&trend>-3&&!(r!=null&&r<20)){v='buy';why.push(`✅ 시뮬레이션에서 이긴 신호가 떴어요: 최근 ${R.bars}분 평균보다 ${Math.abs(q.dev).toFixed(2)}% 싸요 (기준 ${R.thr}%)`)}
 else if(q.trig){v='wait';why.push(`⚠️ 평균보다 ${Math.abs(q.dev).toFixed(2)}% 싸졌지만 ${trend<=-3?`20시간 흐름이 ${pc(trend)}로 크게 내려가는 중`:'너무 빨리 떨어지는 중(RSI 20 아래)'} → 더 떨어질 수 있어요`)}
 else if(q.dev>.5||(r!=null&&r>70)){v='no';why.push(`🔴 지금은 비싼 자리: 최근 ${R.bars}분 평균보다 ${pc(q.dev)}${r!=null&&r>70?` · 과열(RSI ${r.toFixed(0)})`:''}`)}
 else{v='wait';why.push(`⏸ 아직 신호 없음: 평균보다 ${pc(q.dev)} → <b>${PX(q.buyAt)}원</b> 아래로 내려오면 신호`)}
 why.push(`📈 20시간 흐름 ${pc(trend)} ${trend>1?'(오르는 중)':trend<-1?'(내리는 중)':'(옆으로)'} · 10분 사이 ${pc(mom)}`);
 if(r!=null)why.push(`🌡 RSI(Relative Strength Index, 상대 강도 지수, 1시간 봉 14개) ${r.toFixed(0)} — 30 아래 = 많이 팔림, 70 위 = 과열`);
 if(vr>2)why.push(`🔥 최근 5분 거래가 평소의 ${vr.toFixed(1)}배 — 큰 움직임 주의`);
 return{mk,name,R,...q,rsi:r,trend,mom,vr,v,why,at:Date.now()}}
const VT={buy:['🟢','지금 살 자리','b'],wait:['🟡','기다리기','w'],no:['🔴','지금은 비쌈','n']};
function planHTML(j){const R=j.R,f=.1,tp=j.px*(1+(R.tp+f)/100),sl=j.px*(1-R.sl/100),ev=R.ev;
 return`<div class="cspl"><div><span>산다면</span><b>${PX(j.px)}원</b></div><div><span>팔 값(익절)</span><b class="up">${PX(tp)}원</b><small>+${(R.tp+f).toFixed(2)}%</small></div><div><span>손절</span><b class="dn">${PX(sl)}원</b><small>−${R.sl}%</small></div><div><span>최대 들고 있기</span><b>${R.hold}분</b></div></div>
 ${ev!=null?`<p class="csev">💰 100만 원이면 1번에 평균 <b class="${ev>=0?'up':'dn'}">${ev>=0?'+':''}${Math.round(ev*1e4).toLocaleString()}원</b> (시뮬레이션 ${R.n}번 · 이긴 비율 ${R.wr.toFixed(0)}% · 수수료 뺀 뒤)${R.ok?' · ✅ 95% 확률로 0보다 큼':' · 아직 검증 중'}</p>`:''}`}
function cardHTML(j){const[t,l,c]=VT[j.v];return`<section class="cssig cs-${c}"><div class="csbig"><span>${t}</span><b>${E(j.name)} ${l}</b></div>
 <ul class="cswhy">${j.why.map(w=>`<li>${w}</li>`).join('')}</ul>${j.v!=='no'?planHTML(j):''}
 <details class="csmore"><summary>이 판단은 어떻게 나왔나</summary><p>시뮬레이션(진짜 돈 아님)으로 코인 규칙 ${j.R.all}개를 30번 넘게 돌렸고, 그중 확실히 이긴 규칙 ${j.R.win}개 중 대표 규칙: <b>${E(j.R.name||'최근 평균보다 싸면 사서 되돌아오면 팔기')}</b>. 이 규칙이 많이 산 코인: ${(j.R.codes||[]).map(x=>`${E(x[0])} ${x[1]}번`).join(' · ')||'–'}. 시세는 업비트 공개 시세(1분·1시간 봉), ${new Date(j.at).toLocaleTimeString('ko-KR')} 기준. 사라는 추천 아님.</p></details></section>`}
async function card(sel,mk,name){const el=typeof sel==='string'?document.querySelector(sel):sel;if(!el)return;if(!el.innerHTML)el.innerHTML='<div class="cssig"><div class="t2empty">지금 살 자리인지 계산 중…</div></div>';
 try{const j=await judge(mk,name);J[mk]=j;if(el.isConnected)el.innerHTML=cardHTML(j)}catch(e){if(el.isConnected)el.innerHTML='<section class="cssig"><p class="t2fine">업비트·빗썸 시세를 못 불러와 판단을 못 했어요(두 곳에 다 없는 코인일 수 있어요). 잠시 뒤 다시 계산해요.</p></section>'}}
/* 거래 많은 코인 훑기 → 신호 뜬 코인 */
async function scan(mks,names){if(SC&&Date.now()-SCt<60000)return SC;if(SCrun)return SCrun;SCrun=(async()=>{const R=await rule();const out=[];
 for(const mk of mks.filter(x=>!/-(USDT|USDC|USDS|USD1|DAI)$/.test(x)).slice(0,20)){try{const a=await candles(mk,'minutes/1',R.bars+2);out.push(Object.assign({mk,name:names(mk)},quick(R,a)))}catch(e){}await sleep(130)}
 SC={R,L:out,at:Date.now()};SCt=Date.now();SCrun=null;return SC})();return SCrun}
function headline(S){if(!S||!S.L.length)return null;const g=S.L.filter(x=>x.trig).sort((a,b)=>a.dev-b.dev),near=S.L.filter(x=>!x.trig).sort((a,b)=>a.dev-b.dev)[0];
 return g.length?{b:`🟢 지금 살 자리: ${g.slice(0,3).map(x=>x.name).join(' · ')}`,s:`거래 많은 ${S.L.length}개 중 ${g.length}개가 시뮬레이션에서 이긴 신호 · 누르면 근거·팔 값`,t:'up',go:g[0].mk}
  :{b:'⏸ 지금 코인은 쉬는 자리',s:`거래 많은 ${S.L.length}개 중 신호 0개 · 가장 가까운 ${near?`${near.name}: ${PX(near.buyAt)}원 아래로 오면 신호`:''}`,t:'mid',go:near&&near.mk}}
return{judge,card,scan,headline,rule,last:()=>SC}})();
