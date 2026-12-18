/* 키움증권 연결(KW): 맥북에서 `python3 barunmom_trader.py serve` 가 켜져 있으면 http://127.0.0.1:8787 로 이어져요.
   키는 맥북 안에만 있고 이 페이지는 키를 모름. 주문은 맥북 프로그램의 연습/실전 조건·한도를 그대로 거침. */
(function(){
const U='http://127.0.0.1:8787',E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=v=>Math.round(+v||0).toLocaleString('ko-KR');const LM=l=>l.max_order_krw>0||l.max_daily_krw>0?`한도 1회 ${l.max_order_krw>0?N(l.max_order_krw)+'원':'없음'} · 하루 ${l.max_daily_krw>0?N(l.max_daily_krw)+'원':'없음'}`:'한도 없음';
async function j(p,o){const r=await fetch(U+p,Object.assign({signal:AbortSignal.timeout(4000)},o||{}));return r.json()}
async function status(){try{return await j('/status')}catch(e){return null}}
function mode(st){if(!st)return['🔌','연결 안 됨','off'];if(st.stop)return['⛔','비상 정지 중','off'];if(!st.key)return['🔑','키 아직 없음','off'];
  if(st.live)return st.mock?['🧪','키움 모의투자로 진짜 주문(가짜 돈)','mock']:['🔴','실전 — 진짜 돈 주문','live'];return['📝','연습 (기록만, 안 보냄)','paper']}
async function into(sel,code,name){const el=typeof sel==='string'?document.querySelector(sel):sel;if(!el)return;code=String(code).replace(/\..*$/,'');
  el.innerHTML='<div class="kwc"><div class="kwh">키움증권 연결 확인 중…</div></div>';const st=await status();const m=mode(st);
  if(!st){el.innerHTML=`<div class="kwc off"><div class="kwh">🔌 키움증권과 아직 연결 안 됨</div><p>맥북 터미널에서 <code>python3 barunmom_trader.py serve</code> 를 켜 두면 여기서 바로 키움으로 주문이 가요. 키는 맥북에만 있고, 기본은 연습(기록만)이에요.</p></div>`;return}
  let bal='';try{const b=await j('/balance');if(b.ok&&b.rows){const h=b.rows.find(r=>r.code===code);bal=`<div class="kwb"><span>키움 추정 자산 <b>${N(b.asset)}원</b></span>${h?`<span>${E(name)} ${N(h.qty)}주 · 평균 ${N(h.avg)}원 · <b class="${h.pl>=0?'up':'dn'}">${h.pl>=0?'+':''}${N(h.pl)}원 (${h.rt}%)</b></span>`:`<span>${E(name)}은 아직 없어요</span>`}</div>`}else if(b.err)bal=`<div class="kwb"><span class="dn">잔고 조회 실패: ${E(b.err)}</span></div>`}catch(e){}
  const AL=(st.limits&&st.limits.allow)||[],allow=!AL.length||AL.includes('*')||AL.includes(code);
  el.innerHTML=`<div class="kwc ${m[2]}"><div class="kwh">${m[0]} 키움증권 · ${E(m[1])}${TG(st)}</div>${bal}
   <div class="kwo"><input type="number" min="1" value="1" id="kwq"> 주 · <input type="number" min="0" step="50" placeholder="시장가" id="kwp" title="비우면 시장가, 값을 넣으면 그 가격(지정가)"> 원 <button data-kw="buy" class="kwbuy">키움으로 사기</button><button data-kw="sell" class="kwsell">키움으로 팔기</button></div>
   <p class="kwf">시장가 주문 · ${LM(st.limits)}${allow?'':` · <b class="dn">${E(code)}은 허용 종목 목록에 없어 막혀요</b> (맥북 config.json limits.allow에 추가)`}</p><div class="kwr" id="kwr"></div><div id="kword"></div></div>`;
  const re0=()=>into(el,code,name);bindTG(el,re0);if(st.key)ords(el.querySelector('#kword'),re0);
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
  return st.cfg_live?`<button class="kwtg on" data-kwlive="0">🔴 실전 중 · 연습으로 바꾸기</button>`:`<button class="kwtg" data-kwlive="1">📝 연습 중 · 실전으로 바꾸기</button>`}
function bindTG(el,re){const b=el.querySelector('[data-kwlive]');if(!b)return;b.onclick=async()=>{const on=b.dataset.kwlive==='1';
  if(on&&!confirm('실전으로 바꿀까요?\n이제부터 사기·팔기 버튼이 진짜 돈으로 키움에 주문을 넣어요.'))return;b.disabled=true;
  try{const x=await j('/live',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({on})});if(!x.ok)alert('못 바꿨어요: '+x.err)}catch(e){alert('맥북 프로그램과 연결이 끊겼어요')}re()}}
async function ords(box,re){if(!box)return;let x;try{x=await j('/orders')}catch(e){return}if(!x.ok){box.innerHTML=`<p class="kwf">주문 내역을 못 불러왔어요: ${E(x.err)}</p>`;return}
  const T=t=>String(t||'').replace(/^(\d\d)(\d\d)(\d\d).*/,'$1:$2:$3');
  box.innerHTML=`<details class="kword" ${x.open.length?'open':''}><summary>오늘 키움 주문 · 안 끝난 주문 ${x.open.length}개 · 체결 ${x.fills.length}건</summary>
   ${x.open.length?`<table class="kwtb"><tr><th>시간</th><th>종목</th><th>구분</th><th>가격</th><th>남은 수량</th><th></th></tr>${x.open.map(o=>`<tr><td>${T(o.tm)}</td><td>${E(o.name)}</td><td>${E(o.side)}</td><td>${N(o.price)}</td><td>${N(o.left)}/${N(o.qty)}</td><td><button data-kwmod="${E(o.ord_no)}" data-c="${E(o.code)}" data-p="${o.price}">가격 바꾸기</button><button data-kwcx="${E(o.ord_no)}" data-c="${E(o.code)}">취소</button></td></tr>`).join('')}</table>`:'<p class="kwf">안 끝난 주문 없음</p>'}
   ${x.fills.length?`<table class="kwtb"><tr><th>시간</th><th>종목</th><th>구분</th><th>체결가</th><th>수량</th><th>수수료·세금</th></tr>${x.fills.map(o=>`<tr><td>${T(o.tm)}</td><td>${E(o.name)}</td><td>${E(o.side)}</td><td>${N(o.price)}</td><td>${N(o.qty)}</td><td>${N(o.fee+o.tax)}</td></tr>`).join('')}</table>`:''}</details>`;
  box.querySelectorAll('[data-kwcx]').forEach(b=>b.onclick=async()=>{if(!confirm('이 주문을 취소할까요?'))return;const r=await j('/cancel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ord_no:b.dataset.kwcx,sym:b.dataset.c,qty:0})}).catch(()=>({ok:false,err:'연결 끊김'}));alert(r.ok?'취소 접수했어요':'취소 못 했어요: '+r.err);ords(box,re)});
  box.querySelectorAll('[data-kwmod]').forEach(b=>b.onclick=async()=>{const v=prompt('새 가격(원)',b.dataset.p);if(!v)return;const r=await j('/modify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ord_no:b.dataset.kwmod,sym:b.dataset.c,price:+v,qty:0})}).catch(()=>({ok:false,err:'연결 끊김'}));alert(r.ok?'가격 바꾸기 접수했어요':'못 바꿨어요: '+r.err);ords(box,re)})}
const SKN={ma:'오르는 흐름 따라가기',rsi:'많이 떨어지면 사기',bb:'평소 범위 밑으로 가면 사기',vb:'갑자기 오를 때 올라타기'};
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
   <div class="kwnew"><span>지금 고른 <b>${E(cur.name)}</b> · <b>${E(SKN[cur.sk]||cur.sk)}</b>로</span><input type="number" id="kwbk" min="1000" step="10000" value="100000"> 원씩 <button class="kwbuy" id="kwbadd">+ 자동 매매 만들기</button></div><div class="kwr" id="kwbr"></div></div>`;
  const re=()=>bots(el,cur);bindTG(el,re);
  el.querySelector('#kwbadd').onclick=async()=>{const krw=Math.max(1000,+el.querySelector('#kwbk').value||0);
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
  if(!a.ok){W.innerHTML=`<section class="t2card kwhero off"><h2>계좌를 못 불러왔어요</h2><p>${E(a.err)}</p><button class="kwrun" onclick="KW.page()">다시 불러오기</button></section>`;return}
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
const SCB={budget:1000000,maxn:5,per:0,tp:3,sl:3,save_pct:30,cool_min:30,scan_min:3};
function scGet(){try{return Object.assign({},SCD,SCB,JSON.parse(localStorage.getItem('kw-scf')||'{}'))}catch(e){return Object.assign({},SCD,SCB)}}
const fld=(k,lab,unit,v,step,tip)=>`<label class="scf" title="${E(tip||'')}"><span>${lab}</span><input type="number" data-sk="${k}" value="${v===0||v==null?'':v}" step="${step||1}" placeholder="제한 없음"><em>${unit}</em></label>`;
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
   <div class="pnlt">거래 기록</div><div class="pnlev">${ev.length?ev.slice(0,40).map(e=>`<div class="pev"><span class="pt">${e.t?new Date(e.t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'}):''}</span><span class="pm"><small>${E(e.src||'')}</small>${E(e.m)}</span>${e.pl!=null?`<b class="${C(e.pl)}">${S2(e.pl)}${e.sv?`<small>🔒${N(e.sv)}</small>`:''}</b>`:''}</div>`).join(''):'<div class="t2empty">아직 거래가 없어요</div>'}</div>
   <div class="pnlt">어떻게 하면 좋을까</div>${S.length?S.map(sc=>`<div class="padv"><b>${E(sc.name)}</b>${scAdvice(sc).map(t=>`<p>${E(t)}</p>`).join('')}</div>`).join(''):'<p class="kwf">검색기를 만들면 여기 결과 분석이 나와요.</p>'}</div>`}
async function scPage(m){m=m||document.getElementById('m');const tok=(scPage.k=(scPage.k||0)+1);const st=await status();if(tok!==scPage.k)return;
  if(!st||!st.key){m.innerHTML=`<div class="kwpg"><section class="t2card kwhero off"><h2>🔌 맥북 연결 프로그램이 꺼져 있어요</h2><p>검색기는 맥북의 키움 연결로 전체 종목(코스피·코스닥)을 확인해요.</p></section></div>`;return}
  const F=scGet();let S=[],B=[],open=false;try{const a=await j('/screeners');S=a.list||[];open=a.open;B=((await j('/bots')).bots)||[]}catch(e){}
  const md=mode(st),first=!m.querySelector('#scw');
  if(first)m.innerHTML=`<div class="scw" id="scw"><div class="scl" id="scl"></div><aside class="scr" id="scr"></aside></div>`;
  const L=m.querySelector('#scl'),R=m.querySelector('#scr');R.innerHTML=pnlPane(S,B);
  const scRow=sc=>{const h=Object.values(sc.held||{});return`<div class="kwbot ${sc.on?'on':''}"><div class="kwbt"><b>${E(sc.name)}</b><span>${sc.cond.pmin||sc.cond.pmax?`${N(sc.cond.pmin)}~${sc.cond.pmax?N(sc.cond.pmax):'∞'}원`:'가격 제한 없음'} · 등락 ${sc.cond.chmin??''}~${sc.cond.chmax??''}% · 최대 ${sc.maxn}종목 · 익절 +${sc.tp}% · 손절 ${sc.sl?'−'+sc.sl+'%':'없음'} · 이익의 ${sc.save_pct}% 떼어 두기</span></div>
    <div class="kwbs"><span>굴리는 돈 ${N(sc.pool)}원 · 떼어 둔 돈 🔒${N(sc.saved)}원 · 번 돈 <b class="${(sc.pl||0)>=0?'up':'dn'}">${(sc.pl||0)>=0?'+':''}${N(sc.pl)}원</b></span><span>들고 있음: ${h.length?h.map(x=>`${E(x.name)} ${x.now?((x.now/x.px-1)*100).toFixed(2)+'%':''}`).join(', '):'없음'}</span>${sc.last?`<span class="kwlast">${new Date(sc.last.t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})} ${E(sc.last.why)}</span>`:''}</div>
    <div class="kwba"><button class="kwrun ${sc.on?'on':''}" data-sc="${E(sc.id)}" data-on="${sc.on?0:1}">${sc.on?'■ 멈추기':'▶ 실행'}</button><button class="kwdel" data-scdel="${E(sc.id)}">✕</button></div></div>`};
  if(first){L.innerHTML=`<section class="t2card"><div class="kwh"><h2 class="t2h2" style="margin:0">조건 검색기</h2><span class="kwmd">${E(md[0]+' '+md[1])}</span>${TG(st)}</div>
     <p class="kwf">코스피·코스닥 전체 종목 중 조건에 맞는 걸 찾아서, ▶ 실행하면 자동으로 사고 → 정한 % 오르면 팔고 → 이익의 일부는 따로 떼어 두고 → 나머지로 다시 사는 걸 반복해요. 주식은 평일 9:00~15:20 (지금 ${open?'<b class="up">장 열림</b>':'장 닫힘'}).</p>
     <div class="scg"><label class="scf"><span>이름</span><input data-sk="name" value="${E(F.name)}" type="text"></label><label class="scf"><span>시장</span><select data-sk="mk">${[['all','전체'],['kospi','코스피'],['kosdaq','코스닥']].map(([k,n])=>`<option value="${k}" ${F.mk===k?'selected':''}>${n}</option>`).join('')}</select></label>
      ${fld('pmin','주가 최소','원',F.pmin,100)}${fld('pmax','주가 최대','원',F.pmax,100)}${fld('capmin','시가총액 최소','억 원',F.capmin,100,'시가총액 = 주가 × 주식 수')}${fld('capmax','시가총액 최대','억 원',F.capmax,100)}
      ${fld('chmin','오늘 등락률 최소','%',F.chmin,0.1,'어제보다 몇 % 올랐는지')}${fld('chmax','오늘 등락률 최대','%',F.chmax,0.1)}${fld('vmin','오늘 거래량 최소','주',F.vmin,1000)}
      <label class="scf"><span>이름·업종 검색어</span><input data-sk="q" value="${E(F.q)}" type="text" placeholder="예: 반도체"></label><label class="scc"><input type="checkbox" data-sk="noWarn" ${F.noWarn?'checked':''}> 투자 경고·관리·정지 종목 빼기</label><label class="scc"><input type="checkbox" data-sk="etf" ${F.etf?'checked':''}> ETF·ETN도 포함</label></div>
     <div class="scbar"><button class="kwbuy" id="scgo">🔎 지금 검색</button><span id="scn" class="kwf"></span></div><div id="scres"></div></section>
    <section class="t2card"><h3>자동 매수·매도 설정</h3><div class="scg">${fld('budget','처음 넣을 돈','원',F.budget,10000)}${fld('maxn','동시에 들고 있을 종목 수','개',F.maxn,1)}${fld('per','한 종목에 쓸 돈','원 (비우면 나눠서)',F.per,10000)}
      ${fld('tp','이만큼 오르면 팔기(익절)','%',F.tp,0.1)}${fld('sl','이만큼 내리면 팔기(손절)','% (비우면 안 함)',F.sl,0.1)}${fld('save_pct','이익 중 따로 떼어 둘 몫','%',F.save_pct,1,'이익이 나면 그중 이 %는 거래에 다시 안 쓰고 따로 모아 둬요. 손해면 떼지 않아요.')}
      ${fld('cool_min','판 종목 다시 사기까지 기다릴 시간','분',F.cool_min,1)}${fld('scan_min','검색 간격','분',F.scan_min,1)}</div>
     <div class="scbar"><button class="kwbuy" id="scadd">+ 이 조건으로 검색기 만들기</button><span class="kwf">만든 뒤 ▶ 실행을 눌러야 돌아가요. 수수료·세금(약 0.2%)은 계산에 안 넣었어요.</span></div></section>
    <section class="t2card"><h3>내 검색기</h3><div id="sclist"></div></section>`;
    const rd=()=>{const o=scGet();L.querySelectorAll('[data-sk]').forEach(i=>{const k=i.dataset.sk;o[k]=i.type==='checkbox'?i.checked:i.type==='number'?(i.value===''?0:+i.value):i.value});localStorage.setItem('kw-scf',JSON.stringify(o));return o};
    L.oninput=rd;L.onchange=rd;
    L.querySelector('#scgo').onclick=async()=>{const o=rd(),cond={};Object.keys(SCD).forEach(k=>cond[k]=o[k]);const r=L.querySelector('#scres'),n=L.querySelector('#scn');n.textContent='찾는 중… (지금 시세 확인에 10~30초)';r.innerHTML='';
      let x;try{const rq=await fetch(U+'/screen?c='+encodeURIComponent(JSON.stringify(cond)),{signal:AbortSignal.timeout(90000)});x=await rq.json()}catch(e){x={ok:false,err:'시간 초과'}}
      if(!x.ok){n.textContent='못 찾았어요: '+x.err;return}n.textContent=`1차 조건 통과 ${N(x.total)}개 → 최종 ${x.rows.length}개`;
      r.innerHTML=x.rows.length?`<div class="kwtw"><table class="kwtb"><tr><th>종목</th><th>시장</th><th>업종</th><th>지금 값</th><th>등락률</th><th>거래량</th><th>시가총액</th><th></th></tr>${x.rows.map(o=>`<tr><td><b>${E(o.name)}</b><small> ${o.code}</small></td><td>${E(o.mk)}</td><td>${E(o.up||'')}</td><td>${N(o.px)}</td><td class="${(o.ch||0)>=0?'up':'dn'}">${o.ch!=null?(o.ch>=0?'+':'')+o.ch.toFixed(2)+'%':'-'}</td><td>${o.v!=null?N(o.v):'-'}</td><td>${N(o.cap)}억</td><td><button data-kwgo="${o.code}" data-nm="${E(o.name)}">주문</button></td></tr>`).join('')}</table></div>`:'<div class="t2empty">조건에 맞는 종목이 없어요</div>';
      r.querySelectorAll('[data-kwgo]').forEach(b=>b.onclick=()=>goStock(b.dataset.kwgo,b.dataset.nm))};
    L.querySelector('#scadd').onclick=async()=>{const o=rd(),cond={};Object.keys(SCD).forEach(k=>cond[k]=o[k]);const body={name:o.name||'검색기',cond,on:false};Object.keys(SCB).forEach(k=>body[k]=o[k]);
      try{await j('/screeners',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}catch(e){}scPage(m)}}
  L.querySelector('#sclist').innerHTML=S.length?S.map(scRow).join(''):'<div class="t2empty">아직 만든 검색기가 없어요</div>';bindTG(L,()=>{L.innerHTML='';m.innerHTML='';scPage(m)});
  L.querySelectorAll('[data-sc]').forEach(b=>b.onclick=async()=>{const on=b.dataset.on==='1',sc=S.find(x=>x.id===b.dataset.sc);if(on&&st.live&&!confirm(`${sc.name}을 실전으로 실행할까요?\n조건에 맞으면 진짜 돈으로 키움에 주문이 나가요.`))return;b.disabled=true;
    try{await j('/screeners',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:sc.id,on})})}catch(e){}scPage(m)});
  L.querySelectorAll('[data-scdel]').forEach(b=>b.onclick=async()=>{const sc=S.find(x=>x.id===b.dataset.scdel);if(!confirm(`${sc.name}을 지울까요?${Object.keys(sc.held||{}).length?'\n들고 있는 주식은 계좌에 그대로 남아요.':''}`))return;try{await j('/screeners/del',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:sc.id})})}catch(e){}scPage(m)});
  clearTimeout(scPage._t);scPage._t=setTimeout(()=>{if(document.body.contains(R)&&location.hash.startsWith('#screen'))scPage(m)},15000)}
let _ST=null;async function stocks(){if(_ST)return _ST;try{const x=await j('/stocks');if(x.ok){_ST=x.list;return _ST}}catch(e){}return null}
async function goStock(code,name){let mk='KS';const L=await stocks();const f=L&&L.find(x=>x.code===code);if(f&&f.mk==='코스닥')mk='KQ';const s=code+'.'+mk;
  if(!(window.ED&&ED.yo&&ED.yo[s])){try{const x=await j('/chart?code='+code);if(x.ok&&x.rows.length){window.ED=window.ED||{};ED.yo=ED.yo||{};ED.yo[s]=x.rows.slice(-400);window.EC_YN=window.EC_YN||{};EC_YN[s]=[name||(f&&f.name)||code,(f&&f.up)||'']}}catch(e){}}
  try{localStorage.setItem('t2-ss',JSON.stringify(s))}catch(e){}if(location.hash.startsWith('#kstock'))window.TS&&TS.stock();else location.hash='#kstock'}
window.KW={status,into,coin,bots,page,scPage,stocks,goStock};
})();
