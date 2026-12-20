/* 🤖 AI › 📡 SOD 닮은 채널: SOD와 비슷한 유튜브 채널(한국·해외)의 영상 제목을 전부 훑어
   ① 여러 채널이 같이 꼽은 회사(겹친 채널 수 순)  ② 누가 잘 맞혔나(영상 뒤 주가로 채점)  ③ 추천 채널 목록(구독 여부·구독자 수)
   자료: econ/news/peer.json(채널·언급 영상), econ/news/peer-px.json(영상 뒤 주가, 매일 자동). 사라는 추천 아님. */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={g:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let D=null,PX=null,V=LS.g('peer-v','ov'),PER=LS.g('peer-per','365'),HZ=LS.g('peer-hz',1),OPEN=null,COPEN=null,LIM=50,OSO=LS.g('peer-sort',{k:'nc',d:-1}),ONLY=LS.g('peer-only','all'),MINCH=2,PICK=new Set(LS.g('peer-pick',[]));
const okCh=k=>ONLY==='kr'?CH(k).kr:ONLY==='gl'?!CH(k).kr:ONLY==='pick'?(PICK.size?PICK.has(k):true):true;
const TN={rec:'👍 좋게',neu:'😐 중립',bad:'⚠️ 걱정'};
const HZN=['1개월','3개월','6개월','1년','오늘까지'];
async function load(){if(D)return D;const t=Math.floor(Date.now()/3e5);try{D=await fetch('econ/news/peer.json?t='+t).then(r=>r.ok?r.json():null)}catch(e){D=null}try{PX=await fetch('econ/news/peer-px.json?t='+t).then(r=>r.ok?r.json():null)}catch(e){PX=null}return D}
const today=()=>new Date().toISOString().slice(0,10);
function since(){if(PER==='all')return'0000';const d=new Date();d.setDate(d.getDate()-(+PER));return d.toISOString().slice(0,10)}
const CH=k=>(D.chs.find(c=>c.k===k)||{name:k});
const chName=k=>{const c=CH(k);return c.short||c.name};
const subsTxt=v=>v==null?'—':v>=1?(v>=100?Math.round(v):v)+'만':Math.round(v*10)/10*10000+'명';
const pc=v=>v==null?'<span class="prna">—</span>':`<b class="${v>=0?'up':'dn'}">${v>=0?'+':''}${v.toFixed(1)}%</b>`;
function ret(co,v){const e=PX&&PX.ev&&PX.ev[co]&&PX.ev[co][v];return e?{r:e[HZ],b:e[HZ+5]}:null}
/* 회사별로 모으기: 기간 안 언급 영상 */
function overlap(){const s=since(),L=[];
 for(const [n,c] of Object.entries(D.co)){const chs={};let nv=0;const tone={rec:0,neu:0,bad:0};
  for(const [k,vs] of Object.entries(c.ch)){if(!okCh(k))continue;const w=vs.filter(v=>v[1]>=s);if(!w.length)continue;chs[k]=w;nv+=w.length;w.forEach(v=>tone[v[3]]++)}
  const nc=Object.keys(chs).length;if(!nc)continue;
  if(ONLY==='sod'&&!chs.sod)continue;
  let rs=[];for(const vs of Object.values(chs))for(const v of vs){const r=ret(n,v[0]);if(r&&r.r!=null)rs.push(r.r)}
  L.push({n,tk:c.tk,cat:c.cat,chs,nc,nv,tone,avg:rs.length?rs.reduce((a,b)=>a+b,0)/rs.length:null,nr:rs.length,last:Object.values(chs).flat().map(v=>v[1]).sort().pop()})}
 {const K={nc:o=>o.nc*1e5+o.nv,nv:o=>o.nv,last:o=>o.last||'',avg:o=>o.avg==null?-1e9*OSO.d:o.avg,name:o=>o.n}[OSO.k];L.sort((a,b)=>{const x=K(a),y=K(b);return(typeof x==='number'?x-y:String(x).localeCompare(String(y),'ko'))*OSO.d})}return L}
function chips(o){return Object.keys(o.chs).sort((a,b)=>o.chs[b].length-o.chs[a].length).map(k=>`<span class="prchip${k==='sod'?' prsod':''}${CH(k).kr?'':' prgl'}" title="${E(CH(k).name)} · ${o.chs[k].length}개 영상">${E(chName(k))} <i>${o.chs[k].length}</i></span>`).join('')}
function toneBar(t){const n=t.rec+t.neu+t.bad||1;return`<span class="prtone" title="영상 제목 말투: 좋게 ${t.rec} · 중립 ${t.neu} · 걱정 ${t.bad}"><i class="r" style="width:${t.rec/n*100}%"></i><i class="n" style="width:${t.neu/n*100}%"></i><i class="b" style="width:${t.bad/n*100}%"></i></span>`}
function vidLi(co,v,k){const r=ret(co,v[0]);return`<li><a href="https://www.youtube.com/watch?v=${E(v[0])}" target="_blank" rel="noopener"><b>${E(v[1])}${v[4]?'<sup title="올린 날짜는 유튜브의 \'N개월 전\' 표시로 추정(±2주~1개월)">≈</sup>':''}</b> ${E(v[2])}</a> <em class="t-${v[3]}">${TN[v[3]]}</em>${r?` <span class="prr">${HZN[HZ]} 뒤 ${pc(r.r)}<small> 시장 ${r.b==null?'—':(r.b>=0?'+':'')+r.b.toFixed(1)+'%'}</small></span>`:''}${k?` <small class="prwho">${E(chName(k))}</small>`:''}</li>`}
function ovUI(){const L=overlap();const top=L.filter(o=>o.nc>=MINCH);const mx=Math.max(...L.map(o=>o.nc),1);
 const nCh=D.chs.length;
 return`<div class="whty">${[['90','최근 3개월'],['180','6개월'],['365','1년'],['all','전체']].map(([k,n])=>`<button data-per="${k}" class="${PER===k?'on':''}">${n}</button>`).join('')}
 <span class="prsep"></span>${[['all','전체 채널'],['pick',`📌 내가 고른 채널${PICK.size?' '+PICK.size+'개':''}`],['sod','SOD도 꼽은 것만'],['kr','한국 채널'],['gl','해외 채널']].map(([k,n])=>`<button data-only="${k}" class="${ONLY===k?'on':''}">${n}</button>`).join('')}</div>
 <div class="sfbar"><span class="sflab">정렬</span>${[['nc','꼽은 채널 많은'],['nv','영상 많은'],['last','최근 언급'],['avg',HZN[HZ]+' 뒤 수익'],['name','가나다']].map(([k,n])=>`<button data-osk="${k}" class="${OSO.k===k?'on':''}">${n} 순${OSO.k===k?`<i>${OSO.d<0?'▼':'▲'}</i>`:''}</button>`).join('')}</div>
 <div class="prcount"><b>총 ${L.length}곳</b><span>채널 ${MINCH}개 이상이 같이 꼽음 <b>${top.length}곳</b></span><span>1개 채널만 <b>${L.length-top.length}곳</b></span><span>지금 보이는 것 <b>1~${Math.min(LIM,L.length)}위</b></span></div>
 <p class="prlead">막대 = 몇 개 채널이 꼽았나(최대 ${nCh}개 채널). 줄을 누르면 채널별 영상과 그 뒤 주가가 열리고, 회사 이름을 누르면 차트가 떠요.</p>
 <div class="prlist">${L.slice(0,LIM).map((o,i)=>`<details class="prco" data-n="${E(o.n)}"${OPEN===o.n?' open':''}><summary><b class="prrk">${i+1}</b>
 <div class="prn"><a href="#" class="prnm" data-c="${E(o.n)}">${E(o.n)}</a><small>${E(o.tk||'')}${o.cat?' · '+E(o.cat):''} · 최근 ${E(o.last||'')}</small><div class="prchips">${chips(o)}</div></div>
 <div class="prbarw"><span class="prbar"><i style="width:${o.nc/mx*100}%"></i></span><b>${o.nc}개 채널</b><small>영상 ${o.nv}개</small>${toneBar(o.tone)}</div>
 <div class="prm"><small>${HZN[HZ]} 뒤 평균</small>${o.nr?pc(o.avg):'<span class="prna">'+(o.tk==='비상장'?'비상장':'계산 중')+'</span>'}${o.nr?`<small>${o.nr}건</small>`:''}</div></summary>
 <div class="prd"><div class="prdsum">채널 <b>${o.nc}개</b> · 영상 <b>${o.nv}개</b> · 좋게 ${o.tone.rec} · 중립 ${o.tone.neu} · 걱정 ${o.tone.bad}${o.nr?` · 주가 채점 ${o.nr}건`:''}</div>${Object.keys(o.chs).sort((a,b)=>o.chs[b].length-o.chs[a].length).map(k=>`<div class="prchv"><h5>${E(CH(k).name)} <small>${o.chs[k].length}개 영상</small></h5><ul>${o.chs[k].slice(0,6).map(v=>vidLi(o.n,v)).join('')}</ul>${o.chs[k].length>6?`<details class="prmore"><summary>나머지 ${o.chs[k].length-6}개 더 보기</summary><ul>${o.chs[k].slice(6).map(v=>vidLi(o.n,v)).join('')}</ul></details>`:''}</div>`).join('')}</div></details>`).join('')||'<div class="t2empty">이 기간에 맞는 회사가 없어요</div>'}</div>
 ${L.length>LIM?`<div class="prpage"><button data-lim="${LIM+50}">50곳 더 보기 (남은 ${L.length-LIM}곳)</button><button data-lim="9999">전부 보기 (${L.length}곳)</button></div>`:L.length>50?`<div class="prpage"><button data-lim="50">처음 50곳만 보기</button></div>`:''}`}
/* 채널별 채점: 좋게 말한 영상 뒤 오르면 맞음, 걱정한 영상 뒤 내리면 맞음 */
function score(k){const S={rec:[],bad:[],neu:[],all:[]};
 for(const [n,c] of Object.entries(D.co)){const vs=c.ch[k];if(!vs)continue;for(const v of vs){const r=ret(n,v[0]);if(!r||r.r==null)continue;const x={n,v,r:r.r,b:r.b};S[v[3]].push(x);S.all.push(x)}}
 const avg=a=>a.length?a.reduce((s,x)=>s+x.r,0)/a.length:null,bavg=a=>{const b=a.filter(x=>x.b!=null);return b.length?b.reduce((s,x)=>s+x.b,0)/b.length:null};
 const recUp=S.rec.filter(x=>x.r>0).length,badDn=S.bad.filter(x=>x.r<=0).length,nt=S.rec.length+S.bad.length;
 const beat=S.all.filter(x=>x.b!=null&&x.r>x.b).length,nb=S.all.filter(x=>x.b!=null).length;
 return{k,S,hit:nt?(recUp+badDn)/nt*100:null,nt,recUp,badDn,recN:S.rec.length,badN:S.bad.length,recAvg:avg(S.rec),recB:bavg(S.rec),allAvg:avg(S.all),allB:bavg(S.all),beat:nb?beat/nb*100:null,nb}}
function hitUI(){if(!PX||!PX.ev)return`<div class="t2empty">주가 채점 자료를 만드는 중이에요(매시간 자동 작업이 Yahoo Finance 주가를 받아 채워요). 잠시 뒤 다시 열어 주세요.</div>`;
 const R=D.chs.filter(c=>okCh(c.k)).map(c=>score(c.k)).filter(r=>r.S.all.length);const big=r=>r.nt>=15?1:0;R.sort((a,b)=>big(b)-big(a)||(b.hit==null?-1:b.hit)-(a.hit==null?-1:a.hit));
 const bar=v=>v==null?'':`<span class="prhb"><i style="width:${Math.max(2,v)}%" class="${v>=50?'up':'dn'}"></i></span>`;
 const f=v=>v==null?'—':(v>=0?'+':'')+v.toFixed(1)+'%';
 return`<div class="whty">${HZN.map((h,i)=>`<button data-hz="${i}" class="${HZ===i?'on':''}">${h} 뒤</button>`).join('')}<span class="prsep"></span>${[['all','전체 채널'],['pick',`📌 내가 고른 채널${PICK.size?' '+PICK.size+'개':''}`],['kr','한국'],['gl','해외']].map(([k,n])=>`<button data-only="${k}" class="${ONLY===k?'on':''}">${n}</button>`).join('')}</div>
 <p class="prlead">🎯 <b>적중률</b> = 제목이 좋게 말한 영상 뒤 주가가 <b class="up">오르고</b>, 걱정한 영상 뒤 <b class="dn">내린</b> 비율(${HZN[HZ]} 뒤, 50%보다 높으면 동전 던지기보다 잘 맞힌 것). 채점 15건 이상 채널을 위에, 적은 채널은 아래에 놓았어요. 줄을 누르면 그 채널의 가장 잘 맞힌·틀린 영상이 나와요.</p>
 <div class="prcount"><b>총 ${R.length}개 채널 채점</b><span>15건 이상(믿을 만함) <b>${R.filter(r=>r.nt>=15).length}개</b></span><span>15건 미만 <b>${R.filter(r=>r.nt<15).length}개</b></span><span>채점할 영상 없는 채널 <b>${D.chs.filter(c=>okCh(c.k)).length-R.length}개</b></span><span>채점한 영상 <b>${R.reduce((a,r)=>a+r.S.all.length,0).toLocaleString()}건</b></span></div>
 <div class="prhit">${R.map((r,i)=>{const c=CH(r.k);return`<details class="prhr" data-k="${E(r.k)}"${COPEN===r.k?' open':''}><summary><b class="prrk">${i+1}</b>
 <div class="prn"><b>${E(c.name)}</b><small>${E(c.cty||'')} · ${E(c.kind||'')} · 구독자 ${subsTxt(c.subs)}${c.sub?' · ⭐ 대표 구독 중':''}</small></div>
 <div class="prm big"><small>적중률</small>${r.hit==null?'<span class="prna">—</span>':`<b class="${r.hit>=50?'up':'dn'}">${r.hit.toFixed(0)}%</b>`}${bar(r.hit)}<small>${r.nt}건 채점${r.nt<15?' · <b class="prfew">표본 적음</b>':''}</small></div>
 <div class="prm"><small>👍 좋게 말한 뒤 오름</small><b>${r.recN?Math.round(r.recUp/r.recN*100)+'%':'—'}</b><small>${r.recUp}/${r.recN} · 평균 ${f(r.recAvg)} (시장 ${f(r.recB)})</small></div>
 <div class="prm"><small>⚠️ 걱정한 뒤 내림</small><b>${r.badN?Math.round(r.badDn/r.badN*100)+'%':'—'}</b><small>${r.badDn}/${r.badN}</small></div>
 <div class="prm"><small>언급 종목 전체가 시장보다 나음</small><b>${r.beat==null?'—':r.beat.toFixed(0)+'%'}</b><small>평균 ${f(r.allAvg)} · 시장 ${f(r.allB)} · ${r.S.all.length}건</small></div></summary>
 <div class="prd">${(()=>{const sc=[...r.S.rec.map(x=>Object.assign({ok:x.r>0},x)),...r.S.bad.map(x=>Object.assign({ok:x.r<=0},x))];const good=sc.filter(x=>x.ok).sort((a,b)=>Math.abs(b.r)-Math.abs(a.r)).slice(0,6),bad=sc.filter(x=>!x.ok).sort((a,b)=>Math.abs(b.r)-Math.abs(a.r)).slice(0,6);
 const li=x=>`<li><a href="#" class="prnm" data-c="${E(x.n)}">${E(x.n)}</a> ${vidLi(x.n,x.v).replace(/^<li>|<\/li>$/g,'')}</li>`;
 return`<div class="prgrid"><div><h5>✅ 잘 맞힌 영상</h5><ul>${good.map(li).join('')||'<li class="prna">아직 없음</li>'}</ul></div><div><h5>❌ 틀린 영상</h5><ul>${bad.map(li).join('')||'<li class="prna">아직 없음</li>'}</ul></div></div>`})()}</div></details>`}).join('')}</div>
 <p class="t2fine">채점 방법: 영상이 올라온 날(한국·아시아 주식은 다음 거래일) 종가에 샀다고 치고 ${HZN[HZ]} 뒤 종가와 비교했어요. "좋게/걱정" 말투는 영상 <b>제목</b>의 단어(급등·수혜·기회 / 위기·폭락·경고 등)로 자동 판단해서 틀릴 수 있어요. 해외·옛 영상 날짜는 유튜브의 "N개월 전" 표시로 추정해 ±2주~1개월 오차가 있어요. 주가: ${E(PX.src||'')} · ${E(PX.at||'')} 기준. 과거 결과가 앞으로를 보장하지 않으며, 공부용이지 사라·팔아라 추천이 아니에요.</p>`}
function chUI(){const sod=CH('sod');const row=c=>`<div class="prchr${c.sub?' sub':''}"><button class="prpick${PICK.has(c.k)?' on':''}" data-pk="${E(c.k)}" title="고르면 🔥·🎯 화면에서 '📌 내가 고른 채널'로 이 채널만 볼 수 있어요">${PICK.has(c.k)?'📌 고름':'＋ 고르기'}</button><div class="prn"><a href="https://www.youtube.com/channel/${E(c.id)}" target="_blank" rel="noopener"><b>${E(c.name)}</b></a><small>${E(c.cty||'')} · ${E(c.kind||'')}</small><span class="prwhy">${E(c.why||'')}</span></div>
 <div class="prm"><small>구독자</small><b>${subsTxt(c.subs)}</b></div>
 <div class="prm"><small>대표 구독</small><b>${c.sub?'⭐ 구독 중':'<span class="prna">안 함</span>'}</b></div>
 <div class="prm"><small>SOD와 겹치는 회사</small><b>${c.ov==null?'—':c.ov+'%'}</b><small>SOD 상위 30곳 중</small></div><div class="prm"><small>분석한 영상</small><b>${(c.n||0).toLocaleString()}개</b><small>${E(c.oldest||'')}부터 · 회사 언급 ${c.nh}개</small></div></div>`;
 const gg=c=>c.k==='sod'?'base':(c.g||'core');const G=[['base','🎯 기준 채널(SOD)'],['core','🔬 SOD 닮은 기술·반도체 채널'],['rec','➕ 더 추천하는 채널(AI·기술·해외)'],['sub','⭐ 대표가 구독하는 경제 유튜버']];
 const all=D.chs;const subN=all.filter(c=>c.sub).length;
 return`<p class="prlead">📺 SOD(구독자 ${subsTxt(sod.subs)})와 다른 <b>${all.length-1}개</b> 채널 영상 제목을 모두 훑었어요. 이 중 대표가 구독 중인 곳 <b>${subN}개</b>(⭐, 대표 유튜브 구독 ${D.nsub||530}개와 대조). <b>＋ 고르기</b>를 누르면 🔥·🎯 화면에서 "📌 내가 고른 채널"로 그 채널들만 비교돼요. 채널 이름을 누르면 유튜브로 가요.</p>
 <div class="prcount"><b>총 ${all.length}개 채널</b>${G.map(([g,h])=>`<span>${h.split(' ').slice(1).join(' ')} <b>${all.filter(c=>gg(c)===g).length}개</b></span>`).join('')}<span>⭐ 구독 중 <b>${subN}개</b></span><span>📌 고름 <b>${PICK.size}개</b></span></div>
 <div class="whty"><button data-pkall="1">고른 것 모두 지우기</button><button data-pkcore="1">SOD 닮은 채널만 고르기</button><button data-pksub="1">내 구독 채널만 고르기</button></div>
 ${G.map(([g,h])=>{const L=all.filter(c=>gg(c)===g);return L.length?`<h4 class="prh">${h} <small>${L.length}개</small></h4>${L.map(row).join('')}`:''}).join('')}`}
async function ui(el){await load();if(!D){el.innerHTML='<div class="t2empty">자료를 불러오지 못했어요</div>';return}
 el.innerHTML=`<section class="t2card prwrap"><h3>📡 SOD 닮은 채널 <small>${E(D.at)} 기준 · 주가 채점 ${E((PX&&PX.at)||'계산 중')} · 매일 자동</small></h3>
 ${(()=>{const sod=CH('sod'),nCo=Object.keys(D.co).length,multi=Object.values(D.co).filter(c=>Object.keys(c.ch).length>=2).length,nEv=PX&&PX.ev?Object.values(PX.ev).reduce((a,e)=>a+Object.keys(e).length,0):0;
 return`<p class="prcopy">유튜버 <b>${D.chs.length}명</b>이 꼽은 회사 <b>${nCo}곳</b>, 누가 맞혔나 채점</p>
 <div class="prkpi"><button data-v="ch"><small>분석한 채널</small><b>${D.chs.length}개</b><em>SOD 1 + 닮은 채널 ${D.chs.filter(c=>c.g==='core').length-1} + 추천 ${D.chs.filter(c=>c.g==='rec').length} + 구독 경제 ${D.chs.filter(c=>c.g==='sub').length}</em></button>
 <button data-v="ch"><small>훑은 영상 제목</small><b>${(D.nv+(sod.n||0)).toLocaleString()}개</b><em>다른 채널 ${D.nv.toLocaleString()} + SOD ${(sod.n||0).toLocaleString()}</em></button>
 <button data-v="ov"><small>언급된 회사</small><b>${nCo}곳</b><em>2개 채널 이상 ${multi}곳 · 전체 기간</em></button>
 <button data-v="hit"><small>주가로 채점한 언급</small><b>${nEv?nEv.toLocaleString()+'건':'계산 중'}</b><em>영상 뒤 1·3·6·12개월 주가</em></button></div>`})()}
 <div class="whty prtabs">${[['ov','🔥 같이 꼽은 회사'],['hit','🎯 누가 잘 맞혔나'],['ch','📺 채널 목록·고르기']].map(([k,n])=>`<button data-v="${k}" class="${V===k?'on':''}">${n}</button>`).join('')}</div>
 ${V==='hit'?hitUI():V==='ch'?chUI():ovUI()}
 ${V==='ov'?`<p class="t2fine">찾는 법: 각 채널 영상 제목에서 회사 이름(한국어·영어, 227곳 사전)을 찾았어요. 출연자 소속(예: "○○증권 센터장")은 빼고 셌어요. 영상 설명·자막은 아직 안 읽었어요(유튜브가 서버 접속을 막아서) — SOD만 자막까지 읽은 결과예요. ≈ 표시 날짜는 추정이에요.</p>`:''}</section>`;
 el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{V=b.dataset.v;LS.s('peer-v',V);ui(el)});
 el.querySelectorAll('[data-osk]').forEach(b=>b.onclick=()=>{const k=b.dataset.osk;OSO=OSO.k===k?{k,d:-OSO.d}:{k,d:k==='name'?1:-1};LS.s('peer-sort',OSO);LIM=50;ui(el)});
 el.querySelectorAll('[data-lim]').forEach(b=>b.onclick=()=>{LIM=+b.dataset.lim;ui(el)});
 el.querySelectorAll('[data-per]').forEach(b=>b.onclick=()=>{LIM=50;PER=b.dataset.per;LS.s('peer-per',PER);ui(el)});
 el.querySelectorAll('[data-only]').forEach(b=>b.onclick=()=>{LIM=50;ONLY=b.dataset.only;LS.s('peer-only',ONLY);ui(el)});
 const savePick=()=>{LS.s('peer-pick',[...PICK]);ui(el)};
 el.querySelectorAll('[data-pk]').forEach(b=>b.onclick=()=>{const k=b.dataset.pk;PICK.has(k)?PICK.delete(k):PICK.add(k);savePick()});
 el.querySelectorAll('[data-pkall]').forEach(b=>b.onclick=()=>{PICK.clear();savePick()});
 el.querySelectorAll('[data-pkcore]').forEach(b=>b.onclick=()=>{PICK=new Set(D.chs.filter(c=>(c.g||'core')==='core').map(c=>c.k));savePick()});
 el.querySelectorAll('[data-pksub]').forEach(b=>b.onclick=()=>{PICK=new Set(D.chs.filter(c=>c.sub).map(c=>c.k));savePick()});
 el.querySelectorAll('[data-hz]').forEach(b=>b.onclick=()=>{HZ=+b.dataset.hz;LS.s('peer-hz',HZ);ui(el)});
 el.querySelectorAll('.prnm').forEach(a=>a.onclick=e=>{e.preventDefault();e.stopPropagation();const n=a.dataset.c,c=D.co[n];if(window.SOD&&SOD.chart)SOD.chart({n,tk:c&&c.tk})});
 el.querySelectorAll('details.prco').forEach(d=>d.ontoggle=()=>{if(d.open){OPEN=d.dataset.n;el.querySelectorAll('details.prco[open]').forEach(x=>{if(x!==d)x.open=false})}});
 el.querySelectorAll('details.prhr').forEach(d=>d.ontoggle=()=>{if(d.open){COPEN=d.dataset.k;el.querySelectorAll('details.prhr[open]').forEach(x=>{if(x!==d)x.open=false})}});
}
{const st=document.createElement('style');st.textContent=`.prwrap h3{display:block!important}.prwrap h3 small{display:block;font-weight:400;color:#8b95a1;font-size:13px;margin-top:4px}
.prtabs button{font-weight:700}.prsep{display:inline-block;width:1px;height:18px;background:#e5e8eb;margin:0 4px}.prlead{color:#333d4b;font-size:15px;line-height:1.6;margin:8px 0}
.prwrap .up{color:#f04452}.prwrap .dn{color:#3182f6}.prna{color:#b0b8c1}
.prco,.prhr{border-top:1px solid #f2f4f6}.prco>summary,.prhr>summary{list-style:none;display:flex;align-items:center;gap:12px;padding:10px 4px;cursor:pointer;flex-wrap:wrap}.prco>summary::-webkit-details-marker,.prhr>summary::-webkit-details-marker{display:none}
.prrk{width:26px;text-align:center;color:#8b95a1}.prn{flex:1 1 260px;min-width:0;display:flex;flex-direction:column;gap:3px;align-self:center}.prn small{color:#8b95a1;font-size:12px}
.prnm{font-weight:800;font-size:16px;color:#191f28;text-decoration:none;border-bottom:1px dashed #b0b8c1;align-self:flex-start}.prnm:hover{color:#3182f6}
.prchips{display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start;align-content:flex-start}.prchip{display:inline-block;line-height:1.5;font-size:12px;padding:2px 8px;border-radius:999px;background:#e8f3ff;color:#1b64da}.prchip.prgl{background:#f3f0ff;color:#6741d9}.prchip.prsod{background:#fff0f0;color:#e03131;font-weight:700}.prchip i{font-style:normal;opacity:.7}
.prbarw{width:170px;display:flex;flex-direction:column;gap:3px}.prbar{display:block;height:10px;background:#f2f4f6;border-radius:5px;overflow:hidden}.prbar i{display:block;height:100%;background:#ff6b00;border-radius:5px}.prbarw b{font-size:15px}.prbarw small{color:#8b95a1;font-size:12px}
.prtone{display:flex;height:6px;border-radius:3px;overflow:hidden;background:#f2f4f6}.prtone i{display:block;height:100%}.prtone .r{background:#f04452}.prtone .n{background:#c5ccd3}.prtone .b{background:#3182f6}
.prm{display:flex;flex-direction:column;min-width:96px;font-size:14px}.prm small{color:#8b95a1;font-size:12px}.prm.big b{font-size:24px}
.prhb{display:block;width:90px;height:6px;background:#f2f4f6;border-radius:3px;overflow:hidden}.prhb i{display:block;height:100%}.prhb i.up{background:#f04452}.prhb i.dn{background:#3182f6}
.prd{padding:4px 4px 14px 38px;display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px}.prchv,.prgrid>div{background:#f9fafb;border-radius:14px;padding:10px 12px}.prgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;grid-column:1/-1}
.prd h5{margin:0 0 6px;font-size:14px}.prd h5 small{color:#8b95a1;font-weight:400}.prd ul{list-style:none;padding:0;margin:0}.prd li{padding:5px 0;border-bottom:1px solid #eef0f3;font-size:13px;line-height:1.5}
.prd li a{color:#191f28;text-decoration:none}.prd li a:hover{color:#3182f6}.prd li b{color:#8b95a1;font-weight:500;margin-right:4px}.prd li em{font-style:normal;font-size:11px;margin-left:4px}
.t-rec{color:#f04452}.t-bad{color:#3182f6}.t-neu{color:#8b95a1}.prr{font-size:12px;margin-left:4px}.prr small{color:#8b95a1}.prwho{color:#6b7684}.prmore summary{cursor:pointer;color:#3182f6;font-size:12px;margin-top:4px}
.prchr{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:10px 4px;border-top:1px solid #f2f4f6}.prchr.sub{background:#fffbe6}.prchr .prn a{color:#191f28;text-decoration:none}.prchr .prn a:hover{color:#3182f6}.prwhy{font-size:14px;color:#4e5968}
.prh{margin:16px 0 4px;font-size:16px}.sfbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}.sflab{font-size:12px;color:#8b95a1;margin-right:2px}.sfbar button{all:unset;cursor:pointer;font-size:13px;font-weight:700;padding:6px 12px;border-radius:999px;border:1px solid #e5e8eb;color:#4e5968}.sfbar button.on{background:#191f28;border-color:#191f28;color:#fff}.sfbar button i{font-style:normal;margin-left:4px}
.prcopy{font-size:22px;font-weight:800;color:#191f28;margin:6px 0 10px;line-height:1.35}.prcopy b{color:#3182f6}
.prkpi{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:0 0 12px}.prkpi button{all:unset;cursor:pointer;background:#f9fafb;border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:2px;border:1px solid transparent}.prkpi button:hover{border-color:#3182f6}.prkpi small{color:#6b7684;font-size:12px}.prkpi b{font-size:24px;color:#191f28}.prkpi em{font-style:normal;color:#8b95a1;font-size:12px;line-height:1.4}
.prcount{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;background:#f2f8ff;border-radius:12px;padding:10px 14px;margin:8px 0;font-size:13px;color:#4e5968}.prcount>b{font-size:16px;color:#191f28;margin-right:4px}.prcount span b{color:#1b64da}
.prpage{display:flex;gap:8px;justify-content:center;margin:12px 0}.prpage button{all:unset;cursor:pointer;padding:10px 18px;border-radius:12px;background:#e8f3ff;color:#1b64da;font-weight:700;font-size:14px}
.prdsum{grid-column:1/-1;font-size:13px;color:#4e5968}.prdsum b{color:#191f28}.prh small{color:#8b95a1;font-weight:400}.prpick{all:unset;cursor:pointer;font-size:13px;padding:4px 10px;border-radius:999px;border:1px solid #d1d6db;color:#4e5968;white-space:nowrap}.prpick.on{background:#3182f6;border-color:#3182f6;color:#fff;font-weight:700}.prfew{color:#f59f00;font-weight:700}
@media(max-width:760px){.prkpi{grid-template-columns:1fr 1fr}.prkpi b{font-size:20px}.prcopy{font-size:18px}.prd{padding-left:4px;grid-template-columns:1fr}.prgrid{grid-template-columns:1fr}.prbarw{width:120px}.prn{min-width:0;flex-basis:100%}}
body.mob .prkpi{grid-template-columns:1fr 1fr}body.mob .prd{padding-left:4px;grid-template-columns:1fr}body.mob .prgrid{grid-template-columns:1fr}body.mob .prn{flex-basis:100%}`;document.head.appendChild(st)}
/* 다른 화면(주식 › 유튜버 추천 등)에서 쓰는 도구: await PEER.load() → {D,PX}; PEER.channels() → 채널 목록; PEER.score(키, 기간0~4) → 적중률; PEER.mentions(키) → [{n,tk,v,d,t,tone,est,r:[1·3·6·12개월·오늘 수익률],b:[같은 기간 시장]}] */
window.PEER={ui,load:async()=>{await load();return{D,PX}},channels:()=>D?D.chs:[],score:(k,h)=>{const o=HZ;if(h!=null)HZ=h;const r=score(k);HZ=o;return r},mentions:k=>{if(!D)return[];const L=[];for(const [n,c] of Object.entries(D.co)){for(const v of (c.ch[k]||[])){const e=PX&&PX.ev&&PX.ev[n]&&PX.ev[n][v[0]];L.push({n,tk:c.tk,v:v[0],d:v[1],t:v[2],tone:v[3],est:v[4],r:e?e.slice(0,5):null,b:e?e.slice(5):null})}}return L.sort((a,b)=>b.d.localeCompare(a.d))}};
})();
