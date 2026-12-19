/* 경제 프로그램 — 📰 뉴스 탭 (12/19)
   🔟 놓친 것 10 · 📺 유튜버(새 영상 알림·비교) · 🤖 AI 뉴스 · 📰 경제 뉴스
   자료: econ/news/feed.json(GitHub가 매시간 수집) + econ/news/brief.json(Claude가 매일 아침 요약·판단) */
(function(){
const $=s=>document.querySelector(s),E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const B='https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/main/econ/news/';
let F=null,BR=null,SUB='top',CHF='',AIF='전체',AISUB='news',COC='전체',COS='sc',TKF='전체';
const LS={g(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},s(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const seen=()=>new Set(LS.g('nx-seen',[])),mark=u=>{const a=LS.g('nx-seen',[]);if(!a.includes(u)){a.push(u);LS.s('nx-seen',a.slice(-3000))}};
const hide=()=>new Set(LS.g('nx-hide',[]));
const H=d=>{const t=new Date(String(d||'').replace(' ','T')+':00+09:00').getTime();return isNaN(t)?9999:(Date.now()-t)/36e5};
const ago=h=>h<1?Math.max(1,Math.round(h*60))+'분 전':h<24?Math.floor(h)+'시간 전':h<48?'어제':Math.floor(h/24)+'일 전';
const vw=n=>n>=1e4?(n/1e4).toFixed(n>=1e5?0:1)+'만':n>=1e3?(n/1e3).toFixed(1)+'천':String(n||0);
async function load(){const t=Math.floor(Date.now()/300000);try{F=await fetch(B+'feed.json?t='+t).then(r=>r.json())}catch(e){}try{BR=await fetch(B+'brief.json?t='+t).then(r=>r.ok?r.json():null)}catch(e){BR=null}try{AR=await fetch(B+'arena.json?t='+t).then(r=>r.ok?r.json():null)}catch(e){AR=null}}
let AR=null;const JK=/stock price|quote & history|주가, 뉴스|시세 및 역사|price target|\(NASDAQ:|\(NYSE:/i;
/* 날짜별 AI 핵심: 하루 최대 4줄, 공식 발표·여러 곳이 다룬 것·중요 단어 점수 순 */
function aiDays(){const A=(F.ai||[]).filter(x=>!JK.test(x.t)&&H(x.d)<24*14);const g={};A.forEach(x=>{const d=String(x.d).slice(0,10);(g[d]=g[d]||[]).push(x)});
 const cur=(BR&&BR.ai_days)||{};Object.keys(cur).forEach(d=>{g[d]=g[d]||[]});
 return Object.keys(g).sort().reverse().map(d=>{const c=(cur[d]||[]).map(t=>({tk:t,cur:1}));const L=g[d].filter(x=>x.p||x.n>1||(x.w||0)>=8).sort((a,b)=>aiScore(b)-aiScore(a));const seenK=new Set();const out=[...c];for(const x of L){const k=(x.tk||x.t).replace(/\W/g,'').slice(0,14);if(seenK.has(k))continue;seenK.add(k);out.push(x);if(out.length>=4)break}return[d,out]}).filter(x=>x[1].length)}
function arenaUI(){if(!AR||!AR.m)return'';const C={OpenAI:'#10a37f',Google:'#4285f4',Anthropic:'#d97757',Meta:'#0866ff',xAI:'#111',DeepSeek:'#4d6bfe',Alibaba:'#ff6a00'};const mn=Math.min(...AR.m.map(x=>x[2]))-20,mx=Math.max(...AR.m.map(x=>x[2]));const best={};AR.m.forEach(x=>{if(!best[x[1]]||best[x[1]]<x[2])best[x[1]]=x[2]});
 return`<section class="t2card"><h3>🏆 지금 어떤 AI가 제일 잘하나 <small>${E(AR.at)} 기준</small></h3><p class="nxrule">${E(AR.src)}. 막대가 길수록 사람들이 더 좋다고 고른 AI예요. 점수 차이 10점 안쪽은 사실상 비슷해요.</p>
 <h4 class="nxh4">회사별 1등 모델</h4><div class="hbars">${Object.entries(best).sort((a,b)=>b[1]-a[1]).map(([k,v],i)=>`<div class="hb"><span>${i+1}. ${E(k)}</span><i style="width:${((v-mn)/(mx-mn)*100).toFixed(1)}%;background:${C[k]||'#8b95a1'}"></i><b>${v}</b></div>`).join('')}</div>
 <h4 class="nxh4">모델 순위</h4><div class="hbars">${AR.m.map((x,i)=>`<div class="hb" title="${E(x[1])} · 점수 ${x[2]}"><span>${i+1}. ${E(x[0])}</span><i style="width:${((x[2]-mn)/(mx-mn)*100).toFixed(1)}%;background:${C[x[1]]||'#8b95a1'}"></i><b>${x[2]}</b></div>`).join('')}</div>
 <div class="fcleg">${Object.keys(best).map(k=>`<span><i style="background:${C[k]||'#8b95a1'}"></i>${E(k)}</span>`).join('')}</div>
 <p class="t2fine">출처: <a href="${E(AR.url)}" target="_blank" rel="noopener">LMArena</a> (<a href="${E(AR.via)}" target="_blank" rel="noopener">집계 페이지</a>) · 매일 아침 다시 확인해요. Claude도 이 순위에 들어 있으니, 판단은 표 숫자 그대로만 보여 드려요.</p></section>`}
const KW=['금리','환율','달러','물가','관세','트럼프','연준','Fed','엔비디아','삼성','하이닉스','반도체','AI','테슬라','애플','비트코인','코인','부동산','아파트','전세','재건축','청약','금값','유가','중국','일본','미국','코스피','나스닥','배당','ETF','경기','침체','실적','OpenAI','GPT','Claude','Gemini','에이전트','로봇','데이터센터','전력','원전','방산','조선','2차전지'];
const kwOf=t=>KW.filter(k=>String(t).toLowerCase().includes(k.toLowerCase()));

/* ----- 점수: 놓친 것 10 ----- */
let CHV={};function chMed(){CHV={};const g={};(F.yt||[]).forEach(v=>{(g[v.ch]=g[v.ch]||[]).push(v.views/Math.max(1,H(v.d)))});Object.entries(g).forEach(([k,a])=>{a.sort((x,y)=>x-y);CHV[k]=a[Math.floor(a.length/2)]||1})}
function ytScore(v){const h=Math.max(1,H(v.d));const vel=v.views/h,rel=vel/(CHV[v.ch]||vel||1);return Math.min(18,Math.log10(1+vel)*4)+Math.max(-6,Math.min(16,Math.log2(rel)*6))+(h<24?12:h<72?5:0)+(v.k==='AI'?3:0)}
function aiScore(x){const h=H(x.d);return(x.w||0)+(x.n-1)*4+(h<24?10:h<72?4:0)}
function why1(it){if(it.type==='yt'){const h=Math.max(1,H(it.d));return`${it.ch} 새 영상 · ${ago(H(it.d))} 올라와 조회 ${vw(it.views)}회 (시간당 ${vw(Math.round(it.views/h))}회)`}return`${it.type==='tech'?'💻 기술 · ':'🤖 AI · '}${it.p?'🏛 공식 발표 · ':''}${it.n>1?`${it.n}곳이 같이 다룸 · `:''}${E(it.src)} · ${ago(H(it.d))}`}
function topList(){chMed();const S=seen(),hd=hide();const C=[];
 (F.yt||[]).filter(v=>!hd.has(v.ch)&&H(v.d)<96).forEach(v=>C.push(Object.assign({type:'yt',sc:ytScore(v)+(v.g==='구독'?6:0)},v)));
 (F.ai||[]).filter(x=>H(x.d)<72).forEach(x=>C.push(Object.assign({type:'ai',sc:aiScore(x)},x)));(F.tech||[]).filter(x=>H(x.d)<72).forEach(x=>C.push(Object.assign({type:'tech',sc:aiScore(x)-3},x)));
 const bp=(BR&&BR.top)||[];bp.forEach((b,i)=>{const m=C.find(c=>c.u===b.u);if(m){m.sc+=40-i*2;m.cwhy=b.why}else C.push({type:b.type||'ai',u:b.u,t:b.t,tk:b.t,d:b.d||'',src:b.src||'',sc:40-i*2,cwhy:b.why,n:1,views:0,ch:b.ch||''})});
 C.sort((a,b)=>b.sc-a.sc);const out=[],used=new Set(),per={};let ny=0;for(const c of C){if(S.has(c.u)||used.has(c.u))continue;const k=c.type==='yt'?c.ch:c.src;if((per[k]||0)>=(c.cwhy?3:2))continue;if(c.type==='yt'&&ny>=6&&!c.cwhy)continue;used.add(c.u);per[k]=(per[k]||0)+1;if(c.type==='yt')ny++;out.push(c);if(out.length>=10)break}return out}
function card(it,i){const y=it.type==='yt';return`<a class="nxtop" href="${E(it.u)}" target="_blank" rel="noopener" data-u="${E(it.u)}"><b class="nxno">${i+1}</b>${y&&it.v?`<img loading="lazy" src="https://i.ytimg.com/vi/${E(it.v)}/mqdefault.jpg" alt="">`:`<span class="nxic">${y?'📺':it.type==='tech'?'💻':'🤖'}</span>`}<div><p>${E(it.tk||it.t)}</p>${it.tk&&it.tk!==it.t?`<small class="nxorg">${E(it.t)}</small>`:''}<small>${why1(it)}</small>${it.cwhy?`<em>💡 ${E(it.cwhy)}</em>`:''}</div></a>`}

/* ----- 화면 ----- */
async function page(m){m.innerHTML='<div class="t2empty">불러오는 중…</div>';await load();
 if(!F){m.innerHTML='<div class="asw"><div class="ashd"><h2>📰 뉴스</h2></div><div class="t2empty">첫 수집 중이에요. 몇 분 뒤 새로 고침해 주세요.</div></div>';return}
 const S=seen(),hd=hide();const newV=(F.yt||[]).filter(v=>!hd.has(v.ch)&&H(v.first||v.d)<24&&H(v.d)<36&&!S.has(v.u)).length;
 m.innerHTML=`<div class="asw"><div class="ashd"><h2>📰 뉴스</h2><span class="asupd">${E(F.at)} 수집 · 매시간</span><p>대표님이 놓치면 안 되는 것만 먼저. 본 것은 목록에서 빠져요.</p></div>
 <div id="nxb"></div></div>`;
 {const IT=[['top','🔟 놓친 것 10'],['my','📺 내 구독 전체'],['yt',`⭐ 경제 유튜버${newV?` <i>${newV}</i>`:''}`],['ai','🤖 AI 뉴스'],['co','🏢 AI 기업'],['tech','💻 기술'],['eco','📰 경제 뉴스']];if(!page._i){page._i=1;SUB=SUBBAR.get('nx',SUB,IT.map(x=>x[0]))}if(SUB==='eco')SUB='top';SUBBAR.set('nx',IT,SUB,k=>{if(k==='eco'){location.hash='#news';return}SUB=k;page(m)})}
 const el=$('#nxb');el.onclick=e=>{const a=e.target.closest('a[data-u]');if(a)mark(a.dataset.u);const h=e.target.closest('[data-hide]');if(h){e.preventDefault();const s=LS.g('nx-hide',[]);const i=s.indexOf(h.dataset.hide);i>=0?s.splice(i,1):s.push(h.dataset.hide);LS.s('nx-hide',s);page(m)}};
 if(SUB==='my')myUI(el);else if(SUB==='top')topUI(el);else if(SUB==='yt')ytUI(el,m);else if(SUB==='co')coUI(el);else if(SUB==='tech')techUI(el);else aiUI(el,m)}
/* 📺 내 구독 전체: 대표 구독 채널 530개 새 영상을 한 화면에 · 최신 순 */
let SB=null,MYK='전체',MYQ='',MYN=60,MYSH=1;
async function myUI(el){if(!SB){el.innerHTML='<div class="t2empty">구독 채널 530개 새 영상 불러오는 중…</div>';try{SB=await fetch(B+'subs.json?t='+Math.floor(Date.now()/300000)).then(r=>r.ok?r.json():null)}catch(e){SB=null}}
 if(!SB||!SB.v){el.innerHTML='<div class="t2empty">첫 수집 중이에요(매시간 23분). 잠시 뒤 다시 열어 주세요.</div>';return}
 const S=seen(),now=Date.now();const ago=d=>{const h=(now-new Date(d.replace(' ','T')+':00+09:00'))/36e5;return h<1?Math.max(1,Math.round(h*60))+'분 전':h<24?Math.round(h)+'시간 전':Math.round(h/24)+'일 전'};
 const KS={};SB.v.forEach(v=>KS[v.k]=(KS[v.k]||0)+1);const cats=['전체',...Object.keys(KS).sort((a,b)=>KS[b]-KS[a])];
 let V=SB.v.filter(v=>(MYK==='전체'||v.k===MYK)&&(MYSH||!v.sh));const q=MYQ.trim().toLowerCase();if(q)V=V.filter(v=>(v.t+' '+v.ch+' '+v.ds).toLowerCase().includes(q));
 const n24=SB.v.filter(v=>(now-new Date(v.d.replace(' ','T')+':00+09:00'))<864e5).length,okc=SB.ch.filter(c=>c.ok).length;
 let last='';const rows=V.slice(0,MYN).map(v=>{const day=v.d.slice(0,10);const hd=day!==last?`<div class="mydh">📅 ${day.slice(5).replace('-','월 ')}일</div>`:'';last=day;const u='https://www.youtube.com/watch?v='+v.v;
  return hd+`<a class="myv ${S.has(u)?'seen':''}" href="${u}" target="_blank" rel="noopener" data-u="${u}"><img loading="lazy" src="https://i.ytimg.com/vi/${E(v.v)}/mqdefault.jpg" alt=""><div><p>${E(v.t)}</p><small><b>${E(v.ch)}</b> · ${ago(v.d)} · 조회 ${v.views>=1e4?(v.views/1e4).toFixed(1)+'만':v.views.toLocaleString()} · <span class="myk">${E(v.k)}</span>${v.sh?' · 쇼츠':''}</small>${v.ds?`<em>${E(v.ds)}</em>`:''}</div></a>`}).join('');
 el.innerHTML=`<section class="t2card"><h3>📺 내 구독 채널 전체 새 영상 <small>${E(SB.at)} 수집 · 매시간 · 구독 ${SB.ch.length}개 중 ${okc}개 읽음 · 24시간 새 영상 ${n24}개 · 최신이 위</small></h3>
 <div class="mybar"><div class="nxsub">${cats.map(c=>`<button data-myk="${E(c)}" class="${c===MYK?'on':''}">${E(c)}${c==='전체'?'':` <small>${KS[c]}</small>`}</button>`).join('')}</div>
 <div class="myq"><input id="myq" placeholder="🔍 제목·채널 찾기" value="${E(MYQ)}"><label><input type="checkbox" id="mysh" ${MYSH?'checked':''}> 쇼츠 포함</label></div></div>
 <div class="mylist">${rows||'<div class="t2empty">조건에 맞는 영상이 없어요</div>'}</div>${V.length>MYN?`<button class="asmore" id="mymore">더 보기 (${V.length-MYN}개 남음)</button>`:''}
 <p class="t2fine">분야는 채널 이름·최근 영상 제목으로 자동으로 나눴어요. 본 영상은 흐리게 보여요. 지난 14일 영상까지.</p></section>`;
 el.querySelectorAll('[data-myk]').forEach(b=>b.onclick=()=>{MYK=b.dataset.myk;MYN=60;myUI(el)});const qi=$('#myq');let tm;qi.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{MYQ=qi.value;MYN=60;myUI(el);const x=$('#myq');x.focus();x.setSelectionRange(x.value.length,x.value.length)},350)};
 $('#mysh').onchange=e=>{MYSH=e.target.checked?1:0;myUI(el)};const mm=$('#mymore');if(mm)mm.onclick=()=>{MYN+=60;myUI(el)};
 el.querySelectorAll('a.myv').forEach(a=>a.addEventListener('click',()=>{mark(a.dataset.u);a.classList.add('seen')}))}
function topUI(el){const L=topList();el.innerHTML=`${BR&&BR.headline?`<section class="t2card nxbrief"><h3>☀️ 오늘 아침 한 줄 <small>${E(BR.at||'')} · Claude 판단</small></h3><p>${E(BR.headline)}</p></section>`:''}
 <section class="t2card"><h3>🔟 대표님이 아직 안 본 중요한 것 <small>유튜버 새 영상 + 전 세계 AI·경제 소식, 중요한 순서</small></h3>${L.map(card).join('')||'<div class="t2empty">다 보셨어요 👍</div>'}
 <p class="t2fine">순서 = 조회수가 붙는 속도·공식 발표 여부·여러 곳이 같이 다룬 정도·새로움${BR?' + Claude가 매일 아침 고른 것':''}. 누르면 "본 것"으로 빠지고 다음 것이 올라와요.</p><button class="asmore" id="nxreset">본 것 다시 보이기</button></section>`;
 $('#nxreset').onclick=()=>{LS.s('nx-seen',[]);topUI(el)}}
let YG='전체';
function ytUI(el,m){const hd=hide(),S=seen();const last={},cnt={};(F.yt||[]).forEach(v=>{if(!last[v.ch]||v.d>last[v.ch])last[v.ch]=v.d;if(H(v.d)<168)cnt[v.ch]=(cnt[v.ch]||0)+1});
 const gOf=c=>c.g||'추천';const chs=(F.ch||[]).filter(c=>c.ok&&(YG==='전체'||gOf(c)===YG||c.k===YG)).sort((a,b)=>(gOf(a)==='구독'?0:1)-(gOf(b)==='구독'?0:1)||String(last[b.n]||'').localeCompare(String(last[a.n]||'')));
 const okN=new Set(chs.map(c=>c.n));const V=(F.yt||[]).filter(v=>!hd.has(v.ch)&&okN.has(v.ch)&&(!CHF||v.ch===CHF)).sort((a,b)=>String(b.d).localeCompare(String(a.d)));
 const nSub=(F.ch||[]).filter(c=>c.g==='구독').length,nPick=(F.ch||[]).filter(c=>c.ok&&c.g!=='구독').length;const GS=['전체','구독','추천',...new Set((F.ch||[]).map(c=>c.k))];
 const rec=(F.yt||[]).filter(v=>!hd.has(v.ch)&&H(v.d)<72);const KM={};rec.forEach(v=>kwOf(v.tk+' '+v.t).forEach(k=>{(KM[k]=KM[k]||new Set()).add(v.ch)}));const top=Object.entries(KM).sort((a,b)=>b[1].size-a[1].size).slice(0,8);
 el.innerHTML=`${BR&&BR.yt?`<section class="t2card nxbrief"><h3>🧑‍🤝‍🧑 유튜버들 비교 요약 <small>${E(BR.at||'')} · Claude가 최근 영상 제목·설명을 비교</small></h3>${(Array.isArray(BR.yt)?BR.yt:[BR.yt]).map(x=>`<p>${E(x)}</p>`).join('')}</section>`:''}
 <section class="t2card"><h3>🔥 최근 3일 여러 유튜버가 같이 다룬 주제</h3>${top.length?`<div class="nxkw">${top.map(([k,s])=>`<div><b>${E(k)}</b><span>${s.size}명</span><small>${[...s].map(E).join(' · ')}</small></div>`).join('')}</div>`:'<div class="t2empty">겹치는 주제 없음</div>'}</section>
 <section class="t2card"><h3>📺 새 영상 <small>채널을 눌러 그 채널만 · ✕로 숨기기</small></h3>
 <p class="nxrule">📌 <b>놓는 순서</b>: ① 대표님이 구독한 경제 채널(${nSub}개)이 먼저, Claude가 고른 채널(${nPick}개)은 뒤 ② 그 안에서는 <b>가장 최근에 영상을 올린 채널</b>이 앞 ③ 아래 영상도 <b>최신 순</b>. 채널 옆 숫자는 최근 7일 올린 영상 수예요.</p>
 <div class="whty">${GS.map(g=>`<button data-yg="${E(g)}" class="${YG===g?'on':''}">${g==='구독'?'⭐ 내 구독':g==='추천'?'🤖 Claude 추천':E(g)}</button>`).join('')}</div>
 <div class="nxch"><button data-ch="" class="${!CHF?'on':''}">전체</button>${chs.map(c=>`<button data-ch="${E(c.n)}" class="${CHF===c.n?'on':''} ${hd.has(c.n)?'off':''}">${c.g==='구독'?'⭐':''}${E(c.n)}<small>${E(c.k)}${last[c.n]?' · '+ago(H(last[c.n])):''}${cnt[c.n]?' · '+cnt[c.n]+'개':''}</small><span data-hide="${E(c.n)}" title="${hd.has(c.n)?'다시 보이기':'숨기기'}">${hd.has(c.n)?'↺':'✕'}</span></button>`).join('')}</div>
 <div class="nxgrid">${V.slice(0,60).map(v=>{const nw=H(v.first||v.d)<24&&H(v.d)<36&&!S.has(v.u);return`<a class="nxv${S.has(v.u)?' seen':''}" href="${E(v.u)}" target="_blank" rel="noopener" data-u="${E(v.u)}"><div class="nxth"><img loading="lazy" src="https://i.ytimg.com/vi/${E(v.v)}/mqdefault.jpg" alt="">${nw?'<em>NEW</em>':''}</div><p>${E(v.tk||v.t)}</p><small>${E(v.ch)} · ${ago(H(v.d))} · 조회 ${vw(v.views)}</small>${(()=>{const b=BR&&BR.vids&&BR.vids[v.v];return b?`<span class="nxsum">📝 ${E(b)}</span>`:''})()}</a>`}).join('')}</div>
 ${(F.ch||[]).some(c=>!c.ok)?`<p class="t2fine">못 찾은 채널: ${(F.ch||[]).filter(c=>!c.ok).map(c=>E(c.n)).join(', ')} (주소가 바뀌었을 수 있어요 · 다음 수집 때 다시 찾아요)</p>`:''}
 <p class="t2fine">보고 싶은 유튜버가 있으면 이름만 말씀해 주세요. 목록에 넣으면 매시간 새 영상을 확인해요. ⭐는 대표님 유튜브 구독 채널 530개 중 경제·주식·부동산·재테크 관련 ${nSub}개(12/19 구독 목록을 읽기만 해서 가져옴), 🤖는 Claude가 고른 해외·AI 채널이에요.</p></section>`;
 el.querySelectorAll('[data-ch]').forEach(b=>b.onclick=e=>{if(e.target.closest('[data-hide]'))return;CHF=b.dataset.ch;ytUI(el,m)});el.querySelectorAll('[data-yg]').forEach(b=>b.onclick=()=>{YG=b.dataset.yg;CHF='';ytUI(el,m)})}
function aiUI(el,m){const A=(F.ai||[]);const kinds=['전체','🏛 공식 발표','🇰🇷 한국','🔥 많이 다룸'];
 const L=A.filter(x=>!JK.test(x.t)).filter(x=>AIF==='전체'?true:AIF==='🏛 공식 발표'?x.p:AIF==='🇰🇷 한국'?/[가-힣]/.test(x.t):x.n>1).sort((a,b)=>aiScore(b)-aiScore(a)||String(b.d).localeCompare(String(a.d)));
 const T={},P={};A.forEach(x=>{const h=H(x.d);kwOf(x.t+' '+(x.tk||'')).forEach(k=>{if(h<72)T[k]=(T[k]||0)+1;else if(h<240)P[k]=(P[k]||0)+1})});
 const tr=Object.keys(T).map(k=>({k,n:T[k],p:(P[k]||0)/2.33})).sort((a,b)=>b.n-a.n).slice(0,10);
 const DAYS=aiDays();const dl=d=>{const x=new Date(d+'T00:00:00');return`${x.getMonth()+1}/${x.getDate()} (${'일월화수목금토'[x.getDay()]})`};
 el.innerHTML=`<div class="nxai2"><div><section class="t2card"><h3>📅 날짜별 AI 핵심 <small>최신이 위 · 한 줄씩 · 공식 발표나 여러 매체가 다룬 것만</small></h3>
 <div class="nxdays">${DAYS.map(([d,L])=>`<div class="nxday"><b>${dl(d)}</b><ul>${L.map(x=>x.cur?`<li>⭐ ${E(x.tk)}</li>`:`<li><a href="${E(x.u)}" target="_blank" rel="noopener">${x.p?'🏛 ':''}${E(x.tk||x.t)}</a>${x.sk?`<small class="nxsk">${E(x.sk)}</small>`:''}<small>${E(x.src)}${x.n>1?` · ${x.n}곳 보도`:''}</small></li>`).join('')}</ul></div>`).join('')||'<div class="t2empty">모으는 중이에요</div>'}</div></section></div>
 <div>${arenaUI()}</div></div>
 ${BR&&BR.ai?`<section class="t2card nxbrief"><h3>🌍 오늘의 AI 뉴스 요약 <small>${E(BR.at||'')} · Claude가 매일 아침 정리</small></h3>${(Array.isArray(BR.ai)?BR.ai:[BR.ai]).map(x=>`<p>${E(x)}</p>`).join('')}</section>`:''}
 <section class="t2card"><h3>📊 요즘 AI에서 많이 나오는 말 <small>최근 3일 기사 수 · 괄호는 그 전 일주일 하루 평균 대비</small></h3><div class="nxtr">${tr.map(x=>{const up=x.p?x.n/x.p:null;return`<div><b>${E(x.k)}</b><span>${x.n}건</span><small class="${up>1.3?'up':up!=null&&up<.8?'dn':''}">${up==null?'새로 등장':up>1.3?'▲ '+up.toFixed(1)+'배':up<.8?'▼ 줄어듦':'비슷'}</small></div>`}).join('')}</div></section>
 <section class="t2card"><h3>🤖 AI 소식 <small>OpenAI·구글·딥마인드·엔비디아·허깅페이스 공식 블로그 + 세계 뉴스 + Hacker News · 영어는 한국어로 옮김</small></h3>
 <div class="whty">${kinds.map(k=>`<button data-af="${k}" class="${AIF===k?'on':''}">${k}</button>`).join('')}</div>
 <div class="nxai">${L.slice(0,80).map(x=>`<a href="${E(x.u)}" target="_blank" rel="noopener" data-u="${E(x.u)}" class="${seen().has(x.u)?'seen':''}">${x.p?'<span class="nxp">🏛 공식</span>':''}${x.n>1?`<span class="nxn">${x.n}곳</span>`:''}${H(x.d)<24?'<em>NEW</em>':''}<p>${E(x.tk||x.t)}</p>${x.sk?`<small class="nxsk">${E(x.sk)}</small>`:''}${x.tk&&x.tk!==x.t?`<small class="nxorg">${E(x.t)}</small>`:''}<small>${E(x.src)} · ${ago(H(x.d))}</small></a>`).join('')}</div></section>`;
 el.querySelectorAll('[data-af]').forEach(b=>b.onclick=()=>{AIF=b.dataset.af;aiUI(el,m)})}
/* ----- 💻 기술 ----- */
function techUI(el){const A=F.tech||[];const kinds=['전체',...new Set(A.map(x=>x.kd))].filter(Boolean);const sc=x=>(x.w||0)+(x.n-1)*4+(H(x.d)<24?10:H(x.d)<72?4:0);
 const L=A.filter(x=>TKF==='전체'||x.kd===TKF).sort((a,b)=>sc(b)-sc(a)||String(b.d).localeCompare(String(a.d)));const cnt={};A.filter(x=>H(x.d)<72).forEach(x=>cnt[x.kd]=(cnt[x.kd]||0)+1);const mx=Math.max(1,...Object.values(cnt));
 el.innerHTML=`${BR&&BR.tech?`<section class="t2card nxbrief"><h3>🔭 전 세계 기술 흐름 <small>${E(BR.at||'')} · Claude 정리</small></h3>${(Array.isArray(BR.tech)?BR.tech:[BR.tech]).map(x=>`<p>${E(x)}</p>`).join('')}</section>`:''}
 <section class="t2card"><h3>📊 최근 3일 분야별 소식 수</h3><div class="hbars">${Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<div class="hb" data-tk="${E(k)}"><span>${E(k)}</span><i style="width:${(n/mx*100).toFixed(1)}%"></i><b>${n}</b></div>`).join('')}</div></section>
 <section class="t2card"><h3>💻 기술 소식 <small>MIT 테크놀로지 리뷰·IEEE·The Verge·TechCrunch·Ars Technica·Hacker News + 세계 뉴스 · 영어는 한국어로</small></h3><div class="whty">${kinds.map(k=>`<button data-tf="${E(k)}" class="${TKF===k?'on':''}">${E(k)}</button>`).join('')}</div>
 <div class="nxai">${L.slice(0,80).map(x=>`<a href="${E(x.u)}" target="_blank" rel="noopener" data-u="${E(x.u)}" class="${seen().has(x.u)?'seen':''}"><span class="nxn">${E(x.kd)}</span>${x.p?'<span class="nxp">전문지</span>':''}${H(x.d)<24?'<em>NEW</em>':''}<p>${E(x.tk||x.t)}</p>${x.tk&&x.tk!==x.t?`<small class="nxorg">${E(x.t)}</small>`:''}<small>${E(x.src)} · ${ago(H(x.d))}</small></a>`).join('')||'<div class="t2empty">첫 수집 중이에요</div>'}</div></section>`;
 el.querySelectorAll('[data-tf],[data-tk]').forEach(b=>b.onclick=()=>{TKF=b.dataset.tf||b.dataset.tk;techUI(el)})}

/* ----- 🏢 AI 기업: 나라별 · 가로 막대 ----- */
const WIK={};function wimg(t){if(WIK[t])return WIK[t];const ck='wk-'+t;try{const c=JSON.parse(localStorage.getItem(ck)||'null');if(c&&Date.now()-c.at<7*864e5)return WIK[t]=Promise.resolve(c.u)}catch(e){}
 return WIK[t]=fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(t.replace(/ /g,'_'))).then(r=>r.json()).then(j=>{const u=(j.thumbnail&&j.thumbnail.source)||'';try{localStorage.setItem(ck,JSON.stringify({at:Date.now(),u}))}catch(e){}return u}).catch(()=>'')}
function coRows(){const C=(window.GFIN&&GFIN.c)||{},MC=(F&&F.mcap)||{};const out=[];(window.AICO?AICO.list:[]).forEach(([fl,cn,L])=>L.forEach(([n,slug,r,mk,good,sc,tk,wk,pn,money,dir])=>{const g=C[slug];const rv=g&&g[0]&&g[0].length?g[0]:null;const rev=rv?rv[rv.length-1][1]:null;const gr=rv&&rv.length>1&&rv[0][1]>0?((rv[rv.length-1][1]/rv[0][1])**(1/(rv[rv.length-1][0]-rv[0][0]))-1)*100:null;const m=MC[tk];out.push({fl,cn,n,slug,r,mk,good,sc,tk,wk,pn,money,dir,g,rev,gr,mc:m?m[0]:null,mrk:m?m[2]:null,news:0})}));
 const A=(F&&F.ai)||[];out.forEach(o=>{const keys=[o.n,o.n.replace(/\(.*\)/,''),{'엔비디아':'Nvidia','마이크로소프트':'Microsoft','알파벳(구글)':'Google','아마존':'Amazon','메타':'Meta','애플':'Apple','삼성전자':'Samsung','SK하이닉스':'Hynix','네이버':'Naver','딥시크':'DeepSeek','알리바바':'Alibaba','텐센트':'Tencent','테슬라':'Tesla','화웨이':'Huawei','미스트랄':'Mistral','소프트뱅크':'SoftBank','오라클':'Oracle','브로드컴':'Broadcom','팔란티어':'Palantir'}[o.n]].filter(Boolean).map(x=>x.toLowerCase());o.news=A.filter(x=>H(x.d)<168&&keys.some(k=>(x.t+' '+(x.tk||'')).toLowerCase().includes(k))).length});return out}
function coUI(el){const R=coRows();const fx=(window.AS&&AS.q&&AS.q('KRW=X')||{}).p||1450;const cs=['전체',...(window.AICO?AICO.list.map(x=>x[1]):[])];
 const M={sc:['🧠 AI 경쟁력 (Claude 판단)',o=>o.sc,v=>v+'점'],mc:['💰 시가총액',o=>o.mc,v=>v>=1e12?(v*fx/1e12).toFixed(0)+'조 원':(v*fx/1e12).toFixed(1)+'조 원'],rev:['📦 매출 (최근 1년)',o=>o.rev,v=>'$'+f1(v)+'B'],gr:['🚀 매출 성장률 (연평균)',o=>o.gr,v=>(v>0?'+':'')+v.toFixed(0)+'%'],news:['📰 최근 1주 AI 뉴스 언급',o=>o.news,v=>v+'건']};
 const [mn,get,fmt]=M[COS];const L=R.filter(o=>COC==='전체'||o.cn===COC).filter(o=>get(o)!=null).sort((a,b)=>get(b)-get(a));const none=R.filter(o=>(COC==='전체'||o.cn===COC)&&get(o)==null);const mx=Math.max(...L.map(get).map(v=>Math.max(0,v)),1);const RC=(window.AICO&&AICO.roles)||{};
 el.innerHTML=`<section class="t2card"><h3>🏢 AI 기업 순위 <small>막대가 길수록 앞선 회사 · 누르면 무엇을 만들고, 어떻게 돈 벌고, 어디로 가는지 + 재무</small></h3>
 <div class="whty">${cs.map(k=>`<button data-cc="${E(k)}" class="${COC===k?'on':''}">${k==='전체'?'🌍 전체':(AICO.list.find(x=>x[1]===k)||[''])[0]+' '+E(k)}</button>`).join('')}</div>
 <div class="whty">${Object.entries(M).map(([k,v])=>`<button data-cs="${k}" class="${COS===k?'on':''}">${v[0]}</button>`).join('')}</div>
 <div class="coleg"><b>막대 색 = 매출이 어디서 나오나</b> ${Object.entries((window.AISEG||{}).cat||{}).map(([k,c])=>`<span><i style="background:${c}"></i>${k}</span>`).join('')}<small>· 마우스를 올리면 사업 이름·비중, 누르면 자세히 · 한 색 막대 = 부문 자료가 없어 AI에서 맡은 자리 색(${Object.entries(RC).map(([k,c])=>`<i class="codot" style="background:${c}"></i>${k}`).join(' ')})</small></div>
 <div class="cobars">${L.map((o,i)=>{const v=get(o);return`<details class="cob"><summary><b class="cor">${i+1}</b><span class="coimg" data-wk="${E(o.wk)}"></span><div class="con"><b>${o.fl} ${E(o.n)}</b><small>${E(o.pn)}</small></div><div class="cobw">${segBar(o,(Math.max(0,v)/mx*100).toFixed(1),RC[o.r]||'#3182f6')}<em>${fmt(v)}</em></div><span class="comc">${o.mc?'시총 '+M.mc[2](o.mc):o.slug||o.tk?'':'비상장'}</span></summary>${coDetail(o,fx,M)}</details>`}).join('')}</div>
 ${none.length?`<p class="t2fine">이 기준 자료가 없는 회사: ${none.map(o=>E(o.n)).join(', ')} (비상장이거나 공개 재무 없음)</p>`:''}
 <p class="t2fine">AI 경쟁력 점수는 Claude가 기술·점유율·성장·자금을 보고 매긴 판단이에요(${E(AICO.at)}). 시가총액은 companiesmarketcap 공개 자료(${E(F.mcap_at||'수집 중')}), 매출·이익은 각 회사 연간 보고서 정리 자료(10억 달러), 원화는 원/달러 ${Math.round(fx)}원으로 환산. 사라는 추천 아님.</p></section>`;
 el.querySelectorAll('[data-cc]').forEach(b=>b.onclick=()=>{COC=b.dataset.cc;coUI(el)});el.querySelectorAll('.coseg').forEach(b=>b.onclick=e=>{e.preventDefault();const d=b.closest('details');d.open=true;const nm=b.dataset.sg.split('|')[1];setTimeout(()=>{const r=d.querySelector(`[data-sgn="${CSS.escape(nm)}"]`);if(r){r.classList.add('cohl');r.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(()=>r.classList.remove('cohl'),2000)}},80)});el.querySelectorAll('[data-cs]').forEach(b=>b.onclick=()=>{COS=b.dataset.cs;coUI(el)});
 el.querySelectorAll('.coimg[data-wk]').forEach(s=>wimg(s.dataset.wk).then(u=>{if(u)s.innerHTML=`<img src="${E(u)}" alt="" loading="lazy">`;else s.textContent='🤖'}));
 el.querySelectorAll('details.cob').forEach(d=>d.ontoggle=()=>{if(!d.open)return;const im=d.querySelector('.cobig[data-wk]');if(im&&!im.dataset.done){im.dataset.done=1;wimg(im.dataset.wk).then(u=>{im.innerHTML=u?`<img src="${E(u.replace(/\/\d+px-/,'/640px-'))}" onerror="this.src='${E(u)}'" alt=""><small>${E(d.querySelector('.con small').textContent)} · 사진: 위키백과</small>`:''})}})}
function segBar(o,w,c0){const S=window.AISEG&&AISEG.d[o.n];if(!S)return`<i style="width:${w}%;background:${c0}"></i>`;const C=AISEG.cat;
 return`<span class="costk" style="width:${w}%">${S[2].map(([n,p,k,d])=>`<b class="coseg" style="flex:${p} 1 0;background:${C[k]||'#adb5bd'}" title="${E(n)} ${p}% · ${E(d||k)}" data-sg="${E(o.n)}|${E(n)}"></b>`).join('')}</span>`}
function segDetail(o){const S=window.AISEG&&AISEG.d[o.n];if(!S)return'';const C=AISEG.cat;const rev=o.rev;
 return`<div class="cosegd"><h5>💼 어디서 돈을 버나 <small>${E(S[0])} · ${E(S[1])} 부문 매출 비중(반올림)</small></h5>${S[2].map(([n,p,k,d])=>`<div class="hb" data-sgn="${E(n)}"><span><i class="codot" style="background:${C[k]}"></i>${E(n)}</span><i style="width:${p}%;background:${C[k]}"></i><b>${p}%${rev?` · 약 $${(rev*p/100).toFixed(1)}B`:''}</b></div>${d?`<small class="cosgd">${E(d)}</small>`:''}`).join('')}</div>`}
const f1=v=>v==null?'–':Number(v).toLocaleString('ko-KR',{maximumFractionDigits:1});
function coDetail(o,fx,M){const g=o.g;let fin='<p class="t2fine">비상장이거나 공개 재무 자료가 없어요.</p>';
 if(g){const rv=g[0]||[],pf=g[1]||[];const mx=Math.max(...rv.map(x=>x[1]),1);fin=`<div class="cofin"><div><h5>매출 (10억 달러)</h5>${rv.map(([y,v])=>`<div class="hb"><span>${y}</span><i style="width:${(v/mx*100).toFixed(1)}%"></i><b>${f1(v)}</b></div>`).join('')}</div><div><h5>세전 이익 (10억 달러)</h5>${pf.map(([y,v])=>`<div class="hb"><span>${y}</span><i style="width:${(Math.max(0,v)/mx*100).toFixed(1)}%;background:#12b886"></i><b class="${v<0?'dn':''}">${f1(v)}</b></div>`).join('')}</div>
 <dl><dt>시가총액</dt><dd>${o.mc?M.mc[2](o.mc)+` ($${f1(o.mc/1e9)}B · 세계 ${o.mrk}위)`:'–'}</dd><dt>매출 성장 (연평균)</dt><dd>${o.gr!=null?(o.gr>0?'+':'')+o.gr.toFixed(1)+'%':'–'}</dd><dt>이익률 (최근)</dt><dd>${rv.length&&pf.length?(pf[pf.length-1][1]/rv[rv.length-1][1]*100).toFixed(1)+'%':'–'}</dd><dt>PER (주가÷이익)</dt><dd>${g[4]!=null?f1(g[4])+'배':'–'}</dd><dt>시총 ÷ 매출</dt><dd>${o.mc&&o.rev?(o.mc/1e9/o.rev).toFixed(1)+'배':'–'}</dd></dl></div>`}
 return`<div class="codet"><div class="cobig" data-wk="${E(o.wk)}"></div><div>${segDetail(o)}<dl class="codl"><dt>🛠 만드는 것</dt><dd>${E(o.mk)}</dd><dt>💵 돈 버는 법</dt><dd>${E(o.money)}</dd><dt>🧭 가는 방향</dt><dd>${E(o.dir)}</dd><dt>⭐ 잘하는 것</dt><dd>${E(o.good)}</dd><dt>📰 최근 1주 AI 뉴스</dt><dd>${o.news}건</dd></dl>${fin}</div></div>`}
window.NX={page,top:async()=>{if(!F)await load();if(!F)return[];return topList()}};
})();
