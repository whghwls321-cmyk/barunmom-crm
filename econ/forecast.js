/* 경제 프로그램 — 🧭 오늘의 판단 · 🔮 예측 검증 (12/19)
   자료: econ/fc/macro.json (GitHub가 3시간마다 econ/tools/macro.py로 계산: 신호 → 파급 경로 → 5년 과거 검증 → 연습 계좌 1억으로 섞어 투자 → 20거래일 뒤 채점)
   연습 전용. 진짜 돈은 쓰지 않아요. 사라는 추천 아님. */
(function(){
const $=s=>document.querySelector(s),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const URL='https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/main/econ/fc/macro.json';
const SIGU='https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/main/econ/re/signals.js';
let M=null,SIG=null;
const f=(v,d)=>v==null||isNaN(v)?'–':Number(v).toLocaleString('ko-KR',{maximumFractionDigits:d==null?2:d,minimumFractionDigits:d==null?0:Math.min(d,2)});
const pc=(v,d)=>v==null||isNaN(v)?'<span class="eq">–</span>':`<span class="${v>0?'up':v<0?'dn':'eq'}">${v>0?'+':''}${(+v).toFixed(d==null?2:d)}%</span>`;
const won=v=>v==null?'–':Math.abs(v)>=1e8?f(v/1e8,2)+'억':f(Math.round(v/1e4),0)+'만';
async function load(){try{M=await fetch(URL+'?t='+Math.floor(Date.now()/300000)).then(r=>r.json())}catch(e){}try{const t=await fetch(SIGU+'?t='+Math.floor(Date.now()/300000)).then(r=>r.text());SIG=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1))}catch(e){}}
function spark(a,col,w,h){a=(a||[]).filter(x=>x!=null);if(a.length<2)return'';w=w||120;h=h||34;const mn=Math.min(...a),mx=Math.max(...a),r=mx-mn||1;const P=a.map((v,i)=>`${(i/(a.length-1)*w).toFixed(1)},${(h-2-(v-mn)/r*(h-4)).toFixed(1)}`).join(' ');col=col||(a[a.length-1]>=a[0]?'#f04452':'#3182f6');return`<svg viewBox="0 0 ${w} ${h}" class="fcsp" preserveAspectRatio="none"><polyline fill="none" stroke="${col}" stroke-width="1.8" vector-effect="non-scaling-stroke" points="${P}"/></svg>`}
const NOTE='<p class="t2fine">⚠️ 연습 계좌(진짜 돈 아님)로만 사고팔아요. "과거 5년에 이럴 때 이렇게 됐다"는 통계일 뿐 미래를 보장하지 않아요. 사라는 추천 아님. 시세: 야후 공개 차트 · 3시간마다 새로 계산.</p>';
const empty='<div class="t2empty">첫 계산 중이에요. GitHub 서버가 5년 자료를 받아 계산하는 데 몇 분 걸려요. 잠시 뒤 새로 고침해 주세요.</div>';

/* ---------- 파급 경로 카드 ---------- */
function ruleCard(r,full){const b=r.bt||{};return`<div class="fcrule ${r.on?'on':''}"><div class="fcrh"><b>${E(r.name)}</b>${r.on?(r.buy?'<span class="fcb buy">🤖 연습으로 샀어요</span>':'<span class="fcb no">과거엔 잘 안 맞아 안 삼</span>'):'<span class="fcb off">지금 꺼짐</span>'}</div>
 <div class="fcpath">${r.path.map(x=>`<span>${E(x)}</span>`).join('<i>→</i>')}</div>
 <div class="fcpk">${r.picks.map(p=>`<span class="k-${E(p.k)}">${E(p.n)}<small>${E(p.k)}</small></span>`).join('')}</div>
 ${b.n?`<div class="fcbt"><div><small>과거 5년에 이 신호가 켜진 ${b.n}번</small><b>20일 뒤 평균 ${pc(b.avg)}</b></div><div><small>오른 비율(승률)</small><b>${f(b.win,1)}%</b></div><div><small>보통 범위 (중간 50%)</small><b>${pc(b.p25,1)} ~ ${pc(b.p75,1)}</b></div><div><small>같은 때 코스피</small><b>${pc(b.bench)}</b></div></div>`:(r.id==='re_boom'?'<div class="fcbt1">부동산 선행 신호(최근 7일 확정·착공·예타 고시)로 판단하는 새 규칙이라 과거 통계가 없어요. 연습으로 쌓아서 검증해요.</div>':'')}
 </div>`}
const IV=[['t10','미국 10년 금리 한 달 변화','%p',['rates_down','≤ −0.15%p'],['rates_up','≥ +0.15%p']],['kr','원/달러 한 달 변화','%',['krw_weak','≥ +1.5%'],['krw_strong','≤ −1.5%']],['oil','원유 한 달 변화','%',['oil_up','≥ +8%'],['oil_down','≤ −8%']],['cg','구리÷금 한 달 변화','%',['cyc_up','≥ +4%'],['cyc_down','≤ −4%']],['cr','하이일드÷우량채 한 달 변화','%',['credit','≤ −1.5%']],['ma','코스피가 60일선보다','%',['risk_on','위 + 한 달 +2%']]];

/* ================= 🧭 오늘의 판단 ================= */
async function today(m){m.innerHTML='<div class="t2empty">불러오는 중…</div>';await load();if(!M||!M.rules){m.innerHTML=`<div class="asw"><div class="ashd"><h2>🧭 오늘의 판단</h2></div>${empty}</div>`;return}
 const on=M.rules.filter(r=>r.on).sort((a,b)=>(b.buy-a.buy)||((b.bt||{}).avg||0)-((a.bt||{}).avg||0)),off=M.rules.filter(r=>!r.on);const I=M.ind||{},S=M.stats||{};
 const mk=(c,u)=>{const x=I[c]||{};return`<div class="fcm"><small>${E(x.n||c)}</small><b>${x.p!=null?f(x.p,c==='^TNX'?3:2)+(u||''):'–'}</b><span>오늘 ${c==='^TNX'?(x.d1!=null?`<span class="${x.d1>0?'up':'dn'}">${x.d1>0?'+':''}${f(x.d1,2)}%</span>`:'–'):pc(x.d1)} · 한 달 ${c==='^TNX'?(x.m1!=null?`<span class="${x.m1>0?'up':'dn'}">${x.m1>0?'+':''}${f(x.m1,2)}%p</span>`:'–'):pc(x.m1,1)}</span>${spark(x.s)}</div>`};
 let reTop='';if(SIG&&SIG.items){const W={예타:14,확정:12,착공:10,계획:9,검토:5};reTop=SIG.items.map(i=>({i,s:(i.w||0)+(i.p?15:0)+(W[i.st]||0)})).sort((a,b)=>b.s-a.s).slice(0,3).map(({i})=>`<a class="fcre" href="#re"><span>${E(i.st||i.k)}</span>${E(String(i.t).replace(/\s+-\s+[^-]{1,30}$/,''))}</a>`).join('')}
 const conc=on.length?on.slice(0,3).map(r=>{const b=r.bt||{};return`<li><b>${E(r.name)}</b> → ${E(r.path[r.path.length-1])}. ${b.n?`과거 5년 같은 때 20일 뒤 평균 ${pc(b.avg)} (승률 ${f(b.win,0)}%).`:''} ${r.buy?'🤖 연습 계좌로 샀어요.':'과거 통계가 약해 사지 않았어요.'}</li>`}).join(''):'<li>오늘은 크게 켜진 신호가 없어요. 무리하지 않고 기다리는 날이에요.</li>';
 m.innerHTML=`<div class="asw"><div class="ashd"><h2>🧭 오늘의 판단</h2><span class="asupd">${E(M.at)} 계산 · 3시간마다</span><p>금리·환율·유가·경기·신용·주식·부동산 신호를 한 번에 보고, 어디로 퍼질지와 과거에 실제로 어땠는지 숫자로 보여 드려요.</p></div>
 <section class="t2card fcconc"><h3>📌 결론부터</h3><ol>${conc}</ol><div class="fcacct"><a href="#fc">🔮 예측 검증 보기 →</a><span>연습 계좌 ${won(S.equity)}원 · 시작 뒤 ${pc(S.ret)}${S.n?` · 끝난 예측 ${S.n}개 승률 ${f(S.win,0)}%`:''}</span></div></section>
 <div class="fc4">
  <section class="t2card"><h3><a href="#ihome">📈 주식</a></h3>${mk('^KS11')}${mk('^GSPC')}</section>
  <section class="t2card"><h3><a href="#bond">📜 채권·금리</a></h3>${mk('^TNX','%')}${mk('KRW=X','원')}</section>
  <section class="t2card"><h3><a href="#re">🏠 부동산</a></h3>${reTop||'<div class="t2empty">선행 신호 불러오는 중</div>'}<p class="t2fine">최근 7일 확정·착공·예타 개발 고시 ${M.re_n||0}건</p></section>
  <section class="t2card"><h3><a href="#spot">🥇 현물</a></h3>${mk('GC=F')}${mk('CL=F')}</section>
 </div>
 <section class="t2card"><h3>🔗 지금 켜진 신호와 파급 경로 <small>왼쪽에서 오른쪽으로 퍼져요</small></h3>${on.length?on.map(r=>ruleCard(r)).join(''):'<div class="t2empty">지금 켜진 신호가 없어요</div>'}</section>
 <section class="t2card"><h3>🎛 신호 계기판 <small>선을 넘으면 신호가 켜져요</small></h3><table class="astb fciv"><tr><th>보는 것</th><th>지금</th><th>켜지는 기준</th></tr>${IV.map(([k,n,u,...r])=>{const v=(M.val||{})[k];return`<tr><td>${n}</td><td><b class="${v>0?'up':v<0?'dn':''}">${v==null?'–':(v>0?'+':'')+f(v,2)+u}</b></td><td>${r.map(([id,t])=>{const R=M.rules.find(x=>x.id===id);return`<span class="fcthr ${R&&R.on?'on':''}">${E(R?R.name:id)} ${E(t)}</span>`}).join(' ')}</td></tr>`}).join('')}</table></section>
 <details class="t2card fcoff"><summary>지금 꺼진 신호 ${off.length}개 (켜지면 이렇게 퍼져요)</summary>${off.map(r=>ruleCard(r)).join('')}</details>
 ${NOTE}</div>`}

/* ================= 🔮 예측 검증 ================= */
const ME_K='fc-me';const meL=()=>{try{return JSON.parse(localStorage.getItem(ME_K)||'[]')}catch(e){return[]}},meS=a=>{try{localStorage.setItem(ME_K,JSON.stringify(a))}catch(e){}};
function meStats(){const L=meL();const R=L.map(t=>{const now=t.sell!=null&&t.sell!==''?+t.sell:+t.cur;return now&&+t.buy?Object.assign({},t,{r:(now/+t.buy-1)*100}):null}).filter(Boolean);return{L,R,n:R.length,win:R.length?R.filter(x=>x.r>0).length/R.length*100:null,avg:R.length?R.reduce((s,x)=>s+x.r,0)/R.length:null}}
async function page(m){m.innerHTML='<div class="t2empty">불러오는 중…</div>';await load();if(!M||!M.stats){m.innerHTML=`<div class="asw"><div class="ashd"><h2>🔮 예측 검증</h2></div>${empty}</div>`;return}
 const S=M.stats,O=M.open||[],C=(M.closed||[]).slice().reverse(),N=M.names||{};const ms=meStats();
 const cAll=C.length?C:[];const cWin=S.win,cAvg=S.avg;const oAvg=O.length?O.reduce((s,p)=>s+(p.now_ret||0),0)/O.length:null;
 m.innerHTML=`<div class="asw"><div class="ashd"><h2>🔮 예측 검증</h2><span class="asupd">${E(M.at)} 기준 · 3시간마다 채점</span><p>"이럴 땐 이게 오른다"고 판단할 때마다 날짜·근거·예상 범위를 적고 연습 계좌로 실제로 사 봐요. 20거래일(약 한 달) 뒤 맞았는지 채점해요.</p></div>
 <div class="fcsc">
  <div><small>연습 계좌 평가액</small><b>${won(S.equity)}원</b><span>시작 1억 · ${E(M.start||'')}부터</span></div>
  <div><small>총 수익률</small><b>${pc(S.ret)}</b><span>${S.kospi_since!=null?'같은 기간 코스피 '+pc(S.kospi_since):'수수료 포함'}</span></div>
  <div><small>승률 (끝난 예측 중 번 비율)</small><b>${S.win!=null?f(S.win,1)+'%':'채점 전'}</b><span>${S.n?`${S.n}개 채점`:'첫 채점은 산 날부터 약 4주 뒤'}</span></div>
  <div><small>예측 한 번 평균 수익률</small><b>${S.avg!=null?pc(S.avg):oAvg!=null?pc(oAvg)+'<em>진행 중</em>':'–'}</b><span>${S.beat!=null?`코스피보다 나은 비율 ${f(S.beat,0)}%`:'진행 중 예측 '+O.length+'개'}</span></div>
  <div><small>예상 범위 적중</small><b>${S.inrng!=null?f(S.inrng,0)+'%':'–'}</b><span>결과가 과거 "보통 범위" 안에 든 비율</span></div>
 </div>
 <section class="t2card"><h3>📈 연습 계좌 흐름</h3><div id="fceq"></div></section>
 <section class="t2card"><h3>🧺 자산별 성과 <small>주식·채권·부동산(리츠)·현물을 섞어 투자</small></h3><table class="astb"><tr><th>자산</th><th>지금 들고 있는 돈</th><th>들고 있는 것 수익률</th><th>끝난 것 승률</th><th>끝난 것 평균</th></tr>${['주식','채권','부동산','현물'].map(k=>{const o=(S.by_class_open||{})[k]||{},c=(S.by_class_closed||{})[k]||{};return`<tr><td><b>${k}</b></td><td>${o.val?won(o.val)+'원':'–'}</td><td>${o.val?pc(o.ret):'–'}</td><td>${c.n?f(c.win,0)+'% ('+c.n+'번)':'–'}</td><td>${c.n?pc(c.avg):'–'}</td></tr>`}).join('')}<tr><td>현금</td><td>${won(S.cash)}원</td><td colspan="3"></td></tr></table></section>
 <section class="t2card"><h3>🙋 대표님 vs 🤖 Claude <small>누가 맞았나</small></h3>
  <div class="fcvs"><div><small>🙋 대표님</small><b>${ms.win!=null?f(ms.win,0)+'%':'–'}</b><span>승률 · 평균 ${ms.avg!=null?pc(ms.avg):'–'} · ${ms.n}건</span></div><div class="fcvsm">VS</div><div><small>🤖 Claude (연습)</small><b>${cWin!=null?f(cWin,0)+'%':'채점 전'}</b><span>승률 · 평균 ${cAvg!=null?pc(cAvg):oAvg!=null?pc(oAvg)+' (진행 중)':'–'} · ${S.n||0}건</span></div></div>
  <p class="fcvsj">${ms.n&&S.n?(ms.avg>cAvg?'지금까지는 🙋 대표님 판단이 더 잘 맞았어요':'지금까지는 🤖 Claude 판단이 더 잘 맞았어요'):'둘 다 기록이 쌓이면 여기서 누가 더 맞았는지 알려 드려요.'}</p>
  <div class="fcme"><input id="me-n" placeholder="종목 (예: 삼성전자 또는 005930)"><input id="me-d" type="date"><input id="me-b" type="number" placeholder="산 가격(원)"><input id="me-s" type="number" placeholder="판 가격 (아직이면 비움)"><button id="me-add">➕ 내 투자 기록</button></div>
  <table class="astb"><tr><th>종목</th><th>산 날</th><th>산 가격</th><th>지금/판 가격</th><th>수익률</th><th></th></tr>${ms.L.map((t,i)=>{const now=t.sell!==''&&t.sell!=null?+t.sell:+t.cur;const r=now&&+t.buy?(now/+t.buy-1)*100:null;return`<tr><td>${E(t.n)}</td><td>${E(t.d)}</td><td>${f(+t.buy,0)}</td><td>${t.sell!==''&&t.sell!=null?f(+t.sell,0)+' (판)':`<input class="me-cur" data-i="${i}" type="number" value="${E(t.cur||'')}" placeholder="지금 가격">`}</td><td>${pc(r)}</td><td><button class="me-del" data-i="${i}">✕</button></td></tr>`}).join('')||'<tr><td colspan="6" class="t2empty">아직 기록이 없어요. 위에 넣으면 이 브라우저에 저장돼요.</td></tr>'}</table>
  <p class="t2fine">종목이 Claude 목록에 있으면 지금 가격을 자동으로 채워요(${E(M.px_d||'')} 기준). 없으면 직접 넣어 주세요.</p></section>
 <section class="t2card"><h3>⏳ 진행 중 예측 ${O.length}개</h3>${O.map(p=>predCard(p,N,0)).join('')||'<div class="t2empty">진행 중 예측 없음 · 신호가 켜지면 자동으로 사요</div>'}</section>
 <section class="t2card"><h3>✅ 채점 끝난 예측 ${C.length}개</h3>${C.map(p=>predCard(p,N,1)).join('')||'<div class="t2empty">첫 채점은 산 날부터 약 4주 뒤예요</div>'}</section>
 ${NOTE}</div>`;
 if(window.AS&&AS.proChart&&M.eq&&M.eq.length>1){const P=M.eq.map(([t,v])=>{const d=new Date(t.replace(' ','T')+':00+09:00');return[d.getFullYear()+(d-new Date(d.getFullYear(),0,1))/31536e6,v/1e4]});AS.proChart($('#fceq'),[{n:'연습 계좌 (만 원)',c:'#3182f6',pts:P}],{h:220})}else $('#fceq').innerHTML='<div class="t2empty">기록이 쌓이면 선이 그려져요 (3시간마다 한 점)</div>';
 const look=n=>{n=String(n).trim();const px=M.px||{};if(px[n])return px[n];const k=Object.keys(N).find(c=>N[c][0]===n||N[c][0].replace(/\s/g,'')===n.replace(/\s/g,''));return k?px[k]:null};
 const L=meL();let ch=0;L.forEach(t=>{if((t.sell===''||t.sell==null)){const v=look(t.n);if(v&&Math.round(v)!==+t.cur){t.cur=Math.round(v);ch=1}}});if(ch){meS(L)}
 $('#me-d').value=new Date(Date.now()+9*36e5).toISOString().slice(0,10);
 $('#me-add').onclick=()=>{const n=$('#me-n').value.trim(),b=$('#me-b').value;if(!n||!b){$('#me-n').focus();return}const L=meL();L.push({n,d:$('#me-d').value,buy:b,sell:$('#me-s').value,cur:look(n)?Math.round(look(n)):''});meS(L);page(m)};
 m.querySelectorAll('.me-del').forEach(b=>b.onclick=()=>{const L=meL();L.splice(+b.dataset.i,1);meS(L);page(m)});
 m.querySelectorAll('.me-cur').forEach(x=>x.onchange=()=>{const L=meL();L[+x.dataset.i].cur=x.value;meS(L);page(m)})}
function predCard(p,N,done){const e=p.exp||{};const r=done?p.ret:p.now_ret;const lo=Math.min(e.p25||0,-5,r||0),hi=Math.max(e.p75||0,5,r||0);const X=v=>((v-lo)/((hi-lo)||1)*100).toFixed(1);
 return`<div class="fcpred ${done?(p.hit?'hit':'miss'):''}"><div class="fcrh"><b>${done?(p.hit?'✅ ':'❌ '):'⏳ '}${E(p.name)}</b><span>${E(p.date)} 삼 → ${E(done?p.done+' 채점':p.end+' 채점 예정')}</span><b class="fcr">${pc(r)}</b></div>
 <div class="fcpath sm">${(p.path||[]).map(x=>`<span>${E(x)}</span>`).join('<i>→</i>')}</div>
 ${e.n?`<div class="fcbar"><div class="fcbr" style="left:${X(e.p25)}%;width:${(X(e.p75)-X(e.p25)).toFixed(1)}%"></div><div class="fcb0" style="left:${X(0)}%"></div><div class="fcbd ${r>0?'up':'dn'}" style="left:${X(r||0)}%"></div></div><div class="fcbl"><span>예상 범위 ${pc(e.p25,1)} ~ ${pc(e.p75,1)} (과거 평균 ${pc(e.avg)}, ${e.n}번)</span><span>${done&&p.bench!=null?'같은 기간 코스피 '+pc(p.bench):''}</span></div>`:''}
 <div class="fcpk">${(done?p.parts:p.hold).map(h=>{const nm=(N[h.c]||[h.c])[0];const rr=done?h.r:(h.now&&h.px?(h.now/h.px-1)*100:null);return`<span>${E(nm)} ${pc(rr,1)}</span>`}).join('')}</div>
 <p class="t2fine">원금 ${won(p.cost)}원${done?'':` · 지금 ${won(p.val)}원`}</p></div>`}

window.FC={today,page};
})();
