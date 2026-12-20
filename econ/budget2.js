/* 경제 프로그램 — 🏛 나라 살림 새 화면 (12/20 대표: "디자인 별로, 제대로 다시 만들어")
   맨 위 = 한 줄 카피 · 들어올 돈/쓸 돈 큰 숫자 · 분야별 막대(누르면 자세히) · 국민 1명당. 아래 = 기존 해마다 흐름 화면(그대로).
   자료: econ/budget.js 의 BUD(공식 발표·보도, 출처 링크 포함) + IMF 인구(econ/data.js). 합계가 안 맞는 곳은 숨기지 않고 차이를 적음. */
window.BUD2=(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f1=v=>(+v).toLocaleString('ko-KR',{maximumFractionDigits:1});
let OPEN=null;
function pop(){const s=window.ED&&ED.imf&&ED.imf.LP&&ED.imf.LP.d.KOR;if(!s)return 51.7;for(const y of[2027,2026,2025])if(s[y])return s[y];return 51.7}
const HUE=['#1b64da','#3182f6','#4c8df6','#00a6a6','#12b886','#f59f00','#f76707','#e64980','#7048e8','#868e96','#5c7cfa','#20c997'];
function html(){if(typeof BUD==='undefined')return'';const T=BUD.tot,R=BUD.rev,F=BUD.F.slice().sort((a,b)=>b[1]-a[1]);const fs=F.reduce((s,x)=>s+x[1],0),mx=F[0][1],P=pop();
 const spend=T.final||T.gov,other=R.tot-R.tax,pp=v=>Math.round(v*1e12/(P*1e6)/1e4).toLocaleString();
 const big=F[0];
 return`<section class="nq">
 <div class="nqhero"><small>2027년 나라 살림 (국회 확정)</small><b>나라가 <em>${f1(spend)}조 원</em>을 쓰고,<br>세금으로 <em class="g">${f1(R.tax)}조 원</em>을 걷어요</b>
 <p>가장 많이 쓰는 곳은 <b>${E(big[0])}</b> ${f1(big[1])}조 원 (${(big[1]/fs*100).toFixed(1)}%) · 국민 1명당 쓰는 돈 약 <b>${pp(spend)}만 원</b> (인구 ${P.toFixed(1)}백만 명, IMF)</p></div>
 <div class="nqflow">
  <div class="nqk in"><small>들어올 돈 (총수입)</small><b>${f1(R.tot)}조</b><div class="nqst"><i style="width:${R.tax/R.tot*100}%" class="t"></i><i style="width:${other/R.tot*100}%" class="o"></i></div><span><i class="t"></i>세금 ${f1(R.tax)}조 (${(R.tax/R.tot*100).toFixed(0)}%) · <i class="o"></i>그 밖(기금·세외 수입 등) ${f1(other)}조</span></div>
  <div class="nqar">→</div>
  <div class="nqk out"><small>쓸 돈 (총지출)</small><b>${f1(spend)}조</b><div class="nqst"><i style="width:100%" class="s"></i></div><span>정부안 ${f1(T.gov)}조 → 국회에서 ${T.final>T.gov?'+':''}${f1(T.final-T.gov)}조 조정 · 작년(${f1(T.prev)}조)보다 +${((spend/T.prev-1)*100).toFixed(1)}%</span></div>
  <div class="nqar">=</div>
  <div class="nqk ${R.tot>=spend?'pl':'mi'}"><small>들어올 돈 − 쓸 돈</small><b>${R.tot>=spend?'+':''}${f1(R.tot-spend)}조</b><span>${R.tot>=spend?'숫자로는 남지만, 연금 같은 기금 남는 돈을 빼면 보통 모자라요(관리재정수지). 모자란 만큼 나라 빚(국채)으로 채워요.':'모자란 만큼 나라 빚(국채)으로 채워요.'}</span></div>
 </div>
 <h3 class="nqh">💸 어디에 쓰나 <small>분야 ${F.length}개 · 막대 길이 = 금액 · 누르면 자세히</small></h3>
 <div class="nqst big">${F.map((x,i)=>`<i style="width:${x[1]/fs*100}%;background:${HUE[i%HUE.length]}" title="${E(x[0])} ${f1(x[1])}조"></i>`).join('')}</div>
 <div class="nql">${F.map((x,i)=>`<button class="nqr${OPEN===x[0]?' on':''}" data-nb="${E(x[0])}"><span class="nqn"><i style="background:${HUE[i%HUE.length]}"></i>${E(x[0])}</span><span class="nqb"><u style="width:${x[1]/mx*100}%;background:${HUE[i%HUE.length]}"></u></span><b>${f1(x[1])}조</b><em>${(x[1]/fs*100).toFixed(1)}%</em><small class="${x[2]>=0?'up':'dn'}">${x[2]>=0?'▲':'▼'}${Math.abs(x[2]).toFixed(1)}%</small></button>
  ${OPEN===x[0]?`<div class="nqd"><span>국민 1명당 <b>${pp(x[1])}만 원</b></span><span>1년 전보다 <b class="${x[2]>=0?'up':'dn'}">${x[2]>=0?'+':''}${x[2]}%</b></span><span>전체의 <b>${(x[1]/fs*100).toFixed(1)}%</b></span>${x[3]!=null?`<span>국회 확정 <b>${f1(x[3])}조</b> (정부안보다 ${x[3]-x[1]>=0?'+':''}${f1(x[3]-x[1])}조)</span>`:'<span>국회 확정 분야별 금액은 아직 공개 전</span>'}</div>`:''}`).join('')}</div>
 <p class="nqfine">분야별 금액은 정부안(2026.9.3 국회 제출) 기준이에요. 12개 분야를 더하면 ${f1(fs)}조 원으로, 정부안 총지출 ${f1(T.gov)}조 원과 ${f1(fs-T.gov)}조 원 차이가 나요(공식 분야별 표는 총지출과 집계 기준이 달라요). 출처: ${BUD.S.map(s=>`<a href="${E(s[1])}" target="_blank" rel="noopener">${E(s[0].split(' — ')[0])}</a>`).join(' · ')} · ${E(BUD.at)} 확인.</p>
 <h3 class="nqh">📈 해마다 흐름 <small>번 돈(GDP, Gross Domestic Product · 국내총생산) · 세금 · 쓴 돈, 해를 바꿔 보기</small></h3>
 </section>`}
function mount(){const m=document.getElementById('m');if(!m||typeof BUD==='undefined')return;let d=m.querySelector('#nbx');if(!d){d=document.createElement('div');d.id='nbx';const b=m.querySelector('#bd-b');b?b.before(d):m.prepend(d)}d.innerHTML=html();
 d.onclick=e=>{const r=e.target.closest('[data-nb]');if(!r)return;OPEN=OPEN===r.dataset.nb?null:r.dataset.nb;d.innerHTML=html()}}
return{mount}})();
