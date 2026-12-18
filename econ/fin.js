/* 기업 재무 요약 카드: 마우스를 올리면 최근 매출·순이익(막대), 성장률, 이익률, 주력 사업, 자료 링크. 자료: econ/fin-data.js(GFIN), 사업 비중은 globe-biz.js(GBIZ) */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const FX=()=>(window.GLD&&GLD.FX)||1354;
function jo(v,u){if(v==null||!isFinite(v))return'—';const w=u==='krw'?v:v*FX()/1000;const a=Math.abs(w);return a>=1?(a>=100?Math.round(w).toLocaleString():w.toFixed(1))+'조 원':Math.round(w*10000).toLocaleString()+'억 원'}
function keyOf(o){const F=window.GFIN;if(!F)return null;if(o.code){const c=String(o.code).replace(/\..*$/,'');if(F.kr[c])return F.kr[c]}
  if(o.en&&F.d[o.en])return o.en;if(o.rank!=null&&window.GLD&&GLD.CO[o.rank]&&F.d[GLD.CO[o.rank][1]])return GLD.CO[o.rank][1];return null}
function cmcOf(o){const F=window.GFIN;if(!F||!F.c)return null;if(o.code){const c=String(o.code).replace(/\..*$/,'');return F.krc&&F.krc[c]||null}if(o.rank!=null&&F.order)return F.order[o.rank];return null}
function card(o){const F=window.GFIN||{d:{}},k=keyOf(o),d=k&&F.d[k],B=window.GBIZ&&o.name&&GBIZ[o.name];
  const lk=`<div class="fnx">${o.code?`<a href="https://finance.naver.com/item/coinfo.naver?code=${E(String(o.code).replace(/\..*$/,''))}" target="_blank" rel="noopener">네이버 증권 재무제표 ↗</a>`:''}${cmcOf(o)?`<a href="https://companiesmarketcap.com/${encodeURIComponent(cmcOf(o))}/revenue/" target="_blank" rel="noopener">5년 재무 자세히 ↗</a>`:''}</div>`;
  const seg=B&&B.seg?`<div class="fnseg">${B.seg.slice(0,3).map(s=>`<span><b>${E(s[0])}</b> ${s[1]}%</span>`).join('')}</div>`:'';
  const head=`<div class="fnh"><b>${E(o.name)}</b>${o.cap?`<small>시가총액 ${E(o.cap)}</small>`:''}</div>`;
  const sg=cmcOf(o),C=sg&&F.c&&F.c[sg];
  if(C&&C[0].length){const r=C[0],e=C[1],L=r[r.length-1],P=r[r.length-2],eL=(e.find(z=>z[0]===L[0])||[])[1],yl=y=>y>=2026?'최근':String(y).slice(2);
    const g=P?((L[1]/P[1]-1)*100):null,mg=eL!=null&&Math.abs(eL)<=L[1]?eL/L[1]*100:null,mx=Math.max(...r.map(x=>x[1]));
    const bars=r.map(x=>{const ee=(e.find(z=>z[0]===x[0])||[])[1];return`<div class="fnb"><i style="height:${Math.max(2,x[1]/mx*54)}px"></i><u style="height:${ee==null?0:Math.max(1,Math.min(54,Math.abs(ee)/mx*54))}px"${ee<0?' class="neg"':''}></u><span>${yl(x[0])}</span></div>`}).join('');
    return head+`<div class="fng"><div><span>매출 (${L[0]>=2026?'최근 1년':L[0]})</span><b>${jo(L[1])}</b>${g!=null?`<em class="${g>=0?'up':'dn'}">전년보다 ${g>=0?'+':''}${g.toFixed(1)}%</em>`:''}</div>
     <div><span>세전 이익</span><b class="${eL<0?'dn':''}">${jo(eL)}</b>${mg!=null?`<em>이익률 ${mg.toFixed(1)}%</em>`:''}</div>
     <div><span>현금</span><b>${jo(C[3])}</b></div><div><span>PER</span><b>${C[4]?C[4].toFixed(1)+'배':'—'}</b><em>${C[4]?`이익 ${Math.round(C[4])}년치 값`:'비상장·적자'}</em></div></div>
     ${seg}<div class="fnc">${bars}</div><div class="fnl"><i></i>매출 <u></u>세전 이익 · ${r.length}년</div>
     <div class="fnx">자료: companiesmarketcap.com(회사 연간 보고서) · 1달러=${FX().toLocaleString()}원${d&&d.np?' · 비상장이라 보도 추정치':''}</div>`+lk}
  if(d&&d.np)return head+seg+`<div class="fnx">비상장 회사라 공개 재무제표가 없어요.${B&&B.rev?` 보도 추정 매출 약 ${jo(B.rev/10)}.`:''}</div>`;
  if(!d||!d.r)return head+seg+`<div class="fnx">재무 숫자는 아직 정리 중이에요.${o.sub?' '+E(o.sub):''}</div>`+lk;
  const r=d.r,e=d.e||[],u=d.u,L=r[r.length-1],P=r[r.length-2],eY=(e.find(z=>z[0]===L[0])?L[0]:(e.length?e[e.length-1][0]:L[0])),eL=(e.find(z=>z[0]===eY)||[])[1];
  const g=P?((L[1]/P[1]-1)*100):null,mg=eL!=null?eL/((r.find(z=>z[0]===eY)||L)[1])*100:null,mx=Math.max(...r.map(x=>x[1]));
  const bars=r.map(x=>{const ee=(e.find(z=>z[0]===x[0])||[])[1];return`<div class="fnb"><i style="height:${Math.max(2,x[1]/mx*54)}px"></i><u style="height:${ee==null?0:Math.max(1,Math.abs(ee)/mx*54)}px"${ee<0?' class="neg"':''}></u><span>${String(x[0]).slice(2)}</span></div>`}).join('');
  return head+`<div class="fng"><div><span>${d.bank?'영업수익':'매출'} (${L[0]})</span><b>${jo(L[1],u)}</b>${g!=null?`<em class="${g>=0?'up':'dn'}">전년보다 ${g>=0?'+':''}${g.toFixed(1)}%</em>`:''}</div>
   <div><span>순이익 (${eY})</span><b class="${eL<0?'dn':''}">${eL==null?'발표 전':jo(eL,u)}</b>${mg!=null?`<em>이익률 ${mg.toFixed(1)}%</em>`:''}</div></div>
   ${seg}<div class="fnc">${bars}</div><div class="fnl"><i></i>매출 <u></u>순이익 · ${r.length}년</div>
   <div class="fnx">회사 연간 보고서 기준${d.fy?' · '+E(d.fy):''}${d.note?' · '+E(d.note):''}${u==='krw'?'':' · 1달러='+FX().toLocaleString()+'원'}</div>`+lk}
let tip=null,hT=0;
function show(ev,o){clearTimeout(hT);if(!tip){tip=document.createElement('div');tip.id='fntip';tip.className='fntip';document.body.appendChild(tip);tip.onmouseenter=()=>clearTimeout(hT);tip.onmouseleave=hide}tip.innerHTML=card(o);tip.classList.add('on');move(ev)}
function move(ev){if(!tip||!ev)return;const W=300,H=tip.offsetHeight||260;let x=ev.clientX+16,y=ev.clientY+12;if(x+W>innerWidth-8)x=ev.clientX-W-16;if(y+H>innerHeight-8)y=innerHeight-H-8;tip.style.left=Math.max(8,x)+'px';tip.style.top=Math.max(8,y)+'px'}
function hide(){clearTimeout(hT);hT=setTimeout(()=>tip&&tip.classList.remove('on'),250)}
function bind(el,o){el.addEventListener('mouseenter',e=>show(e,typeof o==='function'?o():o));el.addEventListener('mouseleave',hide)}
window.FN={card,show,move,hide,bind,has:o=>!!(keyOf(o)||cmcOf(o))};
})();
