/* 경제 프로그램 — 부동산 · 채권 · 현물 탭 (12/19)
   시세: GitHub 서버가 5분마다 야후 공개 시세를 trader-data/mkt.json에 씀 → 여기서 1분마다 읽음.
   금 실시간: 바이낸스 PAXG(금 1온스와 1:1로 묶인 토큰) 10초마다.
   지도: 네이버 지도(키 ID 넣으면) / 없으면 MapLibre + OpenFreeMap(무료). */
(function(){
const $=s=>document.querySelector(s),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const RAW='https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/trader-data/mkt.json';
let MK=null,MKt=0,TM=[],CUR='',GOLD=null,MAP=null,SEL=null;
const D=()=>window.ASD||{dev:[],sites:[],risks:[]};
function stop(){TM.forEach(clearInterval);TM=[];if(MAP&&MAP.remove)try{MAP.remove()}catch(e){}MAP=null}
async function loadMK(force){if(!force&&MK&&Date.now()-MKt<55000)return MK;try{const j=await fetch(RAW+'?t='+Math.floor(Date.now()/60000)).then(r=>r.json());if(j&&j.q){MK=j;MKt=Date.now()}}catch(e){}return MK}
/* 시세 하나: 5분 시세 → 없으면 매일 받는 파일(ED.yh) */
function q(sym){const a=MK&&MK.q&&MK.q[sym];if(a&&a.p!=null)return{p:a.p,pc:a.pc,s:a.s||[],n:a.n,live:1};const y=window.ED&&ED.yh&&ED.yh[sym];if(y&&y.m){const dd=y.d||[];return{p:y.m.p,pc:dd.length>1?dd[dd.length-2][1]:null,s:(dd.length?dd:(y.mo||[])).slice(-60).map(x=>x[1]),n:y.m.n,live:0}};return null}
const chg=o=>o&&o.pc?(o.p/o.pc-1)*100:null;
const f=(v,d)=>v==null||isNaN(v)?'–':Number(v).toLocaleString('ko-KR',{maximumFractionDigits:d==null?2:d,minimumFractionDigits:d==null?0:Math.min(d,2)});
const pc=v=>v==null?'<span class="eq">–</span>':`<span class="${v>0?'up':v<0?'dn':'eq'}">${v>0?'▲':v<0?'▼':''}${Math.abs(v).toFixed(2)}%</span>`;
function spark(a,w,h,col){a=(a||[]).filter(x=>x!=null);if(a.length<2)return'';w=w||110;h=h||32;const mn=Math.min(...a),mx=Math.max(...a),r=mx-mn||1;const p=a.map((v,i)=>`${(i/(a.length-1)*w).toFixed(1)},${(h-2-(v-mn)/r*(h-4)).toFixed(1)}`).join(' ');col=col||(a[a.length-1]>=a[0]?'#f04452':'#3182f6');return`<svg class="asp" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline fill="none" stroke="${col}" stroke-width="1.6" points="${p}"/></svg>`}
/* 여러 선 그래프: S=[{n,c,pts:[[x,y]]}] */
function lines(S,o){o=o||{};const w=o.w||640,h=o.h||220,L=44,R=10,T=12,B=24;const all=S.flatMap(s=>s.pts);if(!all.length)return'<div class="t2empty">자료 없음</div>';const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(0,...ys),y1=Math.max(...ys)*1.05||1;const X=x=>L+(x-x0)/((x1-x0)||1)*(w-L-R),Y=y=>T+(1-(y-y0)/((y1-y0)||1))*(h-T-B);let g='';for(let i=0;i<=4;i++){const v=y0+(y1-y0)*i/4;g+=`<line x1="${L}" x2="${w-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#eef1f4"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end" font-size="10" fill="#8b95a1">${f(v,1)}${o.u||''}</text>`}const yrs=[...new Set(xs.map(x=>Math.floor(x)))];const st=Math.ceil(yrs.length/8);yrs.filter((y,i)=>i%st===0).forEach(y=>{g+=`<text x="${X(y)}" y="${h-6}" text-anchor="middle" font-size="10" fill="#8b95a1">${y}</text>`});
 const pl=S.map(s=>`<polyline fill="none" stroke="${s.c}" stroke-width="2" points="${s.pts.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ')}"/>`).join('');
 return`<svg viewBox="0 0 ${w} ${h}" class="asln">${g}${pl}</svg><div class="aslg">${S.map(s=>`<span><i style="background:${s.c}"></i>${E(s.n)}</span>`).join('')}</div>`}
const ym=s=>{const[a,b]=s.split('-');return +a+((+b||1)-1)/12};
const fm=k=>((window.ED&&ED.fm&&ED.fm[k])||[]).map(([d,v])=>[ym(d),v]);
function baseRate(){const b=(window.ED&&ED.bok)||[];return b.length?b[0][1]:null}
function baseSeries(){const b=((window.ED&&ED.bok)||[]).slice().reverse();const out=[];b.forEach(([d,v],i)=>{const t=ym(d.slice(0,7));if(out.length)out.push([t,out[out.length-1][1]]);out.push([t,v])});if(out.length)out.push([new Date().getFullYear()+new Date().getMonth()/12,out[out.length-1][1]]);return out}
function hpYoY(){const a=fm('QKRN628BIS');if(a.length<5)return null;const l=a[a.length-1],p=a[a.length-5];return{v:(l[1]/p[1]-1)*100,at:(window.ED.fm.QKRN628BIS.slice(-1)[0]||[])[0]}}
const OZ=31.1035;
function goldKRWg(){const g=GOLD||(q('GC=F')||{}).p,k=(q('KRW=X')||{}).p;return g&&k?g*k/OZ:null}

/* ---------- 세 탭을 잇는 띠: 지금 돈의 흐름 ---------- */
function strip(){const t10=q('^TNX'),kr=q('KRW=X'),gd=q('GC=F'),oil=q('CL=F'),ks=q('^KS11'),hp=hpYoY();const g=goldKRWg();
 const it=[['📜 미국 10년 금리','bond',t10&&f(t10.p,3)+'%',chg(t10)],['💵 원/달러','spot',kr&&f(kr.p,1)+'원',chg(kr)],['🥇 금 1g','spot',g&&f(g,0)+'원',chg(gd)],['🛢 원유','spot',oil&&'$'+f(oil.p,2),chg(oil)],['📈 코스피','stock',ks&&f(ks.p,2),chg(ks)],['🏠 집값(1년)','re',hp&&(hp.v>0?'+':'')+hp.v.toFixed(1)+'%',null]];
 const tc=chg(t10),gc=chg(gd);let say=[];if(tc!=null)say.push(tc>0?'금리가 올라 채권값은 내리고, 대출 이자 부담으로 집값·성장주에 부담이에요':'금리가 내려 채권값은 오르고, 집값·성장주에 숨통이에요');if(gc!=null&&kr)say.push(gc>0?'금값이 올라 안전자산 쪽으로 돈이 가요':'금값이 내려 위험자산 쪽으로 돈이 가요');
 return`<div class="asflow">${it.map(([n,k,v,c])=>`<a class="asfc${CUR===k?' on':''}" href="#${k==='stock'?'ihome':k}"><small>${n}</small><b>${v||'–'}</b>${c!=null?pc(c):''}</a>`).join('')}</div>${say.length?`<p class="asfs">🔗 지금 연결: ${E(say.join(' · '))}</p>`:''}`}
function head(t,sub){return`<div class="ashd"><h2>${t}</h2><span class="asupd" id="asupd">${MK?'시세 '+E((MK.t||'').slice(11,16))+' 기준 · 1분마다 새로':'시세 불러오는 중…'}</span><p>${sub}</p></div><div id="asstrip">${strip()}</div>`}
function tick(fn){TM.push(setInterval(async()=>{await loadMK();const s=$('#asstrip');if(!s){stop();return}s.innerHTML=strip();const u=$('#asupd');if(u&&MK)u.textContent='시세 '+(MK.t||'').slice(11,16)+' 기준 · 1분마다 새로';fn&&fn()},60000))}

/* ---------- 뉴스(구글 뉴스, 하루 저장) ---------- */
async function news(qs,days){const key='as-n-'+qs;try{const c=JSON.parse(localStorage.getItem(key)||'null');if(c&&Date.now()-c.t<6*3600e3)return c.v}catch(e){}
 const u='https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent('https://news.google.com/rss/search?q='+encodeURIComponent(qs+' when:'+(days||30)+'d')+'&hl=ko&gl=KR&ceid=KR:ko');
 const j=await fetch(u).then(r=>r.json());if(j.status!=='ok')throw new Error('rss');const v=(j.items||[]).slice(0,8).map(x=>({t:x.title,u:x.link,d:(x.pubDate||'').slice(0,10)}));try{localStorage.setItem(key,JSON.stringify({t:Date.now(),v}))}catch(e){}return v}
async function newsInto(el,qs){el.innerHTML='<div class="t2empty">최근 소식 불러오는 중…</div>';try{const v=await news(qs);el.innerHTML=v.length?v.map(x=>`<a class="asnw" href="${E(x.u)}" target="_blank" rel="noopener">${E(x.t)}<small>${E(x.d)}</small></a>`).join(''):'<div class="t2empty">지난 30일 새 소식 없음</div>'}catch(e){el.innerHTML=`<a class="asnw" target="_blank" rel="noopener" href="https://news.google.com/search?q=${encodeURIComponent(qs)}&hl=ko&gl=KR&ceid=KR:ko">구글 뉴스에서 "${E(qs)}" 최신 기사 보기 ↗</a>`}}

/* ================= 🏠 부동산 ================= */
const KC={'철도':'#03c75a','신도시':'#3182f6','산업':'#f59f00','재건축':'#9b59b6','공항':'#e8590c'};
function rePage(m){const d=D();const hp=hpYoY(),br=baseRate();const ks=Object.keys(KC);
 m.innerHTML=`<div class="asw">${head('🏠 부동산','경매·공매 물건 · 신도시·철도 개발 소식 · 집값과 금리. 지도에서 점을 누르면 오른쪽에 자세히 나와요.')}
 <section class="t2card assig"><h3>⚡ 선행 신호 <small>뉴스 기사보다 먼저: 정부·지자체 보도자료·고시·예비타당성조사를 매시간 모음</small></h3><div id="assig"><div class="t2empty">불러오는 중…</div></div></section>
 <div class="as3">
  <div class="ascard"><small>집값 (1년 전보다)</small><b>${hp?(hp.v>0?'+':'')+hp.v.toFixed(1)+'%':'–'}</b><span>국제결제은행 BIS(Bank for International Settlements) 한국 주택가격지수 · ${E(hp?hp.at:'')} 분기</span></div>
  <div class="ascard"><small>한국은행 기준금리</small><b>${br!=null?br+'%':'–'}</b><span>대출 이자의 출발점 · 내리면 집값에 힘</span></div>
  <div class="ascard"><small>지금 진행 중인 개발</small><b>${d.dev.length}곳</b><span>철도 ${d.dev.filter(x=>x.k==='철도').length} · 신도시 ${d.dev.filter(x=>x.k==='신도시').length} · 산업 ${d.dev.filter(x=>x.k==='산업').length} · 기타 ${d.dev.filter(x=>!['철도','신도시','산업'].includes(x.k)).length}</span></div>
 </div>
 <div class="asmapw">
  <div class="asmap"><div id="asmap"></div><div class="asmk">${ks.map(k=>`<span><i style="background:${KC[k]}"></i>${k}</span>`).join('')}</div><div class="asmsrc" id="asmsrc"></div></div>
  <div class="asside"><div class="astabs"><button data-st="dev" class="on">🏗 개발 소식</button><button data-st="auc">🔨 경매·공매</button><button data-st="chk">✅ 투자 점검</button><button data-st="calc">🧮 계산기</button><button data-st="here">📍 이 위치</button></div><div id="asside"></div></div>
 </div>
 <section class="t2card"><h3>집값과 금리 <small>파랑 = 집값 지수(2010=100) · 빨강 = 기준금리(%)</small></h3>${lines([{n:'집값 지수 (BIS 명목)',c:'#3182f6',pts:fm('QKRN628BIS').filter(p=>p[0]>=2000)},{n:'기준금리 ×20 (눈금 맞춤)',c:'#f04452',pts:baseSeries().filter(p=>p[0]>=2000).map(p=>[p[0],p[1]*20])}])}<p class="t2fine">금리를 20배로 그려 같은 눈금에 맞췄어요(기준금리 3% = 60). 2021~22년 금리가 0.5%→3.5%로 오르자 집값이 꺾인 게 보여요. 출처: BIS·FRED, 한국은행.</p></section>
 <section class="t2card"><h3>부동산 주식으로 보기 <small>리츠 REITs(Real Estate Investment Trusts, 부동산 투자 회사: 건물 임대료를 나눠 받는 주식)</small></h3><div class="asgrid">${['329200','VNQ'].map(s=>card(s,{'329200':'TIGER 리츠부동산인프라 (한국)','VNQ':'뱅가드 미국 리츠 ETF'}[s])).join('')}</div></section>
 </div>`;
 m.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{m.querySelectorAll('[data-st]').forEach(x=>x.classList.toggle('on',x===b));side(b.dataset.st)});
 side('dev');mapInit();sigLoad();tick()}
function side(k,id){const el=$('#asside');if(!el)return;const d=D();
 if(k==='dev'){const one=id&&d.dev.find(x=>x.id===id);
  if(one){el.innerHTML=`<button class="asback" data-back>← 목록</button><div class="asdv1"><span class="askd" style="background:${KC[one.k]}">${E(one.k)}</span><h3>${E(one.n)}</h3><dl><dt>지금</dt><dd>${E(one.s)}</dd><dt>목표</dt><dd>${E(one.g)}</dd><dt>영향 지역</dt><dd>${E(one.area||'')}</dd></dl><a href="${E(one.src)}" target="_blank" rel="noopener" class="t2fine">출처 기사 ↗</a><h4>최근 30일 소식 <small>구글 뉴스 · 매일 새로</small></h4><div id="asnews"></div><p class="t2fine">개발 호재는 이미 값에 들어가 있는 경우가 많아요. 착공·개통 일정이 미뤄지면 값이 빠질 수 있어요.</p></div>`;
   el.querySelector('[data-back]').onclick=()=>side('dev');newsInto($('#asnews'),one.q);if(MAP&&MAP.flyTo)MAP.flyTo(one);return}
  el.innerHTML=`<div class="asdvl">${d.dev.map(x=>`<a data-dv="${x.id}"><i style="background:${KC[x.k]}"></i><b>${E(x.n)}</b><small>${E(x.s)}</small><em>${E(x.g)}</em></a>`).join('')}</div><p class="t2fine">${E(d.at)} 조사 · 각 사업을 누르면 구글 뉴스로 지난 30일 소식을 그때그때 새로 읽어 와요.</p><h4>오늘의 부동산 개발 뉴스</h4><div id="asnews"></div>`;
  el.querySelectorAll('[data-dv]').forEach(a=>a.onclick=()=>side('dev',a.dataset.dv));newsInto($('#asnews'),'신도시 OR 착공 OR 철도 개발 부동산');return}
 if(k==='auc'){const A=window.ASAUC;
  el.innerHTML=`<div class="asauc">${A&&A.items&&A.items.length?aucList(A):`<div class="asnote">🔨 <b>경매·공매 물건 자동 수집</b>은 대표님 확인을 받는 중이에요. 확인되면 매일 아침 전국 물건을 여기 표로 넣고, 아래 점검 점수로 괜찮은 것만 추려 드려요.</div>`}
   <h4>무료로 물건 보는 곳</h4>${d.sites.map(s=>`<a class="assite${s.best?' best':''}" href="${E(s.u)}" target="_blank" rel="noopener"><span>${E(s.k)}</span><b>${E(s.n)} ↗</b><small>${E(s.d)}</small></a>`).join('')}
   <h4>경매와 공매 차이</h4><table class="astb"><tr><th></th><th>경매 (법원)</th><th>공매 (온비드)</th></tr><tr><td>누가 파나</td><td>빚 못 갚은 집을 법원이</td><td>세금 체납·나라 재산을 캠코가</td></tr><tr><td>입찰</td><td>법원에 직접 가서</td><td>인터넷으로</td></tr><tr><td>보증금</td><td>최저가의 10%</td><td>최저가의 10%</td></tr><tr><td>집 비우기(명도)</td><td>인도명령으로 비교적 쉬움</td><td>소송 필요할 때 많음</td></tr><tr><td>값 내려가는 폭</td><td>유찰마다 20~30%</td><td>유찰마다 10%</td></tr></table></div>`;return}
 if(k==='calc'){calcUI(el);return}
 if(k==='here'){hereUI(el,id);return}
 if(k==='chk'){el.innerHTML=`<div class="aschk"><p>물건 하나를 넣으면 남는 돈과 위험을 계산해요. <b>사라는 추천 아님</b> · 숫자는 대략이에요.</p>
  <label>감정가(만 원)<input id="ck-a" type="number" value="30000"></label><label>최저가(만 원)<input id="ck-m" type="number" value="21000"></label><label>주변 실거래가(만 원)<input id="ck-r" type="number" value="29000"></label><label>입찰가(만 원)<input id="ck-b" type="number" value="23000"></label><label>수리비(만 원)<input id="ck-x" type="number" value="500"></label>
  <label>주택 수(낙찰 뒤)<select id="ck-h"><option value="1">1채</option><option value="2">2채</option><option value="3">3채 이상</option></select></label>
  <div class="asrk">${d.risks.map((r,i)=>`<label class="asrkc"><input type="checkbox" data-rk="${i}"> <b>${E(r.k.split('|')[0])}</b><small>${E(r.d)}</small></label>`).join('')}</div><div id="ck-out"></div></div>`;
  const run=()=>{const v=id=>+($('#'+id)||{}).value||0;const a=v('ck-a'),mn=v('ck-m'),r=v('ck-r'),b=v('ck-b'),x=v('ck-x'),h=v('ck-h');const tax=h>=3?0.124:h===2?0.084:(b<=60000?0.011:b<=90000?0.022:0.033);const cost=b*tax+b*0.005+x+300;const gain=r-b-cost;const rk=[...el.querySelectorAll('[data-rk]:checked')].reduce((s,c)=>s+d.risks[+c.dataset.rk].w,0);const disc=a?(1-b/a)*100:0;let sc=50+Math.max(-30,Math.min(30,gain/Math.max(1,b)*300))-rk+(b<mn?-100:0);sc=Math.max(0,Math.min(100,Math.round(sc)));
   $('#ck-out').innerHTML=`<div class="ascko ${sc>=65?'good':sc>=45?'mid':'bad'}"><b>${sc}점</b> ${sc>=65?'괜찮은 편':sc>=45?'따져 볼 것':'위험'}${b<mn?' · 입찰가가 최저가보다 낮아 무효':''}</div><dl><dt>감정가보다</dt><dd>${disc.toFixed(1)}% 싸게</dd><dt>세금·비용</dt><dd>${f(cost,0)}만 원 (취득세 ${(tax*100).toFixed(1)}%·법무 0.5%·수리·명도 300)</dd><dt>되팔면 남는 돈</dt><dd class="${gain>0?'up':'dn'}">${f(gain,0)}만 원 (${b?(gain/b*100).toFixed(1):0}%)</dd><dt>위험 점수</dt><dd>−${rk}점</dd></dl><p class="t2fine">취득세는 주택 기준 대략값(1채 1.1~3.3%, 2채 8.4%, 3채 이상 12.4%, 지방교육세 포함). 양도세·대출 이자는 빠져 있어요. 입찰 전 매각물건명세서·등기부등본·현장 확인 필수.</p>`};
  el.querySelectorAll('input,select').forEach(i=>i.oninput=run);run()}}
function aucScore(it){const d=D();const txt=JSON.stringify(it);let rk=0,fl=[];d.risks.forEach(r=>{if(new RegExp(r.k).test(txt)){rk+=r.w;fl.push(r.k.split('|')[0])}});const rate=it.ap?it.mn/it.ap:1;let sc=50+(1-rate)*60-rk+(/아파트/.test(it.us||'')?10:0);return{sc:Math.max(0,Math.min(100,Math.round(sc))),fl,rate}}
function aucList(A){const its=A.items.map(it=>Object.assign({},it,aucScore(it))).sort((a,b)=>b.sc-a.sc);return`<div class="asnote">📅 ${E(A.at||'')} 기준 · ${A.items.length}건 중 점수 높은 순</div><table class="astb"><tr><th>점수</th><th>물건</th><th>최저가</th><th>위험</th></tr>${its.slice(0,60).map(x=>`<tr><td><b class="${x.sc>=65?'up':x.sc<45?'dn':''}">${x.sc}</b></td><td>${E(x.us||'')} ${E(x.ad||'')}<small>${E(x.cs||'')} · ${E(x.dt||'')}</small></td><td>${f((x.mn||0)/1e4,0)}만<small>감정가의 ${Math.round(x.rate*100)}%</small></td><td>${x.fl.length?x.fl.map(E).join(', '):'특이사항 없음'}</td></tr>`).join('')}</table>`}

/* ---------- 선행 신호 ---------- */
const SIGU='https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/main/econ/re/signals.js';let SIG=null,SIGF='전체';
const STG=['검토','계획','예타','확정','착공'];
async function sigLoad(){try{const t=await fetch(SIGU+'?t='+Math.floor(Date.now()/300000)).then(r=>r.text());SIG=JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1))}catch(e){}sigDraw()}
function sigDraw(){const el=$('#assig');if(!el)return;if(!SIG||!SIG.items){el.innerHTML='<div class="t2empty">첫 수집 중이에요. 매시 7분마다 새로 모아요.</div>';return}
 const its=SIG.items;const cnt={};STG.forEach(x=>cnt[x]=its.filter(i=>i.st===x).length);const kinds=['전체','⏳ 예타·계획','규제','공급','정비','교통','산업','세금','법'];
 const f=SIGF==='전체'?its:SIGF==='⏳ 예타·계획'?its.filter(i=>['검토','계획','예타'].includes(i.st)):its.filter(i=>i.k===SIGF);
 const now=Date.now();const fresh=i=>now-new Date((i.first||i.d).replace(' ','T')+':00+09:00')<36e5*24;
 el.innerHTML=`<div class="asstg">${STG.map((x,i)=>`<div><b>${cnt[x]}</b><span>${['🔍 검토·용역','🗺 계획 초안','📊 예비타당성','✅ 확정·고시','🏗 착공'][i]}</span></div>`).join('<i>→</i>')}</div>
 <div class="whty">${kinds.map(k=>`<button data-sf="${k}" class="${SIGF===k?'on':''}">${k}</button>`).join('')}</div>
 <div class="assl">${f.slice(0,40).map(i=>`<a href="${E(i.u)}" target="_blank" rel="noopener" class="${i.p?'prim':''}">${fresh(i)?'<em>NEW</em>':''}${i.st?`<span class="st">${E(i.st)}</span>`:''}<span class="kd">${E(i.k)}</span><b>${E(i.t)}</b><small>${E(i.src)} · ${E(i.d)}${i.p?' · 🏛 원문':''}</small></a>`).join('')||'<div class="t2empty">해당 신호 없음</div>'}</div>
 <p class="t2fine">${E(SIG.at)} 기준 · 🏛 = 정부·지자체·LH 원문(기사보다 먼저). 단계는 제목·내용의 단어로 자동 분류해서 틀릴 수 있어요. 투자 판단 전 원문 확인 필수.</p>`;
 el.querySelectorAll('[data-sf]').forEach(b=>b.onclick=()=>{SIGF=b.dataset.sf;sigDraw()})}
/* ---------- 계산기 ---------- */
function calcUI(el){el.innerHTML=`<div class="aschk">
 <h4>🏦 대출 월 상환</h4><label>빌릴 돈(만 원)<input id="lc-p" type="number" value="30000"></label><label>금리(%)<input id="lc-r" type="number" step="0.05" value="4.0"></label><label>기간(년)<input id="lc-n" type="number" value="30"></label><label>내 연소득(만 원)<input id="lc-i" type="number" value="6000"></label><label>다른 대출 연 상환(만 원)<input id="lc-o" type="number" value="0"></label><div id="lc-out"></div>
 <h4>🧾 취득세</h4><label>집값(만 원)<input id="tx-p" type="number" value="50000"></label><label>사고 나면 몇 채<select id="tx-h"><option value="1">1채</option><option value="2">2채</option><option value="3">3채</option><option value="4">4채 이상</option></select></label><label>규제지역(조정대상)<select id="tx-a"><option value="0">아님</option><option value="1">맞음</option></select></label><label>전용 85㎡ 넘음<select id="tx-b"><option value="0">아니오</option><option value="1">예</option></select></label><div id="tx-out"></div>
 <h4>🎫 청약 가점</h4><label>무주택 기간(년)<input id="cy-a" type="number" value="5"></label><label>부양가족 수(나 빼고)<input id="cy-b" type="number" value="2"></label><label>청약통장 가입(년)<input id="cy-c" type="number" value="7"></label><div id="cy-out"></div>
 <h4>🏠 전세가율 (깡통전세 위험)</h4><label>매매가(만 원)<input id="js-m" type="number" value="30000"></label><label>전세 보증금(만 원)<input id="js-j" type="number" value="24000"></label><label>선순위 대출(만 원)<input id="js-l" type="number" value="0"></label><div id="js-out"></div>
 <p class="t2fine">세율·대출 규칙은 2026년 기준 대략값이에요. 정확한 세금은 위택스, 대출은 은행에서 확인하세요. 사라는 추천 아님.</p></div>`;
 const v=id=>+($('#'+id)||{}).value||0;
 const run=()=>{const P=v('lc-p'),r=v('lc-r')/1200,n=v('lc-n')*12;const m=r?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):P/n;const dsr=v('lc-i')?(m*12+v('lc-o'))/v('lc-i')*100:0;const sm=(()=>{const r2=(v('lc-r')+1.5)/1200;return P*r2*Math.pow(1+r2,n)/(Math.pow(1+r2,n)-1)})();
  $('#lc-out').innerHTML=`<div class="ascko ${dsr<=40?'good':'bad'}"><b>${f(m,1)}만 원</b>/월 · 총이자 ${f(m*n-P,0)}만 원</div><dl><dt>DSR(총부채원리금상환비율)</dt><dd class="${dsr>40?'dn':''}">${dsr.toFixed(1)}% ${dsr>40?'— 은행 한도 40% 넘음':'— 40% 안'}</dd><dt>스트레스 금리(+1.5%p) 때</dt><dd>${f(sm,1)}만 원/월</dd></dl>`;
  const p=v('tx-p'),h=v('tx-h'),a=v('tx-a'),b=v('tx-b');let t;if(h===1||(h===2&&!a)){t=p<=60000?1:p<=90000?(p/10000*2/3-3):3}else if(h===2||(h===3&&!a))t=8;else t=12;const edu=t<=3?t*0.1:0.4,farm=b?(t<=3?0.2:(t>=12?1:0.6)):0;const tot=t+edu+farm;
  $('#tx-out').innerHTML=`<div class="ascko mid"><b>${f(p*tot/100,0)}만 원</b> (${tot.toFixed(2)}%)</div><dl><dt>취득세</dt><dd>${t.toFixed(2)}%</dd><dt>지방교육세</dt><dd>${edu.toFixed(2)}%</dd><dt>농어촌특별세</dt><dd>${farm.toFixed(2)}%</dd></dl>`;
  const A=v('cy-a'),B=v('cy-b'),C=v('cy-c');const sa=A<1?2:Math.min(32,2+Math.floor(A)*2),sb=Math.min(35,5+B*5),sc=C<0.5?1:C<1?2:Math.min(17,2+Math.floor(C));const tt=sa+sb+sc;
  $('#cy-out').innerHTML=`<div class="ascko ${tt>=60?'good':tt>=45?'mid':'bad'}"><b>${tt}점</b> / 84점</div><dl><dt>무주택</dt><dd>${sa}/32</dd><dt>부양가족</dt><dd>${sb}/35</dd><dt>통장</dt><dd>${sc}/17</dd></dl><p class="t2fine">서울 인기 단지 당첨선은 보통 60~70점대예요(최근 보도 기준).</p>`;
  const M=v('js-m'),J=v('js-j'),L=v('js-l');const rt=M?(J+L)/M*100:0;$('#js-out').innerHTML=`<div class="ascko ${rt<70?'good':rt<80?'mid':'bad'}"><b>${rt.toFixed(1)}%</b> ${rt>=80?'⚠️ 깡통전세 위험':rt>=70?'주의':'안전한 편'}</div><p class="t2fine">(전세금+먼저 잡힌 대출) ÷ 집값. 80% 넘으면 경매 때 보증금을 다 못 돌려받을 수 있어요. 전세보증보험(HUG) 가입 가능 여부 꼭 확인.</p>`};
 el.querySelectorAll('input,select').forEach(i=>i.oninput=run);run()}
/* ---------- 이 위치 바로 보기 ---------- */
let HERE={lat:35.19,lng:126.82,n:'광주 수완'};
function hereUI(el){const{lat,lng}=HERE;const L=[['네이버 부동산 (매물·시세)',`https://new.land.naver.com/complexes?ms=${lat},${lng},16&a=APT:ABYG:JGC`],['네이버 지도 (거리뷰·길찾기)',`https://map.naver.com/p?c=${lng},${lat},16,0,0,0,dh`],['국토부 실거래가',`https://rt.molit.go.kr/`],['토지이음 (용도지역·개발 제한)',`https://www.eum.go.kr/`],['학교알리미 (학군)',`https://www.schoolinfo.go.kr/`],['청약홈 (분양 일정)',`https://www.applyhome.co.kr/`],['법원경매정보',`https://www.courtauction.go.kr/`],['온비드 공매',`https://www.onbid.co.kr/`]];
 el.innerHTML=`<p>지도에서 아무 곳이나 누르면 그 위치 기준으로 바로가기가 바뀌어요.</p><div class="asnote">📍 ${E(HERE.n||'')} (${lat.toFixed(4)}, ${lng.toFixed(4)})</div>${L.map(([n,u])=>`<a class="assite" href="${E(u)}" target="_blank" rel="noopener"><b>${E(n)} ↗</b></a>`).join('')}<h4>이 근처 최근 소식</h4><div id="asnews"></div>`;newsInto($('#asnews'),(HERE.n||'')+' 부동산')}
function setHere(lat,lng,n){HERE={lat,lng,n:n||''};const b=document.querySelector('[data-st=here]');if(b){document.querySelectorAll('[data-st]').forEach(x=>x.classList.toggle('on',x===b));side('here')}}
/* 지도: 네이버(키 있으면) → 없으면 MapLibre */
let MAPTOK=0;async function mapInit(){const el=$('#asmap');if(!el)return;const tok=++MAPTOK;const d=D();let key='3fqbwhochd';/* 네이버 클라우드 Maps 공개 Client ID(사이트 주소로만 동작, 네이버 쪽 한도 하루 1,000·월 20,000, 넘으면 차단) */try{key=localStorage.getItem('ncp-key')||key}catch(e){}
 const src=$('#asmsrc');
 let nfail=false;try{const m0=new Date().toISOString().slice(0,7),c=JSON.parse(localStorage.getItem('ncp-cnt')||'{}');if(c.m!==m0){c.m=m0;c.n=0}if(key&&c.n>=(+localStorage.getItem('ncp-cap')||20000))nfail=true;else if(key){c.n++;localStorage.setItem('ncp-cnt',JSON.stringify(c))}}catch(e){}
 window.navermap_authFailure=()=>{try{sessionStorage.setItem('ncp-off','1')}catch(e){}stop();const m=$('#m');if(m&&CUR==='re')rePage(m)};
 try{if(sessionStorage.getItem('ncp-off'))nfail=true}catch(e){}
 if(key&&!nfail){try{await new Promise((ok,no)=>{if(window.naver&&naver.maps)return ok();const s=document.createElement('script');s.src='https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId='+encodeURIComponent(key);s.onload=ok;s.onerror=no;document.head.appendChild(s)});
   if(tok!==MAPTOK||!document.body.contains(el))return;const nm=naver.maps;el.innerHTML='<div id="asnmap" style="width:100%;height:100%"></div>';const map=new nm.Map($('#asnmap'),{center:new nm.LatLng(36.4,127.6),zoom:7,mapTypeControl:true,mapTypeControlOptions:{style:nm.MapTypeControlStyle.BUTTON,position:nm.Position.TOP_LEFT},zoomControl:true,zoomControlOptions:{position:nm.Position.TOP_RIGHT},scaleControl:true});const cad=new nm.CadastralLayer();$('#asmsrc').insertAdjacentHTML('beforebegin','<button class="ascad" id="ascad">🗺 지적도</button>');$('#ascad').onclick=e=>{const on=!cad.getMap();cad.setMap(on?map:null);e.target.classList.toggle('on',on)};nm.Event.addListener(map,'click',e=>{const c=e.coord;setHere(c.lat(),c.lng(),'누른 위치')});d.dev.forEach(x=>{const mk=new nm.Marker({position:new nm.LatLng(x.lat,x.lng),map,icon:{content:`<div class="aspin" style="background:${KC[x.k]}">${E(x.n.split(' (')[0])}</div>`,anchor:new nm.Point(10,10)}});nm.Event.addListener(mk,'click',()=>{side('dev',x.id)})});
   MAP={remove(){map.destroy&&map.destroy()},flyTo(x){map.morph(new nm.LatLng(x.lat,x.lng),11)}};src.innerHTML='지도: 네이버 지도 · <a data-nk>키 바꾸기</a>';src.querySelector('[data-nk]').onclick=keyBox;return}catch(e){src.textContent='네이버 지도 키가 안 맞아요. 무료 지도로 보여 드려요.'}}
 try{const ML0=await import('./vendor/maplibre/maplibre-gl.mjs');const ML=ML0.default||ML0;if(!$('#ctcss')){const l=document.createElement('link');l.id='ctcss';l.rel='stylesheet';l.href='econ/vendor/maplibre/maplibre-gl.css';document.head.appendChild(l)}
  const st=await fetch('https://tiles.openfreemap.org/styles/positron').then(r=>r.json());st.layers.forEach(l=>{if(l.type==='symbol'&&l.layout&&l.layout['text-field'])l.layout['text-field']=['coalesce',['get','name:ko'],['get','name_ko'],['get','name']];if(l.id==='background'&&l.paint)l.paint['background-color']='#f8f9f4';if(/water/.test(l.id)&&l.type==='fill'&&l.paint)l.paint['fill-color']='#b8dcf0';if(/park|wood|grass/.test(l.id)&&l.type==='fill'&&l.paint)l.paint['fill-color']='#d8ecd0'});
  if(!$('#asmap')||tok!==MAPTOK)return;const map=new ML.Map({container:'asmap',style:st,center:[127.6,36.4],zoom:6.3});map.addControl(new ML.NavigationControl(),'top-right');
  d.dev.forEach(x=>{const e=document.createElement('div');e.className='aspin';e.style.background=KC[x.k];e.textContent=x.n.split(' (')[0];e.onclick=()=>side('dev',x.id);new ML.Marker({element:e}).setLngLat([x.lng,x.lat]).addTo(map)});
  map.on('click',e=>setHere(e.lngLat.lat,e.lngLat.lng,'누른 위치'));MAP={remove(){map.remove()},flyTo(x){map.flyTo({center:[x.lng,x.lat],zoom:11})}};src.innerHTML=(nfail?'네이버 지도 무료 한도·키 문제로 무료 지도 사용 중 · ':'지도: OpenFreeMap(무료) · ')+'<a data-nk>네이버 지도 키</a>';src.querySelector('[data-nk]').onclick=keyBox}catch(e){el.innerHTML='<div class="t2empty">지도를 불러오지 못했어요. 새로고침해 주세요.</div>'}}
function keyBox(){const v=prompt('네이버 클라우드 플랫폼 Maps의 Client ID(키 ID)를 붙여 넣어 주세요.\n(공개용 ID라 이 브라우저에만 저장돼요. 지우려면 비워서 확인)','');if(v===null)return;try{v.trim()?localStorage.setItem('ncp-key',v.trim()):localStorage.removeItem('ncp-key')}catch(e){}location.reload()}

/* ================= 📜 채권 ================= */
function card(sym,name,unit){const o=q(sym);return`<div class="asmc"><small>${E(name||sym)}</small><b>${o?f(o.p,unit==='%'?3:2)+(unit||''):'–'}</b>${pc(chg(o))}${o?spark(o.s):''}</div>`}
function bondPage(m){const br=baseRate();const kr10=fm('IRLTLT01KRM156N'),kr3m=fm('IR3TIB01KRM156N');const k10=kr10.length?kr10[kr10.length-1][1]:null,k3=kr3m.length?kr3m[kr3m.length-1][1]:null;
 const cv=[['3개월','^IRX',0.25],['5년','^FVX',5],['10년','^TNX',10],['30년','^TYX',30]].map(([n,s,t])=>({n,t,v:(q(s)||{}).p}));const sp=cv[2].v!=null&&cv[0].v!=null?cv[2].v-cv[0].v:null;
 m.innerHTML=`<div class="asw">${head('📜 채권','나라·회사에 돈을 빌려주고 이자를 받는 것. 금리가 오르면 이미 가진 채권값은 내려요(시소 관계).')}
 <div class="as3"><div class="ascard"><small>🇺🇸 미국 10년 국채 금리</small><b>${cv[2].v!=null?f(cv[2].v,3)+'%':'–'}</b><span>전 세계 금리의 기준</span></div><div class="ascard"><small>🇰🇷 한국 10년 국채 금리</small><b>${k10!=null?f(k10,2)+'%':'–'}</b><span>월평균 · OECD(경제협력개발기구)</span></div><div class="ascard"><small>🇰🇷 기준금리 / 3개월 금리</small><b>${br!=null?br+'%':'–'} / ${k3!=null?f(k3,2)+'%':'–'}</b><span>한국은행 · 은행끼리 빌리는 이자</span></div></div>
 <div class="as2"><section class="t2card"><h3>미국 금리 곡선 <small>기간이 길수록 금리가 높아야 정상</small></h3>${curve(cv)}<div class="ascko ${sp==null?'':sp<0?'bad':'good'}">${sp==null?'자료 기다리는 중':sp<0?`⚠️ 거꾸로(역전) ${f(sp,2)}%p — 10년보다 3개월 이자가 높음. 과거엔 1~2년 뒤 경기 침체가 자주 왔어요`:`정상 +${f(sp,2)}%p — 긴 채권 이자가 더 높아요`}</div></section>
 <section class="t2card"><h3>채권값 계산기 <small>금리가 바뀌면 내 채권은 얼마나?</small></h3><label class="asl">금리 변화 <input type="range" id="bd-r" min="-200" max="200" step="25" value="-100"> <b id="bd-rv"></b></label><div id="bd-o"></div><p class="t2fine">듀레이션(Duration, 돈을 돌려받는 평균 기간)만큼 움직여요: 값 변화 ≈ −듀레이션 × 금리 변화.</p></section></div>
 <section class="t2card"><h3>채권 ETF(Exchange Traded Fund, 주식처럼 사고파는 펀드) <small>5분마다 · 주식 탭에서 바로 살 수 있어요</small></h3><div class="asgrid">${[['114260','KODEX 국고채3년'],['148070','KOSEF 국고채10년'],['153130','KODEX 단기채권'],['SHY','미국 1~3년 국채'],['IEF','미국 7~10년 국채'],['TLT','미국 20년+ 국채'],['LQD','미국 우량 회사채'],['HYG','미국 하이일드(High Yield, 고위험 고금리) 회사채']].map(([s,n])=>card(s,n)).join('')}</div></section>
 <section class="t2card"><h3>한국 금리 흐름 <small>2000년부터</small></h3>${lines([{n:'국채 10년',c:'#3182f6',pts:kr10},{n:'3개월 금리',c:'#f59f00',pts:kr3m.filter(p=>p[0]>=2000)},{n:'기준금리',c:'#f04452',pts:baseSeries().filter(p=>p[0]>=2000)}],{u:'%'})}<p class="t2fine">연결: 금리 ↓ → 🏠 대출 이자 ↓ 집값 ↑ · 📈 성장주 ↑ · 🥇 금(이자 없는 자산) ↑. 출처 FRED(OECD), 한국은행, 야후(미국 국채).</p></section></div>`;
 const run=()=>{const r=+$('#bd-r').value/100;$('#bd-rv').textContent=(r>0?'+':'')+r.toFixed(2)+'%p';$('#bd-o').innerHTML=`<table class="astb"><tr><th>채권</th><th>듀레이션</th><th>값 변화</th><th>1,000만 원이면</th></tr>${[['단기채(1~3년)',1.9],['국고채 3년',2.8],['국고채 10년',8.2],['미국 20년+',16.5]].map(([n,du])=>{const c=-du*r;return`<tr><td>${n}</td><td>${du}년</td><td>${pc(c)}</td><td class="${c>0?'up':'dn'}">${c>0?'+':''}${f(c*10,0)}만 원</td></tr>`}).join('')}</table>`};$('#bd-r').oninput=run;run();tick()}
function curve(cv){const w=460,h=170,L=40,B=26,T=14;const v=cv.filter(x=>x.v!=null);if(v.length<2)return'<div class="t2empty">시세 기다리는 중</div>';const mx=Math.max(...v.map(x=>x.v))*1.1,mn=Math.min(0,...v.map(x=>x.v));const X=i=>L+i/(cv.length-1)*(w-L-14),Y=y=>T+(1-(y-mn)/(mx-mn))*(h-T-B);return`<svg viewBox="0 0 ${w} ${h}" class="asln"><polyline fill="none" stroke="#3182f6" stroke-width="2.5" points="${cv.map((x,i)=>x.v==null?'':X(i)+','+Y(x.v)).join(' ')}"/>${cv.map((x,i)=>x.v==null?'':`<circle cx="${X(i)}" cy="${Y(x.v)}" r="4" fill="#3182f6"/><text x="${X(i)}" y="${Y(x.v)-9}" text-anchor="middle" font-size="12" font-weight="700" fill="#191f28">${f(x.v,2)}%</text><text x="${X(i)}" y="${h-6}" text-anchor="middle" font-size="11" fill="#8b95a1">${x.n}</text>`).join('')}</svg>`}

/* ================= 🥇 현물 ================= */
const SP=[['GC=F','금','온스'],['SI=F','은','온스'],['PL=F','백금','온스'],['HG=F','구리','파운드'],['CL=F','WTI 원유','배럴'],['BZ=F','브렌트 원유','배럴'],['NG=F','천연가스','MMBtu'],['ZW=F','밀','부셸'],['ZC=F','옥수수','부셸'],['ZS=F','콩','부셸'],['KC=F','커피','파운드']];
function spotPage(m){m.innerHTML=`<div class="asw">${head('🥇 현물','금·은·원유·곡물처럼 실제 물건의 값. 국제 시세는 달러라서 원/달러 환율과 같이 봐야 해요.')}
 <div class="as3"><div class="ascard gold"><small>금 1g (원) <span class="aslive" id="sp-live"></span></small><b id="sp-g">–</b><span id="sp-g2"></span></div><div class="ascard"><small>금 한 돈 (3.75g)</small><b id="sp-d">–</b><span>세금·수수료 빼고 국제 시세로 계산</span></div><div class="ascard"><small>금 ÷ 은 비율</small><b id="sp-r">–</b><span>80 넘으면 은이 상대적으로 쌈(과거 평균 약 60~70)</span></div></div>
 <section class="t2card"><h3>국제 시세 <small>선물(앞으로 사기로 한 가격) 최근월 기준 · 5분마다</small></h3><div class="asgrid" id="sp-grid"></div></section>
 <div class="as2"><section class="t2card"><h3>금 살 때 계산기</h3><label class="asl">몇 돈? <input type="number" id="sp-n" value="10" min="1"></label><div id="sp-o"></div></section>
 <section class="t2card"><h3>금 사는 방법 비교</h3><table class="astb"><tr><th></th><th>KRX 금시장</th><th>금은방 실물</th><th>금 ETF</th></tr><tr><td>부가세</td><td>없음(실물로 찾으면 10%)</td><td>10%</td><td>없음</td></tr><tr><td>차익 세금</td><td>없음</td><td>없음</td><td>배당소득세 15.4%</td></tr><tr><td>수수료</td><td>약 0.3%</td><td>5~10%(공임 등)</td><td>약 0.5%</td></tr><tr><td>어디서</td><td>증권사 금 계좌</td><td>금은방</td><td>주식 탭 132030 등</td></tr></table><p class="t2fine">출처: 한국거래소 KRX(Korea Exchange) 금시장 안내. 세법은 바뀔 수 있어요.</p></section></div>
 <section class="t2card"><h3>금값 흐름 <small>원/g, 월별</small></h3><div id="sp-hist"></div><p class="t2fine">연결: 달러 ↑·금리 ↑ → 금 ↓ (이자 없는 자산이라) · 전쟁·위기 → 금 ↑ · 유가 ↑ → 물가 ↑ → 📜 금리 ↑. 금 실시간은 바이낸스 PAXG(Pax Gold, 금 1온스와 1:1 토큰) 가격이에요.</p></section></div>`;
 const draw=()=>{const g=goldKRWg(),k=(q('KRW=X')||{}).p;$('#sp-g')&&($('#sp-g').textContent=g?f(g,0)+'원':'–');$('#sp-d').textContent=g?f(g*3.75,0)+'원':'–';$('#sp-g2').innerHTML=`국제 $${f(GOLD||(q('GC=F')||{}).p,1)}/온스 × ${f(k,1)}원 ÷ 31.1g`;const gs=q('GC=F'),ss=q('SI=F');$('#sp-r').textContent=gs&&ss?f(gs.p/ss.p,1):'–';
  $('#sp-grid').innerHTML=SP.map(([s,n,u])=>{const o=q(s);const kr=o&&k?o.p*k:null;return`<div class="asmc"><small>${n} <em>/${u}</em></small><b>$${o?f(o.p,2):'–'}</b>${pc(chg(o))}<span class="askrw">${kr?f(kr,0)+'원':''}</span>${o?spark(o.s):''}</div>`}).join('');
  const n=+$('#sp-n').value||0;$('#sp-o').innerHTML=g?`<dl><dt>국제 시세로</dt><dd>${f(g*3.75*n,0)}원</dd><dt>KRX 금시장 (수수료 0.3%)</dt><dd>${f(g*3.75*n*1.003,0)}원</dd><dt>금은방 (부가세 10% + 공임 약 5%)</dt><dd>${f(g*3.75*n*1.155,0)}원</dd></dl>`:''};
 const hist=()=>{const y=window.ED&&ED.yh,gm=y&&y['GC=F']&&y['GC=F'].mo,km=y&&y['KRW=X']&&y['KRW=X'].mo;if(!gm||!km){$('#sp-hist').innerHTML='<div class="t2empty">자료 없음</div>';return}const K={};km.forEach(([d,v])=>K[d.slice(0,7)]=v);$('#sp-hist').innerHTML=lines([{n:'금 1g (원)',c:'#f59f00',pts:gm.filter(([d])=>K[d.slice(0,7)]).map(([d,v])=>[ym(d.slice(0,7)),v*K[d.slice(0,7)]/OZ])}])};
 $('#sp-n').oninput=draw;draw();hist();
 const live=async()=>{try{const j=await fetch('https://api.binance.com/api/v3/ticker/price?symbol=PAXGUSDT').then(r=>r.json());if(j&&j.price){GOLD=+j.price;const l=$('#sp-live');if(l)l.textContent='● 실시간';draw()}}catch(e){}};live();TM.push(setInterval(()=>{if(!$('#sp-g')){stop();return}live()},10000));tick(draw)}

async function page(t,m){stop();CUR=t;m.innerHTML='<div class="t2empty">불러오는 중…</div>';await loadMK();if(CUR!==t)return;({re:rePage,bond:bondPage,spot:spotPage}[t]||rePage)(m)}
window.AS={page,stop,q};
})();
