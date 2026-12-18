/* 바른몸 경제 보기 — 코인 거래소·주식 매매판·자동 매매(모의)
   코인 시세: 빗썸 공개 API(api.bithumb.com/v1, 업비트와 같은 형식) + 업비트 현재가(api.upbit.com, 10초마다)
   주식 시세: Yahoo Finance 일봉(원자료 한국거래소), 하루 1번 갱신
   주문은 모두 "모의"(가짜 돈, 이 컴퓨터의 브라우저에만 저장). 실제 주문 연결은 꺼져 있음. */
(function(){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=(v,dp=0)=>v==null||!isFinite(v)?'—':(+v).toLocaleString('ko-KR',{minimumFractionDigits:dp,maximumFractionDigits:dp});
const PX=v=>{if(v==null||!isFinite(v))return'—';const a=Math.abs(v);return a>=100?N(v,0):a>=1?N(v,2):N(v,a>=0.01||a===0?4:6)};
const PCT=v=>v==null||!isFinite(v)?'—':(v>0?'+':'')+N(v,2)+'%';
const CL=v=>v>0?'tu':v<0?'td':'tz';
const WON=v=>{if(v==null||!isFinite(v))return'—';const a=Math.abs(v);if(a>=1e12)return N(v/1e12,1)+'조';if(a>=1e8)return N(v/1e8,0)+'억';if(a>=1e4)return N(v/1e4,0)+'만';return N(v,0)};
const LS={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const BH='https://api.bithumb.com/v1/';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function bj(u){const r=await fetch(BH+u);if(!r.ok)throw new Error(r.status);return r.json()}
const FEE_C=0.0005; // 코인 수수료 0.05% 가정(거래소마다 0.04~0.25%)
const IVS=[['minutes/1','1분'],['minutes/5','5분'],['minutes/15','15분'],['minutes/60','1시간'],['minutes/240','4시간'],['days','일'],['weeks','주']];

/* ---------------- 공통: 캔들 차트 (SVG) ---------------- */
const MA=(c,n)=>c.map((_,i)=>i<n-1?null:c.slice(i-n+1,i+1).reduce((a,b)=>a+b,0)/n);
const MAC={5:'#ff9f0a',20:'#00b386',60:'#a259ff',120:'#8b95a1'};
function candleSvg(rows,o={}){
  const H=o.h||340,W=Math.max(300,Math.round(o.w||1000)),VH=Math.round(H*.2),PH=H-VH-18,n=rows.length;if(n<2)return'<div class="tmut" style="padding:40px;text-align:center">시세를 불러오는 중…</div>';
  const st=W/n,bw=Math.max(1,st*.68);
  let lo=Math.min(...rows.map(r=>r.l)),hi=Math.max(...rows.map(r=>r.h));const pad=(hi-lo)*.06||hi*.01;lo-=pad;hi+=pad;
  const y=v=>(PH-(v-lo)/(hi-lo)*PH).toFixed(1),vmax=Math.max(...rows.map(r=>r.v))||1;
  let g='';for(let k=0;k<=4;k++){const v=lo+(hi-lo)*k/4;g+=`<line x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#eef0f3"/><text x="${W-4}" y="${+y(v)-3}" text-anchor="end" font-size="11" fill="#8b95a1">${PX(v)}</text>`}
  let b='';rows.forEach((r,i)=>{const x=i*st+st/2,up=r.c>=r.o,col=up?'#f04452':'#3182f6';b+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y(r.h)}" y2="${y(r.l)}" stroke="${col}" stroke-width="1"/><rect x="${(x-bw/2).toFixed(1)}" y="${y(Math.max(r.o,r.c))}" width="${bw.toFixed(1)}" height="${Math.max(1,Math.abs(y(r.o)-y(r.c))).toFixed(1)}" fill="${col}"/><rect x="${(x-bw/2).toFixed(1)}" y="${(H-(r.v/vmax)*VH).toFixed(1)}" width="${bw.toFixed(1)}" height="${((r.v/vmax)*VH).toFixed(1)}" fill="${col}" opacity=".35"/>`});
  const cs=rows.map(r=>r.c);let ml='';(o.ma||[5,20,60]).forEach(m=>{const a=MA(cs,m);let d='';a.forEach((v,i)=>{if(v!=null)d+=(d?'L':'M')+(i*st+st/2).toFixed(1)+' '+y(v)});if(d)ml+=`<path d="${d}" fill="none" stroke="${MAC[m]||'#999'}" stroke-width="1.3"/>`});
  let mk='';(o.marks||[]).forEach(m=>{if(m.i<0||m.i>=n)return;const x=m.i*st+st/2,r=rows[m.i];mk+=m.side==='buy'?`<path d="M${x-6} ${+y(r.l)+16} L${x+6} ${+y(r.l)+16} L${x} ${+y(r.l)+6}Z" fill="#f04452"/>`:`<path d="M${x-6} ${+y(r.h)-16} L${x+6} ${+y(r.h)-16} L${x} ${+y(r.h)-6}Z" fill="#3182f6"/>`});
  const last=rows[n-1];const ly=y(last.c);
  const lab=[0,Math.floor(n/3),Math.floor(2*n/3),n-1].map(i=>`<text x="${Math.min(W-40,Math.max(30,i*st+st/2))}" y="${PH+13}" text-anchor="middle" font-size="11" fill="#8b95a1">${E(rows[i].lab||'')}</text>`).join('');
  return`<div class="tch" data-n="${n}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:${H}px;display:block">${g}${b}${ml}${mk}<line x1="0" x2="${W}" y1="${ly}" y2="${ly}" stroke="${last.c>=last.o?'#f04452':'#3182f6'}" stroke-dasharray="3 3" opacity=".6"/>${lab}<line class="tvl" x1="-10" x2="-10" y1="0" y2="${H}" stroke="#191f28" opacity=".25"/></svg><div class="ttip" style="display:none"></div><div class="tmal">${(o.ma||[5,20,60]).map(m=>`<span style="color:${MAC[m]}">━ ${m}개 평균</span>`).join(' ')}</div></div>`}
function bindChart(box,rows){const c=box.querySelector('.tch');if(!c)return;const sv=c.querySelector('svg'),tip=c.querySelector('.ttip'),vl=c.querySelector('.tvl');
  c.onmousemove=e=>{const R=sv.getBoundingClientRect(),n=rows.length,i=Math.max(0,Math.min(n-1,Math.floor((e.clientX-R.left)/R.width*n)));const r=rows[i];if(!r)return;const x=(i+.5)*sv.viewBox.baseVal.width/n;vl.setAttribute('x1',x);vl.setAttribute('x2',x);const ch=i?(r.c/rows[i-1].c-1)*100:null;
    tip.style.display='block';tip.innerHTML=`<b>${E(r.full||r.lab)}</b><br>시작 ${PX(r.o)} · 최고 <span class="tu">${PX(r.h)}</span><br>최저 <span class="td">${PX(r.l)}</span> · 끝 <b>${PX(r.c)}</b> <span class="${CL(ch)}">${PCT(ch)}</span><br>거래량 ${N(r.v,r.v<100?3:0)}`;const L=e.clientX-R.left;tip.style.left=(L>R.width-210?L-200:L+14)+'px';tip.style.top='8px'};
  c.onmouseleave=()=>{tip.style.display='none';vl.setAttribute('x1',-10);vl.setAttribute('x2',-10)}}


/* 보조 지표 (RSI·MACD) */
let SUB=LS.get('tr-sub','rsi');
function ema(c,n){const k=2/(n+1);let e=null;return c.map(v=>e=e==null?v:v*k+e*(1-k))}
function subSvg(rows,w){if(SUB==='none'||rows.length<30)return'';const W=Math.max(300,Math.round(w||1000)),H=90,n=rows.length,st=W/n,c=rows.map(r=>r.c);
  if(SUB==='rsi'){const R=rsi(c,14),y=v=>(H-4-v/100*(H-8)).toFixed(1);let d='';R.forEach((v,i)=>{if(v!=null)d+=(d?'L':'M')+(i*st+st/2).toFixed(1)+' '+y(v)});const L=R[n-1];
    return`<div class="tsubc"><span>RSI(14) <b class="${L>=70?'tu':L<=30?'td':''}">${N(L,1)}</b> <em class="tmut">70 위 = 많이 오름 · 30 아래 = 많이 떨어짐</em></span><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:${H}px"><rect x="0" y="${y(70)}" width="${W}" height="${y(30)-y(70)}" fill="#f2f4f6"/><line x1="0" x2="${W}" y1="${y(70)}" y2="${y(70)}" stroke="#f04452" stroke-dasharray="3 3" opacity=".5"/><line x1="0" x2="${W}" y1="${y(30)}" y2="${y(30)}" stroke="#3182f6" stroke-dasharray="3 3" opacity=".5"/><path d="${d}" fill="none" stroke="#a259ff" stroke-width="1.5"/></svg></div>`}
  const e12=ema(c,12),e26=ema(c,26),m=c.map((_,i)=>e12[i]-e26[i]),sg=ema(m,9),h=m.map((v,i)=>v-sg[i]),mx=Math.max(...m.map(Math.abs),...h.map(Math.abs))||1,y=v=>(H/2-v/mx*(H/2-4)).toFixed(1);
  const bars=h.map((v,i)=>`<rect x="${(i*st+st*.15).toFixed(1)}" y="${Math.min(y(v),H/2)}" width="${(st*.7).toFixed(1)}" height="${Math.abs(y(v)-H/2).toFixed(1)}" fill="${v>=0?'#f04452':'#3182f6'}" opacity=".45"/>`).join('');
  const ln=(a,col)=>`<path d="${a.map((v,i)=>(i?'L':'M')+(i*st+st/2).toFixed(1)+' '+y(v)).join('')}" fill="none" stroke="${col}" stroke-width="1.4"/>`;
  return`<div class="tsubc"><span>MACD <b class="${h[n-1]>=0?'tu':'td'}">${h[n-1]>=0?'사는 힘이 더 셈':'파는 힘이 더 셈'}</b> <em class="tmut">주황 선이 초록 선 위로 가면 오르는 힘, 아래면 내리는 힘</em></span><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:${H}px"><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="#e5e8eb"/>${bars}${ln(m,'#ff9f0a')}${ln(sg,'#00b386')}</svg></div>`}
const subSeg=()=>`<div class="seg2 sm">${[['none','지표 없음'],['rsi','RSI'],['macd','MACD']].map(([k,n])=>`<button data-sub="${k}" class="${SUB===k?'on':''}">${n}</button>`).join('')}</div>`;
document.addEventListener('click',e=>{const t=e.target.closest('[data-sub]');if(!t)return;SUB=t.dataset.sub;LS.set('tr-sub',SUB);$$('[data-sub]').forEach(b=>b.classList.toggle('on',b.dataset.sub===SUB));const a=$('#cch');if(a&&tabIs('coin'))coinPaint(1);if($('#sch')&&tabIs('kstock'))stock()});

/* ---------------- 모의 계좌 ---------------- */
function acct(k,init){const a=LS.get(k,null);if(a&&a.cash!=null)return a;const n={cash:init,init,pos:{},hist:[],ord:[]};LS.set(k,n);return n}
function trade(k,a,sym,side,price,qty,fee,tax,why){qty=+qty;price=+price;if(!(qty>0&&price>0))return'수량과 가격을 확인해 주세요.';
  const amt=price*qty;if(side==='buy'){const cost=amt*(1+fee);if(cost>a.cash+1e-6)return'모의 잔고가 모자라요. (필요 '+N(cost)+'원, 있음 '+N(a.cash)+'원)';a.cash-=cost;const p=a.pos[sym]||{q:0,avg:0};p.avg=(p.avg*p.q+amt)/(p.q+qty);p.q+=qty;a.pos[sym]=p}
  else{const p=a.pos[sym];if(!p||p.q<qty-1e-12)return'가진 수량보다 많이 팔 수 없어요.';const get=amt*(1-fee-(tax||0));a.cash+=get;const pl=(price-p.avg)*qty-amt*(fee+(tax||0));p.q-=qty;if(p.q<1e-10)delete a.pos[sym];a.hist.unshift({t:Date.now(),sym,side,price,qty,pl,why:why||'직접'});LS.set(k,a);return null}
  a.hist.unshift({t:Date.now(),sym,side,price,qty,why:why||'직접'});if(a.hist.length>500)a.hist.length=500;LS.set(k,a);return null}

/* ================= 코인 거래소 ================= */
const C={mk:LS.get('tr-mk','KRW-BTC'),iv:LS.get('tr-iv','minutes/15'),mkts:[],names:{},warn:{},tk:{},ob:null,tr:[],cd:[],ws:null,tm:[],sort:'acc',dir:-1,q:'',lt:'krw',fav:LS.get('tr-fav',['KRW-BTC','KRW-ETH','KRW-XRP','KRW-SOL']),side:'buy',otype:'limit',up:null,dirty:0,live:0};
const CA=()=>acct('tr-acct-coin',1e7);
async function coinInit(){
  if(!C.mkts.length){const m=await bj('market/all?isDetails=true');C.mkts=m.filter(x=>x.market.startsWith('KRW-')).map(x=>x.market);m.forEach(x=>{C.names[x.market]=x.korean_name;C.warn[x.market]=x.market_warning==='CAUTION'})}
  if(!C.mkts.includes(C.mk))C.mk='KRW-BTC';
  for(let i=0;i<C.mkts.length;i+=100){const t=await bj('ticker?markets='+C.mkts.slice(i,i+100).join(','));t.forEach(x=>C.tk[x.market]=x)}
}
function coinStop(){if(C.ws){try{C.ws.onclose=null;C.ws.close()}catch(e){}C.ws=null}C.tm.forEach(clearInterval);C.tm=[];C.live=0}
function coinWs(){if(C.ws)try{C.ws.onclose=null;C.ws.close()}catch(e){}
  let w;try{w=new WebSocket('wss://ws-api.bithumb.com/websocket/v1')}catch(e){return}C.ws=w;
  w.onopen=()=>{C.live=1;w.send(JSON.stringify([{ticket:'bm'+Date.now()},{type:'ticker',codes:C.mkts},{type:'orderbook',codes:[C.mk]},{type:'trade',codes:[C.mk]}]));coinPaint()};
  w.onmessage=async e=>{let d;try{d=JSON.parse(typeof e.data==='string'?e.data:await e.data.text())}catch(x){return}
    if(d.type==='ticker'){const o=C.tk[d.code]||{};Object.assign(o,{market:d.code,trade_price:d.trade_price,signed_change_rate:d.signed_change_rate,signed_change_price:d.signed_change_price,acc_trade_price_24h:d.acc_trade_price_24h,acc_trade_volume_24h:d.acc_trade_volume_24h,high_price:d.high_price,low_price:d.low_price,prev_closing_price:d.prev_closing_price,opening_price:d.opening_price});C.tk[d.code]=o;if(d.code===C.mk)liveCandle(d.trade_price,d.trade_volume||0);fillOrders(d.code,d.trade_price);alChk(d.code,d.trade_price)}
    else if(d.type==='orderbook'&&d.code===C.mk)C.ob=d;
    else if(d.type==='trade'&&d.code===C.mk){C.tr.unshift({p:d.trade_price,v:d.trade_volume,s:d.ask_bid,t:d.trade_timestamp});if(C.tr.length>40)C.tr.length=40}
    C.dirty=1};
  w.onclose=()=>{C.live=0;if(tabIs('coin'))setTimeout(()=>{if(tabIs('coin')&&!C.ws)coinWs()},3000);C.ws=null};
  w.onerror=()=>{C.live=0}}
function liveCandle(p,v){const L=C.cd[C.cd.length-1];if(!L)return;L.c=p;if(p>L.h)L.h=p;if(p<L.l)L.l=p;L.v+=v||0}
async function loadCandles(mk,iv,count=200){const a=await bj(`candles/${iv}?market=${mk}&count=${count}`);return a.reverse().map(x=>{const t=x.candle_date_time_kst;return{t,o:x.opening_price,h:x.high_price,l:x.low_price,c:x.trade_price,v:x.candle_acc_trade_volume,lab:/days|weeks|months/.test(iv)?t.slice(2,10).replace(/-/g,'.'):t.slice(5,16).replace('T',' ').replace('-','.'),full:t.replace('T',' ').slice(0,16)}})}
async function coinData(){try{C.cd=await loadCandles(C.mk,C.iv)}catch(e){}try{const o=await bj('orderbook?markets='+C.mk);C.ob=o[0]}catch(e){}try{const t=await bj('trades/ticks?market='+C.mk+'&count=30');C.tr=t.map(x=>({p:x.trade_price,v:x.trade_volume,s:x.ask_bid,t:x.timestamp}))}catch(e){}}
async function bnPx(){const sym=C.mk.slice(4);C.bn={mk:C.mk,p:null};if(sym==='USDT')return;try{const r=await fetch('https://api.binance.com/api/v3/ticker/price?symbol='+sym+'USDT');if(!r.ok)throw 0;const j=await r.json();C.bn={mk:C.mk,p:+j.price,at:Date.now()}}catch(e){}}
async function upbitPx(){try{const r=await fetch('https://api.upbit.com/v1/ticker?markets='+C.mk);if(!r.ok)throw 0;const j=await r.json();C.up={mk:C.mk,p:j[0].trade_price,at:Date.now()}}catch(e){if(!C.up||C.up.mk!==C.mk)C.up={mk:C.mk,p:null}}}
function fillOrders(mk,p){const a=CA();if(!a.ord.length)return;let ch=0;a.ord=a.ord.filter(o=>{if(o.sym!==mk)return true;if((o.side==='buy'&&p<=o.price)||(o.side==='sell'&&p>=o.price)){if(o.side==='buy')a.cash+=o.lock;const err=trade('tr-acct-coin',a,o.sym,o.side,o.price,o.qty,FEE_C,0,'예약 체결');ch=1;return false}return true});if(ch){LS.set('tr-acct-coin',a);toast('모의 예약 주문이 체결됐어요')}}

/* 가격 알림 */
let AL=LS.get('tr-alerts',[]);
function alChk(mk,p){if(!AL.length)return;let ch=0;AL=AL.filter(a=>{if(a.mk!==mk)return true;if((a.dir==='up'&&p>=a.px)||(a.dir==='dn'&&p<=a.px)){const msg=`${C.names[mk]||mk} ${PX(p)}원 — 알림 가격 ${PX(a.px)}원 ${a.dir==='up'?'이상':'이하'} 도착`;toast('🔔 '+msg);try{if(window.Notification&&Notification.permission==='granted')new Notification('바른몸 경제 보기',{body:msg})}catch(e){}try{const c=new AudioContext(),o=c.createOscillator();o.frequency.value=880;o.connect(c.destination);o.start();setTimeout(()=>{o.stop();c.close()},250)}catch(e){}ch=1;return false}return true});if(ch)LS.set('tr-alerts',AL)}
function alHtml(){const t=C.tk[C.mk]||{},mine=AL.filter(a=>a.mk===C.mk);return`<div class="tt">🔔 가격 알림 <small>이 화면이 열려 있으면 소리·알림으로 알려 줘요</small></div><div class="brow"><label class="oin sm" style="flex:2"><span>${E(C.names[C.mk]||C.mk)}가</span><input id="alpx" type="number" step="any" value="${t.trade_price?Math.round(t.trade_price*1.03):''}"><em>원 되면</em></label><button class="btn2" id="aladd">알림 걸기</button></div>${mine.map((a,i)=>`<div class="ohr"><span class="${a.dir==='up'?'tu':'td'}">${a.dir==='up'?'오르면':'내리면'}</span><span>${PX(a.px)}원 ${a.dir==='up'?'이상':'이하'}</span><span><button class="lnk" data-alx="${AL.indexOf(a)}">지우기</button></span></div>`).join('')||'<div class="tmut">걸어 둔 알림이 없어요.</div>'}`}
document.addEventListener('click',e=>{const t=e.target.closest('#aladd,[data-alx]');if(!t)return;if(t.dataset.alx!=null){AL.splice(+t.dataset.alx,1);LS.set('tr-alerts',AL)}else{const px=+$('#alpx').value,cur=(C.tk[C.mk]||{}).trade_price;if(!(px>0)||!cur)return;AL.push({mk:C.mk,px,dir:px>=cur?'up':'dn'});LS.set('tr-alerts',AL);try{if(window.Notification&&Notification.permission==='default')Notification.requestPermission()}catch(x){}toast('알림을 걸었어요')}const b=$('#calt');if(b)b.innerHTML=alHtml()});

function tabIs(t){return(location.hash||'').startsWith('#'+t)}
function toast(t){let d=$('#ttoast');if(!d){d=document.createElement('div');d.id='ttoast';document.body.appendChild(d)}d.textContent=t;d.className='on';clearTimeout(d._t);d._t=setTimeout(()=>d.className='',2400)}

function coinList(){const a=CA();let L=C.mkts.slice();if(C.lt==='fav')L=L.filter(m=>C.fav.includes(m));if(C.lt==='own')L=L.filter(m=>a.pos[m]);
  if(C.q){const q=C.q.toLowerCase();L=L.filter(m=>m.toLowerCase().includes(q)||(C.names[m]||'').includes(C.q))}
  const key={acc:m=>+(C.tk[m]||{}).acc_trade_price_24h||0,chg:m=>+(C.tk[m]||{}).signed_change_rate||0,px:m=>+(C.tk[m]||{}).trade_price||0,nm:m=>C.names[m]||m}[C.sort];
  L.sort((x,y)=>{const A=key(x),B=key(y);return(typeof A==='string'?A.localeCompare(B):A-B)*C.dir});return L.slice(0,250)}
function coinRows(){return coinList().map(m=>{const t=C.tk[m]||{},r=(t.signed_change_rate||0)*100;return`<div class="mrow${m===C.mk?' on':''}" data-mk="${m}"><span class="fv${C.fav.includes(m)?' on':''}" data-fv="${m}">★</span><div class="mnm"><b>${E(C.names[m]||m)}</b>${C.warn[m]?'<i class="wrn">유의</i>':''}<small>${m.slice(4)}/KRW</small></div><div class="mpx ${CL(r)}">${PX(t.trade_price)}</div><div class="mch ${CL(r)}">${PCT(r)}<small>${PX(t.signed_change_price)}</small></div><div class="mac">${WON(t.acc_trade_price_24h)}</div></div>`}).join('')||'<div class="tmut" style="padding:20px">없어요</div>'}
function obHtml(){const o=C.ob,t=C.tk[C.mk]||{};if(!o||!o.orderbook_units)return'<div class="tmut">호가를 불러오는 중…</div>';const u=o.orderbook_units.slice(0,12),mx=Math.max(...u.map(x=>Math.max(x.ask_size,x.bid_size)))||1,pc=t.prev_closing_price||t.opening_price;
  const rr=p=>pc?(p/pc-1)*100:null;
  const asks=u.slice().reverse().map(x=>`<div class="obr ask" data-px="${x.ask_price}"><div class="obs"><i style="width:${x.ask_size/mx*100}%"></i><span>${N(x.ask_size,4)}</span></div><div class="obp ${CL(rr(x.ask_price))}">${PX(x.ask_price)}<small>${PCT(rr(x.ask_price))}</small></div><div></div></div>`).join('');
  const bids=u.map(x=>`<div class="obr bid" data-px="${x.bid_price}"><div></div><div class="obp ${CL(rr(x.bid_price))}">${PX(x.bid_price)}<small>${PCT(rr(x.bid_price))}</small></div><div class="obs"><i style="width:${x.bid_size/mx*100}%"></i><span>${N(x.bid_size,4)}</span></div></div>`).join('');
  return`<div class="obh"><span>팔려는 양</span><span>가격</span><span>사려는 양</span></div>${asks}${bids}<div class="obt"><span>팔자 합계 ${N(o.total_ask_size,3)}</span><span>사자 합계 ${N(o.total_bid_size,3)}</span></div>`}
function trHtml(){return`<div class="trh"><span>시각</span><span>가격</span><span>수량</span></div>`+C.tr.slice(0,24).map(x=>{const d=new Date(x.t);return`<div class="trr"><span>${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}</span><span class="${x.s==='BID'?'tu':'td'}">${PX(x.p)}</span><span class="${x.s==='BID'?'tu':'td'}">${N(x.v,4)}</span></div>`}).join('')}
function headHtml(){const t=C.tk[C.mk]||{},r=(t.signed_change_rate||0)*100,u=C.up&&C.up.mk===C.mk?C.up.p:null,gap=u&&t.trade_price?(t.trade_price/u-1)*100:null;
  return`<div class="thd"><div><div class="tnm">${E(C.names[C.mk]||C.mk)} <small>${C.mk.slice(4)}/KRW</small> <span class="lv ${C.live?'on':''}">${C.live?'● 실시간':'○ 연결 중'}</span></div><div class="tbig ${CL(r)}">${PX(t.trade_price)}<small>원</small></div><div class="${CL(r)} tchg">${PCT(r)} ${t.signed_change_price>0?'▲':t.signed_change_price<0?'▼':''} ${PX(Math.abs(t.signed_change_price||0))}원 <span class="tmut">어제 같은 시각 대비</span></div></div>
   <div class="tst"><div><span>오늘 최고</span><b class="tu">${PX(t.high_price)}</b></div><div><span>오늘 최저</span><b class="td">${PX(t.low_price)}</b></div><div><span>24시간 거래대금</span><b>${WON(t.acc_trade_price_24h)}원</b></div><div><span>해외 가격 대비 <a href="https://www.binance.com/en/trade/${C.mk.slice(4)}_USDT" target="_blank" rel="noopener">↗</a></span>${(()=>{const b=C.bn&&C.bn.mk===C.mk?C.bn.p:null,us=(C.tk['KRW-USDT']||{}).trade_price;if(!b||!us||!t.trade_price)return'<b>—</b>';const kr=b*us,pr=(t.trade_price/kr-1)*100;return`<b class="${CL(pr)}">${PCT(pr)}</b><em class="tmut">바이낸스 ${N(b,b<1?4:2)} USDT × 테더 ${N(us)}원 = ${PX(kr)}원</em>`})()}</div><div><span>업비트 가격 <a href="https://upbit.com/exchange?code=CRIX.UPBIT.${C.mk}" target="_blank" rel="noopener">↗</a></span><b>${u?PX(u):'—'}</b>${gap!=null?`<em class="${CL(gap)}">차이 ${PCT(gap)}</em>`:''}</div></div></div>`}
function ordHtml(){const a=CA(),t=C.tk[C.mk]||{},sym=C.mk.slice(4),p=a.pos[C.mk];
  if(C.side==='hist'){const h=a.hist.filter(x=>x.sym.startsWith('KRW-'));return`<div class="oh">${h.length?h.slice(0,40).map(x=>`<div class="ohr"><span class="${x.side==='buy'?'tu':'td'}">${x.side==='buy'?'매수':'매도'}</span><span>${E(C.names[x.sym]||x.sym)}<small>${new Date(x.t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} · ${E(x.why)}</small></span><span>${PX(x.price)}<small>${N(x.qty,6)}개${x.pl!=null?` · <b class="${CL(x.pl)}">${x.pl>0?'+':''}${N(x.pl)}원</b>`:''}</small></span></div>`).join(''):'<div class="tmut" style="padding:16px">아직 모의 거래가 없어요.</div>'}${a.ord.length?`<div class="tsub">기다리는 예약 주문</div>${a.ord.map((o,i)=>`<div class="ohr"><span class="${o.side==='buy'?'tu':'td'}">${o.side==='buy'?'매수':'매도'}</span><span>${E(C.names[o.sym]||o.sym)}</span><span>${PX(o.price)} × ${N(o.qty,6)} <button class="lnk" data-cx="${i}">취소</button></span></div>`).join('')}`:''}</div>`}
  const buy=C.side==='buy',px=C.otype==='market'?t.trade_price:(C._px||t.trade_price);
  return`<div class="seg2"><button data-ot="limit" class="${C.otype==='limit'?'on':''}">가격 정해서</button><button data-ot="market" class="${C.otype==='market'?'on':''}">지금 가격으로</button></div>
   <div class="ofr"><span>주문 가능</span><b>${buy?N(a.cash)+'원':N(p?p.q:0,8)+' '+sym}</b></div>
   <label class="oin"><span>가격</span><input id="opx" type="number" step="any" value="${px||''}" ${C.otype==='market'?'disabled':''}><em>원</em></label>
   <label class="oin"><span>수량</span><input id="oq" type="number" step="any" value="${C._q||''}"><em>${sym}</em></label>
   <div class="opc">${[10,25,50,100].map(v=>`<button data-pc="${v}">${v}%</button>`).join('')}</div>
   <div class="ofr"><span>주문 금액</span><b id="otot">—</b></div><div class="ofr tmut"><span>수수료 0.05% 가정</span><span>모의 주문 · 실제 돈 안 움직임</span></div>
   <button class="obig ${buy?'b':'s'}" id="ogo">모의 ${buy?'매수':'매도'}</button>
   <div class="ofr" style="margin-top:10px"><span>내 ${sym}</span><b>${p?N(p.q,8)+'개 · 평균 '+PX(p.avg)+'원':'없음'}</b></div>
   ${p&&t.trade_price?`<div class="ofr"><span>평가 손익</span><b class="${CL(t.trade_price-p.avg)}">${N((t.trade_price-p.avg)*p.q)}원 (${PCT((t.trade_price/p.avg-1)*100)})</b></div>`:''}`}
function acctBar(){const a=CA();let ev=a.cash;for(const[m,p]of Object.entries(a.pos))ev+=p.q*((C.tk[m]||{}).trade_price||p.avg);const r=(ev/a.init-1)*100;
  return`<div class="tacc"><div><span>모의 계좌 총자산</span><b>${N(ev)}원</b></div><div><span>수익률</span><b class="${CL(r)}">${PCT(r)}</b></div><div><span>원화</span><b>${N(a.cash)}원</b></div><div><span>보유 코인</span><b>${Object.keys(a.pos).length}개</b></div><button class="lnk" id="arst">모의 계좌 처음부터 (1,000만 원)</button></div>`}
function coinShell(){const m=$('#m');m.innerHTML=`<div class="tx tc">
  <div class="tmain"><div class="tcard" id="chd"></div>
   <div class="tcard"><div class="tbar"><div class="seg2 sm">${IVS.map(([k,l])=>`<button data-iv="${k}" class="${C.iv===k?'on':''}">${l}</button>`).join('')}</div>${subSeg()}<span class="tmut">빨강 = 오른 봉, 파랑 = 내린 봉 · 마우스를 올리면 값</span></div><div id="cch"></div><div id="csub"></div></div>
   <div class="tg2"><div class="tcard"><div class="tt">호가 <small>누르면 그 가격이 주문 칸에 들어가요</small></div><div id="cob"></div></div>
    <div class="tcard"><div class="seg3">${[['buy','매수'],['sell','매도'],['hist','내 기록']].map(([k,l])=>`<button data-sd="${k}" class="${C.side===k?'on '+k:''}">${l}</button>`).join('')}</div><div id="cod"></div></div></div>
   <div class="tg2"><div class="tcard"><div class="tt">체결 <small>방금 사고판 것 (빨강 = 산 사람이 먼저)</small></div><div id="ctr"></div></div><div class="tcard" id="cacc"></div></div><div class="tcard" id="calt"></div>
   <p class="tmut tsrc">시세: <a href="https://apidocs.bithumb.com" target="_blank" rel="noopener">빗썸 공개 API ↗</a>(업비트와 같은 형식, 웹소켓 실시간) · 업비트 가격: <a href="https://global-docs.upbit.com" target="_blank" rel="noopener">업비트 공개 API ↗</a> 10초마다 · 업비트는 다른 사이트에서 부르는 횟수를 크게 막아 두어 화면 전체는 빗썸 시세로 보여 줘요. 모든 주문은 모의(가짜 돈)이고 이 브라우저에만 저장돼요. 투자 권유가 아니에요.</p></div>
  <aside class="tcard tside"><input id="cq" class="tq" placeholder="코인 이름·기호 찾기" value="${E(C.q)}"><div class="seg3 sm">${[['krw','원화'],['fav','관심'],['own','보유']].map(([k,l])=>`<button data-lt="${k}" class="${C.lt===k?'on':''}">${l}</button>`).join('')}</div>
   <div class="mhd"><span></span><span data-so="nm">이름</span><span data-so="px">현재가</span><span data-so="chg">전일대비</span><span data-so="acc">거래대금</span></div><div id="cls" class="mls"></div></aside></div>`;
  m.onclick=coinClick;$('#cq').oninput=e=>{C.q=e.target.value;$('#cls').innerHTML=coinRows()}}
function coinPaint(force){if(!$('#chd'))return;$('#chd').innerHTML=headHtml();$('#cob').innerHTML=obHtml();$('#ctr').innerHTML=trHtml();$('#cacc').innerHTML=acctBar();const al=$('#calt');if(al&&force)al.innerHTML=alHtml();const ls=$('#cls');if(ls&&(force||!ls.matches(':hover')))ls.innerHTML=coinRows();
  const ch=$('#cch');if(ch&&(force||!ch.matches(':hover'))){ch.innerHTML=candleSvg(C.cd,{w:ch.clientWidth,h:360,marks:botMarks(C.mk,C.iv,C.cd)});bindChart(ch,C.cd);const cs=$('#csub');if(cs)cs.innerHTML=subSvg(C.cd,ch.clientWidth)}
  const od=$('#cod');if(od&&(force||!od.contains(document.activeElement))){od.innerHTML=ordHtml();ordBind()}document.title=`${PX((C.tk[C.mk]||{}).trade_price)} ${C.mk.slice(4)} · 경제 프로그램`}
function ordBind(){const q=$('#oq'),px=$('#opx'),tot=$('#otot');if(!q)return;const calc=()=>{const p=C.otype==='market'?(C.tk[C.mk]||{}).trade_price:+px.value;tot.textContent=q.value&&p?N(p*q.value)+'원':'—';C._q=q.value;if(px&&C.otype==='limit')C._px=+px.value};q.oninput=calc;if(px)px.oninput=calc;calc()}
function coinClick(e){const t=e.target.closest('[data-mk],[data-fv],[data-iv],[data-sd],[data-ot],[data-pc],[data-px],[data-so],[data-lt],[data-cx],#ogo,#arst');if(!t)return;
  if(t.dataset.fv){e.stopPropagation();const m=t.dataset.fv;C.fav=C.fav.includes(m)?C.fav.filter(x=>x!==m):[...C.fav,m];LS.set('tr-fav',C.fav);$('#cls').innerHTML=coinRows();return}
  if(t.dataset.mk){C.mk=t.dataset.mk;LS.set('tr-mk',C.mk);C._px=null;C._q='';C.ob=null;C.tr=[];C.cd=[];coinPaint(1);coinData().then(()=>coinPaint(1));coinWs();upbitPx();bnPx();return}
  if(t.dataset.iv){C.iv=t.dataset.iv;LS.set('tr-iv',C.iv);$$('[data-iv]').forEach(b=>b.classList.toggle('on',b===t));loadCandles(C.mk,C.iv).then(r=>{C.cd=r;coinPaint(1)});return}
  if(t.dataset.sd){C.side=t.dataset.sd;$$('[data-sd]').forEach(b=>b.className=b===t?'on '+b.dataset.sd:'');$('#cod').innerHTML=ordHtml();ordBind();return}
  if(t.dataset.ot){C.otype=t.dataset.ot;$('#cod').innerHTML=ordHtml();ordBind();return}
  if(t.dataset.lt){C.lt=t.dataset.lt;$$('[data-lt]').forEach(b=>b.classList.toggle('on',b===t));$('#cls').innerHTML=coinRows();return}
  if(t.dataset.so){const k=t.dataset.so;if(C.sort===k)C.dir*=-1;else{C.sort=k;C.dir=k==='nm'?1:-1}$('#cls').innerHTML=coinRows();return}
  if(t.dataset.px){C.otype='limit';C._px=+t.dataset.px;if(C.side==='hist')C.side='buy';$('#cod').innerHTML=ordHtml();ordBind();$$('[data-sd]').forEach(b=>b.className=b.dataset.sd===C.side?'on '+C.side:'');return}
  if(t.dataset.pc){const a=CA(),pc=+t.dataset.pc/100,p=C.otype==='market'?(C.tk[C.mk]||{}).trade_price:+($('#opx')||{}).value;if(!p)return;let q=C.side==='buy'?a.cash*pc/(p*(1+FEE_C)):((a.pos[C.mk]||{}).q||0)*pc;q=Math.floor(q*1e8)/1e8;$('#oq').value=q;$('#oq').dispatchEvent(new Event('input'));return}
  if(t.dataset.cx!=null){const a=CA(),o=a.ord.splice(+t.dataset.cx,1)[0];if(o&&o.side==='buy')a.cash+=o.lock;if(o&&o.side==='sell'){const p=a.pos[o.sym]||{q:0,avg:o.avg||o.price};p.q+=o.qty;a.pos[o.sym]=p}LS.set('tr-acct-coin',a);$('#cod').innerHTML=ordHtml();return}
  if(t.id==='arst'){if(confirm('모의 계좌를 1,000만 원으로 처음부터 시작할까요? (모의 기록만 지워져요)')){localStorage.removeItem('tr-acct-coin');coinPaint(1)}return}
  if(t.id==='ogo'){const a=CA(),cur=(C.tk[C.mk]||{}).trade_price,q=+$('#oq').value,side=C.side;let p=C.otype==='market'?cur:+$('#opx').value;if(!(q>0&&p>0)){toast('가격과 수량을 넣어 주세요');return}
    const now=C.otype==='market'||(side==='buy'&&p>=cur)||(side==='sell'&&p<=cur);
    if(now){if(C.otype!=='market')p=side==='buy'?Math.min(p,cur):Math.max(p,cur);const err=trade('tr-acct-coin',a,C.mk,side,p,q,FEE_C,0,'직접');toast(err||`모의 ${side==='buy'?'매수':'매도'} 완료: ${PX(p)}원 × ${N(q,8)}`)}
    else{if(side==='buy'){const lock=p*q*(1+FEE_C);if(lock>a.cash){toast('모의 잔고가 모자라요');return}a.cash-=lock;a.ord.push({sym:C.mk,side,price:p,qty:q,lock})}else{const ps=a.pos[C.mk];if(!ps||ps.q<q){toast('가진 수량보다 많이 팔 수 없어요');return}ps.q-=q;a.ord.push({sym:C.mk,side,price:p,qty:q,avg:ps.avg});if(ps.q<1e-10)delete a.pos[C.mk];
      // 매도 예약: 체결 때 trade()가 보유를 확인하므로 잠깐 되돌려 둠
      }LS.set('tr-acct-coin',a);toast('예약 주문을 걸어 두었어요. 그 가격이 오면 모의로 체결돼요.')}
    C._q='';coinPaint(1)}}
// 매도 예약 체결 때는 잠가 둔 수량을 되돌린 뒤 매도
const _fill=fillOrders;
fillOrders=function(mk,p){const a=CA();if(!a.ord.length)return;let ch=0;a.ord=a.ord.filter(o=>{if(o.sym!==mk)return true;if((o.side==='buy'&&p<=o.price)||(o.side==='sell'&&p>=o.price)){if(o.side==='buy')a.cash+=o.lock;else{const ps=a.pos[o.sym]||{q:0,avg:o.avg};ps.q+=o.qty;a.pos[o.sym]=ps}trade('tr-acct-coin',a,o.sym,o.side,o.price,o.qty,FEE_C,0,'예약 체결');ch=1;return false}return true});if(ch){LS.set('tr-acct-coin',a);toast('모의 예약 주문이 체결됐어요')}};
async function coin(){coinStop();coinShell();$('#cls').innerHTML='<div class="tmut" style="padding:20px">코인 목록을 불러오는 중…</div>';
  try{await coinInit()}catch(e){$('#cls').innerHTML='<div class="tmut" style="padding:20px">시세 서버에 연결하지 못했어요. 잠시 뒤 다시 눌러 주세요.</div>';return}
  await coinData();coinPaint(1);coinWs();upbitPx();
  C.tm.push(setInterval(()=>{if(C.dirty){C.dirty=0;coinPaint()}},700));
  C.tm.push(setInterval(upbitPx,12000));C.tm.push(setInterval(bnPx,15000));bnPx();
  C.tm.push(setInterval(async()=>{try{const r=await loadCandles(C.mk,C.iv);C.cd=r}catch(e){}if(!C.live){try{const t=await bj('ticker?markets='+C.mk);C.tk[C.mk]=Object.assign(C.tk[C.mk]||{},t[0]);const o=await bj('orderbook?markets='+C.mk);C.ob=o[0]}catch(e){}C.dirty=1}},30000))}

/* ================= 주식 매매판 (일봉) ================= */
const YO=()=>(window.ED&&ED.yo)||{};
const SN=s=>{const y=window.EC_YN&&EC_YN[s];return y?y[0]:s};
const S={sym:LS.get('ts-sym','005930.KS'),per:LS.get('ts-per',120),q:'',grp:'all'};
const FEE_S=0.00015;let TAX_S=LS.get('ts-tax',0.002);
const SA=()=>acct('tr-acct-stock',1e7);
function srows(s){return(YO()[s]||[]).filter(r=>r[4]!=null&&r[1]!=null).map(r=>({t:r[0],o:r[1],h:r[2],l:r[3],c:r[4],v:r[5],lab:r[0].slice(2).replace(/-/g,'.'),full:r[0]}))}
function slast(s){const r=srows(s);if(!r.length)return null;const L=r[r.length-1],P=r[r.length-2];return{...L,pc:P?P.c:null,ch:P?(L.c/P.c-1)*100:null,d:P?L.c-P.c:null}}
const SG=()=>{const g=[['all','전체'],['idx','지수']];(window.EC_SEC||[]).forEach(([n])=>g.push([n,n]));return g};
function sList(){const all=Object.keys(YO());let L;if(S.grp==='all')L=all.filter(s=>/\.K[SQ]$/.test(s));else if(S.grp==='idx')L=all.filter(s=>!/\.K[SQ]$/.test(s));else if(S.grp==='own')L=Object.keys(SA().pos);else{const g=(window.EC_SEC||[]).find(x=>x[0]===S.grp);L=g?g[1]:[]}
  if(S.q)L=L.filter(s=>SN(s).includes(S.q)||s.includes(S.q.toUpperCase()));return L}
const sfmt=(s,v)=>/\.K[SQ]$/.test(s)?N(v,0):N(v,2);
function sListHtml(){return sList().map(s=>{const l=slast(s);if(!l)return'';return`<div class="srow${s===S.sym?' on':''}" data-sy="${s}"><div><b>${E(SN(s))}</b><small>${s.replace(/\.K[SQ]$/,'')}</small></div><div class="${CL(l.ch)}">${sfmt(s,l.c)}</div><div class="${CL(l.ch)}">${PCT(l.ch)}</div><div class="tmut">${WON(l.v)}</div></div>`}).join('')}
function stock(){coinStop();const m=$('#m'),s=S.sym,rows=srows(s);
  if(!Object.keys(YO()).length){m.innerHTML='<div class="tcard">주식 일봉 자료(econ/yo.js)를 불러오는 중…</div>';loadYo().then(()=>{if(tabIs('kstock'))stock()});return}
  const l=slast(s)||{},per=rows.slice(-S.per),a=SA(),p=a.pos[s],isK=/\.K[SQ]$/.test(s);
  const w52=rows.slice(-250),hi=Math.max(...w52.map(r=>r.h)),lo=Math.min(...w52.map(r=>r.l));
  m.innerHTML=`<div class="tx ts">
   <aside class="tcard tside"><input id="sq" class="tq" placeholder="종목 이름·번호 찾기" value="${E(S.q)}"><select id="sgrp" class="tsel">${[...SG(),['own','내 보유']].map(([k,n])=>`<option value="${E(k)}" ${S.grp===k?'selected':''}>${E(n)}</option>`).join('')}</select><div class="shd"><span>종목</span><span>현재가</span><span>등락률</span><span>거래량</span></div><div class="mls" id="sls">${sListHtml()}</div></aside>
   <div class="tmain"><div class="tcard"><div class="thd"><div><div class="tnm">${E(SN(s))} <small>${E(s)}</small> <span class="lv">일봉 · ${E(l.t||'')} 종가</span></div><div class="tbig ${CL(l.ch)}">${sfmt(s,l.c)}<small>${isK?'원':''}</small></div><div class="tchg ${CL(l.ch)}">${PCT(l.ch)} ${l.d>0?'▲':l.d<0?'▼':''} ${sfmt(s,Math.abs(l.d||0))} <span class="tmut">전날 대비</span></div></div>
     <div class="tst"><div><span>시작가</span><b>${sfmt(s,l.o)}</b></div><div><span>최고</span><b class="tu">${sfmt(s,l.h)}</b></div><div><span>최저</span><b class="td">${sfmt(s,l.l)}</b></div><div><span>거래량</span><b>${N(l.v)}</b></div><div><span>1년 최고</span><b class="tu">${sfmt(s,hi)}</b></div><div><span>1년 최저</span><b class="td">${sfmt(s,lo)}</b></div></div></div></div>
    <div class="tcard"><div class="tbar"><div class="seg2 sm">${[[20,'1개월'],[60,'3개월'],[120,'6개월'],[250,'1년']].map(([k,n])=>`<button data-per="${k}" class="${S.per===k?'on':''}">${n}</button>`).join('')}</div>${subSeg()}<span class="tmut">하루 = 막대 1개 · 이동평균 5·20·60·120일</span></div><div id="sch">${candleSvg(per,{h:380,ma:[5,20,60,120],marks:botMarks(s,'days',per)})}</div></div>
    <div class="tcard"><div class="tt">일별 시세 <small>최근 20일</small></div><table class="ttab"><tr><th>날짜</th><th>종가</th><th>전날 대비</th><th>등락률</th><th>시가</th><th>고가</th><th>저가</th><th>거래량</th></tr>${rows.slice(-21).map((r,i,A)=>i?{r,pc:A[i-1].c}:null).filter(Boolean).reverse().map(({r,pc})=>{const c=(r.c/pc-1)*100;return`<tr><td>${r.t}</td><td class="${CL(c)}"><b>${sfmt(s,r.c)}</b></td><td class="${CL(c)}">${r.c>pc?'▲':r.c<pc?'▼':''} ${sfmt(s,Math.abs(r.c-pc))}</td><td class="${CL(c)}">${PCT(c)}</td><td>${sfmt(s,r.o)}</td><td>${sfmt(s,r.h)}</td><td>${sfmt(s,r.l)}</td><td>${N(r.v)}</td></tr>`}).join('')}</table></div>
    <p class="tmut tsrc">시세: <a href="https://finance.yahoo.com/quote/${encodeURIComponent(s)}" target="_blank" rel="noopener">Yahoo Finance 일봉 ↗</a>${isK?' · 원자료 <a href="https://data.krx.co.kr" target="_blank" rel="noopener">한국거래소 KRX ↗</a>':''} · 받은 때 ${E((ED.yoAt||'').slice(0,16).replace('T',' '))} UTC · 실시간 아님(하루 1번 갱신). 주문은 모두 모의이고 투자 권유가 아니에요.</p></div>
   <div class="tcard tord"><div class="seg3"><button data-ss="buy" class="${S.side!=='sell'?'on buy':''}">매수</button><button data-ss="sell" class="${S.side==='sell'?'on sell':''}">매도</button></div>
    <div class="ofr"><span>주문 가능</span><b>${S.side==='sell'?N(p?p.q:0)+'주':N(a.cash)+'원'}</b></div>
    <label class="oin"><span>가격</span><input id="spx" type="number" value="${l.c||''}"><em>${isK?'원':''}</em></label><label class="oin"><span>수량</span><input id="sqn" type="number" step="1" min="1" value="1"><em>주</em></label>
    <div class="opc">${[10,25,50,100].map(v=>`<button data-spc="${v}">${v}%</button>`).join('')}</div>
    <div class="ofr"><span>주문 금액</span><b id="stot">—</b></div>
    <div class="ofr tmut"><span>수수료 0.015% · 팔 때 세금 <input id="stax" type="number" step="0.01" value="${(TAX_S*100).toFixed(2)}" style="width:52px">%</span></div>
    <button class="obig ${S.side==='sell'?'s':'b'}" id="sgo">모의 ${S.side==='sell'?'매도':'매수'}</button>
    <div class="tt" style="margin-top:16px">모의 잔고</div>${sBal()}<button class="lnk" id="srst">모의 계좌 처음부터 (1,000만 원)</button></div></div>`;
  $('#sch').innerHTML=candleSvg(per,{w:$('#sch').clientWidth,h:380,ma:[5,20,60,120],marks:botMarks(s,'days',per)});bindChart($('#sch'),per);$('#sch').insertAdjacentHTML('afterend','<div id="ssub">'+subSvg(per,$('#sch').clientWidth)+'</div>');
  $('#sq').oninput=e=>{S.q=e.target.value;$('#sls').innerHTML=sListHtml()};$('#sgrp').onchange=e=>{S.grp=e.target.value;$('#sls').innerHTML=sListHtml()};
  const tot=()=>{$('#stot').textContent=N(+$('#spx').value*+$('#sqn').value)+'원'};$('#spx').oninput=tot;$('#sqn').oninput=tot;tot();
  $('#stax').onchange=e=>{TAX_S=Math.max(0,+e.target.value||0)/100;LS.set('ts-tax',TAX_S)};
  m.onclick=e=>{const t=e.target.closest('[data-sy],[data-per],[data-ss],[data-spc],#sgo,#srst');if(!t)return;
    if(t.dataset.sy){S.sym=t.dataset.sy;LS.set('ts-sym',S.sym);stock();return}
    if(t.dataset.per){S.per=+t.dataset.per;LS.set('ts-per',S.per);stock();return}
    if(t.dataset.ss){S.side=t.dataset.ss;stock();return}
    if(t.dataset.spc){const a=SA(),pc=+t.dataset.spc/100,px=+$('#spx').value;if(!px)return;$('#sqn').value=S.side==='sell'?Math.floor(((a.pos[S.sym]||{}).q||0)*pc):Math.floor(a.cash*pc/(px*(1+FEE_S)));tot();return}
    if(t.id==='srst'){if(confirm('주식 모의 계좌를 1,000만 원으로 처음부터 시작할까요?')){localStorage.removeItem('tr-acct-stock');stock()}return}
    if(t.id==='sgo'){const a=SA(),err=trade('tr-acct-stock',a,S.sym,S.side==='sell'?'sell':'buy',+$('#spx').value,Math.floor(+$('#sqn').value),FEE_S,S.side==='sell'?TAX_S:0,'직접');toast(err||'모의 주문 완료');if(!err)stock()}}}
function sBal(){const a=SA();let ev=a.cash,rows='';for(const[s,p]of Object.entries(a.pos)){const l=slast(s),c=l?l.c:p.avg,v=p.q*c,r=(c/p.avg-1)*100;ev+=v;rows+=`<div class="ohr" data-sy="${s}" style="cursor:pointer"><span>${E(SN(s))}<small>${N(p.q)}주 · 평균 ${sfmt(s,p.avg)}</small></span><span>${N(v)}원</span><span class="${CL(r)}">${PCT(r)}<small>${N((c-p.avg)*p.q)}원</small></span></div>`}
  const r=(ev/a.init-1)*100;return`<div class="tacc col"><div><span>총자산</span><b>${N(ev)}원</b></div><div><span>수익률</span><b class="${CL(r)}">${PCT(r)}</b></div><div><span>현금</span><b>${N(a.cash)}원</b></div></div>${rows||'<div class="tmut" style="padding:8px 0">보유 종목 없음</div>'}`}
let _yoP=null;function loadYo(){if(window.ED&&ED.yo)return Promise.resolve();if(_yoP)return _yoP;_yoP=new Promise(res=>{const s=document.createElement('script');s.src='econ/yo.js?v='+(window.ED&&ED.at||'');s.onload=res;s.onerror=res;document.head.appendChild(s)});return _yoP}

/* ================= 자동 매매 (전략·되돌려 보기·모의 실행) ================= */
const STR={
 ma:{n:'이동평균 교차',d:'짧은 평균선이 긴 평균선을 위로 뚫으면 사고, 아래로 뚫으면 팔아요. 오르는 흐름을 따라가는 방법.',p:[['s','짧은 기간',5],['l','긴 기간',20]],sig(r,P){const c=r.map(x=>x.c),a=MA(c,P.s),b=MA(c,P.l);return c.map((_,i)=>a[i]!=null&&b[i]!=null&&a[i]>b[i]?1:0)}},
 rsi:{n:'RSI 과매도·과매수',d:'RSI가 낮으면(많이 떨어짐) 사고, 높으면(많이 오름) 팔아요. 오르내림을 반복할 때 맞는 방법.',p:[['n','기간',14],['lo','살 때 (이하)',30],['hi','팔 때 (이상)',70]],sig(r,P){const R=rsi(r.map(x=>x.c),P.n);let h=0;return R.map(v=>{if(v==null)return 0;if(!h&&v<=P.lo)h=1;else if(h&&v>=P.hi)h=0;return h})}},
 bb:{n:'볼린저 밴드',d:'가격이 아래 띠(평균 − 표준편차×배수) 밑으로 가면 사고, 가운데 평균선 위로 오면 팔아요.',p:[['n','기간',20],['k','배수',2]],sig(r,P){const c=r.map(x=>x.c);let h=0;return c.map((v,i)=>{if(i<P.n-1)return 0;const w=c.slice(i-P.n+1,i+1),m=w.reduce((a,b)=>a+b,0)/P.n,sd=Math.sqrt(w.reduce((a,b)=>a+(b-m)**2,0)/P.n);if(!h&&v<m-P.k*sd)h=1;else if(h&&v>m)h=0;return h})}},
 wb:{n:'더블 볼린저 변곡 (김직선)',d:'볼린저 두 개(20일·2배 종가, 4일·4배 시가) 아래 띠를 모두 찍고 아래꼬리를 남기며 안으로 들어오면 사요. 위 띠(20일)에 닿거나 산 봉의 저가를 깨면 팔아요. 유튜브 김직선 트레이더 방식.',p:[['tp','위 띠 몇 % 앞에서 팔기',0]],sig(r,P){const n=r.length,c=r.map(x=>x.c),o=r.map(x=>x.o),out=new Array(n).fill(0);let h=0,stop=0;
   for(let i=0;i<n;i++){if(i<21){continue}let s1=0,m1=0;for(let j=i-19;j<=i;j++)m1+=c[j];m1/=20;for(let j=i-19;j<=i;j++)s1+=(c[j]-m1)**2;const sd1=Math.sqrt(s1/20),u1=m1+2*sd1,l1=m1-2*sd1;let m2=0,s2=0;for(let j=i-3;j<=i;j++)m2+=o[j];m2/=4;for(let j=i-3;j<=i;j++)s2+=(o[j]-m2)**2;const l2=m2-4*Math.sqrt(s2/4);
     const x=r[i],bd=Math.abs(x.c-x.o)||1e-9;if(!h){if(x.l<=Math.min(l1,l2)&&x.c>l1&&Math.min(x.o,x.c)-x.l>=bd*0.5){h=1;stop=x.l}}else{if(x.h>=u1*(1-(P.tp||0)/100)||x.c<stop)h=0}out[i]=h}return out}},
 rt25:{n:'22이평 괴리 25% 되돌림 (김직선)',d:'가격이 22일 평균보다 많이(기본 8%) 떨어진 뒤 첫 양봉에 사고, 떨어진 폭의 25%만 되돌리면 바로 팔아요(10번 중 9번 나오는 자리). 새 저가를 깨면 손절.',p:[['gap','괴리 (%)',8],['look','떨어진 폭 볼 기간',20],['ret','되돌림 목표 (%)',25]],sig(r,P){const n=r.length,c=r.map(x=>x.c),ma=MA(c,22),out=new Array(n).fill(0);let h=0,tg=0,stop=0;
   for(let i=0;i<n;i++){const x=r[i];if(!h){if(ma[i]!=null&&i>=P.look&&x.c>x.o){const lw=Math.min(...r.slice(i-P.look,i+1).map(q=>q.l)),hi=Math.max(...r.slice(i-P.look,i+1).map(q=>q.h)),pv=r[i-1];if(pv.c<ma[i]*(1-P.gap/100)){h=1;tg=lw+(hi-lw)*P.ret/100;stop=lw}}}else{if(x.h>=tg||x.c<stop)h=0}out[i]=h}return out}},
 ham:{n:'망치형 반전 (김직선)',d:'떨어지던 중 아래꼬리가 봉 길이의 절반 이상인 망치형이 나오고, 다음 봉이 그 고가를 넘으면 사요. 망치 저가를 깨면 손절, 손절폭의 2배 오르면 팔아요.',p:[['rr','목표 (손절폭의 몇 배)',2]],sig(r,P){const n=r.length,o=new Array(n).fill(0);let h=0,arm=null,stop=0,tg=0;for(let i=5;i<n;i++){const x=r[i];if(!h){if(arm&&x.h>arm.h){h=1;stop=arm.l;tg=arm.h+(arm.h-arm.l)*P.rr;arm=null}else{const rg=x.h-x.l||1e-9,lw=Math.min(x.o,x.c)-x.l;arm=(x.c<r[i-5].c&&lw>=rg*0.5&&x.c>=x.l+rg*0.5)?x:null}}else if(x.l<=stop||x.h>=tg)h=0;o[i]=h}return o}},
 dbl:{n:'쌍바닥 (김직선)',d:'최근 40봉 안에서 비슷한 높이(3% 안) 바닥이 두 번 생기고, 두 바닥 사이 고점(넥라인)을 종가로 넘으면 사요. 둘째 바닥 아래로 가면 손절, 넥라인+바닥 깊이만큼 오르면 팔아요.',p:[['look','찾는 기간',40],['tol','두 바닥 차이 (%)',3]],sig(r,P){const n=r.length,o=new Array(n).fill(0);let h=0,stop=0,tg=0;for(let i=P.look;i<n;i++){const x=r[i];if(!h){const w=r.slice(i-P.look,i);let a=0;for(let j=1;j<w.length;j++)if(w[j].l<w[a].l)a=j;let b=-1;for(let j=a+3;j<w.length;j++)if(b<0||w[j].l<w[b].l)b=j;if(b>0&&Math.abs(w[b].l/w[a].l-1)*100<=P.tol){let nk=-1e18;for(let j=a;j<=b;j++)nk=Math.max(nk,w[j].h);if(x.c>nk&&r[i-1].c<=nk){h=1;stop=Math.min(w[a].l,w[b].l);tg=nk+(nk-stop)}}}else if(x.c<stop||x.h>=tg)h=0;o[i]=h}return o}},
 ma20x:{n:'20일선 돌파 (김직선)',d:'종가가 20일 평균 위로 올라서며 몸통이 봉의 60% 이상이고, 20일 평균이 내리다 오르기 시작할 때 사요. 종가가 20일 평균 아래로 마감하면 팔아요.',p:[['n','평균 기간',20]],sig(r,P){const c=r.map(x=>x.c),m=MA(c,P.n);let h=0;return r.map((x,i)=>{if(i<P.n+2||m[i]==null||m[i-2]==null)return 0;const rg=x.h-x.l||1e-9;if(!h&&c[i]>m[i]&&c[i-1]<=m[i-1]&&Math.abs(x.c-x.o)>=rg*0.6&&x.c>x.o&&m[i]>=m[i-1]&&m[i-1]<=m[i-2]+1e-9*m[i])h=1;else if(h&&c[i]<m[i])h=0;return h})}},
 onebee:{n:'원비 눌림 (김직선)',d:'20일 평균이 오르는 중에 저가가 4일·4배 볼린저(시가 기준) 아래 띠에 닿으면 사요. 20일·2배 볼린저 위 띠에 닿거나 최근 저점을 깨면 팔아요.',p:[],sig(r,P){const n=r.length,c=r.map(x=>x.c),o=r.map(x=>x.o),m=MA(c,20),out=new Array(n).fill(0);let h=0,stop=0;for(let i=22;i<n;i++){let m2=0,s2=0;for(let j=i-3;j<=i;j++)m2+=o[j];m2/=4;for(let j=i-3;j<=i;j++)s2+=(o[j]-m2)**2;const l2=m2-4*Math.sqrt(s2/4);let s1=0;for(let j=i-19;j<=i;j++)s1+=(c[j]-m[i])**2;const u1=m[i]+2*Math.sqrt(s1/20);
   if(!h){if(m[i]>m[i-1]&&r[i].l<=l2){h=1;stop=Math.min(...r.slice(i-5,i+1).map(x=>x.l))}}else if(r[i].h>=u1||c[i]<stop)h=0;out[i]=h}return out}},
 vb:{n:'변동성 돌파',d:'이번 봉이 "시작가 + 지난 봉 폭 × k"를 넘으면 그 가격에 사고, 다음 봉 시작에 팔아요. 하루 안에 크게 움직일 때 노리는 방법.',p:[['k','k 값',0.5]]}
};
function rsi(c,n){const o=c.map(()=>null);let g=0,l=0;for(let i=1;i<c.length;i++){const d=c[i]-c[i-1];if(i<=n){g+=Math.max(d,0);l+=Math.max(-d,0);if(i===n){g/=n;l/=n;o[i]=l?100-100/(1+g/l):100}}else{g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;o[i]=l?100-100/(1+g/l):100}}return o}
function backtest(rows,sk,P,fee,X){X=X||{};const sl=(+X.sl||0)/100,tp=(+X.tp||0)/100,n=rows.length;let cash=1,u=0,eq=[],tr=[],ent=null,wait=0;
  const exitChk=i=>{if(!u)return;const r=rows[i];let px=null,why='';if(sl&&r.l<=ent*(1-sl)){px=Math.min(r.o,ent*(1-sl));why='손절'}else if(tp&&r.h>=ent*(1+tp)){px=Math.max(r.o,ent*(1+tp));why='익절'}if(px!=null){cash=u*px*(1-fee);tr.push({i,side:'sell',px,pl:px/ent-1,why});u=0;wait=1}};
  if(sk==='vb'){for(let i=0;i<n;i++){if(i>0){const tg=rows[i].o+P.k*(rows[i-1].h-rows[i-1].l);if(u){const px=rows[i].o;cash=u*px*(1-fee);tr.push({i,side:'sell',px,pl:px/ent-1});u=0}if(rows[i].h>=tg&&tg>0&&i<n-1){u=cash*(1-fee)/tg;cash=0;ent=tg;tr.push({i,side:'buy',px:tg});exitChk(i)}}eq.push(cash+u*rows[i].c)}}
  else{const s=STR[sk].sig(rows,P);for(let i=0;i<n;i++){if(i>0){const want=s[i-1],px=rows[i].o;if(!want)wait=0;if(want&&!u&&!wait){u=cash*(1-fee)/px;cash=0;ent=px;tr.push({i,side:'buy',px})}else if(!want&&u){cash=u*px*(1-fee);tr.push({i,side:'sell',px,pl:px/ent-1});u=0}exitChk(i)}eq.push(cash+u*rows[i].c)}}
  let pk=-1,mdd=0;eq.forEach(v=>{pk=Math.max(pk,v);mdd=Math.min(mdd,v/pk-1)});const sells=tr.filter(t=>t.side==='sell');
  const bh=rows[n-1].c/rows[0].c-1;let bpk=-1,bmdd=0;rows.forEach(r=>{const v=r.c/rows[0].c;bpk=Math.max(bpk,v);bmdd=Math.min(bmdd,v/bpk-1)});
  const W_=sells.filter(t=>t.pl>0),L_=sells.filter(t=>t.pl<=0),aw=W_.length?W_.reduce((a,t)=>a+t.pl,0)/W_.length:0,al=L_.length?-L_.reduce((a,t)=>a+t.pl,0)/L_.length:0,wr=sells.length?W_.length/sells.length:null,ev=wr==null?null:wr*aw-(1-wr)*al,rr=al?aw/al:null,kel=wr!=null&&rr?wr-(1-wr)/rr:null;
  return{ret:eq[n-1]-1,eq,tr,mdd,bh,bmdd,win:wr,nt:sells.length,hold:!!u,ev,aw,al,rr,kel}}
const GRID={ma:()=>{const o=[];for(const s of[3,5,10,20])for(const l of[20,30,60,120])if(s<l)o.push({s,l});return o},rsi:()=>{const o=[];for(const n of[7,14,21])for(const lo of[20,25,30,35])for(const hi of[65,70,75,80])o.push({n,lo,hi});return o},bb:()=>{const o=[];for(const n of[10,20,30])for(const k of[1.5,2,2.5])o.push({n,k});return o},vb:()=>[0.2,0.3,0.4,0.5,0.6,0.7,0.8,1].map(k=>({k})),wb:()=>[0,0.5,1,2,3].map(tp=>({tp})),ham:()=>[1,1.5,2,2.5,3].map(rr=>({rr})),dbl:()=>{const o=[];for(const look of[20,40,60])for(const tol of[2,3,5])o.push({look,tol});return o},ma20x:()=>[10,20,30,60].map(n=>({n})),onebee:()=>[{}],rt25:()=>{const o=[];for(const gap of[4,6,8,10,12])for(const look of[10,20,40])for(const ret of[20,25,33])o.push({gap,look,ret});return o}};
function optimize(rows,sk,fee,X){const cut=Math.floor(rows.length*.7),tr=rows.slice(0,cut),te=rows.slice(cut-1);const res=GRID[sk]().map(P=>{const a=backtest(tr,sk,P,fee,X);return{P,ret:a.ret,mdd:a.mdd,nt:a.nt}}).sort((a,b)=>b.ret-a.ret);
  const best=res[0],t=best?backtest(te,sk,best.P,fee,X):null,cur=backtest(te,sk,BP(),fee,X);return{res:res.slice(0,6),best,test:t,cur,span:[tr[0].full,tr[tr.length-1].full,te[0].full,te[te.length-1].full]}}
const B=LS.get('tr-bot',{kind:'coin',mk:'KRW-BTC',iv:'minutes/60',sym:'005930.KS',sk:'ma',P:{},alloc:50,on:false,log:[]});if(B.sl==null)B.sl=5;if(B.tp==null)B.tp=0;if(B.dl==null)B.dl=3;
const BP=()=>{const d={};STR[B.sk].p.forEach(([k,,v])=>d[k]=B.P[B.sk+'.'+k]??v);return d};
function botMarks(sym,iv,rows){const out=[];if(!rows||!rows.length)return out;const a=sym.startsWith('KRW-')?LS.get('tr-acct-coin',{hist:[]}):LS.get('tr-acct-stock',{hist:[]});const t0=rows[0].t;(a.hist||[]).filter(h=>h.sym===sym&&h.why&&h.why.startsWith('자동')).forEach(h=>{const ts=new Date(h.t);const key=iv==='days'?ts.toISOString().slice(0,10):null;let i=-1;for(let k=0;k<rows.length;k++){const rt=new Date(rows[k].t.length>10?rows[k].t+'+09:00':rows[k].t);if(rt<=ts)i=k}if(i>=0&&new Date(rows[0].t.length>10?rows[0].t+'+09:00':rows[0].t)<=ts)out.push({i,side:h.side})});return out}
let BR=null;
async function botRun(){const m=$('#bres');if(!m)return;const tok=(botRun.k=(botRun.k||0)+1);m.innerHTML='<div class="tmut">되돌려 보는 중…</div>';let rows;
  try{rows=B.kind==='coin'?await loadCandles(B.mk,B.iv,200):srows(B.sym)}catch(e){m.innerHTML='<div class="tmut">시세를 못 불러왔어요.</div>';return}
  if(tok!==botRun.k||!document.body.contains(m))return;if(B.kind==='coin')rows=rows.slice(0,-1);if(rows.length<30){m.innerHTML='<div class="tmut">자료가 모자라요.</div>';return}
  const fee=B.kind==='coin'?FEE_C:FEE_S+TAX_S/2,X={sl:B.sl,tp:B.tp},r=backtest(rows,B.sk,BP(),fee,X);BR={rows,r,fee,X};
  const W=1000,H=150,all=[...r.eq,...rows.map(x=>x.c/rows[0].c)],lo=Math.min(...all),hi=Math.max(...all),y=v=>(H-6-(v-lo)/((hi-lo)||1)*(H-12)).toFixed(1),x=i=>(i/(rows.length-1)*W).toFixed(1);
  const span=rows[0].full+' ~ '+rows[rows.length-1].full;const beat=r.ret-r.bh;
  m.innerHTML=`<div class="bk"><div><span>이 방법으로 했다면</span><b class="${CL(r.ret)}">${PCT(r.ret*100)}</b></div><div><span>그냥 사서 들고 있었다면</span><b class="${CL(r.bh)}">${PCT(r.bh*100)}</b></div><div><span>차이</span><b class="${CL(beat)}">${(beat>0?'+':'')+N(beat*100,2)}%p</b></div><div><span>가장 크게 잃은 폭 (MDD)</span><b class="td">${N(r.mdd*100,1)}%</b><em>들고만 있었으면 ${N(r.bmdd*100,1)}%</em></div><div><span>사고판 횟수</span><b>${r.nt}번</b></div><div><span>번 거래 비율</span><b>${r.win==null?'—':N(r.win*100,0)+'%'}</b></div><div><span>한 번 거래 기대값</span><b class="${r.ev==null?'':CL(r.ev)}">${r.ev==null?'—':PCT(r.ev*100)}</b><em>${r.rr?'손익비 '+N(r.rr,2)+' : 1':''}</em></div><div><span>권장 비중 (켈리의 ¼)</span><b>${r.kel==null?'—':r.kel<=0?'0% (쓰지 말기)':N(r.kel*25,1)+'%'}</b><em>${r.nt<200?`거래 ${r.nt}번: 200번 넘어야 믿을 만해요 (김직선)`:'거래 수 충분'}</em></div></div>
   <div class="tmut" style="margin:6px 0">기간 ${E(span)} (${rows.length}개 봉) · 수수료${B.kind==='stock'?'·세금':''} 넣어서 계산 · 신호가 난 다음 봉 시작가에 산다고 가정</div>
   <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:${H}px"><path d="${rows.map((q,i)=>(i?'L':'M')+x(i)+' '+y(q.c/rows[0].c)).join('')}" fill="none" stroke="#b0b8c1" stroke-width="1.5"/><path d="${r.eq.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join('')}" fill="none" stroke="#3182f6" stroke-width="2.2"/><line x1="0" x2="${W}" y1="${y(1)}" y2="${y(1)}" stroke="#e5e8eb" stroke-dasharray="4 4"/></svg>
   <div class="tmut"><span style="color:#3182f6">━ 이 방법</span> · <span style="color:#8b95a1">━ 그냥 들고 있기</span></div>
   <div id="bch" style="margin-top:10px">${candleSvg(rows.slice(-120),{h:300,marks:r.tr.filter(t=>t.i>=rows.length-120).map(t=>({i:t.i-(rows.length-Math.min(120,rows.length)),side:t.side}))})}</div>
   <div class="brow"><button class="btn2" id="bopt">🔎 가장 잘 맞았던 값 찾기</button>${B.kind==='stock'?'<button class="btn2" id="ball">📋 이 방법을 대형주 모두에 써 보기</button>':''}</div><div id="bopr"></div>
   <p class="tmut">지난 자료로 되돌려 본 결과일 뿐 앞으로도 같다는 보장은 없어요. ${r.nt<5?'거래 횟수가 5번보다 적어 결과를 믿기 어려워요. ':''}이 화면은 투자 권유가 아니에요.</p>`;
  const bc=$('#bch');if(!bc)return;bc.innerHTML=candleSvg(rows.slice(-120),{w:bc.clientWidth,h:300,marks:r.tr.filter(t=>t.i>=rows.length-120).map(t=>({i:t.i-(rows.length-Math.min(120,rows.length)),side:t.side}))});bindChart(bc,rows.slice(-120))}
/* 모의 자동 실행: 페이지가 열려 있는 동안 1분마다 확인 */
let BT=null;
async function botTick(){if(!B.on||B.kind!=='coin')return;let rows;try{rows=await loadCandles(B.mk,B.iv,200)}catch(e){return}if(rows.length<30)return;
  const cur=rows[rows.length-1].c,a=CA(),has=a.pos[B.mk]&&a.pos[B.mk].q>0,P=BP();let want,why;
  if(B.sk==='vb'){const L=rows[rows.length-1],pv=rows[rows.length-2],tg=L.o+P.k*(pv.h-pv.l);if(has&&B.vbBar&&B.vbBar!==L.t){want=0;why='자동: 다음 봉 시작이라 팔기'}else if(!has&&cur>=tg&&B.vbBar!==L.t){want=1;why=`자동: 목표가 ${PX(tg)} 돌파`;B.vbBar=L.t}else want=has?1:0}
  else{const cl=rows.slice(0,-1),s=STR[B.sk].sig(cl,P);want=s[s.length-1];why='자동: '+STR[B.sk].n+(want?' 사기 신호':' 팔기 신호')}
  if(B.wait&&!want)B.wait=0;if(B.wait&&want&&!has)want=0;
  if(has){const avg=a.pos[B.mk].avg;if(B.sl&&cur<=avg*(1-B.sl/100)){want=0;why=`자동: 손절(−${B.sl}%)`;B.wait=1}else if(B.tp&&cur>=avg*(1+B.tp/100)){want=0;why=`자동: 익절(+${B.tp}%)`;B.wait=1}}
  const today=new Date().toDateString();let ev=a.cash;for(const[m,p]of Object.entries(a.pos))ev+=p.q*((C.tk[m]||{}).trade_price||(m===B.mk?cur:p.avg));if(B.day!==today){B.day=today;B.day0=ev}
  if(B.dl&&B.day0&&ev<=B.day0*(1-B.dl/100)){if(has){trade('tr-acct-coin',a,B.mk,'sell',cur,a.pos[B.mk].q,FEE_C,0,'자동: 하루 손실 한도')}B.on=false;botLog(`하루 손실 한도 −${B.dl}%에 닿아 자동으로 껐어요`);LS.set('tr-bot',B);botStart();if(tabIs('bot'))bot();return}
  B.last={t:Date.now(),px:cur,want};
  if(want&&!has){const amt=a.cash*B.alloc/100;if(amt>5000){const q=Math.floor(amt/(cur*(1+FEE_C))*1e8)/1e8;const err=trade('tr-acct-coin',a,B.mk,'buy',cur,q,FEE_C,0,why);botLog(err?'매수 못 함: '+err:`모의 매수 ${PX(cur)}원 × ${N(q,6)}`)}}
  else if(!want&&has){const q=a.pos[B.mk].q;const err=trade('tr-acct-coin',a,B.mk,'sell',cur,q,FEE_C,0,why);botLog(err?'매도 못 함: '+err:`모의 매도 ${PX(cur)}원 × ${N(q,6)}`)}
  LS.set('tr-bot',B);botBadge();if(tabIs('bot'))botStatus()}
function botLog(t){B.log.unshift({t:Date.now(),m:t});if(B.log.length>100)B.log.length=100;LS.set('tr-bot',B);toast('자동 매매(모의): '+t)}
function botStart(){clearInterval(BT);BT=null;if(B.on&&B.kind==='coin'){botTick();BT=setInterval(botTick,60000)}botBadge()}
function botBadge(){let d=$('#botbadge');if(!d){const h=document.querySelector('.eh');if(!h)return;d=document.createElement('a');d.id='botbadge';d.href='#bot';h.appendChild(d)}d.style.display=B.on?'':'none';d.textContent=`● 모의 자동 매매 실행 중 · ${(C.names[B.mk]||B.mk)}`}
function botStatus(){const d=$('#bst');if(!d)return;const a=CA(),p=a.pos[B.mk];d.innerHTML=`<div class="bk"><div><span>상태</span><b class="${B.on?'tu':''}">${B.on?'실행 중 (1분마다 확인)':'꺼짐'}</b></div><div><span>마지막 확인</span><b>${B.last?new Date(B.last.t).toLocaleTimeString('ko-KR'):'—'}</b></div><div><span>지금 신호</span><b>${B.last?(B.last.want?'갖고 있기':'비워 두기'):'—'}</b></div><div><span>보유</span><b>${p?N(p.q,6)+'개':'없음'}</b></div></div>${B.log.length?B.log.slice(0,15).map(l=>`<div class="ohr"><span class="tmut">${new Date(l.t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</span><span>${E(l.m)}</span></div>`).join(''):'<div class="tmut">아직 기록이 없어요.</div>'}`}

function stockSig(){const P=BP(),out={buy:[],sell:[],hold:[]};if(B.sk==='vb')return null;for(const x of Object.keys(YO()).filter(x=>/\.K[SQ]$/.test(x))){const r=srows(x);if(r.length<60)continue;const g=STR[B.sk].sig(r,P),n=g.length;const o={x,c:r[n-1].c,t:r[n-1].t};if(g[n-1]&&!g[n-2])out.buy.push(o);else if(!g[n-1]&&g[n-2])out.sell.push(o);else if(g[n-1])out.hold.push(o)}return out}
function stockSigHtml(){const g=stockSig();if(!g)return`<div class="tcard"><div class="tt">오늘 신호</div><div class="tmut">변동성 돌파는 하루 안의 움직임이 필요해서 주식(일봉)에서는 신호를 못 내요. 다른 방법을 골라 주세요.</div></div>`;const a=SA(),dt=(g.buy[0]||g.sell[0]||g.hold[0]||{}).t||'';
  const li=(L,cls)=>L.map(o=>`<span class="chip ${cls}" data-bsy3="${o.x}">${E(SN(o.x))} <small>${sfmt(o.x,o.c)}</small>${a.pos[o.x]?' · 보유':''}</span>`).join('')||'<span class="tmut">없음</span>';
  return`<div class="tcard"><div class="tt">오늘 신호 <small>${E(STR[B.sk].n)} · ${E(dt)} 종가 기준 · 대형주 전체</small></div><div class="tsub tu">새로 사기 신호 ${g.buy.length}개</div><div class="chips">${li(g.buy,'b')}</div><div class="tsub td">팔기 신호 ${g.sell.length}개</div><div class="chips">${li(g.sell,'s')}</div><div class="tsub">계속 갖고 있기 ${g.hold.length}개</div><div class="chips">${li(g.hold,'')}</div>
   <button class="obig b" id="bsrun" ${B.sdone===dt?'disabled':''}>${B.sdone===dt?'이 날 신호는 이미 모의로 실행했어요':'신호대로 주식 모의 계좌에서 실행'}</button><p class="tmut">사기 신호 종목에는 현금의 ${B.alloc}%를 똑같이 나눠 마지막 종가로 사고, 팔기 신호 종목은 가진 것을 모두 팔아요(모의). 실제 증권사 연결이 있으면 다음 날 장 시작에 주문하는 방식이 돼요.</p></div>`}
function stockSigRun(){const g=stockSig();if(!g)return;const a=SA(),dt=(g.buy[0]||g.sell[0]||g.hold[0]||{}).t||'';let nb=0,ns=0;
  g.sell.forEach(o=>{const p=a.pos[o.x];if(p){if(!trade('tr-acct-stock',a,o.x,'sell',o.c,p.q,FEE_S,TAX_S,'자동: 일봉 팔기 신호'))ns++}});
  const buys=g.buy.filter(o=>!a.pos[o.x]);const each=buys.length?a.cash*B.alloc/100/buys.length:0;
  buys.forEach(o=>{const q=Math.floor(each/(o.c*(1+FEE_S)));if(q>0&&!trade('tr-acct-stock',a,o.x,'buy',o.c,q,FEE_S,0,'자동: 일봉 사기 신호'))nb++});
  B.sdone=dt;LS.set('tr-bot',B);botLog(`주식 일봉 신호 실행: ${nb}종목 사고 ${ns}종목 팔았어요`);bot()}

async function bot(){coinStop();const m=$('#m');if(!C.mkts.length){try{await coinInit()}catch(e){}}if(!Object.keys(YO()).length)await loadYo();const st=STR[B.sk],P=BP();
  m.innerHTML=`<div class="tx tb"><div class="tmain">
   <div class="tcard"><div class="tt">1. 무엇을 <small>코인은 실시간, 주식은 하루 1번 종가</small></div>
    <div class="seg2"><button data-bk="coin" class="${B.kind==='coin'?'on':''}">코인</button><button data-bk="stock" class="${B.kind==='stock'?'on':''}">주식</button></div>
    ${B.kind==='coin'?`<div class="brow"><select id="bmk" class="tsel">${C.mkts.slice().sort((x,y)=>((C.tk[y]||{}).acc_trade_price_24h||0)-((C.tk[x]||{}).acc_trade_price_24h||0)).slice(0,80).map(k=>`<option value="${k}" ${k===B.mk?'selected':''}>${E(C.names[k]||k)} (${k.slice(4)})</option>`).join('')}</select><select id="biv" class="tsel">${IVS.filter(x=>x[0]!=='minutes/1').map(([k,l])=>`<option value="${k}" ${k===B.iv?'selected':''}>${l} 봉</option>`).join('')}</select></div>`:`<div class="brow"><select id="bsy" class="tsel">${Object.keys(YO()).map(k=>`<option value="${k}" ${k===B.sym?'selected':''}>${E(SN(k))}</option>`).join('')}</select><span class="tmut">일봉 1년</span></div>`}</div>
   <div class="tcard"><div class="tt">2. 어떤 방법으로</div><div class="bstr">${Object.entries(STR).map(([k,s])=>`<button data-bs="${k}" class="${B.sk===k?'on':''}"><b>${E(s.n)}</b><span>${E(s.d)}</span></button>`).join('')}</div>
    <div class="brow">${st.p.map(([k,l])=>`<label class="oin sm"><span>${E(l)}</span><input data-bp="${k}" type="number" step="any" value="${P[k]}"></label>`).join('')}</div><div class="tsub">안전장치 <small class="tmut">0이면 안 씀</small></div><div class="brow"><label class="oin sm"><span>손절: 산 값보다</span><input id="bsl" type="number" step="0.5" value="${B.sl}"><em>% 떨어지면 팔기</em></label><label class="oin sm"><span>익절: 산 값보다</span><input id="btp" type="number" step="0.5" value="${B.tp}"><em>% 오르면 팔기</em></label>${B.kind==='coin'?`<label class="oin sm"><span>하루 손실 한도</span><input id="bdl" type="number" step="0.5" value="${B.dl}"><em>% 넘으면 자동 끄기</em></label>`:''}</div></div>
   ${B.kind==='stock'?stockSigHtml():''}<div class="tcard"><div class="tt">3. 지난 자료로 되돌려 보기 <small>이 방법을 그동안 썼다면?</small></div><div id="bres"></div></div></div>
  <aside class="tside2"><div class="tcard"><div class="tt">4. 모의로 자동 실행</div>
    ${B.kind==='coin'?`<p class="tmut">이 화면(아무 탭이든)이 열려 있는 동안 1분마다 신호를 보고 <b>모의 계좌</b>에서 자동으로 사고팔아요. 가짜 돈이에요.</p>
    <label class="oin sm"><span>한 번에 쓸 돈</span><input id="bal" type="number" value="${B.alloc}"><em>%</em></label>
    <button class="obig ${B.on?'s':'b'}" id="bon">${B.on?'모의 자동 매매 끄기':'모의 자동 매매 켜기'}</button><div id="bst" style="margin-top:12px"></div>`:'<p class="tmut">주식 시세는 하루 1번 받아 와서 되돌려 보기만 돼요. 장중 자동 실행은 실제 증권사 연결이 있어야 해요(아래).</p>'}</div>
   <div class="tcard"><div class="tt">실제 주문 연결 <span class="off">꺼짐</span></div>
    <p class="tmut">실제 돈으로 자동 주문하려면 아래가 모두 필요해요. 지금은 연결하지 않았고, 대표님이 직접 정하고 켜기 전에는 켜지지 않아요.</p>
    <ol class="tmut bl"><li><b>업비트 Open API</b> 또는 <b>키움 REST API</b> 키를 대표님 계정에서 직접 발급(주문 권한, 출금 권한은 끄기).</li><li>업비트는 주문 키에 <b>허용 IP</b>를 등록해야 해서, 웹 페이지가 아니라 맥북처럼 늘 켜진 컴퓨터에서 도는 작은 프로그램이 주문을 보내야 해요. 키는 그 컴퓨터 안에만 두고 이 페이지·저장소에는 절대 넣지 않아요.</li><li>하루 최대 금액, 한 번 최대 금액, 손실 한도(예: −3%면 멈춤) 같은 안전장치를 먼저 정하기.</li><li>모의로 2주 이상 돌려 보고 결과 확인 뒤 소액부터.</li></ol>
    <p class="tmut">공식 안내: <a href="https://docs.upbit.com/kr" target="_blank" rel="noopener">업비트 개발자 센터 ↗</a> · <a href="https://openapi.kiwoom.com" target="_blank" rel="noopener">키움 REST API ↗</a></p></div></aside></div>`;
  m.onclick=e=>{botExtra(e);{const t3=e.target.closest('[data-bsy3],#bsrun');if(t3){if(t3.id==='bsrun'){stockSigRun();return}B.sym=t3.dataset.bsy3;LS.set('tr-bot',B);bot();return}}const t=e.target.closest('[data-bk],[data-bs],#bon');if(!t)return;if(t.dataset.bk){if(B.on&&t.dataset.bk!=='coin'){toast('먼저 모의 자동 매매를 꺼 주세요');return}B.kind=t.dataset.bk;LS.set('tr-bot',B);bot();return}if(t.dataset.bs){B.sk=t.dataset.bs;LS.set('tr-bot',B);bot();return}
    if(t.id==='bon'){B.on=!B.on;if(B.on){B.log.unshift({t:Date.now(),m:`켜짐: ${C.names[B.mk]||B.mk} · ${(IVS.find(x=>x[0]===B.iv)||[0,''])[1]} 봉 · ${STR[B.sk].n} · 한 번에 ${B.alloc}%`})}else B.log.unshift({t:Date.now(),m:'꺼짐'});LS.set('tr-bot',B);botStart();bot()}};
  const ch=()=>{const mk=$('#bmk'),iv=$('#biv'),sy=$('#bsy');if(mk)B.mk=mk.value;if(iv)B.iv=iv.value;if(sy)B.sym=sy.value;$$('[data-bp]').forEach(i=>B.P[B.sk+'.'+i.dataset.bp]=+i.value);const al=$('#bal');if(al)B.alloc=Math.max(1,Math.min(100,+al.value||50));LS.set('tr-bot',B);botRun();botBadge()};
  const bs=$('#bsl'),bt=$('#btp'),bd=$('#bdl');[bs,bt,bd].forEach(i=>{if(i)i.onchange=()=>{B.sl=Math.max(0,+bs.value||0);B.tp=Math.max(0,+bt.value||0);if(bd)B.dl=Math.max(0,+bd.value||0);LS.set('tr-bot',B);botRun()}});
  $$('#bmk,#biv,#bsy,[data-bp],#bal').forEach(i=>i.onchange=ch);botRun();botStatus()}
function botExtra(e){const t=e.target.closest('#bopt,#ball,[data-usep]');if(!t||!BR)return;
    if(t.dataset.usep){const P=JSON.parse(t.dataset.usep);Object.entries(P).forEach(([k,v])=>B.P[B.sk+'.'+k]=v);LS.set('tr-bot',B);bot();return}
    if(t.id==='bopt'){const o=optimize(BR.rows,B.sk,BR.fee,BR.X);const pf=P=>Object.entries(P).map(([k,v])=>`${(STR[B.sk].p.find(x=>x[0]===k)||[0,k])[1]} ${v}`).join(' · ');
      $('#bopr').innerHTML=`<div class="tsub">값 바꿔 보기 결과 <small class="tmut">앞 70% 기간(${E(o.span[0])}~${E(o.span[1])})에서 고르고, 뒤 30%(${E(o.span[2])}~${E(o.span[3])})로 확인</small></div><table class="ttab"><tr><th>값</th><th>앞 70% 수익</th><th>최대 낙폭</th><th>거래</th><th></th></tr>${o.res.map(r=>`<tr><td>${E(pf(r.P))}</td><td class="${CL(r.ret)}">${PCT(r.ret*100)}</td><td class="td">${N(r.mdd*100,1)}%</td><td>${r.nt}번</td><td><button class="lnk" data-usep='${E(JSON.stringify(r.P))}'>이 값 쓰기</button></td></tr>`).join('')}</table>
      ${o.test?`<div class="bk" style="margin-top:10px"><div><span>1등 값의 뒤 30% 성적</span><b class="${CL(o.test.ret)}">${PCT(o.test.ret*100)}</b></div><div><span>지금 값의 뒤 30% 성적</span><b class="${CL(o.cur.ret)}">${PCT(o.cur.ret*100)}</b></div><div><span>그냥 들고 있기 (뒤 30%)</span><b class="${CL(o.test.bh)}">${PCT(o.test.bh*100)}</b></div></div>`:''}
      <p class="tmut">지난 자료에 가장 잘 맞은 값은 앞으로는 덜 맞는 경우가 많아요(과최적화). 그래서 뒤 30% 기간 성적을 따로 보여 드려요. 뒤 성적이 앞보다 크게 나쁘면 그 값은 믿기 어려워요.</p>`;return}
    if(t.id==='ball'){const L=Object.keys(YO()).filter(x=>/\.K[SQ]$/.test(x));const R=L.map(x=>{const rw=srows(x);if(rw.length<60)return null;const a=backtest(rw,B.sk,BP(),BR.fee,BR.X);return{x,ret:a.ret,bh:a.bh,mdd:a.mdd,nt:a.nt}}).filter(Boolean).sort((a,b)=>b.ret-a.ret);const beat=R.filter(r=>r.ret>r.bh).length,avg=R.reduce((a,r)=>a+r.ret,0)/R.length,abh=R.reduce((a,r)=>a+r.bh,0)/R.length;
      $('#bopr').innerHTML=`<div class="tsub">${E(STR[B.sk].n)} · 대형주 ${R.length}개에 1년 동안 썼다면</div><div class="bk"><div><span>평균 수익</span><b class="${CL(avg)}">${PCT(avg*100)}</b></div><div><span>그냥 들고 있기 평균</span><b class="${CL(abh)}">${PCT(abh*100)}</b></div><div><span>들고 있기보다 나았던 종목</span><b>${beat}개 (${N(beat/R.length*100,0)}%)</b></div></div><table class="ttab" style="margin-top:8px"><tr><th>종목</th><th>이 방법</th><th>들고 있기</th><th>최대 낙폭</th><th>거래</th></tr>${R.map(r=>`<tr data-bsy2="${r.x}" style="cursor:pointer"><td>${E(SN(r.x))}</td><td class="${CL(r.ret)}"><b>${PCT(r.ret*100)}</b></td><td class="${CL(r.bh)}">${PCT(r.bh*100)}</td><td class="td">${N(r.mdd*100,1)}%</td><td>${r.nt}번</td></tr>`).join('')}</table><p class="tmut">줄을 누르면 그 종목으로 바꿔 자세히 봐요.</p>`;
      $$('[data-bsy2]').forEach(tr=>tr.onclick=()=>{B.sym=tr.dataset.bsy2;LS.set('tr-bot',B);bot()});return}}


/* ================= HTS식 여러 창 화면 ================= */
const HW=[['board','시장 전광판'],['watch','관심종목'],['quote','현재가'],['chart','차트'],['ob','호가'],['order','모의 주문'],['scan','조건 검색'],['bal','잔고·체결']];
const HDEF={board:[0,0,100,13],watch:[0,13,22,87],quote:[22,13,36,22],chart:[22,35,36,65],ob:[58,13,20,52],order:[78,13,22,52],scan:[74,65,26,35],bal:[58,65,16,35]};
const H={sel:LS.get('hts-sel',{t:'stock',s:'005930.KS'}),lay:LS.get('hts-lay',null),open:LS.get('hts-open',HW.map(x=>x[0])),tm:null,cond:LS.get('hts-cond',{ma60:1,gc:1}),wl:LS.get('hts-wl',null)};
const WL0=['005930.KS','000660.KS','373220.KS','005380.KS','035420.KS','KRW-BTC','KRW-ETH','KRW-XRP','^KS11','^KQ11','^GSPC','^IXIC'];
function hWl(){return H.wl||WL0}
function hq(id){/* 현재가 정보 공통 */if(id.startsWith('KRW-')){const t=C.tk[id]||{};return{nm:C.names[id]||id,c:t.trade_price,ch:t.signed_change_rate!=null?t.signed_change_rate*100:null,d:t.signed_change_price,v:t.acc_trade_price_24h,coin:1}}const l=slast(id)||{};return{nm:SN(id),c:l.c,ch:l.ch,d:l.d,v:l.v}}
const hfmt=(id,v)=>id.startsWith('KRW-')?PX(v):sfmt(id,v);
function hsel(){return H.sel.t==='coin'?H.sel.s:H.sel.s}
function hPanel(k){const id=hsel(),q=hq(id),coin=id.startsWith('KRW-');
  if(k==='board'){const L=['^KS11','^KQ11','^KS200','^GSPC','^IXIC','^SOX','^N225','KRW=X','^VIX','KRW-BTC','KRW-ETH'];return`<div class="hbd">${L.map(s=>{const x=hq(s);return`<div data-hs="${s}"><span>${E(x.nm)}</span><b class="${CL(x.ch)}">${hfmt(s,x.c)}</b><em class="${CL(x.ch)}">${PCT(x.ch)}</em></div>`}).join('')}</div>`}
  if(k==='watch')return`<div class="hwl">${hWl().map(s=>{const x=hq(s);return`<div class="hwr${s===id?' on':''}" data-hs="${s}"><span><b>${E(x.nm)}</b><small>${s.startsWith('KRW-')?'코인 · 실시간':/\.K[SQ]$/.test(s)?s.slice(0,6)+' · 일봉':'지수'}</small></span><span class="${CL(x.ch)}">${hfmt(s,x.c)}</span><span class="${CL(x.ch)}">${PCT(x.ch)}</span><i data-hrm="${s}">×</i></div>`}).join('')}</div><div class="hadd"><select id="hadd" class="tsel"><option value="">+ 종목·코인 넣기</option><optgroup label="주식·지수">${Object.keys(YO()).filter(s=>!hWl().includes(s)).map(s=>`<option value="${s}">${E(SN(s))}</option>`).join('')}</optgroup><optgroup label="코인">${C.mkts.filter(s=>!hWl().includes(s)).slice(0,150).map(s=>`<option value="${s}">${E(C.names[s]||s)}</option>`).join('')}</optgroup></select></div>`;
  if(k==='quote'){const t=coin?C.tk[id]||{}:slast(id)||{};return`<div class="hqt"><div class="tnm">${E(q.nm)} <small>${E(id)}</small> <span class="lv ${coin&&C.live?'on':''}">${coin?(C.live?'● 실시간':'○ 연결 중'):'일봉 '+E(t.t||'')}</span></div><div class="tbig ${CL(q.ch)}">${hfmt(id,q.c)}</div><div class="tchg ${CL(q.ch)}">${PCT(q.ch)} ${q.d>0?'▲':q.d<0?'▼':''} ${hfmt(id,Math.abs(q.d||0))}</div><div class="tst">${coin?`<div><span>고가</span><b class="tu">${PX(t.high_price)}</b></div><div><span>저가</span><b class="td">${PX(t.low_price)}</b></div><div><span>24시간 거래대금</span><b>${WON(t.acc_trade_price_24h)}원</b></div>`:`<div><span>시가</span><b>${sfmt(id,t.o)}</b></div><div><span>고가</span><b class="tu">${sfmt(id,t.h)}</b></div><div><span>저가</span><b class="td">${sfmt(id,t.l)}</b></div><div><span>거래량</span><b>${N(t.v)}</b></div>`}</div></div>`}
  if(k==='chart')return`<div class="hcb"><div class="seg2 sm">${coin?IVS.map(([v,l])=>`<button data-hiv="${v}" class="${C.iv===v?'on':''}">${l}</button>`).join(''):[[20,'1개월'],[60,'3개월'],[120,'6개월'],[250,'1년']].map(([v,l])=>`<button data-hper="${v}" class="${S.per===v?'on':''}">${l}</button>`).join('')}</div></div><div class="hch"></div>`;
  if(k==='ob')return coin?obHtml():`<div class="tmut" style="padding:6px 0 10px">주식 호가(사고팔려는 줄)는 증권사 실시간 연결이 있어야 볼 수 있어요. 대신 최근 일별 시세를 보여 줘요.</div><table class="ttab">${srows(id).slice(-15).reverse().map((r,i,A)=>{const p=A[i+1],c=p?(r.c/p.c-1)*100:null;return`<tr><td>${r.t.slice(5)}</td><td class="${CL(c)}"><b>${sfmt(id,r.c)}</b></td><td class="${CL(c)}">${PCT(c)}</td><td>${WON(r.v)}</td></tr>`}).join('')}</table>`;
  if(k==='order'){const a=coin?CA():SA(),p=a.pos[id],px=coin?(C.tk[id]||{}).trade_price:(slast(id)||{}).c;return`<div class="seg3 sm"><button data-hsd="buy" class="${H.side!=='sell'?'on buy':''}">매수</button><button data-hsd="sell" class="${H.side==='sell'?'on sell':''}">매도</button></div><div class="ofr"><span>주문 가능</span><b>${H.side==='sell'?(p?N(p.q,coin?8:0):0)+(coin?'개':'주'):N(a.cash)+'원'}</b></div><label class="oin sm"><span>가격</span><input id="hpx" type="number" step="any" value="${H.px||px||''}"></label><label class="oin sm"><span>수량</span><input id="hqn" type="number" step="any" value=""></label><div class="opc">${[10,25,50,100].map(v=>`<button data-hpc="${v}">${v}%</button>`).join('')}</div><button class="obig ${H.side==='sell'?'s':'b'}" id="hgo">모의 ${H.side==='sell'?'매도':'매수'}</button><div class="tmut" style="margin-top:6px">${coin?'현재가 이상으로 사면 바로 체결 · 수수료 0.05%':'마지막 종가 기준 · 수수료 0.015% · 팔 때 세금 '+N(TAX_S*100,2)+'%'} · 가짜 돈</div>`}
  if(k==='scan'){const CD=[['up','오늘 3% 넘게 오름'],['dn','오늘 3% 넘게 내림'],['vol','거래량이 20일 평균의 2배 이상'],['gc','5일선이 20일선을 위로 뚫음 (최근 3일)'],['dc','5일선이 20일선을 아래로 뚫음 (최근 3일)'],['rsi','RSI 30 이하 (많이 떨어짐)'],['rsih','RSI 70 이상 (많이 오름)'],['hi','1년 최고가의 95% 이상'],['ma60','60일선 위']];const res=hScan();
    return`<div class="hcd">${CD.map(([k,l])=>`<label><input type="checkbox" data-hc="${k}" ${H.cond[k]?'checked':''}> ${l}</label>`).join('')}</div><div class="tmut" style="margin:6px 0">고른 조건을 <b>모두</b> 맞춘 종목 ${res.length}개 (대형주 ${Object.keys(YO()).filter(s=>/\.K[SQ]$/.test(s)).length}개 중, 마지막 종가 기준)</div>${res.map(r=>`<div class="hwr" data-hs="${r.s}"><span><b>${E(SN(r.s))}</b><small>${r.why}</small></span><span class="${CL(r.ch)}">${sfmt(r.s,r.c)}</span><span class="${CL(r.ch)}">${PCT(r.ch)}</span></div>`).join('')||'<div class="tmut">맞는 종목이 없어요. 조건을 줄여 보세요.</div>'}`}
  if(k==='bal'){const a=coin?CA():SA();let ev=a.cash;const rows=Object.entries(a.pos).map(([s,p])=>{const c=s.startsWith('KRW-')?(C.tk[s]||{}).trade_price||p.avg:(slast(s)||{}).c||p.avg;ev+=p.q*c;const r=(c/p.avg-1)*100;return`<div class="hwr" data-hs="${s}"><span><b>${E(hq(s).nm)}</b><small>${N(p.q,s.startsWith('KRW-')?6:0)} · 평균 ${hfmt(s,p.avg)}</small></span><span>${N(p.q*c)}원</span><span class="${CL(r)}">${PCT(r)}</span></div>`}).join('');const r=(ev/a.init-1)*100;
    return`<div class="tmut">${coin?'코인':'주식'} 모의 계좌</div><div class="tacc col"><div><span>총자산</span><b>${N(ev)}</b></div><div><span>수익률</span><b class="${CL(r)}">${PCT(r)}</b></div><div><span>현금</span><b>${N(a.cash)}</b></div></div>${rows||'<div class="tmut">보유 없음</div>'}<div class="tsub">최근 거래</div>${a.hist.slice(0,8).map(h=>`<div class="ohr"><span class="${h.side==='buy'?'tu':'td'}">${h.side==='buy'?'매수':'매도'}</span><span>${E(hq(h.sym).nm)}<small>${E(h.why)}</small></span><span>${hfmt(h.sym,h.price)}</span></div>`).join('')}`}
  return''}
function hScan(){const out=[];for(const s of Object.keys(YO()).filter(s=>/\.K[SQ]$/.test(s))){const r=srows(s);if(r.length<61)continue;const c=r.map(x=>x.c),n=c.length,L=r[n-1],ch=(c[n-1]/c[n-2]-1)*100,a5=MA(c,5),a20=MA(c,20),a60=MA(c,60),R=rsi(c,14),v20=r.slice(-21,-1).reduce((a,x)=>a+x.v,0)/20,hi=Math.max(...r.slice(-250).map(x=>x.h));
  const t={up:ch>=3,dn:ch<=-3,vol:L.v>=2*v20,gc:[1,2,3].some(k=>a5[n-k]>a20[n-k]&&a5[n-k-1]<=a20[n-k-1]),dc:[1,2,3].some(k=>a5[n-k]<a20[n-k]&&a5[n-k-1]>=a20[n-k-1]),rsi:R[n-1]<=30,rsih:R[n-1]>=70,hi:L.c>=hi*.95,ma60:L.c>a60[n-1]};
  const on=Object.keys(H.cond).filter(k=>H.cond[k]);if(!on.length)continue;if(on.every(k=>t[k]))out.push({s,c:L.c,ch,why:`RSI ${N(R[n-1],0)} · 거래량 평균의 ${N(L.v/v20,1)}배 · 1년 최고의 ${N(L.c/hi*100,0)}%`})}return out.sort((a,b)=>b.ch-a.ch)}
function htsLay(){const l=H.lay||HDEF;return l}
function hts(){const m=$('#m'),lay=htsLay();
  m.innerHTML=`<div class="hbar"><b>HTS 화면</b><span class="tmut">창 제목을 끌어 옮기고, 오른쪽 아래 모서리로 크기를 바꿔요. 배치는 자동 저장.</span><span class="hbtns">${HW.map(([k,n])=>`<button data-hw="${k}" class="${H.open.includes(k)?'on':''}">${n}</button>`).join('')}<button data-hreset="1">배치 처음대로</button></span></div><div id="hdesk" class="hdesk">${HW.filter(([k])=>H.open.includes(k)).map(([k,n])=>{const[x,y,w,h]=lay[k]||HDEF[k];return`<div class="hwin" data-w="${k}" style="left:${x}%;top:${y*9}px;width:${w}%;height:${h*9}px"><div class="hwt">${n}<i data-hx="${k}">×</i></div><div class="hwb" id="hw_${k}"></div></div>`}).join('')}</div>`;
  hPaint(1);hBind()}
function hPaint(force){if(!$('#hdesk'))return;for(const [k] of HW){const b=$('#hw_'+k);if(!b)continue;if(!force&&(b.contains(document.activeElement)||(b.matches(':hover')&&(k==='chart'||k==='scan'||k==='order'||k==='watch'))))continue;if(!force&&k==='scan')continue;b.innerHTML=hPanel(k);
    if(k==='chart'){const id=hsel(),el=b.querySelector('.hch'),rows=id.startsWith('KRW-')?C.cd:srows(id).slice(-S.per);el.innerHTML=candleSvg(rows,{w:el.clientWidth,h:Math.max(160,b.clientHeight-90),ma:id.startsWith('KRW-')?[5,20,60]:[5,20,60,120]});bindChart(el,rows)}}
  const hp=$('#hpx'),hq2=$('#hqn');}
function hBind(){const d=$('#hdesk'),m=$('#m');
  m.onclick=async e=>{const t=e.target.closest('[data-hs],[data-hw],[data-hx],[data-hreset],[data-hrm],[data-hiv],[data-hper],[data-hsd],[data-hpc],#hgo,[data-px]');if(!t)return;
    if(t.dataset.hrm){e.stopPropagation();H.wl=hWl().filter(x=>x!==t.dataset.hrm);LS.set('hts-wl',H.wl);hPaint(1);return}
    if(t.dataset.hs){const s=t.dataset.hs;H.sel={t:s.startsWith('KRW-')?'coin':'stock',s};H.px=null;LS.set('hts-sel',H.sel);if(s.startsWith('KRW-')){C.mk=s;C.ob=null;C.tr=[];C.cd=[];hPaint(1);await coinData();coinWs()}hPaint(1);return}
    if(t.dataset.hw){const k=t.dataset.hw;H.open=H.open.includes(k)?H.open.filter(x=>x!==k):[...H.open,k];LS.set('hts-open',H.open);hts();return}
    if(t.dataset.hx){H.open=H.open.filter(x=>x!==t.dataset.hx);LS.set('hts-open',H.open);hts();return}
    if(t.dataset.hreset){H.lay=null;localStorage.removeItem('hts-lay');H.open=HW.map(x=>x[0]);LS.set('hts-open',H.open);hts();return}
    if(t.dataset.hiv){C.iv=t.dataset.hiv;LS.set('tr-iv',C.iv);C.cd=await loadCandles(C.mk,C.iv).catch(()=>C.cd);hPaint(1);return}
    if(t.dataset.hper){S.per=+t.dataset.hper;LS.set('ts-per',S.per);hPaint(1);return}
    if(t.dataset.hsd){H.side=t.dataset.hsd;hPaint(1);return}
    if(t.dataset.px){H.px=+t.dataset.px;const i=$('#hpx');if(i)i.value=H.px;return}
    const id=hsel(),coin=id.startsWith('KRW-'),a=coin?CA():SA();
    if(t.dataset.hpc){const px=+$('#hpx').value,pc=+t.dataset.hpc/100;if(!px)return;let q=H.side==='sell'?((a.pos[id]||{}).q||0)*pc:a.cash*pc/(px*(1+(coin?FEE_C:FEE_S)));q=coin?Math.floor(q*1e8)/1e8:Math.floor(q);$('#hqn').value=q;return}
    if(t.id==='hgo'){let px=+$('#hpx').value;const q=+$('#hqn').value,side=H.side==='sell'?'sell':'buy';if(coin){const cur=(C.tk[id]||{}).trade_price;if((side==='buy'&&px<cur)||(side==='sell'&&px>cur)){toast('HTS 창에서는 지금 체결되는 가격만 돼요. 예약 주문은 코인 거래소 탭에서.');return}px=cur}
      const err=trade(coin?'tr-acct-coin':'tr-acct-stock',a,id,side,px,coin?q:Math.floor(q),coin?FEE_C:FEE_S,side==='sell'&&!coin?TAX_S:0,'HTS');toast(err||`모의 ${side==='buy'?'매수':'매도'} 완료`);hPaint(1)}};
  m.onchange=e=>{const t=e.target;if(t.id==='hadd'&&t.value){H.wl=[...hWl(),t.value];LS.set('hts-wl',H.wl);hPaint(1)}if(t.dataset.hc){H.cond[t.dataset.hc]=t.checked?1:0;LS.set('hts-cond',H.cond);const b=$('#hw_scan');if(b)b.innerHTML=hPanel('scan')}};
  /* 창 끌기·크기 */
  let drag=null;d.onmousedown=e=>{const tt=e.target.closest('.hwt');if(!tt||e.target.dataset.hx)return;const w=tt.parentElement;drag={w,x:e.clientX,y:e.clientY,l:w.offsetLeft,t:w.offsetTop};e.preventDefault()};
  window.onmousemove=e=>{if(!drag)return;drag.w.style.left=Math.max(0,drag.l+e.clientX-drag.x)/d.clientWidth*100+'%';drag.w.style.top=Math.max(0,drag.t+e.clientY-drag.y)+'px'};
  const save=()=>{const L={};$$('.hwin').forEach(w=>{L[w.dataset.w]=[w.offsetLeft/d.clientWidth*100,w.offsetTop/9,w.offsetWidth/d.clientWidth*100,w.offsetHeight/9]});H.lay=Object.assign({},htsLay(),L);LS.set('hts-lay',H.lay)};
  window.onmouseup=()=>{if(drag){drag=null;save()}};
  if(window.ResizeObserver){const ro=new ResizeObserver(()=>{clearTimeout(H._rs);H._rs=setTimeout(()=>{if($('#hdesk')){save();const b=$('#hw_chart');if(b){b.innerHTML=hPanel('chart');const id=hsel(),el=b.querySelector('.hch'),rows=id.startsWith('KRW-')?C.cd:srows(id).slice(-S.per);el.innerHTML=candleSvg(rows,{w:el.clientWidth,h:Math.max(160,b.clientHeight-90)});bindChart(el,rows)}}},300)});$$('.hwin').forEach(w=>ro.observe(w))}}
async function htsStart(){coinStop();if(!Object.keys(YO()).length)await loadYo();$('#m').innerHTML='<div class="tcard">HTS 화면 준비 중…</div>';try{await coinInit()}catch(e){}if(H.sel.t==='coin')C.mk=H.sel.s;await coinData();hts();coinWs();C.tm.push(setInterval(()=>{if(C.dirty&&$('#hdesk')){C.dirty=0;hPaint()}},1000));C.tm.push(setInterval(async()=>{if(hsel().startsWith('KRW-')){try{C.cd=await loadCandles(C.mk,C.iv)}catch(e){}}},30000))}


/* ================= 투자 홈 (토스 느낌 한눈에) ================= */
const IH={rk:LS.get('ih-rk','acc')};
function ihTot(){const ca=CA(),sa=SA();let ce=ca.cash,se=sa.cash;for(const[m,p]of Object.entries(ca.pos))ce+=p.q*((C.tk[m]||{}).trade_price||p.avg);for(const[x,p]of Object.entries(sa.pos))se+=p.q*((slast(x)||{}).c||p.avg);return{ce,se,ci:ca.init,si:sa.init}}
function ihPaint(){const b=$('#ihb');if(!b)return;const T=ihTot(),tot=T.ce+T.se,ti=T.ci+T.si,r=(tot/ti-1)*100;
  const chips=['^KS11','^KQ11','^GSPC','^IXIC','KRW=X','KRW-BTC'].map(x=>{const q=x.startsWith('KRW-')?(()=>{const t=C.tk[x]||{};return{nm:C.names[x]||'비트코인',c:t.trade_price,ch:t.signed_change_rate!=null?t.signed_change_rate*100:null}})():(()=>{const l=slast(x)||{};return{nm:SN(x),c:l.c,ch:l.ch}})();return`<div class="ihc" data-go="${x}"><span>${E(q.nm)}</span><b>${x.startsWith('KRW-')?PX(q.c):N(q.c,2)}</b><em class="${CL(q.ch)}">${PCT(q.ch)}</em></div>`}).join('');
  const key={acc:m=>-(+(C.tk[m]||{}).acc_trade_price_24h||0),up:m=>-(+(C.tk[m]||{}).signed_change_rate||0),dn:m=>+(C.tk[m]||{}).signed_change_rate||0}[IH.rk];
  const cl=C.mkts.slice().sort((x,y)=>key(x)-key(y)).slice(0,10);
  const st=Object.keys(YO()).filter(x=>/\.K[SQ]$/.test(x)).map(x=>({x,l:slast(x)})).filter(o=>o.l&&o.l.ch!=null).sort((a,b)=>b.l.ch-a.l.ch);
  const srow=(o,i)=>`<div class="ihr" data-go="${o.x}"><i>${i+1}</i><span><b>${E(SN(o.x))}</b></span><span>${sfmt(o.x,o.l.c)}원</span><span class="${CL(o.l.ch)}">${PCT(o.l.ch)}</span></div>`;
  b.innerHTML=`<div class="ihg"><div class="tcard ihm"><div class="tmut">내 모의 투자</div><div class="ihbig">${N(tot)}원</div><div class="${CL(r)} tchg">${tot-ti>=0?'+':''}${N(tot-ti)}원 (${PCT(r)})</div>
     <div class="ihs"><div data-go="#kstock"><span>주식</span><b>${N(T.se)}원</b><em class="${CL(T.se-T.si)}">${PCT((T.se/T.si-1)*100)}</em></div><div data-go="#coin"><span>코인</span><b>${N(T.ce)}원</b><em class="${CL(T.ce-T.ci)}">${PCT((T.ce/T.ci-1)*100)}</em></div><div data-go="#bot"><span>자동 매매</span><b>${B.on?'켜짐':'꺼짐'}</b><em class="tmut">${B.on?E(C.names[B.mk]||B.mk)+' · '+E(STR[B.sk].n):'모의로 켜 볼 수 있어요'}</em></div></div>
     <p class="tmut" style="margin:10px 0 0">시작 금액 주식 1,000만 원 + 코인 1,000만 원(가짜 돈). 이 브라우저에만 저장돼요.</p></div>
    <div class="tcard"><div class="tt">시장 한눈에</div><div class="ihcs">${chips}</div></div></div>
   <div class="ihg"><div class="tcard"><div class="tbar"><div class="tt" style="margin:0">실시간 코인 순위 <span class="lv ${C.live?'on':''}">${C.live?'● 실시간':'5초마다'}</span></div><div class="seg2 sm">${[['acc','거래대금'],['up','많이 오름'],['dn','많이 내림']].map(([k,n])=>`<button data-rk="${k}" class="${IH.rk===k?'on':''}">${n}</button>`).join('')}</div></div>${cl.map((m,i)=>{const t=C.tk[m]||{},cr=(t.signed_change_rate||0)*100;return`<div class="ihr" data-go="${m}"><i>${i+1}</i><span><b>${E(C.names[m]||m)}</b><small>${m.slice(4)}</small></span><span>${PX(t.trade_price)}원</span><span class="${CL(cr)}">${PCT(cr)}</span></div>`}).join('')}</div>
    <div class="tcard"><div class="tt">오늘 주식 <small>대형주 ${st.length}개 · ${E((st[0]&&st[0].l.t)||'')} 종가</small></div><div class="tsub">많이 오른 5</div>${st.slice(0,5).map(srow).join('')}<div class="tsub">많이 내린 5</div>${st.slice(-5).reverse().map(srow).join('')}</div></div>
   ${ihRec()}
   <p class="tmut tsrc">코인: 빗썸 공개 시세(실시간) · 주식: Yahoo Finance 일봉(원자료 한국거래소) · 모든 금액은 모의이고 투자 권유가 아니에요.</p>`}

function ihRec(){const all=[...CA().hist.map(h=>({...h,k:'코인'})),...SA().hist.map(h=>({...h,k:'주식'}))];const sells=all.filter(h=>h.side==='sell'&&h.pl!=null);
  const by={};sells.forEach(h=>{const src=(h.why||'직접').startsWith('자동')?'자동 매매':h.why==='HTS'?'HTS':h.why==='예약 체결'?'예약 주문':'직접';const o=by[src]||(by[src]={n:0,w:0,pl:0});o.n++;if(h.pl>0)o.w++;o.pl+=h.pl});
  const tot=sells.reduce((a,h)=>a+h.pl,0),w=sells.filter(h=>h.pl>0).length;
  return`<div class="tcard"><div class="tt">내 거래 성적 <small>판 거래 기준(모의) · 사고판 횟수 ${all.length}번</small></div>${sells.length?`<div class="bk"><div><span>실현 손익</span><b class="${CL(tot)}">${tot>=0?'+':''}${N(tot)}원</b></div><div><span>번 거래 비율</span><b>${N(w/sells.length*100,0)}%</b><em>${w}/${sells.length}번</em></div><div><span>한 번 평균</span><b class="${CL(tot)}">${N(tot/sells.length)}원</b></div></div><table class="ttab" style="margin-top:10px"><tr><th>방법</th><th>판 횟수</th><th>번 비율</th><th>손익 합계</th></tr>${Object.entries(by).map(([k,o])=>`<tr><td>${k}</td><td>${o.n}번</td><td>${N(o.w/o.n*100,0)}%</td><td class="${CL(o.pl)}">${o.pl>=0?'+':''}${N(o.pl)}원</td></tr>`).join('')}</table>`:'<div class="tmut">아직 판 거래가 없어요. 사고 나서 팔면 여기 성적이 쌓여요.</div>'}</div>`}

async function ihome(){coinStop();const m=$('#m');m.innerHTML='<div id="ihb"><div class="tcard">불러오는 중…</div></div>';if(!Object.keys(YO()).length)await loadYo();try{await coinInit()}catch(e){}ihPaint();
  m.onclick=e=>{const t=e.target.closest('[data-go],[data-rk]');if(!t)return;if(t.dataset.rk){IH.rk=t.dataset.rk;LS.set('ih-rk',IH.rk);ihPaint();return}const g=t.dataset.go;if(g.startsWith('#')){location.hash=g;return}if(g.startsWith('KRW-')){C.mk=g;LS.set('tr-mk',g);location.hash='#coin'}else if(/\.K[SQ]$/.test(g)){S.sym=g;LS.set('ts-sym',g);location.hash='#kstock'}else{location.hash='#stocks?s='+encodeURIComponent(g)}};
  C.tm.push(setInterval(async()=>{if(!$('#ihb'))return;try{for(let i=0;i<C.mkts.length;i+=100){const t=await bj('ticker?markets='+C.mkts.slice(i,i+100).join(','));t.forEach(x=>C.tk[x.market]=Object.assign(C.tk[x.market]||{},x))}}catch(e){}if(!$('#ihb').matches(':hover'))ihPaint()},5000))}

window.TRX={candleSvg,bindChart,C,CA,SA,trade,coinInit,coinStop,coinWs,loadCandles,srows,slast,SN,FEE_C,FEE_S,tax:()=>TAX_S,loadYo,ihTot,bj,LS,N,PX,E,WON,B,botStart,STR,backtest,BP,toast,sfmt,YO};
window.TR={ihome,hts:htsStart,coin,stock,bot,stop:coinStop,startBot:botStart,loadYo};
setTimeout(()=>{if(B.on){coinInit().catch(()=>{}).then(botStart)}},1500);
})();
