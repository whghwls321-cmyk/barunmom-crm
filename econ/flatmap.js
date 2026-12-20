/* 경제 프로그램 — 🗺 평평한 세계 지도 한눈에 (12/20 대표: 지구 화면을 3D 말고 평평한 세계 지도로, 홈에서 한눈에)
   나라 경계: econ/vendor/countries-110m.json(Natural Earth, 공개) · 숫자: 주가지수(econ/yh.js·trader-data/mkt.json), IMF 세계경제전망(econ/data.js)
   주식 홈·종합 화면 맨 위(큰 한 줄 아래)에 붙음. 나라 누르면 숫자 전부 + 3D 지구로 이동. */
window.FM=(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const V='econ/vendor/',MKT='https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/trader-data/mkt.json';
let GEO=null,MK=null,MKt=0,MET=localStorage.getItem('fm-met')||'grow',SEL=null;
const ld=src=>new Promise((res,rej)=>{if([...document.scripts].some(s=>s.src.includes(src)))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
const flag=i2=>i2?String.fromCodePoint(...[...i2].map(c=>127397+c.charCodeAt(0))):'';
const Y=new Date().getFullYear();
const imf=(code,iso)=>{const s=window.ED&&ED.imf&&ED.imf[code];if(!s||!s.d[iso])return null;for(const y of[Y,Y-1,Y-2]){const v=s.d[iso][y];if(v!=null)return v}return null};
const yh=ix=>window.ED&&ED.yh&&ED.yh[ix];
function y1(ix){const x=yh(ix);if(!x||!x.mo||x.mo.length<13)return null;const a=x.mo,l=(MK&&MK[ix]&&MK[ix].p)||(x.m&&x.m.p)||a[a.length-1][1];const d=new Date(a[a.length-1][0]);d.setFullYear(d.getFullYear()-1);const k=d.toISOString().slice(0,10);const b=a.filter(r=>r[0]<=k).pop();return b?(l/b[1]-1)*100:null}
function d1(ix){const q=MK&&MK[ix];return q&&q.p&&q.pc?(q.p/q.pc-1)*100:null}
const METS={d1:['📈 오늘 주가','%',c=>d1(c.ix),'그 나라 대표 주가지수가 어제보다 몇 % 움직였나'],y1:['📅 1년 주가','%',c=>y1(c.ix),'대표 주가지수가 1년 전보다 몇 % 올랐나'],
 grow:['🌱 경제 성장률','%',c=>imf('NGDP_RPCH',c.k),'작년보다 경제가 얼마나 커졌나(물가 뺀 실질, IMF 전망)'],infl:['🛒 물가','%',c=>imf('PCPIPCH',c.k),'물가가 작년보다 몇 % 올랐나(IMF)'],
 unemp:['👷 실업률','%',c=>imf('LUR',c.k),'일하고 싶은데 일자리가 없는 사람 비율(IMF)'],debt:['💳 나라 빚','%',c=>imf('GGXWDG_NGDP',c.k),'정부 빚이 경제 규모(GDP)의 몇 %인가(IMF)'],
 gdp:['💰 경제 규모','조 원',c=>{const v=imf('NGDPD',c.k);return v==null?null:v*1e9*((window.GLD&&GLD.FX)||1350)/1e12},'나라 전체가 한 해에 번 돈(GDP, IMF)']};
/* 색: 주가·성장 = 오르면 빨강, 내리면 파랑(한국 증권 색) · 물가·실업·빚 = 높을수록 진한 주황 · 규모 = 진한 파랑 */
function col(k,v,all){if(v==null)return'#e9ecef';if(k==='d1'||k==='y1'||k==='grow'){const m=Math.max(...all.map(Math.abs),.0001),t=Math.min(1,Math.abs(v)/m);return v>=0?`rgba(229,72,77,${.18+.72*t})`:`rgba(27,100,218,${.18+.72*t})`}
 const mn=Math.min(...all),mx=Math.max(...all),t=mx>mn?(v-mn)/(mx-mn):.5;return k==='gdp'?`rgba(27,100,218,${.15+.75*t})`:`rgba(245,130,32,${.15+.75*t})`}
const fmt=(k,v)=>v==null?'–':k==='gdp'?Math.round(v).toLocaleString()+'조 원':(k==='d1'||k==='y1'||k==='grow')&&v>0?'+'+v.toFixed(k==='d1'?2:1)+'%':v.toFixed(k==='d1'?2:1)+'%';
/* 투영: 위도 −58~84도, 경도 그대로(평평한 지도). 날짜변경선을 넘는 선은 끊어서 그림 */
const W=1000,H=470,px=(lo,la)=>[((lo+180)/360*W).toFixed(1),((84-la)/142*H).toFixed(1)];
function ring(r){let d='',pl=null;for(const[lo,la]of r){const[x,y]=px(lo,la);d+=(pl==null||Math.abs(lo-pl)>180?'M':'L')+x+','+y;pl=lo}return d+'Z'}
function path(g){const P=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];return P.map(p=>p.map(ring).join('')).join('')}
async function geo(){if(GEO)return GEO;await ld(V+'topojson-client.min.js');const t=await fetch(V+'countries-110m.json').then(r=>r.json());GEO=topojson.feature(t,t.objects.countries).features.filter(f=>f.id!=='010').map(f=>({id:String(f.id).padStart(3,'0'),d:path(f.geometry)}));return GEO}
async function mk(){if(!MK||Date.now()-MKt>120000){try{MK=(await fetch(MKT+'?t='+Math.floor(Date.now()/120000)).then(r=>r.json())).q;MKt=Date.now()}catch(e){}}return MK}
function CS(){const C=(window.GLD&&GLD.C)||{};return Object.entries(C).map(([k,c])=>Object.assign({k},c))}
function detail(c){const g=c.cap;return`<div class="fmdt"><b>${flag(c.i2)} ${E(c.ko)}</b><div class="fmdg">${Object.entries(METS).map(([k,m])=>`<span><small>${m[0].replace(/^\S+ /,'')}</small><b class="${(k==='d1'||k==='y1'||k==='grow')?((m[2](c)||0)>=0?'up':'dn'):''}">${fmt(k,m[2](c))}</b></span>`).join('')}</div>
 <p class="t2fine">대표 주가지수: ${E(c.ixn||'–')} · <a href="#globe">🌍 3D 지구에서 이 나라 보기</a>${g?` · 수도 위치 ${g[0].toFixed(1)}, ${g[1].toFixed(1)}`:''}</p></div>`}
function html(F){const L=CS(),m=METS[MET],vals=L.map(c=>m[2](c)).filter(v=>v!=null),by={};L.forEach(c=>by[c.n]=c);
 const sorted=L.map(c=>({c,v:m[2](c)})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v);const top=sorted[0],bot=sorted[sorted.length-1];
 const sel=SEL&&L.find(c=>c.k===SEL);
 return`<section class="fm"><div class="fmhd"><h3>🗺 세계 한눈에 <small>경제 큰 나라 ${L.length}곳 중 이 기준 자료 있는 곳 ${sorted.length}곳${sorted.length<L.length?' (회색 = 자료 없음)':''} · 누르면 자세히</small></h3><div class="fmseg">${Object.entries(METS).map(([k,x])=>`<button data-fmm="${k}" class="${k===MET?'on':''}" title="${E(x[3])}">${x[0]}</button>`).join('')}</div></div>
 ${top?`<p class="fmone">${m[0].replace(/^\S+ /,'')} 1등 <b>${flag(top.c.i2)} ${E(top.c.ko)} ${fmt(MET,top.v)}</b> · 꼴찌 <b>${flag(bot.c.i2)} ${E(bot.c.ko)} ${fmt(MET,bot.v)}</b> · ${E(m[3])}</p>`:''}
 <div class="fmw"><svg viewBox="0 0 ${W} ${H}" class="fmsvg">${F.map(f=>{const c=by[f.id];return`<path d="${f.d}" fill="${c?col(MET,m[2](c),vals):'#eef0f3'}" class="${c?'fmc':''}${c&&c.k===SEL?' sel':''}"${c?` data-fmk="${c.k}"`:''}><title>${c?E(c.ko+' · '+fmt(MET,m[2](c))):''}</title></path>`}).join('')}
 ${L.filter(c=>c.cap&&!['BEL','NLD','CHE','POL','SWE','ESP','ITA'].includes(c.k)&&m[2](c)!=null).map(c=>{const[x,y]=px(c.cap[1],c.cap[0]);return`<text x="${x}" y="${y}" class="fmlb" data-fmk="${c.k}">${E(c.ko)} ${E(fmt(MET,m[2](c)))}</text>`}).join('')}</svg></div>
 <div class="fmleg">${MET==='d1'||MET==='y1'||MET==='grow'?'<span><i style="background:rgba(229,72,77,.8)"></i>오름(진할수록 많이)</span><span><i style="background:rgba(27,100,218,.8)"></i>내림</span>':`<span><i style="background:${MET==='gdp'?'rgba(27,100,218,.85)':'rgba(245,130,32,.85)'}"></i>진할수록 큼</span>`}<span><i style="background:#e9ecef"></i>자료 없음</span></div>
 ${sel?detail(sel):''}
 <div class="fmrank">${sorted.map((x,i)=>`<button data-fmk="${x.c.k}" class="${x.c.k===SEL?'on':''}"><em>${i+1}</em>${flag(x.c.i2)} ${E(x.c.ko)} <b class="${(MET==='d1'||MET==='y1'||MET==='grow')?(x.v>=0?'up':'dn'):''}">${fmt(MET,x.v)}</b></button>`).join('')}</div>
 <p class="t2fine">자료: 주가 = 야후 공개 시세(지연)·오늘 주가는 자료 있는 나라만 · 경제 = IMF(International Monetary Fund, 국제통화기금) 세계경제전망 · 지도 = Natural Earth. 사라는 추천 아님.</p></section>`}
async function mount(el){if(!el)return;try{const[F]=await Promise.all([geo(),mk()]);if(!el.isConnected)return;el.innerHTML=html(F);
 el.onclick=e=>{const b=e.target.closest('[data-fmm]');if(b){MET=b.dataset.fmm;localStorage.setItem('fm-met',MET);el.innerHTML=html(F);return}const c=e.target.closest('[data-fmk]');if(c){SEL=SEL===c.dataset.fmk?null:c.dataset.fmk;el.innerHTML=html(F)}}}
 catch(e){el.innerHTML='<p class="t2fine">세계 지도를 못 불러왔어요. 새로 고침해 주세요.</p>'}}
return{mount}})();
