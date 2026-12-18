/* 키움증권 연결(KW): 맥북에서 `python3 barunmom_trader.py serve` 가 켜져 있으면 http://127.0.0.1:8787 로 이어져요.
   키는 맥북 안에만 있고 이 페이지는 키를 모름. 주문은 맥북 프로그램의 연습/실전 조건·한도를 그대로 거침. */
(function(){
const U='http://127.0.0.1:8787',E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=v=>Math.round(+v||0).toLocaleString('ko-KR');
async function j(p,o){const r=await fetch(U+p,Object.assign({signal:AbortSignal.timeout(4000)},o||{}));return r.json()}
async function status(){try{return await j('/status')}catch(e){return null}}
function mode(st){if(!st)return['🔌','연결 안 됨','off'];if(st.stop)return['⛔','비상 정지 중','off'];if(!st.key)return['🔑','키 아직 없음','off'];
  if(st.live)return st.mock?['🧪','키움 모의투자로 진짜 주문(가짜 돈)','mock']:['🔴','실전 — 진짜 돈 주문','live'];return['📝','연습 (기록만, 안 보냄)','paper']}
async function into(sel,code,name){const el=typeof sel==='string'?document.querySelector(sel):sel;if(!el)return;code=String(code).replace(/\..*$/,'');
  el.innerHTML='<div class="kwc"><div class="kwh">키움증권 연결 확인 중…</div></div>';const st=await status();const m=mode(st);
  if(!st){el.innerHTML=`<div class="kwc off"><div class="kwh">🔌 키움증권과 아직 연결 안 됨</div><p>맥북 터미널에서 <code>python3 barunmom_trader.py serve</code> 를 켜 두면 여기서 바로 키움으로 주문이 가요. 키는 맥북에만 있고, 기본은 연습(기록만)이에요.</p></div>`;return}
  let bal='';try{const b=await j('/balance');if(b.ok&&b.rows){const h=b.rows.find(r=>r.code===code);bal=`<div class="kwb"><span>키움 추정 자산 <b>${N(b.asset)}원</b></span>${h?`<span>${E(name)} ${N(h.qty)}주 · 평균 ${N(h.avg)}원 · <b class="${h.pl>=0?'up':'dn'}">${h.pl>=0?'+':''}${N(h.pl)}원 (${h.rt}%)</b></span>`:`<span>${E(name)}은 아직 없어요</span>`}</div>`}else if(b.err)bal=`<div class="kwb"><span class="dn">잔고 조회 실패: ${E(b.err)}</span></div>`}catch(e){}
  const allow=(st.limits&&st.limits.allow||[]).includes(code);
  el.innerHTML=`<div class="kwc ${m[2]}"><div class="kwh">${m[0]} 키움증권 · ${E(m[1])}</div>${bal}
   <div class="kwo"><input type="number" min="1" value="1" id="kwq"> 주 <button data-kw="buy" class="kwbuy">키움으로 사기</button><button data-kw="sell" class="kwsell">키움으로 팔기</button></div>
   <p class="kwf">시장가 주문 · 한도 1회 ${N(st.limits.max_order_krw)}원 · 하루 ${N(st.limits.max_daily_krw)}원${allow?'':` · <b class="dn">${E(code)}은 허용 종목 목록에 없어 막혀요</b> (맥북 config.json limits.allow에 추가)`}</p><div class="kwr" id="kwr"></div></div>`;
  el.querySelectorAll('[data-kw]').forEach(b=>b.onclick=async()=>{const q=Math.max(1,parseInt(el.querySelector('#kwq').value)||1),side=b.dataset.kw;
    const msg=`${name} ${q}주를 키움으로 ${side==='buy'?'살':'팔'}까요?\n지금 모드: ${m[1]}`;if(!confirm(msg))return;const r=el.querySelector('#kwr');r.textContent='보내는 중…';
    try{const x=await j('/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sym:code,side,amount:q})});const k=x.rec&&x.rec.kind;
      r.innerHTML=!x.ok?`<span class="dn">실패: ${E(x.err)}</span>`:k==='LIVE'?`✅ 키움에 주문 보냄 · ${N(x.rec.krw)}원 · 주문번호 ${E((x.rec.result||{}).ord_no||'')}`:k==='paper'?`📝 연습으로 기록만 했어요 (${N(x.rec.krw)}원) · 이유: ${E((x.rec.not_live||[]).join(', '))}`:`⛔ 막힘: ${E(x.rec&&x.rec.why||k)}`}catch(e){r.innerHTML='<span class="dn">맥북 프로그램과 연결이 끊겼어요</span>'}})}
window.KW={status,into};
})();
