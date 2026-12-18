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
window.KW={status,into,coin,bots};
})();
