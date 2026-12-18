/* 뉴스: ① 매일 아침 정리한 세계·한국 뉴스(news-data.js, 자동 작업이 매일 갱신) ② 나라별 실시간 뉴스(GDELT, 무료·키 없음)
   실시간 제목은 구글 번역으로 한국어로 바꾸고 짧게 다듬어(카피라이팅) 보여 줘요. */
(function(){
const $=s=>document.querySelector(s),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const C={},Q=[];let busy=false,last=0;
function tag(s){const r=[[/급락|하락|폭락|떨어|약세/,'📉'],[/급등|상승|최고|강세|랠리|오르/,'📈'],[/금리|물가|인플레|경제|GDP|성장|무역|관세|수출|예산|세금/,'💰'],[/석유|원유|가스|에너지|전력|원전/,'⚡'],[/AI|인공지능|반도체|칩|엔비디아|기술/,'🤖'],[/전쟁|공격|폭발|사망|미사일|테러|지진|홍수|화재|부상/,'⚠️'],[/선거|대통령|총리|정부|의회|장관|정상/,'🏛']];for(const[a,b]of r)if(a.test(s))return b;return'📰'}
function cw(s){s=String(s||'').replace(/\s*[-|–—]\s*[^-|–—]{2,40}$/,'').replace(/^\s*[\[【(][^\]】)]{1,8}[\]】)]\s*/,'').replace(/\s+([,.?!:)])/g,'$1').replace(/\(\s+/g,'(').replace(/\s{2,}/g,' ').replace(/^["“']|["”']$/g,'').trim();
  if(s.length>48){const c=s.slice(0,47);const k=Math.max(c.lastIndexOf(' '),c.lastIndexOf(','));s=(k>30?c.slice(0,k):c).replace(/[,\s]+$/,'')+'…'}return s}
function when(sd){if(!sd)return'';const t=Date.UTC(+sd.slice(0,4),+sd.slice(4,6)-1,+sd.slice(6,8),+sd.slice(9,11),+sd.slice(11,13));const m=Math.round((Date.now()-t)/60000);return m<60?Math.max(1,m)+'분 전':m<1440?Math.round(m/60)+'시간 전':Math.round(m/1440)+'일 전'}
async function tr(arr){try{const r=await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=ko&dt=t&q='+encodeURIComponent(arr.join('\n')));const j=await r.json();const out=j[0].map(x=>x[0]).join('').split('\n');return out.length===arr.length?out:arr}catch(e){return arr}}
function gd(q){return new Promise((res,rej)=>{Q.push({q,res,rej});pump()})}
async function pump(){if(busy||!Q.length)return;busy=true;const w=Math.max(0,5600-(Date.now()-last));if(w)await new Promise(r=>setTimeout(r,w));const it=Q.shift();last=Date.now();
  try{const r=await fetch('https://api.gdeltproject.org/api/v2/doc/doc?format=json&mode=artlist&maxrecords=15&timespan=3d&sort=datedesc&query='+encodeURIComponent(it.q),{signal:tmo(30000)});const t=await r.text();it.res(JSON.parse(t).articles||[])}catch(e){it.rej(e)}busy=false;pump()}
/* 1순위: 구글 뉴스(한국어, 한국 언론이 쓴 그 나라 소식) → rss2json(무료, 브라우저에서 바로 읽힘). 2순위: GDELT(그 나라 언론, 번역) */
const tmo=(ms)=>{const c=new AbortController();setTimeout(()=>c.abort(),ms);return c.signal};
function whenD(d){const t=Date.parse(String(d).replace(' ','T')+'Z');if(!t)return'';const m=Math.round((Date.now()-t)/60000);return m<60?Math.max(1,m)+'분 전':m<1440?Math.round(m/60)+'시간 전':Math.round(m/1440)+'일 전'}
async function gnews(q,dd){const u='https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent('https://news.google.com/rss/search?q='+encodeURIComponent(q+' when:'+(dd||1)+'d')+'&hl=ko&gl=KR&ceid=KR:ko');const j=await fetch(u,{signal:tmo(15000)}).then(r=>r.json());if(j.status!=='ok')throw new Error('rss');
  return (j.items||[]).map(i=>{const m=/^(.*)\s+-\s+([^-]{1,30})$/.exec(i.title||'');return{title:m?m[1]:i.title,src:m?m[2]:(i.author||''),url:i.link,at:i.pubDate}})}
async function live(key,opt={}){const ck=key+(opt.city||'')+(opt.days||'');const c=C[ck];if(c&&Date.now()-c.at<600000)return c.v;
  if(opt.days){try{const L=JSON.parse(localStorage.getItem('nw:'+ck)||'null');if(L&&Date.now()-L.at<6*3600e3&&L.v.length){C[ck]=L;return L.v}}catch(e){}}
  const g=window.GC100&&GC100[key];const ko=opt.city||((window.CN_KO&&CN_KO[key])||(g&&g[6])||key);let v=[];
  try{const a=await gnews(ko==='한국'||key==='KOR'?'한국 경제 OR 국내':ko,opt.days);const seen=new Set();v=a.filter(x=>{const k=x.title.slice(0,18);if(seen.has(k))return false;seen.add(k);return true}).slice(0,8).map(x=>{const t=cw(x.title);return{t,o:x.title,u:x.url,d:x.src,w:whenD(x.at),e:tag(t)}})}catch(e){}
  if(!v.length&&opt.en){try{let a;try{a=await gd('"'+opt.en+'"')}catch(e){a=await gd('"'+opt.en+'"')}a=a.slice(0,8);if(a.length){const kt=await tr(a.map(x=>x.title));v=a.map((x,i)=>{const t=cw(kt[i]);return{t,o:x.title,u:x.url,d:x.domain,w:when(x.seendate),e:tag(t)}})}}catch(e){}}
  if(!v.length&&g&&!opt.city){try{let a=await gd('sourcecountry:'+g[2]);a=a.slice(0,8);const kt=await tr(a.map(x=>x.title));v=a.map((x,i)=>{const t=cw(kt[i]);return{t,o:x.title,u:x.url,d:x.domain,w:when(x.seendate),e:tag(t)}})}catch(e){}}
  if(!v.length)throw new Error('none');C[ck]={at:Date.now(),v};if(opt.days)try{localStorage.setItem('nw:'+ck,JSON.stringify(C[ck]))}catch(e){}return v}
function listHtml(v){return v.length?v.map(n=>`<a class="nwi" href="${E(n.u)}" target="_blank" rel="noopener"><i>${n.e}</i><span><b>${E(n.t)}</b><small>${E(n.d)} · ${E(n.w)}</small></span></a>`).join(''):'<div class="t2empty">최근 잡힌 뉴스가 없어요. 잠시 뒤 다시 열어 보세요.</div>'}
function dayCard(title,arr){if(!arr||!arr.length)return'';return`<section class="t2card"><h3>${title}</h3>${arr.map(n=>`<a class="nwi big" ${n.u?`href="${E(n.u)}" target="_blank" rel="noopener"`:''}><i>${n.e||tag(n.t)}</i><span><b>${E(n.t)}</b>${n.s?`<p>${E(n.s)}</p>`:''}<small>${E(n.src||'')}</small></span></a>`).join('')}</section>`}
const S={c:'KOR'};
function boot(){const m=$('#m'),D=window.NWD||{};
  const cs=['KOR','USA','CHN','JPN','DEU','GBR','IND','FRA','RUS','TWN','VNM','SAU','BRA','CAN','AUS','ISR','UKR','TUR','IDN','MEX'];
  m.innerHTML=`<div class="nw"><div class="nwl"><section class="t2card nwhero"><div class="t2lab">오늘의 뉴스 <span class="t2pill">${E(D.at||'')} 정리</span></div><div class="t2h2">${E(D.head||'오늘 세계는')}</div>${(D.three||[]).map(x=>`<div class="nw3">${E(x)}</div>`).join('')}</section>
    ${dayCard('🌍 세계',D.world)}${dayCard('🇰🇷 한국',D.kr)}${dayCard('📈 시장·돈',D.mk)}<p class="t2fine">매일 아침 7시쯤 AI가 여러 언론 기사를 읽고 짧게 다시 써요. 제목을 누르면 원문 기사로 가요.</p></div>
    <div class="nwr"><section class="t2card"><h3>CNN 공포·탐욕 지수 <small>미국 주식 시장 분위기 · 10분마다</small></h3><div id="nwfg"></div></section><section class="t2card"><h3>나라별 실시간 <small>지난 24시간 · 구글 뉴스</small></h3><div class="whty" id="nwcs">${cs.map(k=>`<button data-nc="${k}" class="${S.c===k?'on':''}">${E((window.CN_KO&&CN_KO[k])||k)}</button>`).join('')}</div><div id="nwlive"><div class="t2empty">불러오는 중…</div></div>
    <p class="t2fine">출처: 구글 뉴스(한국어 기사, 그 나라 이름으로 찾은 지난 24시간) · 안 될 때는 <a href="https://www.gdeltproject.org/" target="_blank" rel="noopener">GDELT ↗</a>(그 나라 언론, 자동 번역).</p></section></div></div>`;
  window.FG&&FG.into(document.getElementById('nwfg'));m.onclick=e=>{const b=e.target.closest('[data-nc]');if(!b)return;S.c=b.dataset.nc;document.querySelectorAll('#nwcs button').forEach(x=>x.classList.toggle('on',x===b));load()};load()}
async function load(){const b=$('#nwlive');if(!b)return;b.innerHTML='<div class="t2empty">불러오는 중…</div>';const k=S.c;try{const v=await live(k);if(S.c===k&&$('#nwlive'))b.innerHTML=listHtml(v)}catch(e){b.innerHTML='<div class="t2empty">뉴스 서버가 잠깐 바빠요. 몇 초 뒤 다시 눌러 주세요.</div>'}}
window.NW={boot,live,listHtml,tag,cw};
})();
