/* 키움증권 연결(KW): 맥북에서 `python3 barunmom_trader.py serve` 가 켜져 있으면 http://127.0.0.1:8787 로 이어져요.
   키는 맥북 안에만 있고 이 페이지는 키를 모름. 주문은 맥북 프로그램의 연습/실전 조건·한도를 그대로 거침. */
(function(){
const U='http://127.0.0.1:8787',E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=v=>Math.round(+v||0).toLocaleString('ko-KR');const LM=l=>l.max_order_krw>0||l.max_daily_krw>0?`한도 1회 ${l.max_order_krw>0?N(l.max_order_krw)+'원':'없음'} · 하루 ${l.max_daily_krw>0?N(l.max_daily_krw)+'원':'없음'}`:'한도 없음';
async function j(p,o){const r=await fetch(U+p,Object.assign({signal:AbortSignal.timeout(4000)},o||{}));return r.json()}
function ipBan(st){const e=st&&st.ip_err;if(!e||!e.msg)return'';return`<div class="kwip"><b>⚠️ 키움이 지금 인터넷 주소를 막고 있어요</b><span>이 맥북의 지금 주소 <code>${E(e.ip||st.ip||'?')}</code> 가 키움에 등록돼 있지 않아요. 집·센터처럼 장소가 바뀌면 주소가 달라져요. 키움에는 주소를 10개까지 등록할 수 있어서, 한 번씩만 등록해 두면 다음부터는 안 막혀요.</span><a class="kwbuy" href="https://openapi.kiwoom.com" target="_blank" rel="noopener">키움 IP 등록 화면 열기</a></div>`}
async function status(){try{return await j('/status')}catch(e){return null}}
function mode(st){if(!st)return['🔌','연결 안 됨','off'];if(st.stop)return['⛔','비상 정지 중','off'];if(!st.key)return['🔑','키 아직 없음','off'];
  if(st.live)return st.mock?['🧪','키움 모의투자로 진짜 주문(가짜 돈)','mock']:['🔴','실전 — 진짜 돈 주문','live'];return['📝','연습 (기록만, 안 보냄)','paper']}
async function into(sel,code,name){const el=typeof sel==='string'?document.querySelector(sel):sel;if(!el)return;code=String(code).replace(/\..*$/,'');
  el.innerHTML='<div class="kwc"><div class="kwh">키움증권 연결 확인 중…</div></div>';const st=await status();const m=mode(st);
  if(!st){el.innerHTML=`<div class="kwc off"><div class="kwh">🔌 키움증권과 아직 연결 안 됨</div><p>맥북 터미널에서 <code>python3 barunmom_trader.py serve</code> 를 켜 두면 여기서 바로 키움으로 주문이 가요. 키는 맥북에만 있고, 기본은 연습(기록만)이에요.</p></div>`;return}
  let bal='';try{const b=await j('/balance');if(b.ok&&b.rows){const h=b.rows.find(r=>r.code===code);bal=`<div class="kwb"><span>키움 추정 자산 <b>${N(b.asset)}원</b></span>${h?`<span>${E(name)} ${N(h.qty)}주 · 평균 ${N(h.avg)}원 · <b class="${h.pl>=0?'up':'dn'}">${h.pl>=0?'+':''}${N(h.pl)}원 (${h.rt}%)</b></span>`:`<span>${E(name)}은 아직 없어요</span>`}</div>`}else if(b.err)bal=`<div class="kwb"><span class="dn">잔고 조회 실패: ${E(b.err)}</span></div>`}catch(e){}
  const AL=(st.limits&&st.limits.allow)||[],allow=!AL.length||AL.includes('*')||AL.includes(code);
  el.innerHTML=`<div class="kwc ${m[2]}"><div class="kwh">${m[0]} 키움증권 · ${E(m[1])}${TG(st)}</div>${bal}
   <div class="kwo"><span class="kwst"><button type="button" data-qs="-1">−</button><input type="number" min="1" value="1" id="kwq"><button type="button" data-qs="1">＋</button><button type="button" data-qs="10">+10</button></span> 주 · <button type="button" class="kwmk" data-mkt>시장가</button><input type="number" min="0" step="50" placeholder="시장가" id="kwp" title="비우면 시장가, 값을 넣으면 그 가격(지정가)"> 원 <button data-kw="buy" class="kwbuy">키움으로 사기</button><button data-kw="sell" class="kwsell">키움으로 팔기</button></div>
   <p class="kwf">시장가 주문 · ${LM(st.limits)}${allow?'':` · <b class="dn">${E(code)}은 허용 종목 목록에 없어 막혀요</b> (맥북 config.json limits.allow에 추가)`}</p><div class="kwr" id="kwr"></div><div id="kword"></div></div>`;
  const re0=()=>into(el,code,name);bindTG(el,re0);if(st.key)ords(el.querySelector('#kword'),re0);
  el.querySelectorAll('[data-qs]').forEach(b=>b.onclick=()=>{const q=el.querySelector('#kwq');q.value=Math.max(1,(parseInt(q.value)||1)+(+b.dataset.qs))});const mk=el.querySelector('[data-mkt]');if(mk)mk.onclick=()=>{el.querySelector('#kwp').value=''};
  el.querySelectorAll('[data-kw]').forEach(b=>b.onclick=async()=>{const q=Math.max(1,parseInt(el.querySelector('#kwq').value)||1),side=b.dataset.kw,pr=parseInt(el.querySelector('#kwp').value)||0;
    const msg=`${name} ${q}주를 ${pr?N(pr)+'원 지정가로':'시장가로'} 키움에서 ${side==='buy'?'살':'팔'}까요?\n지금 모드: ${m[1]}`;if(!confirm(msg))return;const r=el.querySelector('#kwr');r.textContent='보내는 중…';
    try{const x=await j('/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sym:code,side,amount:q,price:pr||null})});const k=x.rec&&x.rec.kind;setTimeout(()=>ords(el.querySelector('#kword'),re0),1200);
      r.innerHTML=!x.ok?`<span class="dn">실패: ${E(x.err)}</span>`:k==='LIVE'?`✅ 키움에 주문 보냄 · ${N(x.rec.krw)}원 · 주문번호 ${E((x.rec.result||{}).ord_no||'')}`:k==='paper'?`📝 연습으로 기록만 했어요 (${N(x.rec.krw)}원) · 이유: ${E((x.rec.not_live||[]).join(', '))}`:`⛔ 막힘: ${E(x.rec&&x.rec.why||k)}`}catch(e){r.innerHTML='<span class="dn">맥북 프로그램과 연결이 끊겼어요</span>'}})}
function cmode(st){if(!st)return['🔌','연결 안 됨','off'];if(st.stop)return['⛔','비상 정지 중','off'];if(!st.upbit_key)return['🔑','업비트 키 아직 없음','off'];
  if(st.coin_live)return['🔴','실전 — 진짜 돈 주문','live'];return['📝','연습 (기록만, 안 보냄)','paper']}
async function coin(sel,mk,name){const el=typeof sel==='string'?document.querySelector(sel):sel;if(!el)return;const cur=mk.split('-')[1];
  el.innerHTML='<div class="kwc"><div class="kwh">업비트 연결 확인 중…</div></div>';const st=await status();const m=cmode(st);
  if(!st){el.innerHTML=`<div class="kwc off"><div class="kwh">🔌 업비트와 아직 연결 안 됨</div><p>맥북 터미널에서 <code>python3 barunmom_trader.py serve</code> 를 켜 두면 여기서 바로 업비트로 주문이 가요. 키는 맥북에만 있고, 기본은 연습(기록만)이에요.</p></div>`;return}
  let bal='';if(st.upbit_key){try{const b=await j('/coinbal');if(b.ok){const k=b.rows.find(r=>r.cur==='KRW'),h=b.rows.find(r=>r.cur===cur);bal=`<div class="kwb"><span>업비트 원화 <b>${N(k&&k.qty)}원</b></span><span>${h&&h.qty>0?`${E(name)} ${(+h.qty).toFixed(8).replace(/\.?0+$/,'')}개 · 평균 ${N(h.avg)}원`:`${E(name)}은 아직 없어요`}</span></div>`}else bal=`<div class="kwb"><span class="dn">잔고 조회 실패: ${E(b.err)}</span></div>`}catch(e){}}
  const AL=(st.limits&&st.limits.allow)||[],allow=!AL.length||AL.includes('*')||AL.includes(mk);
  el.innerHTML=`<div class="kwc ${m[2]}"><div class="kwh">${m[0]} 업비트 · ${E(m[1])}</div>${bal}
   <div class="kwo"><input type="number" min="5000" step="1000" value="10000" id="ubq"> 원어치 <button data-ub="buy" class="kwbuy">업비트로 사기</button><button data-ub="sell" class="kwsell">전부 팔기</button></div>
   <p class="kwf">시장가 주문 · 업비트 최소 5,000원 · ${LM(st.limits)}${allow?'':` · <b class="dn">${E(mk)}은 허용 목록에 없어 막혀요</b> (맥북 config.json limits.allow에 추가)`}</p><div class="kwr" id="ubr"></div></div>`;
  el.querySelectorAll('[data-ub]').forEach(b=>b.onclick=async()=>{const side=b.dataset.ub,v=Math.max(5000,parseInt(el.querySelector('#ubq').value)||0);
    const msg=side==='buy'?`${name} ${N(v)}원어치를 업비트로 살까요?\n지금 모드: ${m[1]}`:`${name} 가진 것 전부를 업비트로 팔까요?\n지금 모드: ${m[1]}`;if(!confirm(msg))return;const r=el.querySelector('#ubr');r.textContent='보내는 중…';
    try{const x=await j('/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sym:mk,side,amount:side==='buy'?v:'all'})});const k=x.rec&&x.rec.kind;
      r.innerHTML=!x.ok?`<span class="dn">실패: ${E(x.err)}</span>`:k==='LIVE'?`✅ 업비트에 주문 보냄 · ${N(x.rec.krw)}원 · 주문번호 ${E((x.rec.result||{}).uuid||'')}`:k==='paper'?`📝 연습으로 기록만 했어요 (${N(x.rec.krw)}원) · 이유: ${E((x.rec.not_live||[]).join(', '))}`:`⛔ 막힘: ${E(x.rec&&(x.rec.why)||k)}`}catch(e){r.innerHTML='<span class="dn">맥북 프로그램과 연결이 끊겼어요</span>'}})}
function TG(st){if(!st||!st.key||st.stop)return'';if(!st.env_live)return`<span class="kwtg dis" title="맥북 연결 프로그램을 BARUNMOM_LIVE=YES 로 켜야 바꿀 수 있어요">실전 전환 잠김</span>`;
  return`<span class="kwsw"><button data-kwlive="0" class="${st.cfg_live?'':'on p'}">📝 연습</button><button data-kwlive="1" class="${st.cfg_live?'on r':''}">🔴 실전</button></span>`}
function bindTG(el,re){el.querySelectorAll('[data-kwlive]').forEach(b=>b.onclick=async()=>{if(b.classList.contains('on'))return;const on=b.dataset.kwlive==='1';b.disabled=true;
  try{const x=await j('/live',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({on})});if(!x.ok)alert('못 바꿨어요: '+x.err)}catch(e){alert('맥북 프로그램과 연결이 끊겼어요')}_scc.acc=null;re()})}
async function ords(box,re){if(!box)return;let x;try{x=await j('/orders')}catch(e){return}if(!x.ok){box.innerHTML=`<p class="kwf">주문 내역을 못 불러왔어요: ${E(x.err)}</p>`;return}
  const T=t=>String(t||'').replace(/^(\d\d)(\d\d)(\d\d).*/,'$1:$2:$3');
  box.innerHTML=`<details class="kword" ${x.open.length?'open':''}><summary>오늘 키움 주문 · 안 끝난 주문 ${x.open.length}개 · 체결 ${x.fills.length}건</summary>
   ${x.open.length?`<table class="kwtb"><tr><th>시간</th><th>종목</th><th>구분</th><th>가격</th><th>남은 수량</th><th></th></tr>${x.open.map(o=>`<tr><td>${T(o.tm)}</td><td>${E(o.name)}</td><td>${E(o.side)}</td><td>${N(o.price)}</td><td>${N(o.left)}/${N(o.qty)}</td><td><button data-kwmod="${E(o.ord_no)}" data-c="${E(o.code)}" data-p="${o.price}">가격 바꾸기</button><button data-kwcx="${E(o.ord_no)}" data-c="${E(o.code)}">취소</button></td></tr>`).join('')}</table>`:'<p class="kwf">안 끝난 주문 없음</p>'}
   ${x.fills.length?`<table class="kwtb"><tr><th>시간</th><th>종목</th><th>구분</th><th>체결가</th><th>수량</th><th>수수료·세금</th></tr>${x.fills.map(o=>`<tr><td>${T(o.tm)}</td><td>${E(o.name)}</td><td>${E(o.side)}</td><td>${N(o.price)}</td><td>${N(o.qty)}</td><td>${N(o.fee+o.tax)}</td></tr>`).join('')}</table>`:''}</details>`;
  box.querySelectorAll('[data-kwcx]').forEach(b=>b.onclick=async()=>{if(!confirm('이 주문을 취소할까요?'))return;const r=await j('/cancel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ord_no:b.dataset.kwcx,sym:b.dataset.c,qty:0})}).catch(()=>({ok:false,err:'연결 끊김'}));alert(r.ok?'취소 접수했어요':'취소 못 했어요: '+r.err);ords(box,re)});
  box.querySelectorAll('[data-kwmod]').forEach(b=>b.onclick=async()=>{const v=prompt('새 가격(원)',b.dataset.p);if(!v)return;const r=await j('/modify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ord_no:b.dataset.kwmod,sym:b.dataset.c,price:+v,qty:0})}).catch(()=>({ok:false,err:'연결 끊김'}));alert(r.ok?'가격 바꾸기 접수했어요':'못 바꿨어요: '+r.err);ords(box,re)})}
const SKN={ma:'오르는 흐름 따라가기',rsi:'많이 떨어지면 사기',bb:'평소 범위 밑으로 가면 사기',vb:'갑자기 오를 때 올라타기',wb:'더블 볼린저 바닥 잡기 (김직선)',rt25:'크게 빠진 뒤 25%만 먹기 (김직선)',ham:'망치형 바닥 잡기 (김직선)',ma20x:'20일선 위로 올라탈 때 (김직선)'};
async function bots(el,cur){el=typeof el==='string'?document.querySelector(el):el;if(!el)return;el.innerHTML='<div class="kwc"><div class="kwh">키움 자동 매매 확인 중…</div></div>';
  const st=await status();if(!st){el.innerHTML=`<div class="kwc off"><div class="kwh">🔌 키움 자동 매매 · 맥북과 연결 안 됨</div><p>맥북에서 <code>python3 ~/barunmom/barunmom_trader.py serve</code> 가 켜져 있으면 여기서 켜고 끌 수 있어요. 맥북이 켜져 있는 동안 1분마다 확인해서 주문해요.</p></div>`;return}
  let B=[],open=false;try{const x=await j('/bots');B=x.bots||[];open=x.open}catch(e){}
  const m=mode(st),code=String(cur.sym||'').replace(/\..*$/,''),coin=/^KRW-/.test(code);
  const row=b=>{const L=b.last||{},p=b.pos;const t=L.t?new Date(L.t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'}):'';
    return`<div class="kwbot ${b.on?'on':''}"><div class="kwbt"><b>${E(b.name||b.sym)}</b><span>${E(SKN[b.sk]||b.sk)} · 한 번에 ${N(b.krw)}원${b.sl?` · 손절 −${b.sl}%`:''}${+b.tp?` · 익절 +${b.tp}%`:''}</span></div>
     <div class="kwbs">${p?`<span>갖고 있음 ${N(p.qty)}${/^KRW-/.test(b.sym)?'개':'주'} · 산 값 ${N(p.px)}원${L.px?` · 지금 <b class="${L.px>=p.px?'up':'dn'}">${((L.px/p.px-1)*100).toFixed(2)}%</b>`:''}</span>`:'<span>지금 안 갖고 있음</span>'}${b.n?`<span>끝난 거래 ${b.n}번 · 손익 <b class="${(b.pl||0)>=0?'up':'dn'}">${(b.pl||0)>=0?'+':''}${N(b.pl)}원</b></span>`:''}${L.why?`<span class="kwlast">${E(t)} ${E(L.why)}${L.sig&&L.sig!=='hold'&&L.sig!=='wait'?' → '+E(L.sig):''}</span>`:''}</div>
     <div class="kwba"><button class="kwrun ${b.on?'on':''}" data-bot="${E(b.id)}" data-on="${b.on?0:1}">${b.on?'■ 멈추기':'▶ 실행'}</button><button class="kwdel" data-bdel="${E(b.id)}" title="지우기">✕</button></div></div>`};
  el.innerHTML=`<div class="kwc ${m[2]}"><div class="kwh">${m[0]} 키움 자동 매매 · ${E(m[1])}${TG(st)}</div>
   <p class="kwf">${coin?'코인은 24시간':'주식은 평일 9:00~15:20 (지금 '+(open?'<b class="up">장 열림</b>':'장 닫힘')+')'} · 맥북이 켜져 있는 동안 1분마다 확인 · ${LM(st.limits)}</p>
   ${B.length?B.map(row).join(''):'<div class="t2empty">아직 만든 자동 매매가 없어요</div>'}
   <div class="kwnew"><span>지금 고른 <b>${E(cur.name)}</b> · <b>${E(SKN[cur.sk]||cur.sk)}</b>로</span></div><div class="kwnew2">${rgHtml('botkrw',{botkrw:+localStorage.getItem('kw-botkrw')||100000})}<button class="kwbuy" id="kwbadd">+ 자동 매매 만들기</button></div><div class="kwr" id="kwbr"></div></div>`;
  const re=()=>bots(el,cur);bindTG(el,re);el.querySelectorAll('[data-rg]').forEach(r=>r.oninput=()=>rgRead(el,{}));rgRead(el,{});
  el.querySelector('#kwbadd').onclick=async()=>{const o={};rgRead(el,o);const krw=Math.max(1000,o.botkrw||0);localStorage.setItem('kw-botkrw',krw);
    try{const x=await j('/bots',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sym:code,name:cur.name,sk:cur.sk,P:cur.P||{},sl:+cur.sl||0,tp:+cur.tp||0,krw,on:false})});if(!x.ok)throw new Error(x.err)}catch(e){el.querySelector('#kwbr').textContent='만들지 못했어요: '+e.message;return}re()};
  el.querySelectorAll('[data-bot]').forEach(b=>b.onclick=async()=>{const on=b.dataset.on==='1',bt=B.find(x=>x.id===b.dataset.bot);
    if(on&&st.live&&!st.mock&&!confirm(`${bt.name||bt.sym} 자동 매매를 실전으로 실행할까요?\n규칙에 맞으면 진짜 돈으로 키움에 주문이 나가요.`))return;b.disabled=true;
    try{await j('/bots',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:bt.id,sym:bt.sym,on})})}catch(e){}re()});
  el.querySelectorAll('[data-bdel]').forEach(b=>b.onclick=async()=>{const bt=B.find(x=>x.id===b.dataset.bdel);if(bt.pos&&!confirm('이 자동 매매는 아직 산 것을 갖고 있어요. 지워도 산 주식은 계좌에 그대로 남아요. 지울까요?'))return;
    try{await j('/bots/del',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:bt.id})})}catch(e){}re()});
  clearTimeout(bots._t);bots._t=setTimeout(()=>{if(document.body.contains(el))re()},30000)}
async function page(m){m=m||document.getElementById('m');const tok=(page.k=(page.k||0)+1);
  if(!m.querySelector('#kwpg'))m.innerHTML='<div class="kwpg" id="kwpg"><div class="t2empty">키움 계좌를 불러오는 중…</div></div>';const W=m.querySelector('#kwpg');
  const st=await status();if(tok!==page.k)return;
  if(!st){W.innerHTML=`<section class="t2card kwhero off"><h2>🔌 맥북 연결 프로그램이 꺼져 있어요</h2><p>맥북이 켜져 있고 연결 프로그램이 돌고 있어야 키움 계좌가 보여요. 맥북을 다시 켰다면 연결 프로그램을 다시 켜야 해요.</p></section>`;return}
  if(!st.key){W.innerHTML=`<section class="t2card kwhero off"><h2>🔑 키움 키가 아직 없어요</h2></section>`;return}
  const md=mode(st);let a;try{a=await j('/account')}catch(e){a={ok:false,err:'연결 끊김'}}if(tok!==page.k)return;
  if(!a.ok){const st2=await status();W.innerHTML=ipBan(st2)+`<section class="t2card kwhero off"><h2>계좌를 못 불러왔어요</h2><p>${E(a.err)}</p><button class="kwrun" onclick="KW.page()">다시 불러오기</button></section>`;return}
  const cash=a.cash||{},tot=a.asset||(a.eval+(cash.d2||cash.entr||0)),up=a.pl>=0,cls=up?'up':'dn',sg=v=>(v>=0?'+':'')+N(v);
  const rows=a.rows.slice().sort((x,y)=>y.eval-x.eval),cashV=Math.max(0,cash.d2||cash.entr||0),parts=[...rows.map(r=>({n:r.name,v:r.eval})),{n:'현금',v:cashV}].filter(x=>x.v>0),sum=parts.reduce((s,x)=>s+x.v,0)||1;
  const COL=['#3182f6','#00c4b4','#ffb300','#f04452','#7b61ff','#ff7a45','#8bc34a','#00a3ff','#c06cff','#5f6b7a'];
  W.innerHTML=`<section class="t2card kwhero ${md[2]}"><div class="kwtop"><div><div class="kwlab">내 키움 계좌 · ${E(md[0]+' '+md[1])}</div><div class="kwtot">${N(tot)}<small>원</small></div>
     <div class="kwpl ${cls}">주식 평가손익 ${sg(a.pl)}원 (${(a.rt>=0?'+':'')+a.rt.toFixed(2)}%)</div></div><div class="kwtr">${TG(st)}<button class="kwref" onclick="KW.page()">↻ 새로고침</button><span class="kwt">${new Date(a.t).toLocaleTimeString('ko-KR')} 기준 · 20초마다 자동</span></div></div>
   <div class="kwstack">${parts.map((x,i)=>`<i style="width:${(x.v/sum*100).toFixed(2)}%;background:${x.n==='현금'?'#d1d6db':COL[i%COL.length]}" title="${E(x.n)} ${N(x.v)}원 (${(x.v/sum*100).toFixed(1)}%)"></i>`).join('')}</div>
   <div class="kwleg">${parts.map((x,i)=>`<span><b style="background:${x.n==='현금'?'#d1d6db':COL[i%COL.length]}"></b>${E(x.n)} ${(x.v/sum*100).toFixed(1)}%</span>`).join('')}</div></section>
  <div class="kwgrid"><div class="kwk"><span>주식 평가금액</span><b>${N(a.eval)}원</b><em>산 돈 ${N(a.pur)}원</em></div><div class="kwk"><span>예수금 (지금 현금)</span><b>${N(cash.entr)}원</b><em>이틀 뒤(D+2) ${N(cash.d2)}원</em></div>
   <div class="kwk"><span>주문 가능 금액</span><b>${N(cash.ord)}원</b><em>지금 바로 살 수 있는 돈</em></div><div class="kwk"><span>출금 가능 금액</span><b>${N(cash.out)}원</b><em>${cash.uncla?'<span class="dn">미수 '+N(cash.uncla)+'원</span>':'미수 없음'}</em></div></div>
  <section class="t2card"><h3>갖고 있는 주식 ${rows.length}개</h3>${rows.length?`<div class="kwtw"><table class="kwtb kwhold"><tr><th>종목</th><th>수량</th><th>평균 산 값</th><th>지금 값</th><th>평가금액</th><th>손익</th><th>수익률</th><th>비중</th><th></th></tr>
   ${rows.map(r=>`<tr><td><b>${E(r.name)}</b><small>${E(r.code)}</small></td><td>${N(r.qty)}주</td><td>${N(r.avg)}</td><td>${N(r.cur)}</td><td>${N(r.eval)}</td><td class="${r.pl>=0?'up':'dn'}">${sg(r.pl)}</td><td class="${r.rt>=0?'up':'dn'}">${(r.rt>=0?'+':'')+r.rt.toFixed(2)}%</td><td>${(r.eval/sum*100).toFixed(1)}%</td><td><button data-kwgo="${E(r.code)}">주문</button></td></tr>`).join('')}</table></div>`:'<div class="t2empty">갖고 있는 주식이 없어요</div>'}</section>
  <section class="t2card"><h3>오늘 주문</h3><div id="kwpord"><div class="t2empty">불러오는 중…</div></div></section>
  <section class="t2card"><h3>자동 매매</h3><div id="kwpbot"></div><p class="t2fine">새 자동 매매는 <a href="#bot">자동 투자</a> → 주식에서 종목·방법을 고르고 만들어요. 위 금액은 키움 서버 값 그대로예요(추정 예탁 자산 = 주식 평가 + D+2 예수금).</p></section>`;
  bindTG(W,()=>page(m));ords(W.querySelector('#kwpord'),()=>page(m));
  const f=rows[0]||{code:'005930',name:'삼성전자'};bots(W.querySelector('#kwpbot'),{sym:f.code,name:f.name,sk:'ma',P:{s:5,l:20},sl:5,tp:0});
  W.querySelectorAll('[data-kwgo]').forEach(b=>b.onclick=()=>goStock(b.dataset.kwgo,(rows.find(r=>r.code===b.dataset.kwgo)||{}).name));
  clearTimeout(page._t);page._t=setTimeout(()=>{if(document.body.contains(W)&&location.hash.startsWith('#kiwoom'))page(m)},20000)}
/* ---------- 조건 검색기 + 실시간 손익 창 ---------- */
const SCD={name:'내 검색기',mk:'all',pmin:5000,pmax:50000,capmin:1000,capmax:0,chmin:1,chmax:8,vmin:100000,noWarn:true,etf:false,q:''};
const SCB={budget:1000000,maxn:5,per:0,tp:3,sl:3,save_pct:30,cool_min:30,scan_min:3,risk_pct:0,day_loss:0,day_goal:0,day_max:0,be_pct:0,wick:0,split:0,win_to:0};
const KJ={maxn:3,per:0,tp:6,sl:3,save_pct:50,cool_min:60,risk_pct:1,day_loss:10,day_goal:3,day_max:3,be_pct:2,wick:15,split:1,win_to:660};
function scGet(){try{return Object.assign({},SCD,SCB,JSON.parse(localStorage.getItem('kw-scf')||'{}'))}catch(e){return Object.assign({},SCD,SCB)}}
const KO=v=>{v=+v;const a=Math.abs(v);return a>=1e8?(v/1e8).toFixed(a>=1e9?0:1).replace(/\.0$/,'')+'억':a>=1e4?(v/1e4).toFixed(a>=1e5?0:1).replace(/\.0$/,'')+'만':(+v.toFixed(2)).toLocaleString('ko-KR')};
const nice=v=>{if(v<=0)return v;const e=Math.pow(10,Math.floor(Math.log10(v))-1);return Math.round(v/e)*e};
const RG={p:{lab:'주가',unit:'원',lo:100,hi:1e6,log:1,a:'pmin',b:'pmax'},cap:{lab:'시가총액',unit:'억 원',lo:10,hi:1e6,log:1,a:'capmin',b:'capmax'},ch:{lab:'오늘 등락률 (어제보다)',unit:'%',lo:-30,hi:30,st:0.5,a:'chmin',b:'chmax'},
  vmin:{lab:'오늘 거래량 최소',unit:'주',lo:1e3,hi:5e7,log:1,one:1,none:'lo'},budget:{lab:'처음 넣을 돈',unit:'원',lo:1e5,hi:1e9,log:1,one:1},maxn:{lab:'동시에 들고 있을 종목 수',unit:'개',lo:1,hi:20,st:1,one:1},
  per:{lab:'한 종목에 쓸 돈',unit:'원',lo:1e4,hi:1e8,log:1,one:1,none:'lo',nonetxt:'자동 (돈 ÷ 종목 수)'},tp:{lab:'이만큼 오르면 팔기 (익절)',unit:'%',lo:0.5,hi:30,st:0.5,one:1},sl:{lab:'이만큼 내리면 팔기 (손절)',unit:'%',lo:0,hi:30,st:0.5,one:1,none:'lo',nonetxt:'손절 안 함'},
  save_pct:{lab:'이익 중 따로 떼어 둘 몫 🔒',unit:'%',lo:0,hi:100,st:5,one:1},cool_min:{lab:'판 종목 다시 사기까지',unit:'분',lo:0,hi:240,st:5,one:1},papamt:{lab:'',unit:'원',lo:1e6,hi:1e10,log:1,one:1},botkrw:{lab:'한 번에 살 돈',unit:'원',lo:1e4,hi:1e8,log:1,one:1},scan_min:{lab:'검색 간격',unit:'분',lo:1,hi:30,st:1,one:1},
  risk_pct:{lab:'한 번에 잃어도 되는 돈 (계좌의 %)',unit:'%',lo:0,hi:5,st:0.25,one:1,none:'lo',nonetxt:'안 씀 (한 종목 돈 그대로)'},day_loss:{lab:'하루 손실 한도 (넘으면 그날 그만)',unit:'%',lo:0,hi:30,st:1,one:1,none:'lo',nonetxt:'안 씀'},
  day_goal:{lab:'하루 목표 이익 (넘으면 그날 그만)',unit:'%',lo:0,hi:20,st:0.5,one:1,none:'lo',nonetxt:'안 씀'},day_max:{lab:'하루 최대 사는 횟수',unit:'번',lo:0,hi:20,st:1,one:1,none:'lo',nonetxt:'제한 없음'},
  be_pct:{lab:'이만큼 오르면 손절을 본전으로 (이익 잠금)',unit:'%',lo:0,hi:10,st:0.5,one:1,none:'lo',nonetxt:'안 씀'},wick:{lab:'살 때 윗꼬리 최대 (꼬리 긴 가짜 돌파 거르기)',unit:'%',lo:0,hi:50,st:5,one:1,none:'lo',nonetxt:'안 거름'},
  split:{fmt:v=>v?'씀':'안 씀',lab:'2분할: 손절폭만큼 오르면 절반 팔고 나머지는 본전 손절',unit:'',lo:0,hi:1,st:1,one:1,none:'lo',nonetxt:'안 씀'},win_to:{fmt:v=>`9:00 ~ ${Math.floor(v/60)}:${String(Math.round(v%60)).padStart(2,'0')}`,lab:'새로 사는 시간 (김직선: 장 시작 2시간)',unit:'분',lo:540,hi:920,st:10,one:1,none:'lo',nonetxt:'장 내내'}};
const R1=1000,toT=(g,v)=>g.log?(v<=0?0:Math.round(Math.log(v/g.lo)/Math.log(g.hi/g.lo)*R1)):Math.round((v-g.lo)/(g.hi-g.lo)*R1),toV=(g,t)=>{t=+t;const v=g.log?g.lo*Math.pow(g.hi/g.lo,t/R1):g.lo+(g.hi-g.lo)*t/R1;return g.log?nice(v):Math.round(v/(g.st||1))*(g.st||1)};
function rgHtml(k,F){const g=RG[k];if(g.one){const v=+F[k]||0,none=g.none==='lo'&&!v;return`<div class="rg" data-rg="${k}"><div class="rgh"><span>${g.lab}</span><b data-rv>${none?(g.nonetxt||'제한 없음'):(g.fmt?g.fmt(v):KO(v)+g.unit)}</b></div><div class="rgt one"><input type="range" min="0" max="${R1}" value="${none?0:Math.max(0,Math.min(R1,toT(g,v)))}" data-r1></div></div>`}
  const va=F[g.a],vb=F[g.b],ta=va==null||va===''||(va===0&&k!=='ch')?0:Math.max(0,toT(g,va)),tb=vb==null||vb===''||(vb===0&&k!=='ch')?R1:Math.min(R1,toT(g,vb));
  return`<div class="rg" data-rg="${k}"><div class="rgh"><span>${g.lab}</span><b data-rv></b></div><div class="rgt"><div class="rgf"></div><input type="range" min="0" max="${R1}" value="${ta}" data-ra><input type="range" min="0" max="${R1}" value="${tb}" data-rb></div></div>`}
function rgRead(box,o){box.querySelectorAll('[data-rg]').forEach(el=>{const k=el.dataset.rg,g=RG[k],lab=el.querySelector('[data-rv]');
  if(g.one){const t=+el.querySelector('[data-r1]').value;const none=g.none==='lo'&&t===0;o[k]=none?0:toV(g,t);lab.textContent=none?(g.nonetxt||'제한 없음'):(g.fmt?g.fmt(o[k]):KO(o[k])+g.unit);return}
  let a=el.querySelector('[data-ra]'),b=el.querySelector('[data-rb]');if(+a.value>+b.value){const t=a.value;a.value=b.value;b.value=t}
  const ta=+a.value,tb=+b.value,va=ta<=0?null:toV(g,ta),vb=tb>=R1?null:toV(g,tb);
  o[g.a]=va==null?(k==='ch'?null:0):(k==='ch'&&va===0?0.001:va);o[g.b]=vb==null?(k==='ch'?null:0):(k==='ch'&&vb===0?-0.001:vb);
  el.querySelector('.rgf').style.cssText=`left:${ta/R1*100}%;right:${100-tb/R1*100}%`;
  lab.textContent=va==null&&vb==null?'제한 없음':`${va==null?'제한 없음':KO(va)+g.unit} ~ ${vb==null?'제한 없음':KO(vb)+g.unit}`})}
function scAdvice(sc){const h=sc.hist||[],a=[];if(!h.length){a.push(sc.found&&!sc.found.length?'조건에 맞는 종목이 0개예요. 가격 범위나 등락률 범위를 넓혀 보세요.':'아직 끝난 거래가 없어요. 거래가 쌓이면 무엇이 잘 됐는지 알려 드려요.');return a}
  const w=h.filter(x=>x.pl>0),l=h.filter(x=>x.pl<=0),wr=w.length/h.length*100,aw=w.length?w.reduce((s,x)=>s+x.pl,0)/w.length:0,al=l.length?l.reduce((s,x)=>s+x.pl,0)/l.length:0;
  a.push(`이긴 거래 ${w.length}번 / 진 거래 ${l.length}번 (승률 ${wr.toFixed(0)}%) · 평균 이익 ${N(aw)}원 · 평균 손해 ${N(al)}원`);
  if(l.length>=3&&wr<40)a.push(`승률이 ${wr.toFixed(0)}%로 낮아요. 익절 %를 ${Math.max(1,(+sc.tp||3)-1)}%로 낮추거나, 사는 조건의 등락률 위쪽(지금 ${sc.cond&&sc.cond.chmax||'제한 없음'}%)을 낮춰 너무 오른 종목을 피해 보세요.`);
  if(w.length&&l.length&&Math.abs(al)>aw*1.5)a.push(`한 번 질 때 잃는 돈(${N(-al)}원)이 이길 때 버는 돈(${N(aw)}원)의 ${(Math.abs(al)/aw).toFixed(1)}배예요. 손절 %를 줄이면 손해가 작아져요.`);
  const byC={};h.forEach(x=>{byC[x.name]=(byC[x.name]||0)+x.pl});const worst=Object.entries(byC).sort((x,y)=>x[1]-y[1])[0];if(worst&&worst[1]<0)a.push(`가장 많이 잃은 종목: ${worst[0]} ${N(worst[1])}원. 반복해서 지면 검색어나 시가총액 조건으로 빼 보세요.`);
  if(+sc.pool<(+sc.per||+sc.budget/(+sc.maxn||5))*0.5)a.push('운용할 돈이 거의 다 들어가 있어요. 새로 사려면 보유 종목이 팔려야 해요.');
  return a}
function pnlPane(S,B){const all=[...S.map(x=>({k:'s',x})),...B.map(x=>({k:'b',x}))];let rpl=0,upl=0,saved=0,pool=0,hold=0,n=0;const ev=[];
  S.forEach(sc=>{rpl+=sc.pl||0;saved+=sc.saved||0;pool+=sc.pool||0;n+=sc.n||0;Object.entries(sc.held||{}).forEach(([c,h])=>{const v=(h.now||h.px)*h.qty;hold+=v;upl+=v-h.cost});(sc.hist||[]).forEach(x=>ev.push({t:x.t,src:sc.name,m:`${x.name} ${N(x.qty)}주 팔기 ${N(x.buy)}→${N(x.sell)}원 · ${x.why}`,pl:x.pl,sv:x.saved}));
    Object.entries(sc.held||{}).forEach(([c,h])=>ev.push({t:h.t,src:sc.name,m:`${h.name} ${N(h.qty)}주 사기 ${N(h.px)}원 (조건 맞음)`}))});
  B.forEach(b=>{rpl+=b.pl||0;n+=b.n||0;if(b.pos&&b.last&&b.last.px)upl+=(b.last.px-b.pos.px)*b.pos.qty;if(b.last&&b.last.sig&&/^(buy|sell)/.test(b.last.sig))ev.push({t:b.last.t,src:b.name,m:`${b.last.sig.startsWith('buy')?'사기':'팔기'} · ${b.last.why}`})});
  ev.sort((x,y)=>String(y.t).localeCompare(String(x.t)));const C=v=>v>=0?'up':'dn',S2=v=>(v>=0?'+':'')+N(v);
  return`<div class="pnl"><div class="pnlh">실시간 손익 <span>${new Date().toLocaleTimeString('ko-KR')}</span></div>
   <div class="pnlk"><div><span>번 돈 (끝난 거래)</span><b class="${C(rpl)}">${S2(rpl)}원</b></div><div><span>지금 들고 있는 것 손익</span><b class="${C(upl)}">${S2(upl)}원</b></div><div><span>따로 떼어 둔 돈 🔒</span><b>${N(saved)}원</b></div><div><span>다시 굴릴 돈</span><b>${N(pool)}원</b></div><div><span>들고 있는 주식 값</span><b>${N(hold)}원</b></div><div><span>끝난 거래</span><b>${n}번</b></div></div>
   <div class="pnlt">지금 들고 있는 주식</div><div id="pnlhold">${(window._KWH||'')||'<div class="t2empty">불러오는 중…</div>'}</div>
   <div class="pnlt">거래 기록</div><div class="pnlev">${ev.length?ev.slice(0,40).map(e=>`<div class="pev"><span class="pt">${e.t?new Date(e.t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'}):''}</span><span class="pm"><small>${E(e.src||'')}</small>${E(e.m)}</span>${e.pl!=null?`<b class="${C(e.pl)}">${S2(e.pl)}${e.sv?`<small>🔒${N(e.sv)}</small>`:''}</b>`:''}</div>`).join(''):'<div class="t2empty">아직 거래가 없어요</div>'}</div>
   <div class="pnlt">어떻게 하면 좋을까</div>${S.length?S.map(sc=>`<div class="padv"><b>${E(sc.name)}</b>${scAdvice(sc).map(t=>`<p>${E(t)}</p>`).join('')}</div>`).join(''):'<p class="kwf">검색기를 만들면 여기 결과 분석이 나와요.</p>'}</div>`}
async function scPage(m){m=m||document.getElementById('m');const tok=(scPage.k=(scPage.k||0)+1);const st=await status();if(tok!==scPage.k)return;
  if(!st||!st.key){m.innerHTML=`<div class="kwpg"><section class="t2card kwhero off"><h2>🔌 맥북 연결 프로그램이 꺼져 있어요</h2><p>검색기는 맥북의 키움 연결로 전체 종목(코스피·코스닥)을 확인해요.</p></section></div>`;return}
  const F=scGet();let S=[],B=[],open=false;try{const a=await j('/screeners');S=a.list||[];open=a.open;B=((await j('/bots')).bots)||[]}catch(e){}
  const md=mode(st),first=!m.querySelector('#scw');
  if(first)m.innerHTML=`<div class="scw2" id="scw"><div class="scsum" id="scsum"></div><section class="t2card scq2" id="scquick"></section><div class="sctop"><section class="t2card scch" id="scch"></section><aside class="scr" id="scr"></aside></div><div class="scl" id="scl"></div></div>`;
  const L=m.querySelector('#scl'),R=m.querySelector('#scr');R.innerHTML=pnlPane(S,B);scChart(m.querySelector('#scch'),S,first);scSum(m.querySelector('#scsum'),S,st);
  const scRow=sc=>{const h=Object.values(sc.held||{});return`<div class="kwbot ${sc.on?'on':''}"><div class="kwbt"><b>${E(sc.name)}</b><span>${sc.cond.pmin||sc.cond.pmax?`${N(sc.cond.pmin)}~${sc.cond.pmax?N(sc.cond.pmax):'∞'}원`:'가격 제한 없음'} · 등락 ${sc.cond.chmin??''}~${sc.cond.chmax??''}% · 최대 ${sc.maxn}종목 · 익절 +${sc.tp}% · 손절 ${sc.sl?'−'+sc.sl+'%':'없음'} · 이익의 ${sc.save_pct}% 떼어 두기</span></div>
    <div class="kwbs"><span>굴리는 돈 ${N(sc.pool)}원 · 떼어 둔 돈 🔒${N(sc.saved)}원 · 번 돈 <b class="${(sc.pl||0)>=0?'up':'dn'}">${(sc.pl||0)>=0?'+':''}${N(sc.pl)}원</b></span><span>들고 있음: ${h.length?h.map(x=>`${E(x.name)} ${x.now?((x.now/x.px-1)*100).toFixed(2)+'%':''}`).join(', '):'없음'}</span>${sc.last?`<span class="kwlast">${new Date(sc.last.t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})} ${E(sc.last.why)}</span>`:''}</div>
    <div class="kwba"><button class="kwrun ${sc.on?'on':''}" data-sc="${E(sc.id)}" data-on="${sc.on?0:1}">${sc.on?'■ 멈추기':'▶ 실행'}</button><button class="kwdel" data-scdel="${E(sc.id)}">✕</button></div></div>`};
  if(first){L.innerHTML=`<section class="t2card"><div class="kwh"><h3 style="margin:0">① 어떤 종목을 살까 <small class="kwf">조건 검색</small></h3></div>
     <p class="kwf">코스피·코스닥 전체 종목 중 조건에 맞는 걸 찾아서, ▶ 실행하면 자동으로 사고 → 정한 % 오르면 팔고 → 이익의 일부는 따로 떼어 두고 → 나머지로 다시 사는 걸 반복해요. 주식은 평일 9:00~15:20 (지금 ${open?'<b class="up">장 열림</b>':'장 닫힘'}).</p>
     <div class="scseg">${[['all','전체'],['kospi','코스피'],['kosdaq','코스닥']].map(([k,n])=>`<button data-mk="${k}" class="${F.mk===k?'on':''}">${n}</button>`).join('')}</div>
     <div class="rgs">${rgHtml('p',F)}${rgHtml('cap',F)}${rgHtml('ch',F)}${rgHtml('vmin',F)}</div>
     <div class="scchips"><span>업종</span>${['','반도체','전기전자','제약','바이오','금융','자동차','화학','건설','IT 서비스','운송','기계','유통','음식료','철강','게임','2차전지'].map(q=>`<button data-q="${q}" class="${(F.q||'')===q?'on':''}">${q||'전체'}</button>`).join('')}</div>
     <div class="scchips"><button data-tg="noWarn" class="${F.noWarn?'on':''}">✓ 투자 경고·관리·정지 종목 빼기</button><button data-tg="etf" class="${F.etf?'on':''}">ETF·ETN도 포함</button></div>
     <div class="scbar"><button class="kwbuy" id="scgo">🔎 지금 검색</button><span id="scn" class="kwf"></span></div><div id="scres"></div></section>
    <section class="t2card"><h3>② 사고팔기 규칙 <small class="kwf">자동 매수·매도</small></h3><div class="rgs">${['budget','maxn','per','tp','sl','save_pct','cool_min','scan_min','risk_pct','day_loss','day_goal','day_max','be_pct','wick','split','win_to'].map(k=>rgHtml(k,F)).join('')}</div>
     <div class="scbar"><button class="kwbuy" id="scadd">+ 이 조건으로 검색기 만들기</button><span class="kwf">만든 뒤 ▶ 실행을 눌러야 돌아가요. 수수료·세금(약 0.2%)은 계산에 안 넣었어요.</span></div></section>
    <section class="t2card"><h3>③ 내 자동 매매 <small class="kwf">▶ 실행 / ■ 멈추기</small></h3><div id="sclist"></div></section>
    <section class="t2card"><h3>④ 한 종목 전략 자동 매매 <small class="kwf">위 차트에 띄운 종목으로 만들어요</small></h3><div class="scseg" id="scsk">${Object.entries(SKN).filter(([k])=>k!=='vb').map(([k,n])=>`<button data-sk2="${k}" class="${(localStorage.getItem('kw-sk')||'ma')===k?'on':''}">${n}</button>`).join('')}</div><div id="scbots"></div></section>`;
    const sk=L.querySelector('#scsk');sk.onclick=e=>{const b=e.target.closest('[data-sk2]');if(!b)return;localStorage.setItem('kw-sk',b.dataset.sk2);sk.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));scBots(L)};
    const rd=()=>{const o=scGet();rgRead(L,o);const mk=L.querySelector('[data-mk].on');if(mk)o.mk=mk.dataset.mk;const q=L.querySelector('[data-q].on');o.q=q?q.dataset.q:'';L.querySelectorAll('[data-tg]').forEach(b=>o[b.dataset.tg]=b.classList.contains('on'));
      const pn={'':'전체',kospi:'코스피',kosdaq:'코스닥',all:''};o.name=[pn[o.mk],o.q,o.pmin||o.pmax?`${o.pmin?KO(o.pmin):''}~${o.pmax?KO(o.pmax):''}원`:'',`익절${o.tp}%`].filter(Boolean).join(' ');localStorage.setItem('kw-scf',JSON.stringify(o));return o};
    L.oninput=rd;rd();
    L.addEventListener('click',e=>{const b=e.target.closest('[data-mk],[data-q],[data-tg]');if(!b)return;if(b.dataset.mk)L.querySelectorAll('[data-mk]').forEach(x=>x.classList.toggle('on',x===b));else if(b.dataset.q!=null)L.querySelectorAll('[data-q]').forEach(x=>x.classList.toggle('on',x===b));else b.classList.toggle('on');rd()});
    L.querySelector('#scgo').onclick=async()=>{const o=rd(),cond={};Object.keys(SCD).forEach(k=>cond[k]=o[k]);const r=L.querySelector('#scres'),n=L.querySelector('#scn');n.textContent='찾는 중… (지금 시세 확인에 10~30초)';r.innerHTML='';
      let x;try{const rq=await fetch(U+'/screen?c='+encodeURIComponent(JSON.stringify(cond)),{signal:AbortSignal.timeout(90000)});x=await rq.json()}catch(e){x={ok:false,err:'시간 초과'}}
      if(!x.ok){n.textContent='못 찾았어요: '+x.err;return}n.textContent=`1차 조건 통과 ${N(x.total)}개 → 최종 ${x.rows.length}개`;
      r.innerHTML=x.rows.length?`<div class="kwtw"><table class="kwtb"><tr><th>종목</th><th>시장</th><th>업종</th><th>지금 값</th><th>등락률</th><th>거래량</th><th>시가총액</th><th></th></tr>${x.rows.map(o=>`<tr><td><b>${E(o.name)}</b><small> ${o.code}</small></td><td>${E(o.mk)}</td><td>${E(o.up||'')}</td><td>${N(o.px)}</td><td class="${(o.ch||0)>=0?'up':'dn'}">${o.ch!=null?(o.ch>=0?'+':'')+o.ch.toFixed(2)+'%':'-'}</td><td>${o.v!=null?N(o.v):'-'}</td><td>${N(o.cap)}억</td><td><button data-kwgo="${o.code}" data-nm="${E(o.name)}">차트·주문</button></td></tr>`).join('')}</table></div>`:'<div class="t2empty">조건에 맞는 종목이 없어요</div>';
      r.querySelectorAll('[data-kwgo]').forEach(b=>b.onclick=()=>{scSel(b.dataset.kwgo,b.dataset.nm);scChart(m.querySelector('#scch'),S,'sel');m.querySelector('#scch').scrollIntoView({behavior:'smooth',block:'start'})})};
    L.querySelector('#scadd').onclick=async()=>{const o=rd(),cond={};Object.keys(SCD).forEach(k=>cond[k]=o[k]);const body={name:o.name||'검색기',cond,on:false};Object.keys(SCB).forEach(k=>body[k]=o[k]);
      try{await j('/screeners',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}catch(e){}scPage(m)}}
  if(first){const Q=m.querySelector('#scquick'),F2=scGet(),QK=['budget','maxn','per','tp','sl','save_pct'];
    Q.innerHTML=`<div class="kwh"><h3 style="margin:0">⚡ 바로 정하는 매매 규칙 <small class="kwf">${st.cfg_live?'🔴 실전: 진짜 돈':'📝 연습: 가상 돈'}으로 돌아가요 · 아래 ①②와 같은 값</small></h3></div><div class="rgs q">${QK.map(k=>rgHtml(k,F2)).join('')}</div>
     <div class="scbar"><button class="kwbuy go" id="scqgo">▶ 이 규칙으로 자동 매매 시작</button><button class="kwsm" id="scqkj" title="유튜브 김직선 트레이더 영상에서 뽑은 규칙: 손절 3%·목표 6%(2배), 1회 위험 1%, 하루 손실 10%·목표 3%면 그만, 하루 3번, 손절 뒤 60분 쉬기, 이익 50% 떼어 두기, +2%면 본전 잠금, 윗꼬리 15% 넘는 돌파는 안 삼, 물타기 안 함">📺 김직선 규칙 한 번에 넣기</button><span class="kwf" id="scqmsg">조건(어떤 종목을 살지)은 아래 ①에서 정해요. 지금: ${E(F2.name||'')}</span></div>`;
    const sync=()=>{QK.forEach(k=>{const a=Q.querySelector(`[data-rg="${k}"] [data-r1]`),b=L.querySelector(`[data-rg="${k}"] [data-r1]`);if(a&&b)b.value=a.value});rgRead(Q,{});L.oninput&&L.oninput()};Q.oninput=sync;rgRead(Q,{});
    Q.querySelector('#scqgo').onclick=async()=>{sync();const o=scGet(),cond={};Object.keys(SCD).forEach(k=>cond[k]=o[k]);const body={name:o.name||'자동 매매',cond,on:true};Object.keys(SCB).forEach(k=>body[k]=o[k]);
      if(st.cfg_live&&!confirm('실전입니다. 진짜 돈으로 이 규칙대로 자동 매매를 시작할까요?'))return;const g=Q.querySelector('#scqgo');g.disabled=true;g.textContent='시작하는 중…';
      try{const x=await j('/screeners',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});Q.querySelector('#scqmsg').textContent=x.ok===false?'못 만들었어요: '+x.err:'시작했어요 — 아래 ③ 내 자동 매매에서 ■ 멈추기로 끌 수 있어요'}catch(e){Q.querySelector('#scqmsg').textContent='맥북 연결 프로그램과 연결이 끊겼어요'}
      g.disabled=false;g.textContent='▶ 이 규칙으로 자동 매매 시작';scPage(m)};
    Q.querySelector('#scqkj').onclick=()=>{let f={};try{f=JSON.parse(localStorage.getItem('kw-scf')||'{}')}catch(e){}Object.assign(f,KJ);localStorage.setItem('kw-scf',JSON.stringify(f));L.innerHTML='';m.innerHTML='';scPage(m);setTimeout(()=>{const x=document.querySelector('#scqmsg');if(x)x.textContent='김직선 규칙을 넣었어요: 손절 3%·목표 6%·1회 위험 1%·하루 손실 10%/목표 3%·하루 3번·쉬기 60분·이익 50% 떼기·+2% 본전 잠금·윗꼬리 15% 거르기. ▶ 시작을 누르면 돌아가요.'},400)};
    L.addEventListener('input',()=>{QK.forEach(k=>{const a=Q.querySelector(`[data-rg="${k}"] [data-r1]`),b=L.querySelector(`[data-rg="${k}"] [data-r1]`);if(a&&b)a.value=b.value});rgRead(Q,{})})}
  L.querySelector('#sclist').innerHTML=S.length?S.map(scRow).join(''):'<div class="t2empty">아직 만든 검색기가 없어요</div>';if(first)scBots(L);bindTG(L,()=>{L.innerHTML='';m.innerHTML='';scPage(m)});
  L.querySelectorAll('[data-sc]').forEach(b=>b.onclick=async()=>{const on=b.dataset.on==='1',sc=S.find(x=>x.id===b.dataset.sc);if(on&&st.live&&!confirm(`${sc.name}을 실전으로 실행할까요?\n조건에 맞으면 진짜 돈으로 키움에 주문이 나가요.`))return;b.disabled=true;
    try{await j('/screeners',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:sc.id,on})})}catch(e){}scPage(m)});
  L.querySelectorAll('[data-scdel]').forEach(b=>b.onclick=async()=>{const sc=S.find(x=>x.id===b.dataset.scdel);if(!confirm(`${sc.name}을 지울까요?${Object.keys(sc.held||{}).length?'\n들고 있는 주식은 계좌에 그대로 남아요.':''}`))return;try{await j('/screeners/del',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:sc.id})})}catch(e){}scPage(m)});
  clearTimeout(scPage._t);scPage._t=setTimeout(()=>{if(document.body.contains(R)&&location.hash.startsWith('#screen'))scPage(m)},15000)}
function scSelGet(){try{return JSON.parse(localStorage.getItem('kw-scsel'))||{code:'005930',name:'삼성전자'}}catch(e){return{code:'005930',name:'삼성전자'}}}
function scSel(code,name){localStorage.setItem('kw-scsel',JSON.stringify({code,name}));const L=document.querySelector('#scl');if(L)scBots(L)}
function scBots(L){const el=L.querySelector('#scbots');if(!el)return;const s=scSelGet(),sk=localStorage.getItem('kw-sk')||'ma',P={ma:{s:5,l:20},rsi:{n:14,lo:30,hi:70},bb:{n:20,k:2},wb:{tp:0},rt25:{gap:8,look:20,ret:25},ham:{rr:2},ma20x:{n:20}}[sk]||{};bots(el,{sym:s.code,name:s.name,sk,P,sl:5,tp:0})}
let _scc={};
function scHeld(S){const o=[];(S||[]).forEach(sc=>Object.entries(sc.held||{}).forEach(([c,h])=>{if(!o.some(x=>x.c===c))o.push({c,n:h.name})}));return o}
function scMarks(S,code){const mk=[];(S||[]).forEach(sc=>{(sc.hist||[]).filter(h=>h.code===code).forEach(h=>{if(h.bt)mk.push({t:h.bt,side:'buy'});mk.push({t:h.t,side:'sell'})});const h=(sc.held||{})[code];if(h)mk.push({t:h.t,side:'buy'})});return mk}
async function scLoad(force){const s=scSelGet(),tf=localStorage.getItem('kw-sctf')||'d';if(!_scc.kc)return;if(!force&&_scc.code===s.code&&_scc.tf===tf&&Date.now()-_scc.at<(/^t/.test(tf)?15000:/^\d+$/.test(tf)?60000:600000))return;
  const keep=_scc.code===s.code&&_scc.tf===tf;_scc.code=s.code;_scc.tf=tf;_scc.at=Date.now();if(!keep)_scc.kc.loading(`${s.name} ${{d:'일봉',w:'주봉',m:'월봉'}[tf]||tf+'분봉'} 불러오는 중…`);
  const x=await chart(s.code,tf);if(_scc.code!==s.code||_scc.tf!==tf)return;if(x.err){_scc.kc.error('차트를 못 불러왔어요: '+x.err);return}_scc.kc.key&&_scc.kc.key(s.code);_scc.kc.set(x.rows,tf,keep);_scc.kc.src(x.src,x.warn)}
async function scHead(box,S){const s=scSelGet();let q=null;try{q=await j('/quote?code='+s.code)}catch(e){}if(scSelGet().code!==s.code)return;const hd=box.querySelector('#schd');if(!hd)return;
  const ch=q&&q.ch!=null?+q.ch:0,held=scHeld(S);if(q&&q.px&&_scc.kc&&_scc.tf==='d')_scc.kc.tick(q.px);
  hd.querySelector('.scnmw').innerHTML=`<b class="scnm">${E(s.name)}</b> <small>${E(s.code)}</small><div class="scpx ${ch>=0?'up':'dn'}">${q&&q.px?N(q.px):'-'}<small>원</small> <em>${ch>=0?'▲':'▼'} ${(ch>=0?'+':'')+ch.toFixed(2)}%</em></div>`;
  hd.querySelector('.scq').innerHTML=q&&q.px?[['시가',N(q.o)],['고가',N(q.h)],['저가',N(q.l)],['거래량',KO(q.v)+'주'],['시가총액',q.cap?(q.cap>=1e4?(q.cap/1e4).toFixed(1)+'조':N(q.cap)+'억'):'-'],['PER',q.per||'-']].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join(''):'';
  const hc=box.querySelector('#schc');hc.innerHTML=held.length?`<span>들고 있는 종목</span>${held.map(h=>`<button data-scs="${h.c}" data-nm="${E(h.n)}" class="${h.c===s.code?'on':''}">${E(h.n)}</button>`).join('')}`:'';
  if(_scc.kc)_scc.kc.marks(scMarks(S,s.code))}
function scChart(box,S,force){if(!box)return;const s=scSelGet();
  if(force||!box.querySelector('#sckc')){box.innerHTML=`<div class="scchh" id="schd"><div class="scnmw"></div><div class="scq"></div><div class="scfw"><input id="scfind" placeholder="🔎 종목 이름·코드 (키움 전체)" list="scdl" class="scfind"><datalist id="scdl"></datalist></div></div><div class="scchips" id="schc"></div><div id="sckc"></div><div class="scob"><div id="scbook" class="kob"></div><div id="sckw" class="sckw"></div></div>`;
    _scc={kc:KC.mount(box.querySelector('#sckc'),{tf:localStorage.getItem('kw-sctf')||'d',height:Math.max(380,Math.min(560,innerHeight-330)),onTf:tf=>{localStorage.setItem('kw-sctf',tf);scLoad(true)}})};
    box.addEventListener('click',e=>{const b=e.target.closest('[data-scs]');if(!b)return;scSel(b.dataset.scs,b.dataset.nm);scChart(box,_scc.S,'sel')});
    const f=box.querySelector('#scfind'),dl=box.querySelector('#scdl');stocks().then(L=>{if(!L)return;f.oninput=()=>{const v=f.value.trim();if(!v){dl.innerHTML='';return}const hit=L.filter(x=>x.name.includes(v)||x.code.startsWith(v)).slice(0,20);dl.innerHTML=hit.map(x=>`<option value="${E(x.name)} ${x.code}">`).join('');const ex=L.find(x=>v===x.name+' '+x.code||v===x.code||v===x.name);if(ex){f.value='';dl.innerHTML='';f.blur();scSel(ex.code,ex.name);scChart(box,_scc.S,'sel')}}})}
  _scc.S=S;if(force==='sel'||force===true||!_scc.ord||_scc.ord!==s.code){_scc.ord=s.code;into(box.querySelector('#sckw'),s.code,s.name);book(box.querySelector('#scbook'),s.code,box)}
  scLoad(force==='sel');scHead(box,S)}
async function scSum(el,S,st){if(!el)return;let a=_scc.acc,pp=_scc.pap;if(!a||Date.now()-a.at>14000){try{a=await j('/account');a.at=Date.now();_scc.acc=a}catch(e){a=null}try{pp=await j('/paper');_scc.pap=pp}catch(e){pp=null}}
  const pool=S.reduce((x,sc)=>x+(sc.on?(+sc.pool||0):0),0),saved=S.reduce((x,sc)=>x+(+sc.saved||0),0),live=!!st.cfg_live,sg=v=>(v>=0?'+':'')+N(v),C=v=>v>=0?'up':'dn';
  const ban=ipBan(st),c=(a&&a.cash)||{},ord=c.ord!=null?c.ord:(c.d2||0),realTot=a&&a.ok?(a.asset||(a.eval+(c.d2||c.entr||0))):null;
  const hrow=(r,tag)=>`<div class="phr" data-scs="${E(r.code)}" data-nm="${E(r.name)}"><span><b>${E(r.name)}</b><small>${tag} · ${N(r.qty)}주 · 평균 ${N(r.avg)}</small></span><span class="${C(r.pl)}"><b>${sg(r.pl)}</b><small>${(r.rt>=0?'+':'')+(+r.rt||0).toFixed(2)}% · ${N(r.eval)}원</small></span></div>`;
  const hr=[...(!live&&pp&&pp.ok?pp.rows.map(r=>hrow(r,'📝 연습')):[]),...(a&&a.ok?a.rows.map(r=>hrow(r,'키움 실제')):[])];window._KWH=hr.length?hr.join(''):'<div class="t2empty">들고 있는 주식이 없어요</div>';const ph=document.getElementById('pnlhold');if(ph)ph.innerHTML=window._KWH;
  const sw=`<div class="scsk md ${live?'live':''}"><span>매매 방식 <i>한 번 누르면 바로 바뀜</i></span>${TG(st)}<small>${live?'진짜 돈으로 키움에 주문':'가상 돈으로만 사고팔기 (키움에 안 보냄)'}</small></div>`;
  if(live){el.innerHTML=ban+(a&&a.ok?`<div class="scsk big r"><span>지금 투자할 수 있는 돈 <i>키움 주문 가능 금액</i></span><b>${N(ord)}<small>원</small></b><small>출금 가능 ${N(c.out)}원</small></div>
   <div class="scsk"><span>총자산 (키움)</span><b>${N(realTot)}원</b><small>예수금 (이틀 뒤) ${N(c.d2)}원</small></div>
   <div class="scsk"><span>주식 평가</span><b>${N(a.eval)}원</b><small class="${C(a.pl)}">손익 ${sg(a.pl)}원 (${(a.rt>=0?'+':'')+(+a.rt||0).toFixed(2)}%)</small></div>`:`<div class="scsk big r"><span>지금 투자할 수 있는 돈</span><b>-</b><small>${E(a&&a.err||'계좌를 못 불러왔어요')}</small></div><div class="scsk"></div><div class="scsk"></div>`)+`<div class="scsk"><span>자동 매매가 굴리는 돈</span><b>${N(pool)}원</b><small>떼어 둔 돈 🔒 ${N(saved)}원</small></div>`+sw}
  else{const P=pp&&pp.ok?pp:{cash:0,total:0,eval:0,pl:0,rt:0,start:5e8};const amt=+localStorage.getItem('kw-papamt')||P.start||5e8;
   el.innerHTML=ban+`<div class="scsk big"><span>📝 연습 돈 · 지금 투자할 수 있는 돈</span><b>${N(P.cash)}<small>원</small></b><small>연습 총자산 ${N(P.total)}원 · <span class="plx">${sg(P.pl)}원 (${(P.rt>=0?'+':'')+(+P.rt||0).toFixed(2)}%)</span></small></div>
   <div class="scsk papset"><span>연습 돈 정하기</span>${rgHtml('papamt',{papamt:amt})}<button class="kwbuy" id="papgo">이 금액으로 새로 시작</button></div>
   <div class="scsk"><span>연습으로 산 주식</span><b>${N(P.eval)}원</b><small>처음 넣은 돈 ${N(P.start)}원</small></div>
   <div class="scsk"><span>키움 실제 계좌 (참고)</span><b>${realTot!=null?N(realTot)+'원':'-'}</b><small>주문 가능 ${a&&a.ok?N(ord)+'원':'-'}</small></div>`+sw;
   const ps=el.querySelector('.papset');ps.oninput=()=>{const o={};rgRead(ps,o);localStorage.setItem('kw-papamt',o.papamt)};rgRead(ps,{});
   el.querySelector('#papgo').onclick=async()=>{const o={};rgRead(ps,o);if(!confirm(`연습 계좌를 ${N(o.papamt)}원으로 새로 시작할까요?\n연습으로 산 주식·기록은 지워져요 (진짜 계좌와는 상관없어요).`))return;try{const x=await j('/paper',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cash:o.papamt})});_scc.pap=x}catch(e){}scSum(el,S,st)}}
  bindTG(el,()=>{const m=document.getElementById('m');m.innerHTML='';scPage(m)})}
async function chart(code,tf){tf=tf||'d';const yk=[code+'.KS',code+'.KQ'].find(k=>window.ED&&ED.yo&&ED.yo[k]);let err='';
  try{const r=await fetch(U+'/chart?code='+code+'&tf='+tf,{signal:AbortSignal.timeout(20000)});const x=await r.json();if(x.ok&&x.rows&&x.rows.length)return{src:'키움 실시간 자료',rows:x.rows.map(r=>({t:r[0],o:r[1]||r[4],h:r[2]||r[4],l:r[3]||r[4],c:r[4],v:r[5]||0}))};err=x.err||'자료 없음'}catch(e){err='맥북 연결 프로그램이 꺼져 있어요'}
  if(/IP/.test(err))err='키움에 지금 맥북 인터넷 주소(IP)가 등록돼 있지 않아요';
  if(yk&&!/^t|^\d/.test(tf)&&window.TRX){const R=TRX.srows(yk).map(r=>({t:r.t,o:r.o,h:r.h,l:r.l,c:r.c,v:r.v||0}));if(R.length)return{src:'하루 1번 받은 자료 (키움 연결 안 됨: '+err+')',rows:KC.agg(R,tf),warn:1}}
  return{err:(/^t|^\d/.test(tf)?'틱·분봉은 키움 연결이 있어야 보여요 — ':'')+err}}
async function book(el,code,root){if(!el)return;clearTimeout(book._t);const tk=(book.k=(book.k||0)+1);let x=null;try{x=await j('/orderbook?code='+code)}catch(e){}if(tk!==book.k||!document.body.contains(el))return;
  if(!x||!x.ok){el.innerHTML=`<div class="kobh">호가</div><div class="t2empty">${E(x&&x.err&&/IP/.test(x.err)?'키움에 지금 인터넷 주소(IP)가 등록돼 있지 않아요':x&&x.err||'맥북 연결 프로그램이 꺼져 있어요')}</div>`;book._t=setTimeout(()=>book(el,code,root),15000);return}
  const mx=Math.max(1,...x.ask.map(a=>a[1]),...x.bid.map(a=>a[1])),cur=_scc.kc&&_scc.last||0,row=(p,q,side)=>p?`<div class="kobr ${side}" data-px="${p}"><span class="kq">${side==='a'?`<i style="width:${q/mx*100}%"></i>${N(q)}`:''}</span><b>${N(p)}</b><span class="kq">${side==='b'?`<i style="width:${q/mx*100}%"></i>${N(q)}`:''}</span></div>`:'';
  el.innerHTML=`<div class="kobh">호가 <small>10단계 · 3초마다 · 가격을 누르면 주문 가격에 들어가요</small></div><div class="kobl">${x.ask.slice().reverse().map(a=>row(a[0],a[1],'a')).join('')}${x.bid.map(a=>row(a[0],a[1],'b')).join('')}</div>
   <div class="kobt"><span>팔려는 양 <b class="dn">${N(x.tsel)}</b></span><span>사려는 양 <b class="up">${N(x.tbuy)}</b></span></div>`;
  el.onclick=e=>{const r=e.target.closest('[data-px]');if(!r)return;const p=(root||document).querySelector('#kwp');if(p){p.value=r.dataset.px;p.dispatchEvent(new Event('input'));p.classList.add('flash');setTimeout(()=>p.classList.remove('flash'),500)}};
  book._t=setTimeout(()=>{if(document.body.contains(el)&&!document.hidden)book(el,code,root);else if(document.body.contains(el))book._t=setTimeout(()=>book(el,code,root),3000)},3000)}
let _ST=null;async function stocks(){if(_ST)return _ST;try{const x=await j('/stocks');if(x.ok){_ST=x.list;return _ST}}catch(e){}return null}
async function goStock(code,name){let mk='KS';const L=await stocks();const f=L&&L.find(x=>x.code===code);if(f&&f.mk==='코스닥')mk='KQ';const s=code+'.'+mk;
  if(!(window.ED&&ED.yo&&ED.yo[s])){try{const x=await j('/chart?code='+code);if(x.ok&&x.rows.length){window.ED=window.ED||{};ED.yo=ED.yo||{};ED.yo[s]=x.rows.slice(-400);window.EC_YN=window.EC_YN||{};EC_YN[s]=[name||(f&&f.name)||code,(f&&f.up)||'']}}catch(e){}}
  try{localStorage.setItem('t2-ss',JSON.stringify(s))}catch(e){}if(location.hash.startsWith('#kstock'))window.TS&&TS.stock();else location.hash='#kstock'}
window.KW={chart,status,into,coin,bots,page,scPage,stocks,goStock};
})();
