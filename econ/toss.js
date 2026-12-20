/* 바른몸 경제 보기 — 쉬운 화면 (12/17 저녁, 대표 요청 "토스처럼 제대로, 쉽게")
   한 화면에 한 가지 · 큰 숫자 · 쉬운 말 · 복잡한 것(호가·지표·HTS)은 "더보기"/"전문가 화면" 안으로.
   엔진(시세·연습 계좌·되돌려 보기)은 trade.js 것을 그대로 씀. 모든 주문은 연습(가짜 돈). */
(function(){
const X=window.TRX;if(!X)return;
const {C,CA,SA,trade,coinInit,coinStop,coinWs,loadCandles,srows,slast,SN,FEE_C,FEE_S,loadYo,ihTot,bj,LS,N,PX,E,B,botStart,STR,backtest,BP,toast,sfmt,YO}=X;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const T={cs:LS.get('t2-cs','KRW-BTC'),ss:LS.get('t2-ss','005930.KS'),cper:LS.get('t2-cper','1d'),sper:LS.get('t2-sper','3m'),cq:'',sq:'',cl:'all',sl:'all',tm:[],cd:null,cdk:''};
const stopT=()=>{T.tm.forEach(clearInterval);T.tm=[]};
const won=v=>v==null||!isFinite(v)?'—':N(Math.round(v))+'원';
const sg=v=>v>0?'+':'';
const UP=v=>v>0?'up':v<0?'dn':'';
const pc=v=>v==null||!isFinite(v)?'':sg(v)+N(v,2)+'%';
const AV=(nm,key)=>{const s=String(key||nm);let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;const ch=String(nm||'?').replace(/^[^가-힣A-Za-z0-9]+/,'').slice(0,1).toUpperCase();return`<span class="av" style="background:hsl(${h},75%,94%);color:hsl(${h},55%,38%)">${E(ch)}</span>`};
const cName=m=>C.names[m]||m.slice(4);
const isK=s=>/\.K[SQ]$/.test(s);
const TAX=()=>X.tax();

/* ---------- 선 그래프 (토스식) ---------- */
function line(pts,w,h){if(!pts||pts.length<2)return'<div class="t2empty">그래프 자료를 불러오는 중이에요</div>';
  const W=Math.max(280,Math.round(w||700)),H=h||240,T0=26,B0=26,cs=pts.map(p=>p.c),lo=Math.min(...cs),hi=Math.max(...cs),rg=(hi-lo)||hi*0.01||1;
  const x=i=>(i/(pts.length-1))*(W-2)+1,y=v=>T0+(1-(v-lo)/rg)*(H-T0-B0);const up=cs[cs.length-1]>=cs[0],col=up?'#f04452':'#3182f6';
  const d=pts.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(p.c).toFixed(1)).join('');const ih=cs.indexOf(hi),il=cs.indexOf(lo);
  const lab=(i,v,t,dy)=>{const xx=x(i),an=xx<70?'start':xx>W-70?'end':'middle';return`<text x="${xx}" y="${y(v)+dy}" text-anchor="${an}" class="t2cl">${t} ${PX(v)}</text>`};
  return`<svg viewBox="0 0 ${W} ${H}" class="t2svg" data-w="${W}"><defs><linearGradient id="t2g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".16"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
   <path d="${d}L${x(pts.length-1)} ${H-B0}L1 ${H-B0}Z" fill="url(#t2g)"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" class="t2ln"/>
   ${lab(ih,hi,'최고',-9)}${lab(il,lo,'최저',18)}<circle cx="${x(pts.length-1)}" cy="${y(cs[cs.length-1])}" r="4" fill="${col}" class="t2dot"/>
   <g class="t2x" style="display:none"><line y1="${T0-6}" y2="${H-B0}" stroke="#b0b8c1" stroke-dasharray="3 3"/><circle r="5" fill="${col}" stroke="#fff" stroke-width="2"/></g></svg><div class="t2tip" style="display:none"></div>`}
function bindLine(box,pts){const sv=box.querySelector('svg.t2svg');if(!sv)return;const g=sv.querySelector('.t2x'),tip=box.querySelector('.t2tip'),W=+sv.dataset.w,H=sv.viewBox.baseVal.height,cs=pts.map(p=>p.c),lo=Math.min(...cs),hi=Math.max(...cs),rg=(hi-lo)||hi*0.01||1;
  const mv=e=>{const r=sv.getBoundingClientRect();const cx=(e.touches?e.touches[0].clientX:e.clientX)-r.left;const i=Math.max(0,Math.min(pts.length-1,Math.round(cx/r.width*(pts.length-1))));const xx=i/(pts.length-1)*(W-2)+1,yy=26+(1-(pts[i].c-lo)/rg)*(H-52);
    g.style.display='';g.querySelector('line').setAttribute('x1',xx);g.querySelector('line').setAttribute('x2',xx);g.querySelector('circle').setAttribute('cx',xx);g.querySelector('circle').setAttribute('cy',yy);
    tip.style.display='';tip.innerHTML=`<b>${PX(pts[i].c)}원</b><span>${E(pts[i].lab||'')}</span>`;const px=xx/W*r.width;tip.style.left=Math.max(0,Math.min(r.width-130,px-65))+'px'};
  const out=()=>{g.style.display='none';tip.style.display='none'};sv.addEventListener('pointermove',mv);sv.addEventListener('pointerleave',out);sv.addEventListener('touchmove',mv,{passive:true});sv.addEventListener('touchend',out)}

/* ---------- 아래에서 올라오는 주문 창 ---------- */
function sheet(o){/* o:{title,sub,unit,step,chips:[[label,fn(cur)]],calc(v)->{txt,ok,err},go(v)->err,btn,cls} */
  let d=$('#t2sh');if(d)d.remove();d=document.createElement('div');d.id='t2sh';d.className='t2sh';
  d.innerHTML=`<div class="t2shb ${o.cls}"><div class="t2grab"></div><div class="t2sht">${o.title}</div><div class="t2shs">${o.sub||''}</div>
   <label class="t2in"><input id="t2v" type="number" inputmode="decimal" min="0" step="${o.step||'any'}" placeholder="0"><span>${o.unit}</span></label>
   <div class="t2chips">${o.chips.map(([l],i)=>`<button data-ci="${i}">${l}</button>`).join('')}</div><div class="t2calc" id="t2calc"></div>
   <div class="t2shbtn"><button class="t2no">닫기</button><button class="t2go ${o.cls}" id="t2go" disabled>${o.btn}</button></div><p class="t2fine">연습 주문이에요. 진짜 돈은 움직이지 않아요.</p></div>`;
  document.body.appendChild(d);requestAnimationFrame(()=>d.classList.add('on'));const inp=d.querySelector('#t2v');
  const upd=()=>{const r=o.calc(+inp.value||0);d.querySelector('#t2calc').innerHTML=r.txt||'';d.querySelector('#t2go').disabled=!r.ok};
  inp.oninput=upd;d.querySelectorAll('[data-ci]').forEach(b=>b.onclick=()=>{inp.value=o.chips[+b.dataset.ci][1](+inp.value||0);upd()});
  const close=()=>{d.classList.remove('on');setTimeout(()=>d.remove(),200)};d.onclick=e=>{if(e.target===d)close()};d.querySelector('.t2no').onclick=close;
  d.querySelector('#t2go').onclick=()=>{const err=o.go(+inp.value||0);if(err){toast(err);return}close()};upd();setTimeout(()=>inp.focus(),250)}

/* ======================= 코인 ======================= */
const CPER={'1d':['minutes/10',144,'1일'],'1w':['minutes/60',168,'1주'],'1m':['minutes/240',180,'1달'],'6m':['days',180,'6달']};
function cList(){let L=C.mkts.slice();const a=CA();if(T.cl==='mine')L=L.filter(m=>a.pos[m]);if(T.cl==='fav')L=L.filter(m=>C.fav.includes(m));
  if(T.cq){const q=T.cq.toLowerCase();L=L.filter(m=>cName(m).includes(T.cq)||m.toLowerCase().includes(q))}
  return L.sort((x,y)=>(+(C.tk[y]||{}).acc_trade_price_24h||0)-(+(C.tk[x]||{}).acc_trade_price_24h||0)).slice(0,60)}
const VOL=v=>!v?'–':v>=1e12?(v/1e12).toFixed(1)+'조':v>=1e8?Math.round(v/1e8).toLocaleString()+'억':Math.round(v/1e6).toLocaleString()+'백만';
function cRowsHtml(){const L=cList();return L.map((m,i)=>{const t=C.tk[m]||{},r=(t.signed_change_rate||0)*100;return`<button class="t2row btr${m===T.cs?' on':''}${C.fav.includes(m)?' fv':''}" data-cs="${m}"><span class="t2nm"><b>${E(cName(m))}</b><small>${C.warn[m]?'<i class="btw">유의</i>':''}${m.slice(4)}/KRW</small></span><span class="btp ${UP(r)}">${PX(t.trade_price)}</span><span class="btc ${UP(r)}">${pc(r)}<small>${(t.signed_change_price||0)<0?"-":sg(t.signed_change_price||0)}${PX(Math.abs(t.signed_change_price||0))}</small></span><span class="btv">${VOL(+t.acc_trade_price_24h)}</span></button>`}).join('')||'<div class="t2empty">찾는 코인이 없어요</div>'}
function cHead(){const m=T.cs,t=C.tk[m]||{},r=(t.signed_change_rate||0)*100,a=CA(),p=a.pos[m];const ev=p?p.q*(t.trade_price||p.avg):0,pl=p?ev-p.q*p.avg:0;
  return`<div class="t2top">${AV(cName(m),m)}<div><div class="t2tn">${E(cName(m))} <small>${m.slice(4)}</small></div></div><button class="t2fav${C.fav.includes(m)?' on':''}" data-fav="${m}" title="관심">♥</button></div>
   <div class="t2big" id="t2px">${PX(t.trade_price)}원</div><div class="t2chg ${UP(r)}">어제보다 ${sg(t.signed_change_price||0)}${PX(t.signed_change_price)}원 (${pc(r)})</div>
   ${p?`<div class="t2mine"><div><span>내 ${E(cName(m))}</span><b>${won(ev)}</b></div><div><span>수익</span><b class="${UP(pl)}">${sg(pl)}${won(pl)} (${pc(pl/(p.q*p.avg)*100)})</b></div><div><span>갖고 있는 양</span><b>${N(p.q,6)}개</b></div><div><span>평균 산 값</span><b>${PX(p.avg)}원</b></div></div>`:''}`}
function cMore(){const m=T.cs,t=C.tk[m]||{},bn=C.bn&&C.bn.mk===m?C.bn.p:null,up=C.up&&C.up.mk===m?C.up.p:null;
  return`<details class="t2more"><summary>더 알아보기</summary><div class="t2kv"><div><span>오늘 가장 높았던 값</span><b>${PX(t.high_price)}원</b></div><div><span>오늘 가장 낮았던 값</span><b>${PX(t.low_price)}원</b></div><div><span>하루 거래된 돈</span><b>${X.WON(t.acc_trade_price_24h)}원</b></div>${up?`<div><span>업비트 가격</span><b>${PX(up)}원</b></div>`:''}${bn?`<div><span>해외(바이낸스) 가격</span><b>${N(bn,bn>=100?2:4)}달러</b></div>`:''}</div>
   <p class="t2fine">시세: 빗썸 공개 시세(실시간). 호가창·체결·지표·예약 주문·가격 알림은 <a href="#coinpro">코인 거래소(전문가 화면)</a>에 있어요.</p></details>`}
async function cChart(force){const k=T.cs+'|'+T.cper;const box=$('#t2ch');if(!box)return;if(force||T.cdk!==k||!T.cd){const[iv,n]=CPER[T.cper];try{T.cd=await loadCandles(T.cs,iv,n);T.cdk=k}catch(e){box.innerHTML='<div class="t2empty">그래프를 못 불러왔어요</div>';return}}
  const pts=T.cd.map(r=>({c:r.c,lab:r.full}));const t=C.tk[T.cs];if(t&&t.trade_price&&pts.length)pts[pts.length-1].c=t.trade_price;if(!$('#t2ch'))return;box.innerHTML=line(pts,box.clientWidth,240);bindLine(box,pts);
  const f=pts[0].c,l=pts[pts.length-1].c,pe=$('#t2pchg');if(pe)pe.innerHTML=`${CPER[T.cper][2]} 전보다 <b class="${UP(l-f)}">${pc((l/f-1)*100)}</b>`}
function cDetail(){const d=$('#t2d');if(!d)return;d.innerHTML=`<div id="t2h">${cHead()}</div><div id="cssig"></div><div class="t2per">${Object.entries(CPER).map(([k,v])=>`<button data-cp="${k}" class="${T.cper===k?'on':''}">${v[2]}</button>`).join('')}<span id="t2pchg"></span></div><div id="t2ch" class="t2ch"></div>${cMore()}
  <div id="ubbox"></div><div class="t2act"><button class="t2sell" data-ord="sell">판매하기</button><button class="t2buy" data-ord="buy">구매하기</button></div>`;cChart();if(window.CS)CS.card('#cssig',T.cs,cName(T.cs));if(window.KW)KW.coin('#ubbox',T.cs,cName(T.cs))}
function cOrder(side){const m=T.cs,a=CA(),t=C.tk[m]||{},px=t.trade_price;if(!px){toast('가격을 불러오는 중이에요');return}const p=a.pos[m],nm=cName(m);
  if(side==='buy')sheet({cls:'b',title:`${E(nm)} 얼마나 살까요?`,sub:`지금 1개 ${PX(px)}원 · 살 수 있는 돈 ${won(a.cash)}`,unit:'원',step:1000,btn:'구매하기',
    chips:[['+1만',v=>v+1e4],['+10만',v=>v+1e5],['+100만',v=>v+1e6],['최대',()=>Math.floor(a.cash/(1+FEE_C))]],
    calc:v=>{if(!v)return{ok:0,txt:''};const q=Math.floor(v/((C.tk[m]||{}).trade_price||px)*1e8)/1e8,fee=v*FEE_C;if(v<5000)return{ok:0,txt:'5,000원부터 살 수 있어요'};if(v+fee>a.cash)return{ok:0,txt:`<span class="dn">돈이 모자라요 (있는 돈 ${won(a.cash)})</span>`};return{ok:1,txt:`약 <b>${N(q,8)}개</b>를 사요 · 수수료 ${won(fee)}`}},
    go:v=>{const cp=(C.tk[m]||{}).trade_price||px,q=Math.floor(v/cp*1e8)/1e8;const e=trade('tr-acct-coin',a,m,'buy',cp,q,FEE_C,0,'직접');if(!e){toast(`${nm} ${won(v)}어치 샀어요 (연습)`);cDetail()}return e}});
  else{if(!p){toast(`갖고 있는 ${nm}이 없어요`);return}const ev=p.q*px;sheet({cls:'s',title:`${E(nm)} 얼마나 팔까요?`,sub:`갖고 있는 ${N(p.q,6)}개 = ${won(ev)}`,unit:'원',step:1000,btn:'판매하기',
    chips:[['25%',()=>Math.floor(ev*.25)],['50%',()=>Math.floor(ev*.5)],['전부',()=>Math.floor(ev)]],
    calc:v=>{if(!v)return{ok:0,txt:''};if(v>ev+1)return{ok:0,txt:'<span class="dn">갖고 있는 것보다 많아요</span>'};const q=Math.min(p.q,v/px),pl=(px-p.avg)*q;return{ok:1,txt:`<b>${N(q,8)}개</b>를 팔아요 · 예상 수익 <b class="${UP(pl)}">${sg(pl)}${won(pl)}</b>`}},
    go:v=>{const cp=(C.tk[m]||{}).trade_price||px,q=v>=ev-1?p.q:Math.min(p.q,Math.floor(v/cp*1e8)/1e8);const e=trade('tr-acct-coin',a,m,'sell',cp,q,FEE_C,0,'직접');if(!e){toast(`${nm} ${won(q*cp)}어치 팔았어요 (연습)`);cDetail()}return e}})}}
async function coin(){T.cs=LS.get('t2-cs',T.cs);stopT();coinStop();const m=$('#m');m.innerHTML=`<div class="t2 t2w bt"><aside class="t2l"><div class="t2seg bts">${[['all','원화 마켓'],['fav','관심'],['mine','보유']].map(([k,n])=>`<button data-cl="${k}" class="${T.cl===k?'on':''}">${n}</button>`).join('')}</div><div class="t2srch"><input id="t2q" placeholder="코인명·심볼 검색" value="${E(T.cq)}"></div><div class="bth"><span>코인명</span><span>현재가</span><span>변동률</span><span>거래금액(24h)</span></div><div id="t2ls" class="t2ls"><div class="t2empty">불러오는 중…</div></div></aside><section id="t2d" class="t2d"></section></div>`;
  try{await coinInit()}catch(e){$('#t2ls').innerHTML='<div class="t2empty">시세 서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.</div>';return}
  if(!C.mkts.includes(T.cs))T.cs='KRW-BTC';C.mk=T.cs;$('#t2ls').innerHTML=cRowsHtml();cDetail();coinWs();
  T.tm.push(setInterval(()=>{if(!$('#t2ls')){stopT();return}if(!C.dirty)return;C.dirty=0;const ls=$('#t2ls');if(!ls.matches(':hover'))ls.innerHTML=cRowsHtml();const h=$('#t2h');if(h){const o=$('#t2px') ? $('#t2px').textContent:'';h.innerHTML=cHead();const n=$('#t2px');if(n&&o&&o!==n.textContent){n.classList.add('flash');setTimeout(()=>n.classList.remove('flash'),400)}}},800));
  T.tm.push(setInterval(()=>{if($('#t2ch')&&!$('#t2ch').matches(':hover'))cChart(1)},20000));T.tm.push(setInterval(()=>{if($('#cssig')&&window.CS)CS.card('#cssig',T.cs,cName(T.cs))},30000));
  m.oninput=e=>{if(e.target.id==='t2q'){T.cq=e.target.value.trim();$('#t2ls').innerHTML=cRowsHtml()}};
  m.onclick=e=>{const t=e.target.closest('[data-cs],[data-cl],[data-cp],[data-ord],[data-fav]');if(!t)return;
    if(t.dataset.cs){T.cs=t.dataset.cs;C.mk=T.cs;LS.set('t2-cs',T.cs);LS.set('tr-mk',T.cs);T.cd=null;$('#t2ls').innerHTML=cRowsHtml();cDetail();coinWs();window.scrollTo({top:0,behavior:'smooth'});return}
    if(t.dataset.cl){T.cl=t.dataset.cl;coin();return}if(t.dataset.cp){T.cper=t.dataset.cp;LS.set('t2-cper',T.cper);cDetail();return}
    if(t.dataset.fav){const k=t.dataset.fav,i=C.fav.indexOf(k);if(i>=0)C.fav.splice(i,1);else C.fav.push(k);LS.set('tr-fav',C.fav);$('#t2h').innerHTML=cHead();return}
    if(t.dataset.ord)cOrder(t.dataset.ord)}}

/* ======================= 주식 ======================= */
const SPER={'1w':[5,'1주'],'1m':[21,'1달'],'3m':[63,'3달'],'1y':[400,'1년']};
function sList(){let L=Object.keys(YO()).filter(isK);const a=SA();if(T.sl==='mine')L=L.filter(s=>a.pos[s]);if(T.sl==='up')L=L.slice().sort((x,y)=>((slast(y)||{}).ch||0)-((slast(x)||{}).ch||0)).slice(0,20);if(T.sl==='dn')L=L.slice().sort((x,y)=>((slast(x)||{}).ch||0)-((slast(y)||{}).ch||0)).slice(0,20);
  if(T.sq)L=L.filter(s=>SN(s).includes(T.sq)||s.includes(T.sq.toUpperCase()));return L}
function kwExtra(){const L=window.KW&&KW._st;if(!T.sq||!L)return'';const have=new Set(Object.keys(YO()).map(x=>x.replace(/\.K[SQ]$/,'')));const q=T.sq,Q=q.toUpperCase();
  const f=L.filter(x=>!have.has(x.code)&&(x.name.includes(q)||x.name.toUpperCase().includes(Q)||x.code.includes(q))).slice(0,40);
  return f.length?`<div class="t2lsh">키움 전체 종목에서 ${f.length}개</div>`+f.map(x=>`<button class="t2row" data-kwss="${x.code}" data-nm="${E(x.name)}">${AV(x.name,x.code)}<span class="t2nm">${E(x.name)}<small>${x.code} · ${E(x.mk)}</small></span><span class="t2pr"><b>${N(x.px)}원</b><em>어제 종가</em></span></button>`).join(''):''}
function sRowsHtml(){return (sList().map((s,i)=>{const l=slast(s);if(!l)return'';return`<button class="t2row${s===T.ss?' on':''}" data-ss="${s}">${T.sl==='up'||T.sl==='dn'?`<span class="t2rk">${i+1}</span>`:''}${AV(SN(s),s)}<span class="t2nm">${E(SN(s))}<small>${s.replace(/\.K[SQ]$/,'')}</small></span><span class="t2pr"><b>${sfmt(s,l.c)}원</b><em class="${UP(l.ch)}">${pc(l.ch)}</em></span></button>`}).join('')+kwExtra())||'<div class="t2empty">찾는 주식이 없어요</div>'}
function sDetail(){const d=$('#t2d');if(!d)return;const s=T.ss,l=slast(s);if(!l){d.innerHTML='<div class="t2empty">자료가 없어요</div>';return}const a=SA(),p=a.pos[s],ev=p?p.q*l.c:0,pl=p?ev-p.q*p.avg:0;
  const rows=srows(s),n=SPER[T.sper][0],pr=rows.slice(-Math.min(n+1,rows.length)),f=pr[0].c;const y=rows.slice(-250),h52=Math.max(...y.map(r=>r.h)),l52=Math.min(...y.map(r=>r.l));
  d.innerHTML=`<div class="t2top">${AV(SN(s),s)}<div><div class="t2tn">${E(SN(s))} <small>${s.replace(/\.K[SQ]$/,'')} · ${s.endsWith('.KQ')?'코스닥':'코스피'}</small></div></div><a class="t2glb" href="#globe" onclick="sessionStorage.setItem('gl-fly','KOR')">🌍 지구본에서 한국 보기</a></div>
   <div class="t2big">${sfmt(s,l.c)}원</div><div class="t2chg ${UP(l.d)}">어제보다 ${sg(l.d)}${sfmt(s,l.d)}원 (${pc(l.ch)}) <small>· ${E(l.t)} 마감 가격</small></div>
   ${p?`<div class="t2mine"><div><span>내 주식</span><b>${won(ev)}</b></div><div><span>수익</span><b class="${UP(pl)}">${sg(pl)}${won(pl)} (${pc(pl/(p.q*p.avg)*100)})</b></div><div><span>갖고 있는 주식</span><b>${N(p.q)}주</b></div><div><span>평균 산 값</span><b>${sfmt(s,p.avg)}원</b></div></div>`:''}
<div id="t2ch" class="t2ch t2kc"></div>
   <details class="t2more"><summary>더 알아보기</summary><div class="t2kv"><div><span>오늘 시작 값</span><b>${sfmt(s,l.o)}원</b></div><div><span>오늘 가장 높았던 값</span><b>${sfmt(s,l.h)}원</b></div><div><span>오늘 가장 낮았던 값</span><b>${sfmt(s,l.l)}원</b></div><div><span>거래된 주식 수</span><b>${N(l.v)}주</b></div><div><span>1년 중 가장 높았던 값</span><b>${sfmt(s,h52)}원</b></div><div><span>1년 중 가장 낮았던 값</span><b>${sfmt(s,l52)}원</b></div></div>
    <p class="t2fine">주식 가격은 하루 1번(장 마감 뒤) 받아 와요(Yahoo Finance, 원자료 한국거래소). 실시간 시세·진짜 주문은 아래 키움증권 연결로 해요. 봉 차트·지표는 <a href="#stockpro">주식 차트(전문가 화면)</a>에 있어요.</p></details>
   <div id="kwbox"></div><div class="t2act"><button class="t2sell" data-ord="sell">판매하기</button><button class="t2buy" data-ord="buy">구매하기</button></div>`;
  if(window.KW)KW.into('#kwbox',s,SN(s));
  const box=$('#t2ch');if(window.KC&&window.KW){const code=s.replace(/\.K[SQ]$/,''),tk=(T.kc=(T.kc||0)+1);let kc;
    const ld=async(tf,keep)=>{LS.set('t2-kctf',tf);if(!keep)kc.loading(SN(s)+' 차트 불러오는 중…');const x=await KW.chart(code,tf);if(tk!==T.kc)return;if(x.err){if(!keep){kc.error(x.err);kc.src('')}return}kc.key&&kc.key(code);kc.set(x.rows,tf,keep);kc.src(x.src,x.warn);const p=a.pos[s];if(p&&p.t)kc.marks([{t:p.t,side:'buy'}])};
    kc=KC.mount(box,{tf:LS.get('t2-kctf','d'),height:440,onTf:ld});ld(LS.get('t2-kctf','d'));T.tm.push(setInterval(()=>{if(tk!==T.kc||!document.body.contains(box)||document.hidden)return;const tf=kc.tf;if(/^t|^\d/.test(tf))ld(tf,true)},20000))}else{const pts=pr.map(r=>({c:r.c,lab:r.full}));box.innerHTML=line(pts,box.clientWidth,240);bindLine(box,pts)}}
function sOrder(side){const s=T.ss,a=SA(),l=slast(s);if(!l)return;const px=l.c,p=a.pos[s],nm=SN(s),tax=TAX();
  if(side==='buy'){const mx=Math.floor(a.cash/(px*(1+FEE_S)));sheet({cls:'b',title:`${E(nm)} 몇 주 살까요?`,sub:`1주 ${sfmt(s,px)}원 · 살 수 있는 돈 ${won(a.cash)} (최대 ${N(mx)}주)`,unit:'주',step:1,btn:'구매하기',
    chips:[['+1주',v=>v+1],['+5주',v=>v+5],['+10주',v=>v+10],['최대',()=>mx]],
    calc:v=>{v=Math.floor(v);if(!v)return{ok:0,txt:''};const amt=v*px,fee=amt*FEE_S;if(amt+fee>a.cash)return{ok:0,txt:`<span class="dn">돈이 모자라요 (최대 ${N(mx)}주)</span>`};return{ok:1,txt:`<b>${won(amt)}</b>어치를 사요 · 수수료 ${won(fee)}`}},
    go:v=>{v=Math.floor(v);const e=trade('tr-acct-stock',a,s,'buy',px,v,FEE_S,0,'직접');if(!e){toast(`${nm} ${N(v)}주 샀어요 (연습)`);sDetail()}return e}})}
  else{if(!p){toast(`갖고 있는 ${nm} 주식이 없어요`);return}sheet({cls:'s',title:`${E(nm)} 몇 주 팔까요?`,sub:`갖고 있는 ${N(p.q)}주 = ${won(p.q*px)}`,unit:'주',step:1,btn:'판매하기',
    chips:[['절반',()=>Math.floor(p.q/2)],['전부',()=>p.q]],
    calc:v=>{v=Math.floor(v);if(!v)return{ok:0,txt:''};if(v>p.q)return{ok:0,txt:'<span class="dn">갖고 있는 것보다 많아요</span>'};const amt=v*px,pl=(px-p.avg)*v-amt*(FEE_S+tax);return{ok:1,txt:`<b>${won(amt)}</b>에 팔아요 · 세금·수수료 ${won(amt*(FEE_S+tax))} · 예상 수익 <b class="${UP(pl)}">${sg(pl)}${won(pl)}</b>`}},
    go:v=>{v=Math.floor(v);const e=trade('tr-acct-stock',a,s,'sell',px,v,FEE_S,tax,'직접');if(!e){toast(`${nm} ${N(v)}주 팔았어요 (연습)`);sDetail()}return e}})}}
async function stock(){T.ss=LS.get('t2-ss',T.ss);stopT();coinStop();const m=$('#m');m.innerHTML='<div class="t2empty">주식 자료를 불러오는 중…</div>';if(!Object.keys(YO()).length)await loadYo();if(!YO()[T.ss])T.ss='005930.KS';
  m.innerHTML=`<div class="t2 t2w"><aside class="t2l"><div class="t2srch"><input id="t2q" placeholder="주식 이름·코드 찾기 (키움 전체 종목)" value="${E(T.sq)}"></div><div class="t2seg">${[['all','전체'],['up','많이 오른'],['dn','많이 내린'],['mine','내 주식']].map(([k,n])=>`<button data-sl="${k}" class="${T.sl===k?'on':''}">${n}</button>`).join('')}</div><div id="t2ls" class="t2ls">${sRowsHtml()}</div></aside><section id="t2d" class="t2d"></section></div>`;sDetail();
  if(window.KW&&!KW._st)KW.stocks().then(L=>{if(L){KW._st=L;if(T.sq&&$('#t2ls'))$('#t2ls').innerHTML=sRowsHtml()}});
  m.oninput=e=>{if(e.target.id==='t2q'){T.sq=e.target.value.trim();$('#t2ls').innerHTML=sRowsHtml()}};
  m.onclick=e=>{const k=e.target.closest('[data-kwss]');if(k){KW.goStock(k.dataset.kwss,k.dataset.nm);return}const t=e.target.closest('[data-ss],[data-sl],[data-sp],[data-ord]');if(!t)return;if(t.dataset.ss){T.ss=t.dataset.ss;LS.set('t2-ss',T.ss);$('#t2ls').innerHTML=sRowsHtml();sDetail();window.scrollTo({top:0,behavior:'smooth'});return}
    if(t.dataset.sl){T.sl=t.dataset.sl;$('#t2ls').innerHTML=sRowsHtml();$$('[data-sl]').forEach(b=>b.classList.toggle('on',b===t));return}if(t.dataset.sp){T.sper=t.dataset.sp;LS.set('t2-sper',T.sper);sDetail();return}if(t.dataset.ord)sOrder(t.dataset.ord)}}

/* ======================= 홈 ======================= */
function home(){stopT();coinStop();const m=$('#m');m.innerHTML='<div class="t2h"><section class="t2card"><h3>지금 시장 분위기 <small>CNN 공포·탐욕 지수</small></h3><div id="t2fg"></div></section></div><div class="t2h" id="t2home"><div class="t2empty">불러오는 중…</div></div>';window.FG&&FG.into(document.getElementById('t2fg'));
  Promise.all([loadYo(),coinInit().catch(()=>{})]).then(()=>{hPaint();T.tm.push(setInterval(async()=>{if(!$('#t2home')){stopT();return}try{for(let i=0;i<C.mkts.length;i+=100){const t=await bj('ticker?markets='+C.mkts.slice(i,i+100).join(','));t.forEach(x=>C.tk[x.market]=Object.assign(C.tk[x.market]||{},x))}}catch(e){}if(!$('#t2home').matches(':hover'))hPaint()},6000))});
  m.onclick=e=>{const rk=e.target.closest('[data-rk]');if(rk){T.rk=rk.dataset.rk;hPaint();return}const t=e.target.closest('[data-go]');if(!t)return;const g=t.dataset.go;if(g.startsWith('KRW-')){T.cs=g;LS.set('t2-cs',g);location.hash='#coin'}else if(g.startsWith('#'))location.hash=g;else{T.ss=g;LS.set('t2-ss',g);location.hash='#kstock'}}}
function hPaint(){const b=$('#t2home');if(!b)return;const Tt=ihTot(),tot=Tt.ce+Tt.se,ti=Tt.ci+Tt.si,pl=tot-ti,ca=CA(),sa=SA();
  const mine=[...Object.entries(sa.pos).map(([s,p])=>{const l=slast(s)||{};const v=p.q*(l.c||p.avg);return{k:s,nm:SN(s),v,r:(v/(p.q*p.avg)-1)*100,sub:N(p.q)+'주'}}),...Object.entries(ca.pos).map(([m,p])=>{const px=(C.tk[m]||{}).trade_price||p.avg,v=p.q*px;return{k:m,nm:cName(m),v,r:(px/p.avg-1)*100,sub:N(p.q,4)+'개'}})].sort((a,b)=>b.v-a.v);
  const hot=C.mkts.slice().sort((x,y)=>(+(C.tk[y]||{}).acc_trade_price_24h||0)-(+(C.tk[x]||{}).acc_trade_price_24h||0)).slice(0,5);
  const st=Object.keys(YO()).filter(isK).map(s=>({s,l:slast(s)})).filter(o=>o.l&&o.l.ch!=null).sort((a,b)=>b.l.ch-a.l.ch);
  const row=(k,nm,v,r,sub)=>`<button class="t2row" data-go="${k}">${AV(nm,k)}<span class="t2nm">${E(nm)}<small>${sub||''}</small></span><span class="t2pr"><b>${v}</b><em class="${UP(r)}">${pc(r)}</em></span></button>`;
  const idx=['^KS11','^KQ11','^GSPC','KRW=X'].map(s=>{const l=slast(s);return l?`<div class="t2ix"><span>${E(SN(s))}</span><b>${N(l.c,2)}</b><em class="${UP(l.ch)}">${pc(l.ch)}</em></div>`:''}).join('');
  b.innerHTML=`<section class="t2card t2hero"><div class="t2lab">내 투자 <span class="t2pill">연습</span></div><div class="t2big">${won(tot)}</div><div class="t2chg ${UP(pl)}">${sg(pl)}${won(pl)} (${pc(pl/ti*100)})</div>
    <div class="t2two"><button data-go="#kstock"><span>주식</span><b>${won(Tt.se)}</b><em class="${UP(Tt.se-Tt.si)}">${pc((Tt.se/Tt.si-1)*100)}</em></button><button data-go="#coin"><span>코인</span><b>${won(Tt.ce)}</b><em class="${UP(Tt.ce-Tt.ci)}">${pc((Tt.ce/Tt.ci-1)*100)}</em></button></div></section>
   <section class="t2card"><h3>내 종목</h3>${mine.length?mine.map(o=>row(o.k,o.nm,won(o.v),o.r,o.sub)).join(''):'<div class="t2empty">아직 산 게 없어요. 아래에서 골라 보세요.</div>'}</section>
   <section class="t2card"><h3>지금 많이 거래되는 코인 <span class="t2live">${C.live?'실시간':'6초마다'}</span></h3>${hot.map(m=>{const t=C.tk[m]||{};return row(m,cName(m),PX(t.trade_price)+'원',(t.signed_change_rate||0)*100,m.slice(4))}).join('')}<button class="t2all" data-go="#coin">코인 전체 보기</button></section>
   <section class="t2card" id="t2rk"><h3>실시간 순위 <small>${E((st[0]&&st[0].l.t)||'')} 기준 · 대형주 ${st.length}개 중</small></h3><div class="t2rkt">${[['up','많이 오른'],['dn','많이 내린'],['amt','거래대금 많은']].map(([k,n])=>`<button data-rk="${k}" class="${(T.rk||'up')===k?'on':''}">${n}</button>`).join('')}</div>${(()=>{const k=T.rk||'up';const L=k==='dn'?st.slice().reverse():k==='amt'?st.slice().sort((a,b)=>((b.l.v||0)*b.l.c)-((a.l.v||0)*a.l.c)):st;return L.slice(0,10).map((o,i)=>`<div class="t2rkr"><span class="t2rkn">${i+1}</span>${row(o.s,SN(o.s),sfmt(o.s,o.l.c)+'원',o.l.ch,k==='amt'&&o.l.v?'거래대금 '+N(Math.round(o.l.v*o.l.c/1e8))+'억':o.s.replace(/\.K[SQ]$/,''))}</div>`).join('')})()}<button class="t2all" data-go="#kstock">주식 전체 보기</button></section>
   <section class="t2card"><h3>시장 한눈에</h3><div class="t2ixs">${idx}</div><button class="t2all" data-go="#home">나라 경제 3초 요약 보기</button></section>
   <p class="t2fine">모든 금액은 연습(가짜 돈)이에요. 주식 1,000만 원 + 코인 1,000만 원으로 시작했고 이 브라우저에만 저장돼요. 투자 권유가 아니에요.</p>`}

/* ======================= 자동 투자 ======================= */
const SK={ma:['오르는 흐름 따라가기','짧은 평균 가격이 긴 평균 가격을 넘으면 사고, 다시 밑으로 가면 팔아요.'],rsi:['많이 떨어지면 사기','짧은 기간에 많이 떨어지면 사고, 많이 오르면 팔아요.'],bb:['평소 범위 밑으로 가면 사기','평소 움직이는 범위보다 싸지면 사고, 평균으로 돌아오면 팔아요.'],vb:['갑자기 오를 때 올라타기','하루 안에 크게 뛰기 시작하면 사고, 다음 날 시작할 때 팔아요.'],wb:['더블 볼린저 바닥 잡기 (김직선)','볼린저 두 개의 아래 띠를 모두 찍고 꼬리 남기며 올라오면 사고, 위 띠에 닿으면 팔아요.'],ham:['망치형 바닥 잡기 (김직선)','떨어지다 긴 아래꼬리 망치가 나오고 다음 봉이 넘으면 사요.'],dbl:['쌍바닥 넥라인 돌파 (김직선)','바닥 두 번 찍고 사이 고점을 넘으면 사요.'],ma20x:['20일선 위로 올라탈 때 (김직선)','꽉 찬 양봉으로 20일 평균을 넘으면 사고, 밑으로 내려가면 팔아요.'],onebee:['오르는 중 눌림 사기 (김직선)','20일 평균이 오를 때 4일 볼린저 아래 띠에 닿으면 사요.'],rt25:['많이 빠진 뒤 25%만 먹기 (김직선)','22일 평균보다 크게 떨어진 뒤 첫 양봉에 사고, 떨어진 폭의 25%만 오르면 바로 팔아요.']};
async function bot(){stopT();coinStop();const m=$('#m');m.innerHTML='<div class="t2empty">불러오는 중…</div>';if(!C.mkts.length){try{await coinInit()}catch(e){}}if(!Object.keys(YO()).length)await loadYo();
  const coinK=B.kind==='coin',sym=coinK?B.mk:B.sym,nm=coinK?cName(sym):SN(sym);
  const picks=coinK?C.mkts.slice().sort((x,y)=>(+(C.tk[y]||{}).acc_trade_price_24h||0)-(+(C.tk[x]||{}).acc_trade_price_24h||0)).slice(0,8):['005930.KS','000660.KS','035420.KS','005380.KS','035720.KS','068270.KS','373220.KS','207940.KS'].filter(s=>YO()[s]);
  if(!picks.includes(sym))picks.unshift(sym);
  m.innerHTML=`<div class="t2 t2bot"><section class="t2card"><div class="t2lab">자동 투자 <span class="t2pill">연습</span></div><h2 class="t2h2">규칙을 정하면 대신 사고팔아요</h2>
    <div class="t2step"><b>1</b> 무엇을</div><div class="t2seg wide"><button data-bk="coin" class="${coinK?'on':''}">코인</button><button data-bk="stock" class="${!coinK?'on':''}">주식</button></div>
    <div class="t2pick">${picks.map(k=>`<button data-bsym="${k}" class="${k===sym?'on':''}">${AV(coinK?cName(k):SN(k),k)}<span>${E(coinK?cName(k):SN(k))}</span></button>`).join('')}</div>
    <div class="t2step"><b>2</b> 어떤 방법으로</div><div class="t2strs">${Object.entries(SK).filter(([k])=>coinK||k!=='vb').map(([k,[n,d]])=>`<button data-bs="${k}" class="${B.sk===k?'on':''}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>
    <div class="t2step"><b>3</b> 지난 자료로 해 봤다면</div><div id="t2bt" class="t2bt"><div class="t2empty">계산하는 중…</div></div></section>
   <section class="t2card"><div class="t2step"><b>4</b> 켜기</div>${coinK?`<div class="t2tog"><div><b>${E(nm)} 연습 자동 투자</b><span>이 페이지가 열려 있는 동안 1분마다 확인해서 연습 계좌로 사고팔아요</span></div><button id="t2on" class="t2sw${B.on?' on':''}" aria-label="켜기"><i></i></button></div>
     <div class="t2kv sm"><div><span>한 번에 쓸 돈</span><b>연습 코인 돈의 ${B.alloc}%</b></div><div><span>잃으면 팔기(손절)</span><b>${B.sl?'−'+B.sl+'%':'안 씀'}</b></div><div><span>하루에 이만큼 잃으면 끄기</span><b>${B.dl?'−'+B.dl+'%':'안 씀'}</b></div><div><span>상태</span><b class="${B.on?'up':''}">${B.on?'켜짐':'꺼짐'}</b></div></div>
     ${B.log.length?`<details class="t2more"><summary>최근 기록 ${Math.min(10,B.log.length)}개</summary>${B.log.slice(0,10).map(l=>`<div class="t2log"><span>${new Date(l.t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</span>${E(l.m)}</div>`).join('')}</details>`:''}`
     :`<div id="kwbots"></div><p class="t2fine">맥북의 키움 연결 프로그램이 1분마다 규칙을 확인해서 주문해요. 위 3번은 지난 자료로 계산한 결과일 뿐이에요.</p>`}
    <a class="t2link" href="#botpro">숫자 직접 바꾸기·가장 잘 맞는 값 찾기 → 자동 매매 실험실(전문가)</a></section>
   <section class="t2card t2real"><div class="t2tog"><div><b>진짜 돈으로 하기</b><span>키움증권(주식) · 업비트(코인)</span></div><span class="t2off">꺼짐</span></div>
    <ol class="t2ol"><li><b>키 만들기</b> — 키움 완료 ✓ · 업비트는 고객확인 뒤에</li><li><b>맥북 프로그램에 키 넣기</b> — 키는 맥북 안에만 있고 이 페이지엔 안 들어와요</li><li><b>한도 정하기</b> — 1회 10만 원 · 하루 30만 원 · 하루 −3%면 멈춤 (기본값)</li><li><b>"켜"라고 말하기</b> — 그 전엔 진짜 주문이 절대 안 나가요</li></ol>
    <p class="t2fine">맥북 프로그램과 설명서: <a href="https://github.com/whghwls321-cmyk/barunmom-crm/tree/main/econ/trader" target="_blank" rel="noopener">econ/trader ↗</a> · 비상 정지 명령 하나로 바로 멈춰요.</p></section></div>`;
  m.onclick=e=>{const t=e.target.closest('[data-bk],[data-bsym],[data-bs],#t2on');if(!t)return;
    if(t.dataset.bk){if(B.on&&t.dataset.bk!=='coin'){toast('먼저 코인 자동 투자를 꺼 주세요');return}B.kind=t.dataset.bk;if(B.kind==='stock'&&B.sk==='vb')B.sk='ma'}
    else if(t.dataset.bsym){if(B.on){toast('켜져 있을 땐 종목을 못 바꿔요. 먼저 꺼 주세요');return}if(B.kind==='coin')B.mk=t.dataset.bsym;else B.sym=t.dataset.bsym}
    else if(t.dataset.bs){B.sk=t.dataset.bs}
    else if(t.id==='t2on'){B.on=!B.on;B.log.unshift({t:Date.now(),m:B.on?`켜짐: ${cName(B.mk)} · ${SK[B.sk][0]}`:'꺼짐'});toast(B.on?'연습 자동 투자를 켰어요':'연습 자동 투자를 껐어요');LS.set('tr-bot',B);botStart()}
    LS.set('tr-bot',B);bot()};
  if(!coinK&&window.KW)KW.bots('#kwbots',{sym,name:nm,sk:B.sk,P:BP(),sl:B.sl,tp:B.tp});
  btRun()}
async function btRun(){const el=$('#t2bt');if(!el)return;const tok=(btRun.k=(btRun.k||0)+1);let rows;try{rows=B.kind==='coin'?(await loadCandles(B.mk,B.iv,200)).slice(0,-1):srows(B.sym)}catch(e){el.innerHTML='<div class="t2empty">시세를 못 불러왔어요</div>';return}
  if(tok!==btRun.k||!$('#t2bt'))return;if(rows.length<30){el.innerHTML='<div class="t2empty">자료가 모자라요</div>';return}
  const fee=B.kind==='coin'?FEE_C:FEE_S+TAX()/2,r=backtest(rows,B.sk,BP(),fee,{sl:B.sl,tp:B.tp}),span=(rows[0].full||'').slice(0,10)+' ~ '+(rows[rows.length-1].full||'').slice(0,10);
  const W=el.clientWidth||600,H=120,all=[...r.eq,...rows.map(x=>x.c/rows[0].c)],lo=Math.min(...all),hi=Math.max(...all),y=v=>(H-6-(v-lo)/((hi-lo)||1)*(H-12)).toFixed(1),x=i=>(i/(rows.length-1)*W).toFixed(1);
  const won1=1e6;el.innerHTML=`<div class="t2res"><div><span>이 방법으로 100만 원을 굴렸다면</span><b class="${UP(r.ret)}">${won(won1*(1+r.ret))}</b><em class="${UP(r.ret)}">${pc(r.ret*100)}</em></div><div><span>그냥 사서 들고 있었다면</span><b class="${UP(r.bh)}">${won(won1*(1+r.bh))}</b><em class="${UP(r.bh)}">${pc(r.bh*100)}</em></div></div>
   <svg viewBox="0 0 ${W} ${H}" class="t2svg"><path d="${rows.map((q,i)=>(i?'L':'M')+x(i)+' '+y(q.c/rows[0].c)).join('')}" fill="none" stroke="#d1d6db" stroke-width="2"/><path d="${r.eq.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join('')}" fill="none" stroke="#3182f6" stroke-width="2.6"/></svg>
   <p class="t2fine"><span style="color:#3182f6">━ 이 방법</span> · <span style="color:#8b95a1">━ 그냥 들고 있기</span> · ${E(span)} · 사고판 횟수 ${r.nt}번 · 가장 크게 잃었던 때 ${N(r.mdd*100,1)}% · 수수료${B.kind==='stock'?'·세금':''} 포함. 지난 자료일 뿐 앞으로도 같다는 보장은 없어요.</p>`}

/* ---------- 내보내기 ---------- */
window.TS={home,coin,stock,bot,stop:()=>{stopT()}};
})();
