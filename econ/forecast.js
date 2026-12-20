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

/* ---------- 경로 단어 설명 + 이동 ---------- */
const GL=[[/리츠/,'리츠 REITs(Real Estate Investment Trusts, 부동산 투자 회사)','건물·물류창고·데이터센터를 사서 임대료를 나눠 주는 주식이에요. 금리가 내리면 빌린 돈 이자가 줄고 건물값이 올라 같이 오르는 편이에요.','re','부동산'],
 [/집값/,'집값','대출 이자가 내려가면 살 수 있는 사람이 늘어 집값이 힘을 받아요. 부동산 탭에 10년 흐름 그래프가 있어요.','re','부동산'],
 [/건설/,'건설주','개발이 확정되면 공사 수주가 늘어 건설 회사 이익이 커져요(현대건설·GS건설 등).','re','주식'],
 [/개발|고시|철도|정비|택지/,'개발 확정 고시','정부·지자체가 철도·재개발·택지를 공식 확정한 문서예요. 부동산 탭 선행 신호에서 원문을 볼 수 있어요.','re',''],
 [/장기채|채권값|국채|단기채|채권/,'채권','나라·회사에 빌려주고 이자를 받는 것. 금리가 내리면 이미 가진 채권값이 올라요(긴 채권일수록 더 크게). 채권 탭에서 계산기로 확인해요.','bond','채권'],
 [/금리|대출 이자/,'금리','돈을 빌리는 값. 금리가 내리면 대출 부담이 줄어 집값·주식에 힘이 되고, 오르면 반대예요. 채권 탭에 금리 곡선이 있어요.','bond',''],
 [/은행/,'은행 이자 마진','금리가 오르면 은행이 받는 대출 이자가 예금 이자보다 더 빨리 올라 은행 이익이 커져요.','ihome','주식'],
 [/금\b|금·|금 |금이|금보다/,'금','이자가 없는 안전 자산. 불안하거나 달러가 약하면 올라요. 현물 탭에서 큰 차트를 볼 수 있어요.','spot','현물'],
 [/유가|원유|정유|에너지|원자재|구리/,'원자재','원유·구리 같은 실제 물건 값. 현물 탭에서 종목을 누르면 큰 차트가 떠요.','spot','현물'],
 [/성장주|반도체|대형주|수출|항공|통신|내수|방어주|철강|산업재|코스피|주식/,'주식','이 경로에서 이득 보는 업종의 주식이에요. 아래 종목을 누르면 차트가 떠요.','ihome','주식'],
 [/원\/달러|원화|달러/,'환율','1달러가 몇 원인지. 오르면(원화 약세) 수출 기업과 달러 자산이 유리해요.','bond','']];
function glOf(w){for(const g of GL)if(g[0].test(w))return g;return null}
function stepPop(btn,r){const old=document.querySelector('.fcpop');if(old){old.remove();if(old.dataset.k===btn.dataset.k)return}const g=glOf(btn.textContent);const pk=(r&&r.picks||[]).filter(p=>!g||!g[4]||p.k===g[4]);
 const d=document.createElement('div');d.className='fcpop';d.dataset.k=btn.dataset.k;d.innerHTML=`<b>${E(g?g[1]:btn.textContent)}</b><p>${E(g?g[2]:'이 단계가 다음 단계로 이어지는 연결 고리예요.')}</p>${pk.length?`<div class="fcpk">${pk.map(p=>`<span class="fcgo" data-sym="${E(p.c)}">${E(p.n)} 📈</span>`).join('')}</div>`:''}${g?`<a class="asgo" href="#${g[3]}">${{re:'🏠 부동산',bond:'📜 채권',spot:'🥇 현물',ihome:'📈 주식'}[g[3]]} 탭으로 가기 →</a>`:''}`;
 btn.closest('.fcrule,.fcpred').appendChild(d);d.querySelectorAll('[data-sym]').forEach(x=>x.onclick=()=>chart(x.dataset.sym))}
function chart(sym){const KX=window.KC;const nm=(M.names||{})[sym]||[sym,''];const h=(M.hist||{})[sym]||[];if(!KX||!KX.mount)return;let p=h.length?h[0][1]:0;const rows=h.map(([t,v])=>{const r={t,o:p,h:Math.max(p,v),l:Math.min(p,v),c:v,v:0};p=v;return r});
 const R=(M.rules||[]).filter(r=>r.picks.some(x=>x.c===sym));const ov=document.createElement('div');ov.className='asmodal';ov.innerHTML=`<div class="asmbox"><div class="asmhd"><b>${E(nm[0])}</b><span class="fcb off">${E(nm[1])}</span><span>${M.px&&M.px[sym]?f(M.px[sym],0)+'원(원화 환산)':''}</span><button class="asmx">✕</button></div><div id="fckc"></div><p class="fcmx"><span class="k-${E(nm[1])}">${E(KCOL[nm[1]]||nm[1])}</span> 그래서 이 색이에요. ${(()=>{const c=cheap(sym);return c?`지금 값은 ${c.txt}.`:''})()} ${R.filter(r=>r.on&&r.buy).map(r=>'🤖 '+E(BUYW[r.id]||'')).join(' ')}</p><p class="t2fine">이 종목이 들어간 경로: ${R.map(r=>E(r.name)).join(' · ')||'–'} · 2년 일봉 종가(야후 공개 시세, 3시간마다) · ${/^\d+$/.test(sym)?'<a href="#ihome" class="fcgo2">주식 탭에서 자세히 →</a>':''}</p></div>`;document.body.appendChild(ov);
 const close=()=>{ov.remove();document.removeEventListener('keydown',esc)},esc=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',esc);ov.onclick=e=>{if(e.target===ov||e.target.closest('.asmx,.fcgo2'))close()};
 const kc=KX.mount(ov.querySelector('#fckc'),{tf:'d',only:['d','w','m','y'],height:Math.max(360,Math.min(560,innerHeight-200)),onTf:tf=>kc.set(tf==='d'?rows:KX.agg(rows,tf),tf)});kc.set(rows,'d');if(!rows.length)ov.querySelector('#fckc').innerHTML='<div class="t2empty">다음 계산(3시간 안)부터 차트가 보여요</div>'}
function bindPaths(root){root.querySelectorAll('.fcpath span').forEach((s,i)=>{s.dataset.k=i;s.classList.add('fcstep');s.title='누르면 설명과 이동'});root.onclick=(e=>{const st=e.target.closest('.fcstep');if(st){const id=st.closest('[data-rid]');stepPop(st,(M.rules||[]).find(r=>r.id===(id&&id.dataset.rid)));return}const tn=e.target.closest('.fctlnm[data-sym]');if(tn){chart(tn.dataset.sym);return}const pk=e.target.closest('.fcpk span[data-sym]');if(pk&&!pk.classList.contains('fcgo'))chart(pk.dataset.sym)})}
/* 한 줄 이유 + 싼지 비싼지(1년 범위 안 위치) */
const BUYW={rates_down:'금리가 내려가는 중이라, 금리 내리면 오르는 채권·리츠·성장주를 샀어요',rates_up:'금리가 오르는 중이라, 금리 오르면 돈 버는 은행과 덜 흔들리는 단기채를 샀어요',krw_weak:'원화가 약해지는 중이라, 달러로 버는 수출 기업과 달러 자산을 샀어요',krw_strong:'원화가 강해지는 중이라, 수입 비용이 줄어드는 항공·내수를 샀어요',oil_up:'유가가 뛰는 중이라, 기름값 오르면 돈 버는 정유·에너지를 샀어요',oil_down:'유가가 떨어지는 중이라, 연료비가 줄어드는 항공과 국채를 샀어요',cyc_up:'경기가 살아나는 신호(구리가 금보다 강함)라 철강·산업재를 샀어요',cyc_down:'경기가 식는 신호(금이 구리보다 강함)라 흔들려도 덜 빠지는 방어주·금·국채를 샀어요',credit:'회사채가 불안해지는 신호라 안전한 국채·금을 샀어요',risk_on:'코스피가 상승 추세라 대형주·반도체를 샀어요',re_boom:'철도·재개발·택지 확정 고시가 몰려서 건설주·리츠를 샀어요'};
function cheap(sym){const h=((M&&M.hist)||{})[sym]||[];const a=h.slice(-250).map(x=>x[1]);if(a.length<60)return null;const lo=Math.min(...a),hi=Math.max(...a),p=a[a.length-1];const pos=(p-lo)/((hi-lo)||1)*100;return{pos,txt:pos<=25?`1년 중 싼 편(하위 ${pos.toFixed(0)}%)`:pos>=75?`1년 중 비싼 편(상위 ${(100-pos).toFixed(0)}%)`:`1년 중간쯤(${pos.toFixed(0)}%)`,c:pos<=25?'cheap':pos>=75?'dear':'mid'}}
const KCOL={주식:'빨간색 = 주식',채권:'파란색 = 채권',부동산:'보라색 = 부동산(리츠)',현물:'노란색 = 현물(금·원자재)'};
const LEG='<div class="fcleg">색 = 자산 종류: <span class="k-주식">주식</span><span class="k-채권">채권</span><span class="k-부동산">부동산(리츠)</span><span class="k-현물">현물(금·원자재)</span> · 📈 누르면 차트 · 검은 칸 누르면 설명</div>';

/* ---------- 파급 경로 카드 ---------- */
function ruleCard(r,full){const b=r.bt||{};return`<div class="fcrule ${r.on?'on':''}" data-rid="${E(r.id)}"><div class="fcrh"><b>${E(r.name)}</b>${r.on?(r.buy?`<span class="fcb buy">🤖 연습으로 샀어요</span><span class="fcwhy">왜? ${E(BUYW[r.id]||'')}</span>`:'<span class="fcb no">과거엔 잘 안 맞아 안 삼</span>'):'<span class="fcb off">지금 꺼짐</span>'}</div>
 <div class="fcpath">${r.path.map(x=>`<span>${E(x)}</span>`).join('<i>→</i>')}</div>
 <div class="fcpk">${r.picks.map(p=>`<span class="k-${E(p.k)}" data-sym="${E(p.c)}" title="누르면 차트">${E(p.n)}<small>${E(p.k)}</small>${(()=>{const c=cheap(p.c);return c?`<em class="fcch ${c.c}">${c.txt}</em>`:''})()} 📈</span>`).join('')}</div>
 ${b.n?`<div class="fcbt"><div><small>과거 5년에 이 신호가 켜진 ${b.n}번</small><b>20일 뒤 평균 ${pc(b.avg)}</b></div><div><small>오른 비율(승률)</small><b>${f(b.win,1)}%</b></div><div><small>보통 범위 (중간 50%)</small><b>${pc(b.p25,1)} ~ ${pc(b.p75,1)}</b></div><div><small>같은 때 코스피</small><b>${pc(b.bench)}</b></div></div>`:(r.id==='re_boom'?'<div class="fcbt1">부동산 선행 신호(최근 7일 확정·착공·예타 고시)로 판단하는 새 규칙이라 과거 통계가 없어요. 연습으로 쌓아서 검증해요.</div>':'')}
 </div>`}
const IV=[['t10','미국 10년 금리 한 달 변화','%p',['rates_down','≤ −0.15%p'],['rates_up','≥ +0.15%p']],['kr','원/달러 한 달 변화','%',['krw_weak','≥ +1.5%'],['krw_strong','≤ −1.5%']],['oil','원유 한 달 변화','%',['oil_up','≥ +8%'],['oil_down','≤ −8%']],['cg','구리÷금 한 달 변화','%',['cyc_up','≥ +4%'],['cyc_down','≤ −4%']],['cr','하이일드÷우량채 한 달 변화','%',['credit','≤ −1.5%']],['ma','코스피가 60일선보다','%',['risk_on','위 + 한 달 +2%']]];

/* ================= 🧭 오늘의 판단 ================= */
async function boardFill(m){const box=m.querySelector('#fcboard');if(!box)return;const I=(M&&M.ind)||{},S=(M&&M.stats)||{};const x=c=>I[c]||{};
 const mv=(c,nm,unit)=>{const o=x(c);if(o.p==null)return null;const up=o.d1>0,big=Math.abs(o.d1)>=1;return{t:`${nm} ${big?(up?'크게 올랐어요':'크게 내렸어요'):(up?'조금 올랐어요':'조금 내렸어요')} ${o.d1>0?'+':''}${f(o.d1,1)}% · 한 달 ${o.m1>0?'+':''}${f(o.m1,1)}%`,sym:c}};
 const on=(M.rules||[]).filter(r=>r.on);const rt=on.slice(0,2).map(r=>({t:`${r.name.replace(/^\S+\s/,'')} 신호 → ${r.path[r.path.length-1]}`,href:'#today'}));
 const t10=x('^TNX'),ir=x('^IRX');const O=M.open||[];const oAvg=O.length?O.reduce((a,p)=>a+(p.now_ret||0),0)/O.length:null;const nx=O.reduce((a,p)=>a+(p.hold||[]).length,0);const nextEnd=O.map(p=>p.end).sort()[0];
 const C=[['📈 주식','#ihome',[mv('^KS11','코스피'),mv('^GSPC','미국 S&P500'),...rt].filter(Boolean)],
  ['🏠 부동산','#re',[{t:'불러오는 중…'}]],
  ['📜 채권','#bond',[t10.p!=null?{t:`미국 10년 금리 ${f(t10.p,2)}% · 한 달 ${t10.m1>0?'+':''}${f(t10.m1,2)}%p → ${t10.m1>0?'금리 ↑ = 채권값 ↓':'금리 ↓ = 채권값 ↑'}`,sym:'^TNX'}:null,ir.p!=null?{t:`미국 3개월 금리 ${f(ir.p,2)}% (짧은 금리)`,sym:'^IRX'}:null,mv('HYG','위험한 회사채(하이일드)')].filter(Boolean)],
  ['🥇 현물','#spot',[mv('GC=F','금'),mv('CL=F','기름(원유)'),mv('HG=F','구리'),mv('KRW=X','원/달러 환율')].filter(Boolean)],
  ['📰 뉴스','#nx',[{t:'불러오는 중…'}]],
  ['🎮 시뮬레이션','#fc',[{t:`Claude가 연습으로 산 것 ${nx}개 · 지금 평균 ${oAvg!=null?pc(oAvg):'–'}`,href:'#fc'},{t:S.n?`맞힌 비율 ${f(S.win,0)}% (${S.n}번 채점)`:`첫 채점 ${nextEnd||'약 4주 뒤'}`,href:'#fc'}]]];
 const draw=()=>{box.innerHTML=`<h3 class="fcbh">📋 한눈에 보기 <small>탭마다 꼭 알 것 · 누르면 그 화면으로</small></h3><div class="fcbg">${C.map(([h,href,L])=>`<div class="fcbc"><a class="fcbt" href="${href}">${h} ›</a><ul>${L.slice(0,3).map(r=>r.sym?`<li><a class="asclk" data-big="${E(r.sym)}" data-nm="${E(r.t)}">${E(r.t)}</a></li>`:`<li><a href="${E(r.href||href)}"${r.ext?' target="_blank" rel="noopener"':''}${r.ri!=null?` data-ri="${r.ri}"`:''}>${E(r.t)}</a></li>`).join('')||'<li>오늘은 조용해요</li>'}</ul></div>`).join('')}</div>`;
  box.querySelectorAll('[data-ri]').forEach(a=>a.onclick=e=>{e.preventDefault();location.hash='#re';setTimeout(()=>{try{document.querySelector(`details[data-ti="${a.dataset.ri}"] summary`).click()}catch(x){}},2500)})};draw();
 try{const R=window.AS&&AS.reHeads?await AS.reHeads():[];C[1][2]=R.map(r=>({t:`${r.i+1}. ${r.t}`,ri:r.i,href:'#re'}))}catch(e){C[1][2]=[]}
 try{const N=window.NX&&NX.top?await NX.top():[];C[4][2]=N.slice(0,3).map(x=>({t:x.tk||x.t,href:x.u,ext:1}))}catch(e){C[4][2]=[]}draw()}
async function allFill(m){const box=m.querySelector('#fcall');if(!box)return;const R=[];const I=(M&&M.ind)||{};
 Object.entries(I).forEach(([c,x])=>{if(x&&x.d1!=null&&Math.abs(x.d1)>=1.2)R.push({sc:30+Math.abs(x.d1)*6,ic:'📈',cat:'시장',t:`${x.n||c} 오늘 ${x.d1>0?'+':''}${f(x.d1,2)}${c==='^TNX'?'%p':'%'}${x.m1!=null?` (한 달 ${x.m1>0?'+':''}${f(x.m1,1)}%)`:''}`,why:Math.abs(x.d1)>=2.5?'하루에 크게 움직임':'평소보다 큰 움직임',sym:c})});
 if(SIG&&SIG.items){const W={예타:14,확정:12,착공:10,계획:9,검토:5};SIG.items.map(i=>({i,s:(i.w||0)+(i.p?15:0)+(W[i.st]||0)})).sort((a,b)=>b.s-a.s).slice(0,3).forEach(({i,s},n)=>R.push({sc:24+s/3-n*2,ic:'🏠',cat:'부동산',t:String(i.t).replace(/\s+-\s+[^-]{1,30}$/,''),why:`${i.st||i.k||'개발'} 단계 선행 신호`,href:'#re'}))}
 let N=[];try{N=window.NX&&NX.top?await NX.top():[]}catch(e){}
 N.forEach((x,n)=>R.push({sc:(x.sc||20)*0.9-n,ic:x.type==='yt'?'📺':x.type==='tech'?'💻':'🤖',cat:x.type==='yt'?'유튜버':x.type==='tech'?'기술':'AI',t:x.tk||x.t,why:x.cwhy||(x.type==='yt'?`${x.ch} · 평소보다 빨리 보는 영상`:x.n>1?`${x.n}곳이 같이 보도`:x.p?'공식 발표':''),href:x.u,ext:1}));
 R.sort((a,b)=>b.sc-a.sc);const per={},out=[];for(const r of R){if((per[r.cat]||0)>=3)continue;per[r.cat]=(per[r.cat]||0)+1;out.push(r);if(out.length>=10)break}
 box.innerHTML=`<h3>🗞 오늘 꼭 알 것 <small>시장·부동산·AI·기술·유튜버를 모아 Claude가 중요한 순서로 · 분야마다 최대 3개</small></h3><ol class="fcall">${out.map(r=>`<li>${r.sym?`<a class="asclk" data-big="${E(r.sym)}" data-nm="${E(r.t)}">`:`<a href="${E(r.href||'#')}"${r.ext?' target="_blank" rel="noopener"':''}>`}<span class="fcallc">${r.ic} ${E(r.cat)}</span><b>${E(r.t)}</b>${r.why?`<small>${E(r.why)}</small>`:''}</a></li>`).join('')||'<li>오늘은 크게 볼 게 없어요</li>'}</ol><p class="t2fine">점수 = 시장은 하루 움직임 크기, 부동산은 개발 단계·원문 확인, 뉴스는 공식 발표·여러 매체 보도·조회 속도. 사라는 추천 아님.</p>`}
async function today(m){m.innerHTML='<div class="t2empty">불러오는 중…</div>';await load();if(!M||!M.rules){m.innerHTML=`<div class="asw"><div class="ashd"><h2>🧭 오늘의 판단</h2></div>${empty}</div>`;allFill(m);boardFill(m);return}
 const on=M.rules.filter(r=>r.on).sort((a,b)=>(b.buy-a.buy)||((b.bt||{}).avg||0)-((a.bt||{}).avg||0)),off=M.rules.filter(r=>!r.on);const I=M.ind||{},S=M.stats||{};
 const mk=(c,u)=>{const x=I[c]||{};return`<div class="fcm"><small>${E(x.n||c)}</small><b>${x.p!=null?f(x.p,c==='^TNX'?3:2)+(u||''):'–'}</b><span>오늘 ${c==='^TNX'?(x.d1!=null?`<span class="${x.d1>0?'up':'dn'}">${x.d1>0?'+':''}${f(x.d1,2)}%</span>`:'–'):pc(x.d1)} · 한 달 ${c==='^TNX'?(x.m1!=null?`<span class="${x.m1>0?'up':'dn'}">${x.m1>0?'+':''}${f(x.m1,2)}%p</span>`:'–'):pc(x.m1,1)}</span>${spark(x.s)}</div>`};
 let reTop='';if(SIG&&SIG.items){const W={예타:14,확정:12,착공:10,계획:9,검토:5};reTop=SIG.items.map(i=>({i,s:(i.w||0)+(i.p?15:0)+(W[i.st]||0)})).sort((a,b)=>b.s-a.s).slice(0,3).map(({i})=>`<a class="fcre" href="#re"><span>${E(i.st||i.k)}</span>${E(String(i.t).replace(/\s+-\s+[^-]{1,30}$/,''))}</a>`).join('')}
 const conc=on.length?on.slice(0,3).map(r=>{const b=r.bt||{};return`<li><b>${E(r.name)}</b> → ${E(r.path[r.path.length-1])}. ${b.n?`과거 5년 같은 때 20일 뒤 평균 ${pc(b.avg)} (승률 ${f(b.win,0)}%).`:''} ${r.buy?'🤖 연습 계좌로 샀어요.':'과거 통계가 약해 사지 않았어요.'}</li>`}).join(''):'<li>오늘은 크게 켜진 신호가 없어요. 무리하지 않고 기다리는 날이에요.</li>';
 m.innerHTML=`<div class="asw"><div class="ashd"><h2>🧭 종합</h2><span class="asupd">${E(M.at)} 계산 · 3시간마다</span><p>금리·환율·유가·경기·신용·주식·부동산 신호를 한 번에 보고, 어디로 퍼질지와 과거에 실제로 어땠는지 숫자로 보여 드려요.</p></div>
 <section class="fcboard" id="fcboard"></section>
  <section class="t2card fcconc"><h3>📌 결론부터</h3><ol>${conc}</ol><div class="fcacct"><a href="#fc">🎮 시뮬레이션 보기 →</a><span>연습 계좌 ${won(S.equity)}원 · 시작 뒤 ${pc(S.ret)}${S.n?` · 끝난 예측 ${S.n}개 승률 ${f(S.win,0)}%`:''}</span></div></section>
  <section class="t2card" id="fcall"><h3>🗞 오늘 꼭 알 것 <small>시장·부동산·AI·기술·유튜버를 모아 Claude가 중요한 순서로</small></h3><div class="t2empty">모으는 중…</div></section>
 <div class="fc4">
  <section class="t2card"><h3><a href="#ihome">📈 주식</a></h3>${mk('^KS11')}${mk('^GSPC')}</section>
  <section class="t2card"><h3><a href="#bond">📜 채권·금리</a></h3>${mk('^TNX','%')}${mk('KRW=X','원')}</section>
  <section class="t2card"><h3><a href="#re">🏠 부동산</a></h3>${reTop||'<div class="t2empty">선행 신호 불러오는 중</div>'}<p class="t2fine">최근 7일 확정·착공·예타 개발 고시 ${M.re_n||0}건</p></section>
  <section class="t2card"><h3><a href="#spot">🥇 현물</a></h3>${mk('GC=F')}${mk('CL=F')}</section>
 </div>
 <section class="t2card"><h3>🔗 지금 켜진 신호와 파급 경로 <small>왼쪽에서 오른쪽으로 퍼져요</small></h3>${LEG}${on.length?on.map(r=>ruleCard(r)).join(''):'<div class="t2empty">지금 켜진 신호가 없어요</div>'}</section>
 <section class="t2card"><h3>🎛 신호 계기판 <small>선을 넘으면 신호가 켜져요</small></h3><table class="astb fciv"><tr><th>보는 것</th><th>지금</th><th>켜지는 기준</th></tr>${IV.map(([k,n,u,...r])=>{const v=(M.val||{})[k];return`<tr><td>${n}</td><td><b class="${v>0?'up':v<0?'dn':''}">${v==null?'–':(v>0?'+':'')+f(v,2)+u}</b></td><td>${r.map(([id,t])=>{const R=M.rules.find(x=>x.id===id);return`<span class="fcthr ${R&&R.on?'on':''}">${E(R?R.name:id)} ${E(t)}</span>`}).join(' ')}</td></tr>`}).join('')}</table></section>
 <details class="t2card fcoff"><summary>지금 꺼진 신호 ${off.length}개 (켜지면 이렇게 퍼져요)</summary>${off.map(r=>ruleCard(r)).join('')}</details>
${NOTE}</div>`;bindPaths(m)}

/* ================= 🔮 예측 검증 ================= */
const ME_K='fc-me';const meL=()=>{try{return JSON.parse(localStorage.getItem(ME_K)||'[]')}catch(e){return[]}},meS=a=>{try{localStorage.setItem(ME_K,JSON.stringify(a))}catch(e){}};
function meStats(){const L=meL();const R=L.map(t=>{const now=t.sell!=null&&t.sell!==''?+t.sell:+t.cur;return now&&+t.buy?Object.assign({},t,{r:(now/+t.buy-1)*100}):null}).filter(Boolean);return{L,R,n:R.length,win:R.length?R.filter(x=>x.r>0).length/R.length*100:null,avg:R.length?R.reduce((s,x)=>s+x.r,0)/R.length:null}}
async function page(m){m.innerHTML='<div class="t2empty">불러오는 중…</div>';await load();if(!M||!M.stats){m.innerHTML=`<div class="asw"><div class="ashd"><h2>🎮 시뮬레이션</h2></div><div id="fcsim"></div>${empty}</div>`;if(window.PF)PF.page(document.getElementById('fcsim'));return}
 const S=M.stats,O=M.open||[],C=(M.closed||[]).slice().reverse(),N=M.names||{};const ms=meStats();
 const cAll=C.length?C:[];const cWin=S.win,cAvg=S.avg;const oAvg=O.length?O.reduce((s,p)=>s+(p.now_ret||0),0)/O.length:null;
 m.innerHTML=`<div class="asw"><div class="ashd"><h2>🎮 시뮬레이션</h2><span class="asupd">${E(M.at)} 기준 · 3시간마다 채점</span><p>"이럴 땐 이게 오른다"고 판단할 때마다 날짜·근거·예상 범위를 적고 연습 계좌로 실제로 사 봐요. 20거래일(약 한 달) 뒤 맞았는지 채점해요.</p></div>
 <div id="fcsim" data-sx="sim"></div>
 <div class="fcsc" data-sx="tl cls eq">
  <div><small>맞힌 비율 (끝난 예측)</small><b>${S.win!=null?f(S.win,1)+'%':'채점 전'}</b><span>${S.n?`${S.n}개 채점`:'첫 채점은 산 날부터 약 4주 뒤'}</span></div>
  <div><small>예측 한 번 평균</small><b>${S.avg!=null?pc(S.avg):oAvg!=null?pc(oAvg)+'<em>진행 중</em>':'–'}</b><span>${S.beat!=null?`코스피보다 나은 비율 ${f(S.beat,0)}%`:'진행 중 예측 '+O.length+'개'}</span></div>
  <div><small>전체 누적</small><b>${pc(S.ret)}</b><span>${S.kospi_since!=null?'같은 기간 코스피 '+pc(S.kospi_since):'수수료 포함'}</span></div>
  <div><small>예상 범위 적중</small><b>${S.inrng!=null?f(S.inrng,0)+'%':'–'}</b><span>결과가 과거 "보통 범위" 안에 든 비율</span></div>
 </div>
 ${timeline(O,C,N)}
 <section class="t2card" data-sx="cls"><h3>🧺 자산별 맞힌 비율 <small>주식·채권·부동산(리츠)·현물</small></h3><table class="astb"><tr><th>자산</th><th>진행 중 평균</th><th>끝난 것 맞힌 비율</th><th>끝난 것 평균</th></tr>${['주식','채권','부동산','현물'].map(k=>{const o=(S.by_class_open||{})[k]||{},c=(S.by_class_closed||{})[k]||{};return`<tr><td><b class="${CLS[k]||''}">${k}</b></td><td>${o.val?pc(o.ret):'–'}</td><td>${c.n?f(c.win,0)+'% ('+c.n+'번)':'–'}</td><td>${c.n?pc(c.avg):'–'}</td></tr>`}).join('')}</table></section>
 <section class="t2card" data-sx="eq"><h3>📈 누적 수익률 흐름 (%)</h3><div id="fceq"></div></section>
 <section class="t2card" data-sx="vs"><h3>🙋 대표님 vs 🤖 Claude <small>누가 맞았나</small></h3>
  <div class="fcvs"><div><small>🙋 대표님</small><b>${ms.win!=null?f(ms.win,0)+'%':'–'}</b><span>승률 · 평균 ${ms.avg!=null?pc(ms.avg):'–'} · ${ms.n}건</span></div><div class="fcvsm">VS</div><div><small>🤖 Claude (연습)</small><b>${cWin!=null?f(cWin,0)+'%':'채점 전'}</b><span>승률 · 평균 ${cAvg!=null?pc(cAvg):oAvg!=null?pc(oAvg)+' (진행 중)':'–'} · ${S.n||0}건</span></div></div>
  <p class="fcvsj">${ms.n&&S.n?(ms.avg>cAvg?'지금까지는 🙋 대표님 판단이 더 잘 맞았어요':'지금까지는 🤖 Claude 판단이 더 잘 맞았어요'):'둘 다 기록이 쌓이면 여기서 누가 더 맞았는지 알려 드려요.'}</p>
  <div class="fcme"><input id="me-n" placeholder="종목 (예: 삼성전자 또는 005930)"><input id="me-d" type="date"><input id="me-b" type="number" placeholder="산 가격(원)"><input id="me-s" type="number" placeholder="판 가격 (아직이면 비움)"><button id="me-add">➕ 내 투자 기록</button></div>
  <table class="astb"><tr><th>종목</th><th>산 날</th><th>산 가격</th><th>지금/판 가격</th><th>수익률</th><th></th></tr>${ms.L.map((t,i)=>{const now=t.sell!==''&&t.sell!=null?+t.sell:+t.cur;const r=now&&+t.buy?(now/+t.buy-1)*100:null;return`<tr><td>${E(t.n)}</td><td>${E(t.d)}</td><td>${f(+t.buy,0)}</td><td>${t.sell!==''&&t.sell!=null?f(+t.sell,0)+' (판)':`<input class="me-cur" data-i="${i}" type="number" value="${E(t.cur||'')}" placeholder="지금 가격">`}</td><td>${pc(r)}</td><td><button class="me-del" data-i="${i}">✕</button></td></tr>`}).join('')||'<tr><td colspan="6" class="t2empty">아직 기록이 없어요. 위에 넣으면 이 브라우저에 저장돼요.</td></tr>'}</table>
  <p class="t2fine">종목이 Claude 목록에 있으면 지금 가격을 자동으로 채워요(${E(M.px_d||'')} 기준). 없으면 직접 넣어 주세요.</p></section>
 <details class="t2card fcmore" data-sx="det" open><summary>📂 예측마다 자세히 (경로·예상 범위 그림) ${O.length+C.length}개</summary>${[...O.map(p=>predCard(p,N,0)),...C.map(p=>predCard(p,N,1))].join('')}</details>
 ${NOTE}</div>`;
 {try{if(!localStorage.getItem('fc-sim1')){localStorage.setItem('fc-sim1','1');localStorage.setItem('sub-fc','sim')}}catch(_){}const simGo=kk=>{const d=document.getElementById('fcsim');if(kk==='sim'&&d&&!d.querySelector('.pf')&&window.PF)PF.page(d)};const IT=[['sim','🤖 자동 프로그램 (100점)'],['tl','🔮 예측 검증 기록'],['cls','🧺 자산별'],['eq','📈 누적 흐름'],['vs','🙋 대표 vs 🤖 Claude'],['det','📂 예측마다 자세히']];const k=SUBBAR.get('fc','sim',IT.map(x=>x[0]));SUBBAR.set('fc',IT,k,kk=>{SUBBAR.show(m,kk);simGo(kk);window.dispatchEvent(new Event('resize'))});SUBBAR.show(m,k);simGo(k)}
 bindPaths(m);if(window.AS&&AS.proChart&&M.eq&&M.eq.length>1){const P=M.eq.map(([t,v])=>{const d=new Date(t.replace(' ','T')+':00+09:00');return[d.getFullYear()+(d-new Date(d.getFullYear(),0,1))/31536e6,+((v/(M.k_start||1e8)-1)*100).toFixed(2)]});AS.proChart($('#fceq'),[{n:'누적 수익률 (%)',c:'#3182f6',pts:P}],{h:220})}else $('#fceq').innerHTML='<div class="t2empty">기록이 쌓이면 선이 그려져요 (3시간마다 한 점)</div>';
 const look=n=>{n=String(n).trim();const px=M.px||{};if(px[n])return px[n];const k=Object.keys(N).find(c=>N[c][0]===n||N[c][0].replace(/\s/g,'')===n.replace(/\s/g,''));return k?px[k]:null};
 const L=meL();let ch=0;L.forEach(t=>{if((t.sell===''||t.sell==null)){const v=look(t.n);if(v&&Math.round(v)!==+t.cur){t.cur=Math.round(v);ch=1}}});if(ch){meS(L)}
 $('#me-d').value=new Date(Date.now()+9*36e5).toISOString().slice(0,10);
 $('#me-add').onclick=()=>{const n=$('#me-n').value.trim(),b=$('#me-b').value;if(!n||!b){$('#me-n').focus();return}const L=meL();L.push({n,d:$('#me-d').value,buy:b,sell:$('#me-s').value,cur:look(n)?Math.round(look(n)):''});meS(L);page(m)};
 m.querySelectorAll('.me-del').forEach(b=>b.onclick=()=>{const L=meL();L.splice(+b.dataset.i,1);meS(L);page(m)});
 m.querySelectorAll('.me-cur').forEach(x=>x.onchange=()=>{const L=meL();L[+x.dataset.i].cur=x.value;meS(L);page(m)});bindPaths(m)}
function predCard(p,N,done){const e=p.exp||{};const r=done?p.ret:p.now_ret;const lo=Math.min(e.p25||0,-5,r||0),hi=Math.max(e.p75||0,5,r||0);const X=v=>((v-lo)/((hi-lo)||1)*100).toFixed(1);
 return`<div class="fcpred ${done?(p.hit?'hit':'miss'):''}" data-rid="${E(p.rule)}"><div class="fcrh"><b>${done?(p.hit?'✅ ':'❌ '):'⏳ '}${E(p.name)}</b><span>${E(p.date)} 삼 → ${E(done?p.done+' 채점':p.end+' 채점 예정')}</span><b class="fcr">${pc(r)}</b></div>
 <p class="fcwhy2">🤖 왜 샀나: ${E(BUYW[p.rule]||'')}</p><div class="fcpath sm">${(p.path||[]).map(x=>`<span>${E(x)}</span>`).join('<i>→</i>')}</div>
 ${e.n?`<div class="fcbar"><div class="fcbr" style="left:${X(e.p25)}%;width:${(X(e.p75)-X(e.p25)).toFixed(1)}%"></div><div class="fcb0" style="left:${X(0)}%"></div><div class="fcbd ${r>0?'up':'dn'}" style="left:${X(r||0)}%"></div></div><div class="fcbl"><span>예상 범위 ${pc(e.p25,1)} ~ ${pc(e.p75,1)} (과거 평균 ${pc(e.avg)}, ${e.n}번)</span><span>${done&&p.bench!=null?'같은 기간 코스피 '+pc(p.bench):''}</span></div>`:''}
 <div class="fcpk">${(done?p.parts:p.hold).map(h=>{const nm=(N[h.c]||[h.c])[0];const rr=done?h.r:(h.now&&h.px?(h.now/h.px-1)*100:null);return`<span data-sym="${E(h.c)}" title="누르면 차트">${E(nm)} ${pc(rr,1)}</span>`}).join('')}</div>
 </div>`}
const CLS={주식:'fk-st',채권:'fk-bd',부동산:'fk-re',현물:'fk-sp'};
/* 시간순 기록: 산 것 하나하나 · 최신이 위 · 원 단위 없이 % */
function timeline(O,C,N){const R=[];const add=(p,done)=>{(done?p.parts:p.hold).forEach(h=>{const nm=(N[h.c]||[h.c])[0],cl=(N[h.c]||[])[1]||'';const r=done?h.r:(h.now&&h.px?(h.now/h.px-1)*100:null);R.push({d:p.date,end:done?p.done:p.end,done,hit:done?(r>0):null,nm,cl,c:h.c,r,why:BUYW[p.rule]||p.name,rule:p.name,exp:p.exp||{}})})};
 O.forEach(p=>add(p,0));C.forEach(p=>add(p,1));R.sort((a,b)=>String(b.d).localeCompare(String(a.d))||(b.done-a.done));
 const now=new Date(Date.now()+9*36e5).toISOString().slice(0,10);const left=e=>{const x=Math.round((new Date(e)-new Date(now))/864e5);return x>0?`${x}일 뒤 채점`:'곧 채점'};
 let last='',lr='';const rows=R.map(x=>{if(x.r!=null&&Math.abs(x.r)<0.005)x.r=0;const same=(x.d+x.rule)===lr;lr=x.d+x.rule;const hd=x.d!==last?`<tr class="fctlh"><td colspan="5">📅 ${E(x.d)}</td></tr>`:'';last=x.d;
  return hd+`<tr class="${x.done?(x.hit?'hit':'miss'):''}"><td><span class="fcst">${x.done?(x.hit?'✅ 맞음':'❌ 틀림'):'⏳ 진행 중'}</span></td><td><a class="fctlnm" data-sym="${E(x.c)}" title="누르면 차트"><b>${E(x.nm)}</b></a> <small class="${CLS[x.cl]||''}">${E(x.cl)}</small></td><td class="fcr ${x.r>0?'up':x.r<0?'dn':''}"><b>${x.r==null?'–':pc(x.r,2)}</b></td><td>${same?'<small class="fctlw">↑ 같은 판단</small>':`<small>${E(x.rule)}</small><br><span class="fctlw">${E(x.why)}</span>`}</td><td><small>${x.done?E(x.end)+' 채점':E(x.end)+' · '+left(x.end)}${x.exp.n?`<br>예상 ${pc(x.exp.p25,1)}~${pc(x.exp.p75,1)}`:''}</small></td></tr>`}).join('');
 return`<section class="t2card" data-sx="tl"><h3>🕒 산 것 전부, 시간순 <small>최신이 위 · 누르면 차트 · 산 날부터 20거래일(약 4주) 뒤 맞았는지 채점</small></h3>
 <table class="astb fctl"><tr><th>결과</th><th>무엇을</th><th>산 뒤 몇 %</th><th>왜 샀나</th><th>언제 채점</th></tr>${rows||'<tr><td colspan="5" class="t2empty">아직 산 것이 없어요</td></tr>'}</table></section>`}

window.FC={today,page};
})();
