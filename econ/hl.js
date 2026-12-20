/* 경제 프로그램 — 맨 위 큰 한 줄 카피 (12/20 대표: 주식·채권·현물 화면은 "지금 알아야 할 것"만 몇 글자 크게, 나머지는 아래에서 자세히)
   자료: trader-data/mkt.json(시세), trader-data/perf.json(시뮬레이션 점수), CS(코인 신호). 사라는 추천 아님. */
window.HL=(function(){
const RAW='https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/trader-data/';
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const W=v=>(v>=0?'+':'−')+Math.abs(Math.round(v)).toLocaleString()+'원';
let MK=null,MKt=0,PF=null,PFt=0,CUR=null,HTML='',OBS=null,SEQ=0;
const SKIP=new Set(['re','ai','nx','fc','log','today','budget']);
async function mk(){if(!MK||Date.now()-MKt>60000){try{MK=(await fetch(RAW+'mkt.json?t='+Math.floor(Date.now()/60000)).then(r=>r.json())).q;MKt=Date.now()}catch(e){}}return MK||{}}
async function pf(){if(!PF||Date.now()-PFt>120000){try{PF=await fetch(RAW+'perf.json?t='+Math.floor(Date.now()/120000)).then(r=>r.json());PFt=Date.now()}catch(e){}}return PF||{}}
const ch=(q,k)=>{const x=q[k];if(!x||!x.p||!x.pc)return null;return{p:x.p,d:x.p-x.pc,r:(x.p/x.pc-1)*100}};
const ar=v=>v==null?'–':(v.r>=0?'▲':'▼')+Math.abs(v.r).toFixed(2)+'%';
async function market(){const q=await mk(),k=ch(q,'^KS11'),u=ch(q,'^GSPC'),fx=ch(q,'KRW=X');if(!k&&!u)return null;
 const ku=k?k.r:0,uu=u?u.r:0,b=ku>.3&&uu>.3?'📈 오늘은 맑음: 한국·미국 둘 다 올라요':ku<-.3&&uu<-.3?'📉 오늘은 흐림: 서두르지 마세요':Math.abs(ku)<.3&&Math.abs(uu)<.3?'😐 조용한 날: 큰 움직임 없음':`⛅ 엇갈림: 한국 ${ar(k)} · 미국 ${ar(u)}`;
 return{b,s:`코스피 ${k?k.p.toLocaleString(undefined,{maximumFractionDigits:2}):'–'} (${ar(k)}) · 미국 S&P 500 ${ar(u)} · 원/달러 ${fx?Math.round(fx.p).toLocaleString()+'원 ('+ar(fx)+')':'–'}`,t:ku+uu>=0?'up':'dn'}}
async function sim(){const p=await pf(),s=p.score;if(!s)return null;const h=s.hist||[],d=h.length>1?s.tot-h[0][1]:null;
 return{b:`🎮 시뮬레이션 ${(+s.tot).toFixed(4)}점${s.day<0?' · 아직 수수료를 못 이겨요':' · 버는 중'}`,s:`최근 24시간 ${W(s.day)} · 확실히 이기는 규칙 ${s.wins}개${d!=null?` · 처음보다 ${d>=0?'+':''}${d.toFixed(2)}점`:''} · 진짜 돈 아님`,t:s.day>=0?'up':'dn'}}
async function bond(){const q=await mk(),t=ch(q,'^TNX'),s=ch(q,'^IRX');if(!t)return null;const up=t.d>0;
 return{b:`📜 미국 10년 금리 ${t.p.toFixed(2)}% ${up?'▲ → 채권값 ▼':'▼ → 채권값 ▲'}`,s:`어제보다 ${(t.d>=0?'+':'')+t.d.toFixed(3)}%p · 3개월 금리 ${s?s.p.toFixed(2)+'%':'–'} · 금리가 오르면 이미 가진 채권 값은 내려가요`,t:up?'dn':'up'}}
async function spot(){const q=await mk(),L=[['GC=F','금'],['SI=F','은'],['CL=F','유가'],['HG=F','구리'],['NG=F','천연가스']].map(([k,n])=>({n,v:ch(q,k)})).filter(x=>x.v);if(!L.length)return null;
 const g=L.find(x=>x.n==='금'),top=L.slice().sort((a,b)=>Math.abs(b.v.r)-Math.abs(a.v.r))[0];
 return{b:`🥇 금 ${g?ar(g.v):'–'}${top&&top.n!=='금'?` · 가장 크게 움직인 건 ${top.n} ${ar(top.v)}`:''}`,s:L.map(x=>`${x.n} ${ar(x.v)}`).join(' · '),t:g&&g.v.r<0?'dn':'up'}}
async function coin(){const C=window.TRX&&TRX.C;for(let i=0;i<40&&!(C&&C.mkts&&C.mkts.length&&Object.keys(C.tk||{}).length);i++)await new Promise(r=>setTimeout(r,300));if(!C||!C.mkts||!window.CS)return null;
 const L=C.mkts.slice().sort((x,y)=>(+(C.tk[y]||{}).acc_trade_price_24h||0)-(+(C.tk[x]||{}).acc_trade_price_24h||0));
 return CS.headline(await CS.scan(L,m=>C.names[m]||m.slice(4)))}
const F={perf:sim,screen:sim,kiwoom:sim,botpro:sim,bot:sim,coin,coinpro:coin,bond,spot};
function paint(){const m=document.getElementById('m');if(!m||!HTML||SKIP.has(CUR))return;let el=m.querySelector(':scope>.hlx');if(!el){el=document.createElement('div');el.className='hlx';m.prepend(el)}if(el.dataset.h!==HTML){el.innerHTML=HTML;el.dataset.h=HTML}}
const XT=new Set(['ihome','today']);
function amx(){const m=document.getElementById('m');if(!m||(CUR!=='screen'&&CUR!=='bot'))return;let d=m.querySelector(':scope>.amx');if(d)return;if(m.textContent.trim()==='불러오는 중…')return;d=document.createElement('div');d.className='amx';
 d.innerHTML=`<a href="#screen" class="${CUR==='screen'?'on':''}">📋 조건 자동 매매 <small>내가 정한 조건대로 사고팔기</small></a><a href="#bot" class="${CUR==='bot'?'on':''}">🤖 자동 투자 <small>전략 골라 맡기기</small></a>`;const h=m.querySelector(':scope>.hlx');h?h.after(d):m.prepend(d)}
const IXT=new Set(['ihome','kstock']);
const IXL=[['^KS11','코스피',2],['^GSPC','S&P 500',2],['KRW=X','원/달러',1],['^TNX','미국 10년 금리',3],['GC=F','금',1],['CL=F','유가',2]];
function spark(a,up){if(!a||a.length<2)return'';const mn=Math.min(...a),mx=Math.max(...a),w=72,h=24;return`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="${up?'#e5484d':'#1b64da'}" stroke-width="1.6" points="${a.map((v,i)=>`${(i/(a.length-1)*w).toFixed(1)},${(h-2-(mx>mn?(v-mn)/(mx-mn):.5)*(h-4)).toFixed(1)}`).join(' ')}"/></svg>`}
async function ixbar(){const m=document.getElementById('m');if(!m||!IXT.has(CUR)||m.querySelector(':scope>.ixx'))return;if(m.textContent.trim()==='불러오는 중…')return;const d=document.createElement('div');d.className='ixx';const h=m.querySelector(':scope>.hlx');h?h.after(d):m.prepend(d);
 const q=await mk();const C=window.TRX&&TRX.C;let bt=C&&C.tk&&C.tk['KRW-BTC'];if(!bt){try{bt=(await fetch('https://api.upbit.com/v1/ticker?markets=KRW-BTC',{signal:AbortSignal.timeout(5000)}).then(r=>r.json()))[0]}catch(e){}}
 const L=IXL.map(([k,n,dg])=>{const x=q[k];if(!x||!x.p)return'';const r=x.pc?(x.p/x.pc-1)*100:0,up=r>=0;return`<div class="ixc asclk" data-big="${k}" data-nm="${n}" title="누르면 큰 차트"><span>${n}</span><b>${x.p.toLocaleString(undefined,{maximumFractionDigits:dg})}${k==='^TNX'?'%':''}</b><em class="${up?'up':'dn'}">${up?'▲':'▼'}${Math.abs(r).toFixed(2)}%</em>${spark(x.s,up)}</div>`}).join('')+(bt?`<a class="ixc" href="#coin" title="누르면 코인 화면"><span>비트코인</span><b>${Math.round(bt.trade_price).toLocaleString()}</b><em class="${bt.signed_change_rate>=0?'up':'dn'}">${bt.signed_change_rate>=0?'▲':'▼'}${Math.abs(bt.signed_change_rate*100).toFixed(2)}%</em></a>`:'');
 d.innerHTML=`<div class="ixs">${L}</div>`}
function extra(){amx();ixbar();if(CUR==='budget'&&window.BUD2){const m=document.getElementById('m');if(m&&!m.querySelector('#nbx')&&m.querySelector('#bd-b'))window.BUD2.mount()}const m=document.getElementById('m');if(!m||!XT.has(CUR)||!window.FM)return;if(m.querySelector(':scope>.fmx'))return;if(m.textContent.trim()==='불러오는 중…')return;const d=document.createElement('div');d.className='fmx';const h=m.querySelector(':scope>.hlx');h?h.after(d):m.prepend(d);FM.mount(d)}
async function run(tab,keep){CUR=tab;const n=++SEQ;if(!keep)HTML='';const m=document.getElementById('m');if(!m)return;const old=m.querySelector(':scope>.hlx');if(old&&!keep)old.remove();
 if(!OBS){OBS=new MutationObserver(()=>{if(HTML&&!SKIP.has(CUR))paint();extra()});OBS.observe(m,{childList:true})}
 if(!keep){const a=m.querySelector(':scope>.amx');if(a)a.remove();const ix=m.querySelector(':scope>.ixx');if(ix)ix.remove();setTimeout(extra,50);setTimeout(extra,800)}if(!keep&&XT.has(tab)){const f=m.querySelector(':scope>.fmx');if(f)f.remove();setTimeout(extra,50)}
 if(SKIP.has(tab))return;
 let r=null;try{r=await (F[tab]||market)()}catch(e){r=null}if(n!==SEQ)return;if(!r){try{r=await market()}catch(e){}}if(!r||n!==SEQ)return;
 HTML=`<div class="hlb hl-${r.t||'mid'}"${r.go?` data-hlgo="${E(r.go)}"`:''}><b>${r.b}</b><small>${r.s||''}</small></div>`;paint()}
document.addEventListener('click',e=>{const a=e.target.closest('[data-hlgo]');if(!a)return;const b=document.querySelector(`[data-cs="${a.dataset.hlgo}"]`);if(b)b.click()});
setInterval(()=>{if(CUR&&!SKIP.has(CUR)&&document.getElementById('m'))run(CUR,1)},60000);
return{run}})();
