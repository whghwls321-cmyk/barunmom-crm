/* 🏆 성과표(PF): 연습 자동 매매 규칙 전부를 ⚡고빈도 vs 🐢일반, 🪙코인·🇺🇸미국·🇰🇷국내로 나눠서
   어떻게 했고(규칙) → 결과(손익분기점 기준 수익률·95% 범위·번 돈)를 한 화면에. 맥 serve /perf 를 10초마다 읽음. */
(function(){
const U=(localStorage.getItem('kw-srv')||'http://127.0.0.1:8787').replace(/\/+$/,'');
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=v=>Math.round(+v||0).toLocaleString('ko-KR'),W=v=>(v>=0?'+':'')+N(v)+'원',P=(v,d=2)=>(v>=0?'+':'')+(+v||0).toFixed(d)+'%';
const MK={coin:'🪙 코인',us:'🇺🇸 미국',kr:'🇰🇷 국내'},ST={on:['● 돌고 있음','on'],verified:['✅ 검증 통과','ok'],auto_off:['⛔ 자동으로 끔 (확실히 짐)','x'],off:['○ 꺼짐','off']};
const SEC=s=>s<90?Math.round(s)+'초':s<5400?Math.round(s/60)+'분':(s/3600).toFixed(1)+'시간';
const TM=t=>{if(!t)return'-';const d=new Date(t);return`${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
let tmr=null,F=localStorage.getItem('pf-mk')||'all',D=null,OPEN={};
function verdictOf(r){if(r.n<10)return['모으는 중','wait',`${r.n}번 — 10번 넘어야 판단 시작`];
  if(r.n<30)return[r.ev>0?'이기는 쪽 (30번 모으는 중)':'지는 쪽 (30번 모으는 중)',r.ev>0?'mw':'ml',`${r.n}번 — 30번 넘으면 확실한지 판정`];
  if(r.lo>0)return['확실히 이김','win',`95% 확률로 1번당 ${P(r.lo)} 이상`];if(r.hi<0)return['확실히 짐','lose',`95% 확률로 1번당 ${P(r.hi)} 이하`];
  return[r.ev>0?'이기는 쪽 (아직 불확실)':'지는 쪽 (아직 불확실)',r.ev>0?'mw':'ml',`범위 ${P(r.lo)} ~ ${P(r.hi)} — 더 모아야 확실해져요`]}
function spark(ser){if(!ser||ser.length<2)return'';let c=0;const v=ser.map(x=>c+=x[1]),lo=Math.min(0,...v),hi=Math.max(0,...v),w=120,h=30,s=hi-lo||1;
  const pts=v.map((y,i)=>`${(i/(v.length-1)*w).toFixed(1)},${(h-(y-lo)/s*h).toFixed(1)}`).join(' ');const z=h-(0-lo)/s*h;
  return`<svg class="pfsp" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><line x1="0" x2="${w}" y1="${z}" y2="${z}" stroke="#d1d6db" stroke-dasharray="2 2"/><polyline fill="none" stroke="${c>=0?'#f04452':'#3182f6'}" stroke-width="1.8" points="${pts}"/></svg>`}
function sum(L){const n=L.reduce((s,r)=>s+r.n,0),pl=L.reduce((s,r)=>s+r.pl,0),w=L.reduce((s,r)=>s+r.n*r.wr/100,0),ev=n?L.reduce((s,r)=>s+r.ev*r.n,0)/n:0,fee=L.reduce((s,r)=>s+r.fee,0);
  return{n,pl,wr:n?w/n*100:0,ev,fee,win:L.filter(r=>r.n>=30&&r.lo>0).length,lose:L.filter(r=>r.n>=30&&r.hi<0).length,best:L.slice().sort((a,b)=>b.lo-a.lo)[0]}}
function card(t,L,cls){const s=sum(L);return`<div class="pfk ${cls}"><div class="pfkh">${t}</div><div class="pfkv ${s.pl>=0?'up':'dn'}">${W(s.pl)}</div>
  <div class="pfkg"><span>거래 <b>${N(s.n)}번</b></span><span>승률 <b>${s.wr.toFixed(1)}%</b></span><span>1번당 <b class="${s.ev>=0?'up':'dn'}">${P(s.ev)}</b></span><span>낸 수수료 <b>${N(s.fee)}원</b></span></div>
  <div class="pfkf">규칙 ${L.length}개 · 확실히 이김 <b class="up">${s.win}</b> · 확실히 짐 <b class="dn">${s.lose}</b></div></div>`}
function row(r,i){const v=verdictOf(r),st=ST[r.st]||ST.off,op=OPEN[r.rid];
  return`<tr class="pfr ${v[1]}" data-rid="${r.rid}"><td>${i+1}</td><td><span class="pfst ${st[1]}">${st[0]}</span></td><td>${MK[r.mk]||''}<br><small>${r.fast?'⚡ 고빈도':'🐢 일반'}</small></td>
   <td class="pfnm"><b>${E((r.name||'').replace(/^🧪\s*/,''))}</b><small>${E(r.desc||'')}</small></td><td>${N(r.n)}</td><td><b>${r.wr.toFixed(1)}%</b><small>필요 ${r.need.toFixed(0)}%</small></td>
   <td class="${r.ev>=0?'up':'dn'}"><b>${P(r.ev,3)}</b></td><td><small>${P(r.lo)} ~ ${P(r.hi)}</small></td><td class="${r.pl>=0?'up':'dn'}"><b>${W(r.pl)}</b></td><td>${SEC(r.sec)}</td>
   <td>${spark(r.ser)}</td><td><span class="pfv ${v[1]}">${v[0]}</span></td></tr>
   ${op?`<tr class="pfdet"><td colspan="12"><div><b>어떻게 했나</b> ${E(r.desc||'')}<br><b>판정</b> ${v[2]} · t값 ${r.t.toFixed(2)} (2 넘으면 우연 아님) · 이긴 거래 평균 ${P(r.aw)} / 진 거래 평균 ${P(r.al)}<br>
   <b>많이 산 것</b> ${r.codes.map(c=>E(c[0])+' '+c[1]+'번').join(' · ')}<br><b>기간</b> ${TM(r.first)} ~ ${TM(r.last)}${r.lt?` · <b>마지막 거래</b> ${E(r.lt.name||r.lt.code)} ${P(r.lt.net||0,3)} (${E(r.lt.why||'')})`:''}
   ${(r.verdicts||[]).map(x=>`<br>📋 ${TM(x.t)} ${E(x.v)}`).join('')}</div></td></tr>`:''}`}
const CLOUD='https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/trader-data/perf.json';
function hyp(x){const ks=['coin','us','kr'].filter(k=>F==='all'||k===F);let tot=0;
  const body=ks.map(k=>{const q=(x.math||{})[k]||{},SG=q.sign||{},L=q.by_sig||[];if(!L.length)return'';tot+=q.tested||0;
   return L.map(b=>{const ok=b.tr.lo>0&&b.te&&b.te.n>=10&&b.te.ev>0;return`<tr class="${ok?'win':b.tr.ev<0?'lose':''}"><td>${MK[k]}</td><td><b>${E(SG[b.sig]||b.sig)}</b></td><td>${b.H}분</td><td>+${b.tp}% / −${b.sl}%</td><td>${N(b.tr.n)}</td><td>${b.tr.wr.toFixed(1)}%</td><td class="${b.tr.ev>=0?'up':'dn'}"><b>${P(b.tr.ev,3)}</b></td><td><small>${P(b.tr.lo)} ~ ${P(b.tr.hi)}</small></td><td class="${b.te&&b.te.ev>=0?'up':'dn'}">${b.te?P(b.te.ev,3)+' <small>'+b.te.n+'번</small>':'-'}</td><td><span class="pfv ${ok?'win':b.tr.hi<0?'lose':'ml'}">${ok?'✅ 통과 → 자동 시뮬레이션':b.tr.hi<0?'확실히 짐':'불확실'}</span></td></tr>`}).join('')}).join('');
  if(!body)return'';
  return`<h3 class="pfh3">🧪 세운 가설과 결과 <small style="font-weight:400;color:#8b95a1">가설(진입 신호) 11개 × 보유 시간 8개 × 익절 7개 × 손절 6개 = 시장마다 3,696개 조합을 시험 · 신호마다 가장 좋은 조합만 보여요</small></h3>
  <div class="pftw"><table class="pft"><thead><tr><th>시장</th><th>가설 (언제 사나)</th><th>보유</th><th>익절/손절</th><th>거래</th><th>승률</th><th>1번당<br><small>앞 70%</small></th><th>95% 범위</th><th>확인<br><small>뒤 30%</small></th><th>판정</th></tr></thead><tbody>${body}</tbody></table></div>
  <p class="pfnote">앞 70% 기간으로 고르고, 본 적 없는 뒤 30% 기간에서 다시 이겨야 통과예요. 통과한 상위 5개는 자동으로 시뮬레이션 매매에 들어가요. 시험한 전체 조합 ${N(tot)}개.</p>`}
let MS=null,MSt=0;async function massLoad(){if(MS&&Date.now()-MSt<300000)return;MSt=Date.now();try{const r=await fetch('https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/main/econ/sim/mass.json?t='+Math.floor(Date.now()/300000));if(r.ok)MS=await r.json()}catch(e){}}
function massHTML(){const m=MS;if(!m)return`<div class="pfmass"><h3 class="pfh3">🎮 대량 시뮬레이션 <small>수만 개 조합을 한 번에 · 첫 계산 중(매시 47분)</small></h3></div>`;const k=v=>v>=1e4?(v/1e4).toFixed(1)+'만':v.toLocaleString();const P=v=>v==null?'–':(v>=0?'+':'')+v.toFixed(3)+'%';
 return`<div class="pfmass"><h3 class="pfh3">🎮 대량 시뮬레이션 <small>${E(m.t)} · ${m.sec}초에 계산</small></h3>
 <div class="pfmk"><div><b>${k(m.tested)}개</b><span>이번에 한 번에 돌린 조합</span></div><div><b>${m.passed}개</b><span>앞·뒤 기간 둘 다 이김</span></div><div><b>${k(m.total)}개</b><span>지금까지 누적</span></div><div><b>${m.codes.length}개 · ${k(m.bars)}봉</b><span>코인 · 1분봉 (${E(m.from.slice(5,16))}~${E(m.to.slice(5,16))})</span></div></div>
 <p class="pfnote">${E(m.how)} 1~5등은 서버가 바로 시뮬레이션(진짜 돈 아님)으로 돌리고, 지면 자동으로 꺼요.</p>
 ${m.win.length?`<table class="pfmt"><tr><th>순위</th><th>사는 신호</th><th>익절·손절·최대 보유</th><th>앞 70% (고른 기간)</th><th>뒤 30% (검증)</th><th>아무 때나 산 것보다</th></tr>${m.win.slice(0,10).map((x,i)=>`<tr${i<5?' class="on"':''}><td>${i+1}${i<5?' ▶':''}</td><td>${E(x.name)}</td><td>+${x.tp}% · −${x.sl}% · ${x.H}분</td><td>${P(x.tr.ev)} · ${x.tr.wr}% · ${x.tr.n}번</td><td><b>${P(x.te.ev)}</b> · ${x.te.wr}% · ${x.te.n}번</td><td>${x.ex_te!=null?`<b class="${x.ex_te>=0?'up':'dn'}">${P(x.ex_te)}</b>`:'–'}</td></tr>`).join('')}</table><p class="pfnote">▶ = 지금 서버에서 돌리는 규칙. 평균은 1번 거래당 수수료(왕복 ${m.fee_rt}%) 뺀 뒤.</p>`:'<p class="pfnote">이번엔 앞·뒤 둘 다 이긴 조합이 없어요. 매시간 새 자료로 다시 찾아요.</p>'}</div>`}
async function load(){massLoad().then(()=>{});const src=localStorage.getItem('pf-src')||'cloud';
  if(src!=='mac'){try{const r=await fetch(CLOUD+'?t='+Math.floor(Date.now()/60000),{signal:AbortSignal.timeout(15000),cache:'no-store'});if(r.ok){const x=await r.json();x._src='cloud';return x}}catch(e){}}
  const r=await fetch(U+'/perf',{signal:AbortSignal.timeout(15000)});const x=await r.json();x._src='mac';return x}
/* 💯 점수표: 연습 매매가 실제로 돈을 버는지 100점 만점으로. 목표 = 이 점수를 계속 올리기 */
const CL=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
function score(L){const n=L.reduce((s,r)=>s+r.n,0);if(!n)return null;const ev=L.reduce((s,r)=>s+r.ev*r.n,0)/n,wr=L.reduce((s,r)=>s+r.wr*r.n,0)/n,need=L.reduce((s,r)=>s+(r.need||50)*r.n,0)/n;
 const wins=L.filter(r=>r.n>=30&&r.lo>0),ver=wins.filter(r=>r.n>=100),lose=L.filter(r=>r.n>=30&&r.hi<0),loseOn=lose.filter(r=>r.st==='on');
 const now=Date.now(),day=L.reduce((s,r)=>s+(r.ser||[]).filter(x=>now-new Date(x[0]+':00:00+09:00')<864e5).reduce((a,x)=>a+x[1],0),0);
 const winOn=wins.filter(r=>r.st==='on'||r.st==='verified').length;
 const R4=v=>Math.round(v*1e4)/1e4;const P1=R4(35*CL(ev,-.3,.3)),P2=R4(Math.min(25,wins.length*8+ver.length*4)),P3=R4(20*CL(wr-need,-20,20)),P4=R4(10*(lose.length?1-loseOn.length/lose.length:1)+10*CL(day,-50000,50000));
 const tot=R4(P1+P2+P3+P4);const todo=[];
 if(ev<0)todo.push(`1번 거래 평균이 ${P(ev)} → 수수료를 못 넘는 짧은 규칙을 줄이고 오래 들고 가는 규칙(수학 통과)을 늘리기`);
 if(wins.length&&winOn<wins.length)todo.push(`확실히 이기는 규칙 ${wins.length}개 중 ${wins.length-winOn}개가 꺼져 있음 → 다시 켜서 거래 늘리기`);
 if(!wins.length)todo.push('확실히 이기는 규칙이 아직 0개 → 수학 계산 통과 규칙을 30번 이상 돌려 검증');
 if(loseOn.length)todo.push(`확실히 지는데 아직 켜진 규칙 ${loseOn.length}개 → 끄기`);
 if(day<0)todo.push(`최근 24시간 ${W(day)} → 손실 큰 시간대·종목 빼기`);
 return{tot,P1,P2,P3,P4,ev,wr,need,wins:wins.length,ver:ver.length,lose:lose.length,loseOn:loseOn.length,day,n,todo}}
function scoreHTML(L,SV){const c=score(L);if(!c)return'';let H=JSON.parse(localStorage.getItem('pf-score')||'[]');if(SV&&SV.hist&&SV.hist.length>=H.length&&F==='all')H=SV.hist.slice();const k=new Date().toISOString().slice(0,13);if(!H.length||H[H.length-1][0]!==k){H.push([k,c.tot]);while(H.length>500)H.shift();localStorage.setItem('pf-score',JSON.stringify(H))}else{H[H.length-1][1]=c.tot;localStorage.setItem('pf-score',JSON.stringify(H))}
 const prev=H.length>1?H[0][1]:null,d=prev==null?null:c.tot-prev,col=c.tot>=70?'#0a8f4e':c.tot>=40?'#1b64da':'#e5484d';
 const sp=H.length>1?(()=>{const w=160,h=36,v=H.map(x=>x[1]);return`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="${col}" stroke-width="2" points="${v.map((y,i)=>`${(i/(v.length-1)*w).toFixed(1)},${(h-y/100*h).toFixed(1)}`).join(' ')}"/></svg>`})():'';
 const bar=(t,v,m,why)=>`<div class="pfsb"><span>${t}</span><i><u style="width:${v/m*100}%"></u></i><b>${(+v).toFixed(4)}/${m}</b><small>${why}</small></div>`;
 return`<div class="pfscore"><div class="pfsl"><div class="pfsn" style="color:${col}">${c.tot.toFixed(4)}<small>/100점</small></div><div class="pfsd">${d==null?'오늘부터 기록 시작':`처음 기록보다 ${d>=0?'▲ +':'▼ '}${d.toFixed(4)}점`} · 최고 ${Math.max(...H.map(x=>x[1]),c.tot).toFixed(4)}점 · 10초마다 다시 계산</div>${sp}<p class="pfsg">🎯 Claude의 목표: 이 점수를 끝없이 올리기 (시뮬레이션 모드 실제 손익 기준 · ☁️ 서버에서 24시간 계속 계산)</p></div>
 <div class="pfsr">${bar('💰 1번 거래 평균 수익',c.P1,35,`${P(c.ev)} (수수료 뺀 뒤, −0.3%=0점 · 0%=17점 · +0.3%=35점)`)}${bar('🏆 확실히 이기는 규칙',c.P2,25,`${c.wins}개 (30번↑ & 95% 범위가 0 위) · 100번 검증 ${c.ver}개`)}${bar('🎯 승률 − 필요 승률',c.P3,20,`${c.wr.toFixed(1)}% − ${c.need.toFixed(1)}% (본전 넘으려면 필요한 승률)`)}${bar('🛡 손실 관리',c.P4,20,`지는 규칙 ${c.lose}개 중 켜진 것 ${c.loseOn}개 · 최근 24시간 ${W(c.day)}`)}
 ${c.todo.length?`<div class="pftodo"><b>점수 올리려고 다음에 할 일</b><ol>${c.todo.map(t=>`<li>${E(t)}</li>`).join('')}</ol></div>`:''}</div></div>`}
function draw(m){const x=D;if(!x){m.innerHTML='<div class="pf"><div class="srempty">맥북 프로그램에서 성과를 불러오는 중…</div></div>';return}
  if(!x.ok){m.innerHTML=`<div class="pf"><div class="srempty">${x.err?'오류: '+E(x.err):'맥북 프로그램과 연결되면 여기에 성과표가 떠요 (맥북 serve 새 버전 필요)'}</div></div>`;return}
  const all=x.rules||[],L=F==='all'?all:all.filter(r=>r.mk===F),fa=L.filter(r=>r.fast),sl=L.filter(r=>!r.fast),A=sum(L);
  const wins=L.filter(r=>r.n>=30&&r.lo>0),best=wins[0]||L.filter(r=>r.n>=10).sort((a,b)=>b.ev-a.ev)[0];
  const head=wins.length?`🏆 확실히 이기는 규칙 <b>${wins.length}개</b> — 1등 <b>${E((wins[0].name||'').replace(/^🧪\s*/,''))}</b>: ${N(wins[0].n)}번 거래, 1번당 <b class="up">${P(wins[0].ev)}</b> (95% 확률로 ${P(wins[0].lo)} 이상), 번 돈 <b class="up">${W(wins[0].pl)}</b>`
    :best?`아직 확실히 이기는 규칙은 없어요 — 지금 가장 나은 것: <b>${E((best.name||'').replace(/^🧪\s*/,''))}</b> 1번당 <b class="${best.ev>=0?'up':'dn'}">${P(best.ev)}</b> (${N(best.n)}번). 수학 계산이 계속 새 규칙을 찾아 넣어요.`:'거래가 쌓이는 중이에요';
  const fe=x.fees||{},fr=k=>fe[k]?(fe[k][0]+fe[k][1]).toFixed(2)+'%':'-';
  const run=(x.run||[]).filter(r=>F==='all'||r.mk===F);
  const mth=['coin','us','kr'].filter(k=>F==='all'||k===F).map(k=>{const q=(x.math||{})[k]||{},t=q.top,SG=q.sign||{};const w=(q.win||[])[0];
    return`<div class="pfm"><b>${MK[k]}</b> ${q.st==='run'?'계산 중…':q.t?`${TM(q.t)} 계산 · 1분봉 ${N(q.bars)}개 · 규칙 ${N(q.tested)}개 시험`:'아직 계산 전'}
     ${w?`<br>✅ 검증 통과 1등: ${E(SG[w.sig]||w.sig)} → +${w.tp}% 익절·−${w.sl}% 손절·${w.H}분 · 1번당 ${P(w.tr.ev,3)}, 확인 구간 ${w.te?P(w.te.ev,3):'-'} → <b>시뮬레이션 자동 실행 중</b>`:t?`<br>1등 후보: ${E(SG[t.sig]||t.sig)} ${t.H}분 · 1번당 ${P(t.tr.ev,3)} (아직 검증 못 넘음)`:''}
     ${(q.hz||[]).length?`<br><small>오래 들고 있을수록 수수료(${fr(k)}) 넘는 비율: ${(q.hz||[]).filter(h=>[1,5,30,60].includes(h.H)).map(h=>`${h.H}분 ${h.pfee.toFixed(0)}%`).join(' · ')}</small>`:''}</div>`}).join('');
  m.innerHTML=`<div class="pf">
  <div class="pfhd"><h2>🤖 자동 프로그램 · 시뮬레이션 점수표 <span class="t2pill">시뮬레이션(진짜 돈 아님)</span></h2><span class="pfseg">${[['all','전체'],['coin','🪙 코인'],['us','🇺🇸 미국'],['kr','🇰🇷 국내']].map(([k,n])=>`<button data-pf="${k}" class="${F===k?'on':''}">${n}</button>`).join('')}</span><small>${TM(x.now)} 기준 · ${x._src==='cloud'?'☁️ GitHub 서버에서 24시간 (맥 필요 없음) · 5분마다 새로':'💻 맥북에서'}</small></div>
  ${scoreHTML(L,x.score)}${massHTML()}
  <div class="pfhl">${head}</div>
  <div class="pfks">${card('전체',L,'all')}${card('⚡ 고빈도 (5분 안에 정리)',fa,'fast')}${card('🐢 일반 (10분~1시간 보유)',sl,'slow')}</div>
  <details class="pfhow" open><summary>어떻게 했나 (방법)</summary><ol>
   <li>시뮬레이션 모드(진짜 돈 아님)에서 규칙마다 100만 원씩 따로 돌려요. 🪙 코인은 업비트 원화 마켓 전 종목(틱 규칙은 전부, 1분봉 규칙은 거래대금 상위 30개)을 24시간, 🇺🇸 미국·🇰🇷 국내는 장이 열리면 알아서 시작해요. 코인은 진짜 주문이 코드에서 막혀 있어요.</li>
   <li><b>수익률은 전부 손익분기점 기준</b>이에요. 사고팔 때 수수료·세금(왕복 코인 ${fr('coin')}, 미국 ${fr('us')}, 국내 ${fr('kr')})을 다 빼고 남은 것만 수익으로 셌어요.</li>
   <li>규칙마다 1번당 평균 수익률과 <b>95% 범위</b>(이 정도 거래 수면 진짜 값이 95% 확률로 들어가는 범위)를 계산해요. 범위 전체가 0보다 위면 "확실히 이김", 전체가 아래면 "확실히 짐"이에요.</li>
   <li>30번 넘게 거래했는데 확실히 지는 규칙은 <b>자동으로 꺼요</b>. 100번 넘게 해서 확실히 이기면 "검증 통과"로 기록해요.</li>
   <li>📐 수학 계산이 🪙 코인은 10분마다, 주식은 장 중 30분마다 쌓인 1분봉으로 규칙 수천 개(신호 11개 × 보유 시간 8개 × 익절 7개 × 손절 6개)를 시험해요. 앞 70%로 고르고 뒤 30%로 다시 확인해서 둘 다 이기면 상위 3개를 시뮬레이션으로 자동 실행해요. 시뮬레이션에서 확실히 진 규칙은 다시 켜지지 않아요.</li></ol></details>
  <div class="pftw"><table class="pft"><thead><tr><th>#</th><th>상태</th><th>시장</th><th>규칙 (어떻게)</th><th>거래</th><th>승률</th><th>1번당 수익률<br><small>손익분기 기준</small></th><th>95% 범위</th><th>번 돈</th><th>평균 보유</th><th>흐름</th><th>판정</th></tr></thead>
   <tbody>${L.length?L.map(row).join(''):'<tr><td colspan="12" class="srempty">아직 끝난 거래가 없어요 — 몇 분 안에 쌓여요</td></tr>'}</tbody></table></div>
  <p class="pfnote">줄을 누르면 자세히 열려요. 위쪽일수록 "95% 범위 아래쪽"이 큰 = 더 확실히 이기는 규칙이에요. 사라는 추천 아님 — 시뮬레이션 결과예요.</p>
  <h3 class="pfh3">📐 수학으로 계속 찾는 중</h3>${mth}
  ${hyp(x)}
  <h3 class="pfh3">지금 돌고 있는 규칙 ${run.length}개</h3><div class="pfrun">${run.map(r=>`<span class="${r.st==='run'?'on':''}">${E(r.name)}${r.held?` · 들고 있음 ${r.held}`:''}${r.st==='wait'?' · 장 열리면 시작':''}</span>`).join('')}</div>
  ${x.pap?`<p class="pfnote">시뮬레이션 계좌 전체: ${N(x.pap.total)}원 (시작 ${N(x.pap.start)}원, ${W(x.pap.pl)})</p>`:''}</div>`;
  m.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{F=b.dataset.pf;localStorage.setItem('pf-mk',F);draw(m)});
  m.querySelectorAll('.pfr').forEach(t=>t.onclick=()=>{OPEN[t.dataset.rid]=!OPEN[t.dataset.rid];draw(m)})}
async function tick(m){if(!document.body.contains(m)||!m.querySelector('.pf')&&D){stop();return}try{D=await load()}catch(e){if(!D)D={ok:false}}draw(m)}
function stop(){if(tmr){clearInterval(tmr);tmr=null}}
function page(m){stop();draw(m);tick(m);tmr=setInterval(()=>{if(!document.body.contains(m)||!m.querySelector('.pf')){stop();return}tick(m)},10000)}
window.PF={page,stop};
})();
