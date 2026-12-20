/* 큰손 따라보기: 투자 대가·자산운용사·사모펀드가 무엇을 샀나 (미국 SEC 13F 공시) */
(function(){
const $=s=>document.querySelector(s),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const FX=()=>(window.GLD&&GLD.FX)||1350;
function won(usd){const w=usd*FX();if(w>=1e12)return (w/1e12).toFixed(w>=1e14?0:1).replace(/\.0$/,'')+'조 원';if(w>=1e8)return Math.round(w/1e8).toLocaleString()+'억 원';return Math.round(w/1e4).toLocaleString()+'만 원'}
function usd(v){return v>=1e9?'$'+(v/1e9).toFixed(1)+'B':'$'+Math.round(v/1e6)+'M'}
const pd=s=>{if(!s)return'';const[m,d,y]=s.split('-');return y+'년 '+(+m)+'월 '+(+d)+'일'};
const qn=s=>{if(!s)return'';const[m,,y]=s.split('-');return y+'년 '+Math.ceil(m/3)+'분기'};
const S={f:null,ty:'전체',stock:null};
function chTag(c){if(c==='S')return'<span class="whc dn">다 팖</span>';if(c==='N')return'<span class="whc new">새로 삼</span>';if(c==null)return'<span class="whc">-</span>';if(c===0||Math.abs(c)<0.5)return'<span class="whc same">그대로</span>';return c>0?`<span class="whc up">+${c>=1000?Math.round(c).toLocaleString():c}% 더 삼</span>`:`<span class="whc dn">${c}% 줄임</span>`}
function pcTag(p){return p==='Put'?'<span class="whpc put" title="값이 내리면 돈을 버는 옵션">하락에 건 옵션</span>':p==='Call'?'<span class="whpc call" title="값이 오르면 돈을 버는 옵션">상승에 건 옵션</span>':''}
const DS=cu=>(window.WHDESC||{})[String(cu).split('_')[0]]||'';
const ACT=(cu,nm)=>`<span class="whacts">${TK(cu)?`<span class="whbtn" data-wchart="${E(TK(cu))}" data-wnm="${E(nm)}">📈 차트</span>`:''}<span class="whbtn" data-wmap="${E(cu)}" data-wnm="${E(nm)}">🗺 지도</span><span class="whbtn" data-wnews="${E(cu)}">📰 뉴스</span></span>`;
const FACT=k=>`<span class="whacts"><span class="whbtn" data-wfmap="${k}">🗺 지도</span><span class="whbtn" data-wfnews="${k}">📰 뉴스</span></span>`;
const FEN={"bx": "Blackstone", "gs": "Goldman Sachs", "app": "Appaloosa", "ark": "ARK Invest", "bau": "Baupost", "blk": "BlackRock", "brk": "Berkshire Hathaway", "bwa": "Bridgewater", "cit": "Citadel", "duq": "Duquesne", "hml": "Himalaya Capital", "nps": "National Pension Service", "psq": "Pershing Square", "tci": "TCI Fund", "vgd": "Vanguard", "scion": "Scion Asset Management", "soros": "Soros Fund", "rentec": "Renaissance Technologies", "pabrai": "Pabrai Investment Funds", "tiger": "Tiger Global", "coatue": "Coatue Management", "loeb": "Third Point", "icahn": "Icahn Enterprises", "einhorn": "Greenlight Capital", "fundsmith": "Fundsmith", "lonepine": "Lone Pine Capital", "viking": "Viking Global", "akre": "Akre Capital", "gates": "Gates Foundation", "markel": "Markel", "oaktree": "Oaktree Capital", "elliott": "Elliott Management", "baillie": "Baillie Gifford", "norges": "Norges Bank Investment Management"};
const qName=nm=>String(nm).replace(/\(.*?\)/g,'').trim();
function fundsOf(cu){const r=[];for(const[k,f]of Object.entries(WHD.f)){f.h.forEach(h=>{if(h[2]===cu&&!h[3])r.push({k,f,h})});(f.s||[]).forEach(h=>{if(h[2]===cu&&!h[3])r.push({k,f,h:[h[0],h[1],h[2],'',0,0,'S']})})}return r.sort((a,b)=>b.h[4]-a.h[4])}
let INT=null,SON=null,TRK=null,RALL=0;
async function more(){try{const t=Math.floor(Date.now()/3e5);const[a,b]=await Promise.all([fetch('econ/news/whale-intel.json?t='+t).then(r=>r.ok?r.json():null).catch(()=>null),SON?SON:fetch('econ/news/whale-son.json?t='+t).then(r=>r.ok?r.json():null).catch(()=>null)]);INT=a;SON=b;TRK=await fetch('econ/news/whale-track.json?t='+t).then(r=>r.ok?r.json():null).catch(()=>null)}catch(e){}if(document.getElementById('wh'))draw()}
const TK=cu=>{const t=(window.WHTK||{})[String(cu).split('_')[0]];return t?t:''};
const TVS=t=>/:/.test(t)?t:t.replace(/\./,'.');
function tv(sym,h){return `<iframe class="whtv" style="height:${h||320}px" src="https://s.tradingview.com/widgetembed/?symbol=${encodeURIComponent(TVS(sym))}&interval=D&theme=light&style=1&locale=kr&withdateranges=1&hide_side_toolbar=1&allow_symbol_change=0" loading="lazy"></iframe>`}
function chart(sym,nm){const ov=document.createElement('div');ov.className='asmodal';ov.innerHTML=`<div class="asmbox" style="width:min(1180px,100%)"><div class="asmhd" style="display:flex;gap:10px;align-items:center;justify-content:space-between"><b>${E(nm)} <small>${E(sym)}</small></b><span><a href="https://www.tradingview.com/symbols/${encodeURIComponent(String(sym).replace(':','-'))}/" target="_blank" rel="noopener">TradingView ↗</a> <button class="asmx" aria-label="닫기">✕</button></span></div>${tv(sym,Math.round(innerHeight*0.72))}<p class="t2fine">차트: TradingView 공개 위젯(지연 시세일 수 있어요). 휠로 확대·끌어서 이동 · ESC·뒤로 가기로 닫기</p></div>`;
 document.body.appendChild(ov);const close=()=>{ov.remove();removeEventListener('keydown',k);removeEventListener('popstate',pp)};const k=e=>{if(e.key==='Escape')close()};const pp=()=>close();history.pushState({whc:1},'');addEventListener('keydown',k);addEventListener('popstate',pp);ov.onclick=e=>{if(e.target===ov||e.target.closest('.asmx')){if(history.state&&history.state.whc)history.back();else close()}}}
const AI={buy:['🟢','샀다'],sell:['🔴','팔았다'],mix:['🟡','사고팔기'],info:['⚪','소식']};
function intelRows(arr,n){return (arr||[]).slice(0,n).map(x=>{const a=AI[x.a]||AI.info;return `<a class="whin" href="${E(x.u)}" target="_blank" rel="noopener" title="${E(x.o||x.t)}"><span class="whia" title="${a[1]}">${a[0]}</span><span class="whit">${E(x.t)}</span><small>${E(String(x.d||'').slice(0,10))} · ${E(x.kind||'')} · ${E(x.src||'')}</small></a>`}).join('')||'<div class="t2empty">아직 모은 자료가 없어요. 매시간 다시 찾아요.</div>'}
const RORD=['sbg','brk','nps','psq','scion','duq','app','ark','soros','bwa','hml','tci','pabrai','icahn','oaktree','akre','fundsmith','gates','loeb','elliott','tiger','coatue','lonepine','viking','bau','markel','baillie','cit','rentec','bx','blk','vgd','gs'];
function moves(f){const nw=f.h.filter(h=>h[6]==='N').sort((a,b)=>b[4]-a[4]),add=f.h.filter(h=>typeof h[6]==='number'&&h[6]>=5).sort((a,b)=>b[4]-a[4]);
 const so=(f.s||[]).map(h=>[h[0],h[1],h[2],h[3],h[4],0,'S']),cut=f.h.filter(h=>typeof h[6]==='number'&&h[6]<=-5).sort((a,b)=>b[4]-a[4]);const bn=new Set(nw.map(h=>h[0])),sn=new Set(so.map(h=>h[0])),cc=n=>bn.has(n)&&sn.has(n);/* 같은 회사가 '새로 삼'+'다 팖' = 공시 코드만 바뀐 것 → 빼기 */return{buy:[...nw,...add].filter(h=>!cc(h[0])),sell:[...so,...cut].filter(h=>!cc(h[0]))}}
function chip(h,cls){const t=h[6]==='N'?'새로':h[6]==='S'?'다 팖':typeof h[6]==='number'?(h[6]>0?'+':'')+Math.round(h[6])+'%':'';const tk=TK(h[2]);return `<button class="whchip ${cls}" data-ws="${E(h[2])}" title="${E(h[1])} · 누르면 종목 화면">${E(String(h[0]).split('(')[0])}<em>${t}</em>${tk?`<i class="whct2" data-wchart="${E(tk)}" data-wnm="${E(h[0])}" title="차트 크게">📈</i>`:''}</button>`}
function radar(){const F=WHD.f;const ks=[...RORD.filter(k=>F[k]),...Object.keys(F).filter(k=>!RORD.includes(k))];const show=RALL?ks:ks.slice(0,12);
 const pe=(F.brk||Object.values(F)[0]).pe;
 return `<section class="whrad"><div class="whrh"><div><b>📡 투자 고수 레이더</b><small>유명 투자자들이 요즘 어디에 투자하나 · 공시 기준 ${E(qn(pe))} 말(${E(pd(pe))}) · 온라인 자료 ${INT?E(INT.at)+' 갱신(매시간)':'불러오는 중'}</small></div><span class="whlg">🟢 산 것 · 🔴 판 것 · 📈 차트 · 🎯 적중률(초록 60%+ · 파랑 50%+ · 주황 40%+ · 빨강 40% 아래) · 줄 누르면 펼침</span></div>
  ${hitRank()}<div class="whrt">${show.map(k=>{const f=F[k],m=moves(f),it=INT&&INT.f&&INT.f[k]||[],last=it[0],a=last?AI[last.a]||AI.info:null,old=f.pe!==pe;
   return `<div class="whrr${S.open===k?' on':''}" data-wr="${k}"><button class="whrn" data-wr="${k}"><b><span class="whtg">${S.open===k?'▾':'▸'}</span>${E(k==='nps'?'국민연금':f.who)}</b>${hitBadge(k)}<small>${E(k==='nps'?'대한민국 연기금':f.ko)}${old?` · <i class="whold">${E(qn(f.pe))} 자료</i>`:''}</small></button>
    <div class="whrc"><span class="whrl rb">산 것</span>${m.buy.slice(0,3).map(h=>chip(h,'b')).join('')||'<span class="whnone">없음</span>'}${k==='sbg'&&SON?`<button class="whchip son" data-wr="sbg">➕ 미국 공시에 안 나오는 투자 ${SON.hold.length}곳 보기 (오픈AI·Arm 등)</button>`:''}</div>
    <div class="whrc"><span class="whrl rs">판 것</span>${m.sell.slice(0,3).map(h=>chip(h,'s')).join('')||'<span class="whnone">없음</span>'}</div>
    ${last?`<a class="whrw" href="${E(last.u)}" target="_blank" rel="noopener" title="${E(last.o||last.t)}">${a[0]} <b>${E(String(last.d).slice(5,10).replace('-','/'))}</b> ${E(last.t)}</a>`:'<span class="whrw whnone">온라인 자료 모으는 중</span>'}</div>${S.open===k?`<div class="whrx" id="whrx">${fundP(k)}</div>`:''}`}).join('')}</div>
  ${ks.length>12?`<button class="whrmore" data-wall="1">${RALL?'접기':'투자자 '+ks.length+'명 모두 보기'}</button>`:''}
  <p class="whrf">13F = 미국 증권거래위원회(SEC, Securities and Exchange Commission)에 석 달마다 내는 "보유 주식 목록" 공시예요. 분기 끝나고 45일 안에 나와서 늦은 자료예요. 그래서 기사·대량 보유 공시(13D/13G)·임원 거래 신고(Form 4)까지 매시간 모아 맨 오른쪽 칸에 붙였어요. 사라는 추천이 아니에요.</p></section>`}

const HZN={m3:'3개월',m6:'6개월',m12:'1년',now:'오늘까지'};
function best(t){if(!t||!t.sm)return null;for(const h of ['m6','m3','m12','now']){const x=t.sm[h];if(x&&x.n>=8)return[h,x]}const h=Object.keys(t.sm)[0];return h?[h,t.sm[h]]:null}
const pcol=p=>p>=60?'#03b26c':p>=50?'#3182f6':p>=40?'#ff9f0a':'#f04452';
function hitBadge(k){const t=TRK&&TRK.f&&TRK.f[k];if(!t)return TRK?'':'';if(t.skip)return`<span class="whhit gray" title="${E(t.skip)}">🎯 채점 제외</span>`;const b=best(t);if(!b)return'<span class="whhit gray">🎯 자료 부족</span>';const[h,x]=b;return`<span class="whhit" style="background:${pcol(x.pct)}" title="${HZN[h]} 뒤 S&P 500보다 나았던 비율 · ${x.n}건 중 ${x.hit}건 맞음">🎯 ${x.pct}% <i>${HZN[h]} · ${x.n}건</i></span>`}
const fp=v=>(v>0?'+':'')+v+'%';
function evRow(e,h){const x=e[h]||e.now;if(!x)return e.d?`<div class="whev"><span class="whok">⏳</span><span class="whevn"><b class="${e.s==='b'?'rb':'rs'}">${e.s==='b'?'산다':'판다'}</b> ${E(e.n||e.t)} <small>${E(e.w||'')}</small></span><span class="whevr"><small>장 열리면 채점</small></span></div>`:'';const ok=x[2];return`<div class="whev"><span class="whok">${e.pend?'⏳':ok?'✅':'❌'}</span><span class="whevn"><b class="${e.s==='b'?'rb':'rs'}">${e.s==='b'?'산 것':'판 것'}</b> ${E(e.n||e.t)} <small>${E(e.w||'')}${e.tk?` · <a href="#" data-wchart="${E(String(e.tk).replace('-','.'))}" data-wnm="${E(e.n||e.tk)}">📈 ${E(e.tk)}</a>`:''}</small></span><span class="whevr"><b class="${x[0]>=0?'up':'dn'}">${fp(x[0])}</b><small>시장 ${fp(x[1])}</small></span></div>`}
function trackSec(k){const t=TRK&&TRK.f&&TRK.f[k];const says=(TRK&&TRK.says||[]).filter(x=>x.k===k);
 if(!TRK)return'';if(t&&t.skip)return`<section class="t2card"><h3>🎯 맞았나 틀렸나</h3><p class="t2fine">${E(t.skip)}이라 채점하지 않아요.</p></section>`;
 let h='';if(t&&t.sm){const H=['m3','m6','m12','now'].filter(z=>t.sm[z]);
  h=`<div class="whhz">${H.map(z=>{const x=t.sm[z];return`<div><span>${HZN[z]} 뒤</span><b style="color:${pcol(x.pct)}">${x.pct}%</b><em>✅${x.hit} ❌${x.n-x.hit}</em><small>산 것 ${x.bn?Math.round(x.bh/x.bn*100)+'%':'-'} · 판 것 ${x.sn?Math.round(x.sh/x.sn*100)+'%':'-'}</small><small>시장보다 평균 <b class="${x.ex>=0?'up':'dn'}">${fp(x.ex)}p</b></small></div>`}).join('')}</div>
  <p class="t2fine">${E(qn(md2(t.q0)))}~${E(qn(md2(t.q1)))} 분기 공시(${t.nq}번)에서 금액 큰 산 것·판 것 각 12개씩을 그 분기 마지막 날부터 S&P 500(미국 대표 500개 기업 지수)과 비교했어요. 산 것은 시장보다 더 오르면 ✅, 판 것은 시장보다 덜 오르면 ✅. 50%면 동전 던지기와 같아요.</p>
  <details class="whevd"><summary>하나씩 보기 (${t.ev.length}건, 최근 분기부터)</summary>${t.ev.slice(0,80).map(e=>evRow(e,e.m6?'m6':e.m3?'m3':'now')).join('')}</details>`}
 const sy=says.length?`<h3 style="margin-top:12px">🗣 한 말 채점</h3>${says.map(e=>evRow(Object.assign({n:e.t,w:e.d+' · '+(e.src||'')},e),'now')+`<a class="whsrc" href="${E(e.u)}" target="_blank" rel="noopener">출처 ↗</a>`).join('')}`:'';
 return `<section class="t2card"><h3>🎯 맞았나 틀렸나 <small>${E(TRK.at)} 계산 · 매일</small></h3>${h||'<p class="t2fine">공시가 2번 넘게 쌓여야 채점할 수 있어요.</p>'}${sy}</section>`}
const md2=s=>{if(!s)return'';const[y,m,d]=s.split('-');return m+'-'+d+'-'+y};
function hitRank(){if(!TRK||!TRK.f)return'';const L=Object.entries(TRK.f).filter(([k,t])=>WHD.f[k]&&t.sm).map(([k,t])=>[k,best(t)]).filter(x=>x[1]&&x[1][1].n>=10).sort((a,b)=>b[1][1].pct-a[1][1].pct);
 const sy=(TRK.says||[]);return `<div class="whrank"><b>🎯 적중률 순위</b>${L.map(([k,[h,x]],i)=>`<button class="whrk" data-wr="${k}" style="border-color:${pcol(x.pct)}"><i>${i+1}</i>${E(k==='nps'?'국민연금':WHD.f[k].who)} <b style="color:${pcol(x.pct)}">${x.pct}%</b></button>`).join('')}${sy.length?`<span class="whrks">🗣 한 말 ${sy.length}개 채점: ✅${sy.filter(e=>!e.pend&&e.now&&e.now[2]).length} ❌${sy.filter(e=>!e.pend&&e.now&&!e.now[2]).length} ⏳${sy.filter(e=>e.pend).length}</span>`:''}</div>`}
function sonSec(){if(!SON)return'';return `<section class="t2card"><h3>➕ 손정의의 미국 공시 밖 투자처 <small>${E(SON.at)} 기준 · 실적 발표·기사</small></h3><p class="t2fine" style="margin:0 0 8px">${E(SON.note)}</p>
 ${SON.hold.map(o=>`<div class="whson"><div><b>${E(o.n)}</b> <span class="whst2">${E(o.st)}</span> <em>${E(o.w)}</em>${o.tk?` <button class="whbtn" data-wchart="${E(o.tk)}" data-wnm="${E(o.n)}">📈 차트</button>`:''}</div><p>${E(o.v)}</p><a href="${E(o.u)}" target="_blank" rel="noopener">출처: ${E(o.s)} ↗</a></div>`).join('')}
 <h3 style="margin-top:14px">최근 움직임</h3>${SON.moves.map(x=>{const a=AI[x.a]||AI.info;return `<a class="whin" href="${E(x.u)}" target="_blank" rel="noopener"><span class="whia">${a[0]}</span><span class="whit">${E(x.t)}</span><small>${E(x.d)}</small></a>`}).join('')}</section>`}
function boot(){const m=$('#m');if(!INT)more();if(!window.WHD){m.innerHTML='<div class="t2empty">자료를 불러오지 못했어요.</div>';return}
  {const q=sessionStorage.getItem('wh-stock');if(q){sessionStorage.removeItem('wh-stock');S.stock=q;S.f=null}const fq=sessionStorage.getItem('wh-fund');if(fq){sessionStorage.removeItem('wh-fund');S.f=fq;S.stock=null}}m.innerHTML='<div class="wh" id="wh"></div>';draw();
  m.onclick=e=>{{const c=e.target.closest('[data-wchart]');if(c){e.stopPropagation();e.preventDefault();chart(c.dataset.wchart,c.dataset.wnm||c.dataset.wchart);return}if(e.target.closest('[data-wall]')){RALL=!RALL;draw();return}}const a=e.target.closest('[data-wmap],[data-wnews],[data-wfmap],[data-wfnews]');if(a){e.stopPropagation();
      if(a.dataset.wmap){const cu=a.dataset.wmap;if(!(window.CB&&CB.go({cu,name:a.dataset.wnm,d:DS(cu),q:qName(a.dataset.wnm)})))alert('위치 정보가 아직 없어요.');return}
      if(a.dataset.wfmap){const f=WHD.f[a.dataset.wfmap];window.CB&&CB.go({fk:a.dataset.wfmap,name:f.ko,d:f.d,q:f.ko,en:FEN[a.dataset.wfmap]||''});return}
      if(a.dataset.wnews){S.stock=a.dataset.wnews;S.f=null;S.nw=1}else{S.f=a.dataset.wfnews;S.stock=null;S.nw=1}draw();setTimeout(()=>{const n=$('#whnw');n&&n.scrollIntoView({behavior:'smooth',block:'center'})},60);return}
    const t=e.target.closest('[data-wf],[data-ws],[data-wt],[data-wx],[data-wr],a[href]');if(!t||t.matches('a[href]'))return;
    if(t.dataset.wr){S.open=S.open===t.dataset.wr?null:t.dataset.wr;S.f=null;S.stock=null;draw();if(S.open){const r=document.querySelector('.whrr.on');r&&scrollTo({top:r.getBoundingClientRect().top+scrollY-170,behavior:'smooth'})}return}
    if(t.dataset.wt){S.ty=t.dataset.wt;draw();return}
    if(t.dataset.wx){S.f=null;S.stock=null;S.open=null;draw();return}
    if(t.dataset.wf){S.f=t.dataset.wf;S.stock=null;S.open=null}else{S.stock=t.dataset.ws;S.f=null}
    draw();const p=$('#whp');if(p&&innerWidth<900)p.scrollIntoView({behavior:'smooth'})}}
function draw(){const b=$('#wh');if(!b)return;const F=WHD.f;
  const types=['전체',...[...new Set(Object.values(F).map(f=>f.ty))]];
  const list=Object.entries(F).filter(([,f])=>S.ty==='전체'||f.ty===S.ty).sort((a,b)=>b[1].tot-a[1].tot);
  const cons=(arr,lab,cls)=>arr.slice(0,8).map((c,i)=>`<button class="t2row${S.stock===c[2]?' on':''}" data-ws="${c[2]}"><span class="t2rk">${i+1}</span><span class="t2nm">${E(c[0])}${ACT(c[2],c[0])}<small>${E(DS(c[2])||'')}</small><small>${c[3].map(k=>E(F[k].ko)).join(' · ')}</small></span><span class="t2pr"><b class="${cls}">${c[3].length}곳</b><em>${lab}</em></span></button>`).join('');
  const L=`<section class="t2card whhero"><div class="t2lab">큰손 따라보기 <span class="t2pill">${E(qn('09-30-2026'))} 기준</span></div>
     <div class="t2h2">투자 대가·운용사 ${Object.keys(F).length}곳이<br>어디에 돈을 넣었나</div>
     <p class="t2fine" style="margin-top:6px">미국 주식을 많이 가진 기관은 석 달마다 "무엇을 몇 주 들고 있나"를 공개해야 해요(13F 공시). 그걸 모아 쉽게 보여 드려요. 분기가 끝나고 최대 45일 늦게 나오는 자료예요.</p></section>
   <section class="t2card"><h3>여러 큰손이 같이 더 산 종목 <small>지난 분기보다 늘린 곳 수</small></h3>${cons(WHD.cons.buy,'더 삼','up')}</section>
   <section class="t2card"><h3>여러 큰손이 같이 줄인 종목</h3>${cons(WHD.cons.sell,'줄임','dn')}</section>
   <section class="t2card"><h3>큰손 ${list.length}곳 <small>굴리는 미국 주식 크기 순</small></h3>
     <div class="whty">${types.map(t=>`<button data-wt="${E(t)}" class="${S.ty===t?'on':''}">${E(t)}</button>`).join('')}</div>
     ${list.map(([k,f])=>{const r=f.ptot?(f.tot/f.ptot-1)*100:null;return `<button class="t2row${S.f===k?' on':''}" data-wf="${k}"><span class="av whav">${E(f.ko[0])}</span><span class="t2nm">${E(f.ko)}${FACT(k)}<small>${E(f.who)} · ${E(f.ty)}</small></span><span class="t2pr"><b>${won(f.tot)}</b><em class="${r>0?'up':r<0?'dn':''}">${r==null?'':(r>0?'+':'')+r.toFixed(1)+'%'}</em></span></button>`}).join('')}
   </section>`;
  const COL=['#3182f6','#f04452','#03b26c','#ff9f0a','#8b5cf6','#06b6d4','#ec4899','#14b8a6','#64748b','#f59e0b'],ini=s=>String(s).replace(/ 세움|이 세움|가 세움/g,'').replace(/[^가-힣A-Za-z ]/g,'').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('');
  const gal=`<section class="whgal"><div class="whgh"><b>👑 유명 투자자 ${Object.keys(F).length}명</b><small>누르면 오른쪽에 무엇을 샀는지 · 판 것 · 새로 산 것</small></div><div class="whty">${types.map(t=>`<button data-wt="${E(t)}" class="${S.ty===t?'on':''}">${E(t)}</button>`).join('')}</div>
    <div class="whgg">${list.map(([k,f],i)=>{const r=f.ptot?(f.tot/f.ptot-1)*100:null,nw=f.h.filter(h=>h[6]==='N').length;return `<button class="whcard${S.f===k?' on':''}" data-wf="${k}"><span class="whava" style="background:${COL[i%COL.length]}">${E(ini(f.who)||f.ko[0])}</span><span class="whcn"><b>${E(f.who)}</b><small>${E(f.ko)} · ${E(f.ty)}</small></span><span class="whct"><b>${won(f.tot)}</b><em class="${r>0?'up':r<0?'dn':''}">${r==null?'':(r>0?'▲ +':'▼ ')+r.toFixed(1)+'%'}</em></span><span class="whch">${f.h.slice(0,3).map(h=>`<i>${E(String(h[0]).split('(')[0])}</i>`).join('')}${nw?`<i class="nw">새로 ${nw}개</i>`:''}</span></button>`}).join('')}</div></section>`;
  b.innerHTML=radar()+gal+`<div class="whl">${L}</div><div class="whr" id="whp">${S.f?fundP(S.f):S.stock?stockP(S.stock):intro()}</div>`}
function intro(){const F=WHD.f,b=F.brk,top=b.h.slice(0,5);
  return `<section class="t2card"><h3>버핏은 지금</h3><p class="t2fine" style="margin:0 0 8px">왼쪽에서 큰손이나 종목을 누르면 여기에 자세히 나와요.</p>${top.map(h=>row(h,b.tot)).join('')}<button class="t2all" data-wf="brk">버크셔 해서웨이 전체 보기</button></section>`}
function row(h,tot){const w=h[4]/tot*100;return `<button class="t2row whrow" data-ws="${h[2]}"><span class="t2nm">${E(h[0])} ${pcTag(h[3])}${ACT(h[2],h[0])}<small>${E(DS(h[2])||h[1])}</small><i class="whbar"><i style="width:${Math.min(100,w*2.5).toFixed(1)}%"></i></i></span><span class="t2pr"><b>${won(h[4])}</b><em>${w.toFixed(1)}% · ${chTag(h[6])}</em></span></button>`}
function fundP(k){const f=WHD.f[k],r=f.ptot?(f.tot/f.ptot-1)*100:0;
  const nw=f.h.filter(h=>h[6]==='N'),add=f.h.filter(h=>typeof h[6]==='number'&&h[6]>=5),cut=f.h.filter(h=>typeof h[6]==='number'&&h[6]<=-5);
  const top10=f.h.slice(0,10).reduce((a,h)=>a+h[4],0)/f.tot*100;
  const old=f.pe.slice(-4)<'2026'||f.pe.startsWith('03')&&f.pe.endsWith('2026');
  return `<section class="t2card whd"><button class="whx" data-wx="1">✕</button><div class="t2lab">${E(f.ty)} · ${E(f.who)}</div><div class="t2h2">${E(f.ko)}</div><p class="t2fine" style="margin:4px 0 8px">${E(f.d)}</p><div class="whbig">${FACT(k)}${(window.WHFLOC||{})[k]?`<span class="whloc">📍 ${E(WHFLOC[k][2])}</span>`:''}</div>
   <div class="whst"><div><span>굴리는 미국 주식</span><b>${won(f.tot)}</b><em>${usd(f.tot)}</em></div><div><span>지난 분기보다</span><b class="${r>0?'up':'dn'}">${r>0?'+':''}${r.toFixed(1)}%</b><em>값 변화+사고판 것</em></div><div><span>종목 수</span><b>${f.cnt.toLocaleString()}개</b><em>상위 10개가 ${top10.toFixed(0)}%</em></div></div>
   ${old?`<p class="whwarn">이 곳은 가장 최근 공시가 ${qn(f.pe)} 자료예요.</p>`:''}
   <div class="whsum">${nw.length?`<div><b>새로 산 것</b> ${nw.slice(0,5).map(h=>E(h[0])).join(', ')}</div>`:''}${add.length?`<div><b class="up">더 산 것</b> ${add.slice(0,5).map(h=>E(h[0])).join(', ')}</div>`:''}${cut.length?`<div><b class="dn">줄인 것</b> ${cut.slice(0,5).map(h=>E(h[0])).join(', ')}</div>`:''}${f.s.length?`<div><b class="dn">다 판 것</b> ${f.s.slice(0,6).map(h=>E(h[0])).join(', ')}</div>`:''}</div></section>
  ${trackSec(k)}
  <section class="t2card"><h3>📡 ${E(f.who)} 온라인 자료 <small>기사·SEC 공시 · ${INT?E(INT.at)+' 갱신':'불러오는 중'} · 매시간</small></h3>${intelRows(INT&&INT.f&&INT.f[k],18)}</section>
  ${k==='sbg'?sonSec():''}
  ${nwSec(f.ko,'whnw',null,FEN[k]||'')}
  <section class="t2card"><h3>많이 가진 종목 ${f.h.length}개 <small>${qn(f.pe)} 말 · ${pd(f.fd)} 공시</small></h3>${f.h.map(h=>row(h,f.tot)).join('')}
   <p class="t2fine">출처: <a href="https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${f.cik}&type=13F-HR" target="_blank" rel="noopener">SEC EDGAR 13F 공시 원문</a>. 원화는 1달러=${FX().toLocaleString()}원으로 바꿨어요. 퍼센트는 이 큰손 전체 돈 중 비중이에요.</p></section>`}
function stockP(cu){const fs=fundsOf(cu);let nm=(fs[0]&&fs[0].h[0])||'';if(!nm){const c=[...WHD.cons.buy,...WHD.cons.sell].find(c=>c[2]===cu);nm=c?c[0]:cu}
  const b=WHD.cons.buy.find(c=>c[2]===cu),s=WHD.cons.sell.find(c=>c[2]===cu);
  return `<section class="t2card whd"><button class="whx" data-wx="1">✕</button><div class="t2lab">종목</div><div class="t2h2">${E(nm)}</div>${DS(cu)?`<p class="whdesc">${E(DS(cu))}</p>`:''}<div class="whbig">${ACT(cu,nm)}${(window.WHLOC||{})[cu.split('_')[0]]?`<span class="whloc">📍 본사 ${E(WHLOC[cu.split('_')[0]][2])}</span>`:''}</div>${TK(cu)?tv(TK(cu),300):`<p class="t2fine"><a href="https://www.tradingview.com/search/?query=${encodeURIComponent(qName(nm))}" target="_blank" rel="noopener">📈 ${E(qName(nm))} 차트 찾기 ↗</a></p>`}
   <div class="whsum">${b?`<div><b class="up">더 산 곳 ${b[3].length}</b> ${b[3].map(k=>`<a data-wf="${k}">${E(WHD.f[k].ko)}</a>`).join(', ')}</div>`:''}${s?`<div><b class="dn">줄인 곳 ${s[3].length}</b> ${s[3].map(k=>`<a data-wf="${k}">${E(WHD.f[k].ko)}</a>`).join(', ')}</div>`:''}</div></section>
   <section class="t2card"><h3>이 종목을 많이 가진 큰손 <small>각 큰손의 상위 25개 안에 든 경우</small></h3>${fs.length?fs.map(o=>`<button class="t2row" data-wf="${o.k}"><span class="av whav">${E(o.f.ko[0])}</span><span class="t2nm">${E(o.f.ko)}<small>${E(o.f.who)}</small></span><span class="t2pr"><b>${won(o.h[4])}</b><em>${(o.h[4]/o.f.tot*100).toFixed(1)}% · ${chTag(o.h[6])}</em></span></button>`).join(''):'<div class="t2empty">상위 25개 안에 넣은 큰손은 없어요. 작게 가진 곳은 위 목록에만 나와요.</div>'}</section>
   ${stockMore(cu,nm)}`}
function stockMore(cu,nm){let i=window.CB?CB.coIdx(cu):-1;const en=(window.CB&&CB.ENC)?(((window.WHD&&Object.values(WHD.f).flatMap(f=>f.h).find(h=>h[2]===cu))||[])[1]||''):'';const o={name:nm,cu,q:qName(nm),en};if(i>=0)o.rank=i;
  return `<section class="t2card"><h3>투자 점검표 <small>성장·이익·값·큰손·뉴스</small></h3>${window.FN&&FN.has(o)?`<div class="fninl">${FN.card(o)}</div>`:''}<div id="whsc">${window.CB?CB.scoreHtml(o,null):''}</div></section>${nwSec(qName(nm),'whnw',o,en)}`}
function nwSec(q,id,o,en){setTimeout(async()=>{const el=document.getElementById(id);if(!el||!window.CB)return;let v=[];try{v=await CB.news(q,en)}catch(e){}const e2=document.getElementById(id);if(!e2)return;e2.innerHTML=NW.listHtml(v);if(o){const s=document.getElementById('whsc');s&&(s.innerHTML=CB.scoreHtml(o,CB.senti(v)))}},30);
  return `<section class="t2card"><h3>📰 ${E(q)} 최근 뉴스 <small>구글 뉴스 · 최근 3일</small></h3><div id="${id}"><div class="t2empty">불러오는 중… (해외 뉴스는 10~20초 걸려요)</div></div></section>`}
window.WH={boot,chart};
})();
