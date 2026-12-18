/* 회사 한눈에(CB): 큰손 종목 ↔ 지구본 회사 연결, [지도]·[뉴스], 투자 점검표(성장·이익·값·큰손·뉴스·주가 흐름 점수와 근거).
   점검표는 판단을 돕는 자료일 뿐 사라·팔아라가 아니에요. 자료: companiesmarketcap.com, SEC 13F, 구글 뉴스, 네이버 증권(일봉). */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const W=s=>String(s||'').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
const STOP=new Set(['INC','CORP','CO','LTD','PLC','THE','HLDGS','HOLDINGS','GROUP','NV','SA','AG','DEL','NEW','CORPORATION','INCORPORATED','LIMITED','COMPANY']);
let wmap=null;
function whNames(){if(wmap)return wmap;wmap={};if(!window.WHD)return wmap;for(const f of Object.values(WHD.f))for(const h of [...f.h,...(f.s||[])]){const b=h[2].split('_')[0];if(!wmap[b])wmap[b]=[h[0],h[1]]}return wmap}
/* 큰손 종목 번호(CUSIP) → 지구본 회사 순번 */
function coIdx(cu){if(!window.GLD||!cu)return -1;cu=cu.split('_')[0];const B=window.GBIZ||{};
  for(let i=0;i<GLD.CO.length;i++){const b=B[GLD.CO[i][0]];if(b&&b.cu===cu)return i}
  const n=whNames()[cu];if(!n)return -1;const ww=W(n[1]).filter(x=>!STOP.has(x));
  for(let i=0;i<GLD.CO.length;i++){const cw=W(GLD.CO[i][1]).filter(x=>!STOP.has(x));if(!cw.length)continue;const j=cw.join(''),k=ww.slice(0,cw.length).join('');if(k===j||ww.slice(0,2).join('')===j)return i}return -1}
/* 지구본 회사 순번 → CUSIP */
function cuOf(i){const c=GLD.CO[i];if(!c)return null;const b=(window.GBIZ||{})[c[0]];if(b&&b.cu)return b.cu;const m=whNames();for(const k in m)if(coIdx(k)===i)return k;return null}
function fundsOf(cu){const r=[];if(!window.WHD||!cu)return r;for(const[k,f]of Object.entries(WHD.f))for(const h of f.h)if(h[2]===cu&&!h[3])r.push({k,f,h});return r}
/* 지도 버튼: 지구본으로 날아가기 */
function go(o){let v=null;if(o.cu){const i=coIdx(o.cu);if(i>=0)v='co'+i}
  if(!v&&o.code&&window.GKR){const j=GKR.findIndex(x=>x[1]===o.code);if(j>=0)v='kr'+j}
  if(!v){const L=o.cu?(window.WHLOC||{})[o.cu.split('_')[0]]:o.fk?(window.WHFLOC||{})[o.fk]:null;if(!L)return false;
    v='pt:'+JSON.stringify({lat:L[0],lng:L[1],place:L[2],nm:o.name,d:o.d||'',cu:o.cu||'',fk:o.fk||'',q:o.q||o.name,en:o.en||(o.cu&&whNames()[o.cu.split('_')[0]]||[])[1]||''})}
  sessionStorage.setItem('gl-fly',v);if(location.hash.startsWith('#globe'))window.dispatchEvent(new HashChangeEvent('hashchange'));else location.hash='#globe';return true}
/* 뉴스 */
const POS=['상승','급등','최고','신고가','호실적','어닝 서프라이즈','흑자','수주','계약','성장','증가','확대','돌파','인수','협력','승인','강세','반등','기대','호조','상향','배당'];
const NEG=['하락','급락','최저','적자','손실','소송','리콜','조사','우려','감소','축소','부진','하향','약세','해고','감원','벌금','제재','논란','위기','파산','경고','둔화'];
function senti(list){let p=0,n=0;for(const x of list){const t=x.t+' '+(x.o||'');if(POS.some(w=>t.includes(w)))p++;if(NEG.some(w=>t.includes(w)))n++}return{p,n,tot:list.length}}
const ENC=s=>String(s||'').replace(/\b(INC|CORP|CORPORATION|CO|LTD|PLC|HLDGS|HOLDINGS|GROUP|NV|N V|SA|AG|DEL|NEW|THE|TR|L P|LP)\b\.?/gi,'').replace(/[&,.]/g,' ').replace(/\s+/g,' ').trim();
async function news(q,en){if(!window.NW)return[];return NW.live('CO:'+q,{city:q,days:3,en:en?ENC(en):''})}
/* 투자 점검표 */
function cmc(o){const F=window.GFIN;if(!F||!F.c)return null;let s=null;if(o.code){s=F.krc&&F.krc[String(o.code).replace(/\..*$/,'')]}else if(o.rank!=null&&F.order)s=F.order[o.rank];return s&&F.c[s]?F.c[s]:null}
function bar(v){return`<i class="cbbar"><i style="width:${Math.max(4,v)}%;background:${v>=65?'#16a34a':v>=40?'#f59e0b':'#ef4444'}"></i></i>`}
function rows(o,ns){const R=[];const C=cmc(o);
  if(C&&C[0].length>1){const r=C[0],L=r[r.length-1],P=r[r.length-2],g=(L[1]/P[1]-1)*100,v=Math.max(0,Math.min(100,50+g*1.5));R.push(['성장',v,`매출이 1년 새 ${g>=0?'+':''}${g.toFixed(1)}%`,'companiesmarketcap'])}
  if(C&&C[1].length){const r=C[0],L=r[r.length-1],e=(C[1].find(z=>z[0]===L[0])||[])[1];if(e!=null&&Math.abs(e)<=L[1]){const m=e/L[1]*100,v=Math.max(0,Math.min(100,m<0?10:30+m*1.6));R.push(['이익',v,m<0?`적자 (이익률 ${m.toFixed(1)}%)`:`세전 이익률 ${m.toFixed(1)}%`,'companiesmarketcap'])}}
  if(C){const pe=C[4];let v,t;if(!pe||pe<=0){v=20;t='이익이 없거나 비상장이라 PER 계산 불가'}else{v=pe<12?85:pe<20?70:pe<30?55:pe<50?35:20;t=`PER ${pe.toFixed(1)}배 — 이익 ${Math.round(pe)}년치 값${pe>=40?' (비싼 편)':pe<15?' (싼 편)':''}`}R.push(['값',v,t,'companiesmarketcap'])}
  if(o.cu&&window.WHD){const cu=o.cu.split('_')[0],b=WHD.cons.buy.find(c=>c[2]===cu),s=WHD.cons.sell.find(c=>c[2]===cu),fs=fundsOf(cu);const ch=fs.map(x=>x.h[6]).filter(x=>typeof x==='number');const avg=ch.length?ch.reduce((a,x)=>a+x,0)/ch.length:0;
    const nb=b?b[3].length:0,nsl=s?s[3].length:0;if(nb||nsl||fs.length){const v=Math.max(0,Math.min(100,50+(nb-nsl)*8+Math.max(-20,Math.min(20,avg))));R.push(['큰손',v,`더 산 곳 ${nb} · 줄인 곳 ${nsl} · 상위 보유 ${fs.length}곳 (평균 ${avg>=0?'+':''}${avg.toFixed(1)}%)`,'SEC 13F'])}}
  if(o.code&&window.ED&&ED.yo&&ED.yo[o.code]){const r=ED.yo[o.code].filter(z=>z[4]!=null);if(r.length>60){const a=r[r.length-1][4],b=r[Math.max(0,r.length-61)][4],m=(a/b-1)*100,v=Math.max(0,Math.min(100,50+m*1.2));R.push(['주가 흐름',v,`석 달 ${m>=0?'+':''}${m.toFixed(1)}%`,'일봉'])}}
  if(ns){if(ns.tot){const v=Math.max(0,Math.min(100,50+(ns.p-ns.n)/ns.tot*50));R.push(['뉴스 분위기',v,`최근 3일 ${ns.tot}건 중 좋은 소식 ${ns.p} · 나쁜 소식 ${ns.n}`,'구글 뉴스'])}else R.push(['뉴스 분위기',50,'최근 3일 뉴스가 거의 없어요','구글 뉴스'])}
  return R}
function scoreHtml(o,ns){const R=rows(o,ns);if(!R.length)return'<div class="cbx">점검할 자료가 아직 없어요.</div>';const W2={'값':.30,'성장':.25,'이익':.20,'큰손':.15,'뉴스 분위기':.10,'주가 흐름':.10};let ws=0,tt=0;R.forEach(x=>{const w=W2[x[0]]||.1;ws+=w;tt+=w*x[1]});const avg=tt/ws;
  const lab=avg>=65?['강점이 많아요','up']:avg>=45?['강점과 약점이 섞였어요','']:['조심할 점이 많아요','dn'];
  return`<div class="cbtot"><b class="${lab[1]}">${Math.round(avg)}점</b><span>${lab[0]}</span><small>${R.length}개 항목 무게 평균(값 30·성장 25·이익 20·큰손 15·뉴스 10) · 100점 만점</small></div>
   ${R.map(x=>`<div class="cbr"><span class="cbk">${x[0]}</span>${bar(x[1])}<b>${Math.round(x[1])}</b><small>${E(x[2])} · ${x[3]}</small><small class="cbru">계산: ${E((typeof RULE!=='undefined'&&RULE[x[0]])||'')}</small></div>`).join('')}
   <div class="cbx">숫자로 강점·약점을 정리한 참고 자료예요. 사라·팔아라는 뜻이 아니고, 결정은 대표님 몫이에요. 공시는 최대 45일 늦고, PER·재무는 companiesmarketcap.com, 뉴스 점수는 제목의 좋은·나쁜 낱말 수로 셌어요.</div>`}
let uid=0;
/* 지도 패널 안에 넣는 회사 상자: 재무 + 투자 점검표 + 뉴스 */
function box(o){const id='cb'+(++uid);const fin=window.FN&&FN.has(o)?`<div class="cbsec">재무</div><div class="fninl">${FN.card(o)}</div>`:'';
  const h=`<div class="cbbox" id="${id}">${fin}<div class="cbsec">투자 점검표</div><div class="cbsc">${scoreHtml(o,null)}</div><div class="cbsec">오늘 뉴스 <small>${E(o.q||o.name)}</small></div><div class="cbnews"><div class="t2empty">뉴스 불러오는 중… (10~20초)</div></div></div>`;
  setTimeout(async()=>{const el=document.getElementById(id);if(!el)return;let v=[];try{v=await news(o.q||o.name,o.en)}catch(e){}const e2=document.getElementById(id);if(!e2)return;
    e2.querySelector('.cbnews').innerHTML=window.NW?NW.listHtml(v):'';e2.querySelector('.cbsc').innerHTML=scoreHtml(o,senti(v))},50);return h}
window.CB={coIdx,cuOf,go,box,news,senti,scoreHtml};
/* 점수 순위: 세계 100대 + 우리나라 대기업. 값(저평가) 30% · 성장 25% · 이익 20% · 큰손 15% · 뉴스 10% */
const WT={'값':.30,'성장':.25,'이익':.20,'큰손':.15,'뉴스 분위기':.10,'주가 흐름':.10};const NS={};let cuC=null;
function cuCache(){if(cuC)return cuC;cuC={};if(window.GLD)GLD.CO.forEach((c,i)=>{cuC[i]=cuOf(i)});return cuC}
function list(){const out=[],seen=new Set();if(!window.GLD)return out;const cc=cuCache();
  GLD.CO.forEach((c,i)=>{const o={name:c[0],rank:i,cu:cc[i]||'',q:c[0],en:c[1]};out.push({k:'co'+i,o,nm:c[0],sub:c[7]||'',flag:c[2]});seen.add(c[0])});
  if(window.GKR&&window.GFIN){const done=new Set();GKR.forEach((x,j)=>{if(!x[1]||done.has(x[1]))return;done.add(x[1]);const code=x[1].replace(/\..*$/,'');if(!GFIN.krc[code])return;const nm=x[0].replace(/\s.*$/,'').replace(/\(.*\)/,'');if(seen.has(nm)||GLD.CO.some(c=>c[2]==='KOR'&&nm.startsWith(c[0].slice(0,3))))return;
    out.push({k:'kr'+j,o:{name:nm,code:x[1],q:nm},nm,sub:x[5]||'',flag:'KOR'})})}
  for(const it of out){if(!NS[it.o.q]){try{const L=JSON.parse(localStorage.getItem('nw:CO:'+it.o.q+it.o.q+'3')||'null');if(L&&Date.now()-L.at<6*3600e3)NS[it.o.q]=senti(L.v)}catch(e){}}const R=rows(it.o,NS[it.o.q]);it.R=R;let w=0,t=0;for(const x of R){const ww=WT[x[0]]||.1;w+=ww;t+=ww*x[1]}it.sc=w?t/w:0;it.has=R.some(x=>x[0]==='값')}
  return out.filter(x=>x.has)}
async function newsTop(arr,cb){for(const it of arr){const q=it.o.q;if(NS[q])continue;try{const v=await news(q);NS[q]=senti(v)}catch(e){NS[q]={p:0,n:0,tot:0}}cb&&cb()}}

/* 점수 풀이: 항목 점수 × 가중치 = 기여 점수, 합 ÷ 가중치 합 = 최종 */
const RULE={'값':'PER 12배 아래 85 · 20배 아래 70 · 30배 아래 55 · 50배 아래 35 · 그 위나 적자 20','성장':'50 + 매출 증가율(%)×1.5 (0~100으로 자름)','이익':'30 + 세전 이익률(%)×1.6, 적자면 10','큰손':'50 + (더 산 곳−줄인 곳)×8 + 큰손 평균 변화율(±20까지)','뉴스 분위기':'50 + (좋은 소식−나쁜 소식)÷전체×50','주가 흐름':'50 + 석 달 주가 변화(%)×1.2'};
function explain(x){let w=0;const L=x.R.map(r=>{const ww=WT[r[0]]||.1;w+=ww;return[r,ww]});const tot=L.reduce((a,[r,ww])=>a+r[1]*ww,0);
  return `<table class="cbxt"><thead><tr><th>항목</th><th>점수</th><th>무게</th><th>기여</th></tr></thead><tbody>${L.map(([r,ww])=>`<tr><td><b>${E(r[0])}</b><small>${E(r[2])}</small><small class="cbru">계산: ${E(RULE[r[0]]||'')} · 출처 ${E(r[3])}</small></td><td>${Math.round(r[1])}</td><td>${Math.round(ww/w*100)}%</td><td>${(r[1]*ww/w).toFixed(1)}</td></tr>`).join('')}</tbody>
   <tfoot><tr><td>최종 점수</td><td colspan="3">${L.map(([r,ww])=>(r[1]*ww/w).toFixed(1)).join(' + ')} = <b>${Math.round(tot/w)}점</b></td></tr></tfoot></table>
   <p class="cbx">${L.length<5?`자료가 있는 ${L.length}개 항목만으로 계산했어요(없는 항목은 빼고 무게를 다시 나눔). `:''}뉴스 점수는 그 회사를 한 번 열어 본 뒤에 들어가요.</p>`}
function rankHtml(sort){const L=list();const key={all:x=>x.sc,val:x=>(x.R.find(r=>r[0]==='값')||[0,0])[1]*.6+(x.R.find(r=>r[0]==='이익')||[0,0])[1]*.4,grow:x=>(x.R.find(r=>r[0]==='성장')||[0,0])[1],whale:x=>(x.R.find(r=>r[0]==='큰손')||[0,-1])[1]}[sort||'all'];
  L.sort((a,b)=>key(b)-key(a));const top=L.slice(0,30);
  const why=x=>x.R.filter(r=>r[0]!=='뉴스 분위기'||NS[x.o.q]).map(r=>({'값':'💲','성장':'📈','이익':'💰','큰손':'🐋','뉴스 분위기':'📰','주가 흐름':'〰'})[r[0]]+' '+r[2].split(' — ')[0].replace(/\s*\(.*\)$/,'')).slice(0,3).join(' · ');
  return {top,html:`<div class="cbrk"><div class="cbsorts">${[['all','종합'],['val','저평가'],['grow','성장'],['whale','큰손']].map(([k,l])=>`<button data-rks="${k}" class="${(sort||'all')===k?'on':''}">${l}</button>`).join('')}</div>
   <p class="glfine" style="margin:4px 0 8px">세계 100대 회사와 우리나라 대기업 ${L.length}곳을 같은 잣대로 점수 매긴 순서예요. 값(PER로 본 저평가) 30% · 성장 25% · 이익 20% · 큰손 15% · 뉴스 10%. 참고 자료일 뿐 사라는 추천이 아니에요.</p>
   ${top.map((x,n)=>`<div class="cbrow"><button class="glli cbli" data-${x.k.slice(0,2)==='co'?'co':'kr'}="${x.k.slice(2)}"><em>${n+1}</em><span>${E(x.nm)}<small>${E(why(x))}</small></span><b class="cbsc ${x.sc>=65?'up':x.sc<45?'dn':''}" data-rkx="${x.k}" title="눌러서 점수 풀이 보기">${Math.round(x.sc)}점 ▾</b></button><div class="cbexp" id="rkx-${x.k}" hidden>${explain(x)}</div></div>`).join('')}
   <p class="glfine">자료: companiesmarketcap.com(재무·PER, 12/18), SEC 13F(큰손, 9월 말 기준), 구글 뉴스(최근 3일, 한 번 열어 본 회사만). 매일 화면을 열 때 다시 계산해요.</p></div>`}}
window.CB.rankHtml=rankHtml;window.CB.newsTop=newsTop;window.CB.ENC=ENC;

})();
