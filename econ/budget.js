/* 나라 살림 화면 (바른몸 CRM v5l~v5n 코드 그대로). 경제 보기 페이지에서 재사용 */
/* v5l: 2027 정부 예산 편성·흐름 (대표 전용, 공식 발표·언론 보도 기준, 2026-12-17 확인) */
const BUD={at:'2026-12-17',
 tot:{gov:820.9,final:825.026,prev:727.9,inc:6.2+0,dec:6.2,add:10.3},
 rev:{tot:880.8,tax:584.4,taxPrev:390.2},
 F:[['보건·복지·고용',289.0,9.3,290.3],['일반·지방행정',149.0,22.8,149.8],['교육',110.7,10.8,112.4],['국방',73.3,8.2,72.7],['산업·중소기업·에너지',41.2,29.7,41.0],['연구개발(R&D)',39.5,11.2,39.4],['농림·수산·식품',30.7,9.5,null],['사회간접자본(SOC)',28.9,4.0,null],['공공질서·안전',28.8,5.3,null],['환경',14.6,5.2,null],['문화·체육·관광',11.6,20.4,null],['외교·통일',7.1,1.1,null]],
 S:[['정부안(2026.9.3 국회 제출) — 정책주간지 K-공감','https://gonggam.korea.kr/newsContentView.es?b_list=9&code_cd=0101000000&content=NC002&mid=a12503000000&nPage=1&news_id=958c1579-a34b-4d81-be6d-46c98d02bd96&section_id=NCCD_POLICY'],['국회 확정(2026.12.2 본회의) — 이슈온','https://www.issueon.co.kr/news/articleView.html?idxno=14571'],['보건복지부 2027 예산 153조3,397억 확정 — 보건복지부 보도자료','https://mohw.go.kr/board.es?act=view&bid=0027&list_no=1492776&mid=a10503010100&nPage=1'],['상반기 75% 배정 — 이슈온','https://www.issueon.co.kr/news/articleView.html?idxno=14573']]};
SHELL.budget=()=>`<div class="head"><div><h1>나라 살림 한눈에 <small style="font-size:16px;color:#667">번 돈 → 들어온 돈 → 쓴 돈, 1960~2027</small></h1><div class="sub">나라 돈이 어디서 들어와서 어디로 나가는지. 단위 조 원. 공식 발표·보도 기준, ${BUD.at} 확인.</div></div></div><div id="bd-b"></div>`;
BIND.budget=()=>{};
RENDER.budget=()=>{const b=document.getElementById('bd-b');if(!b)return;if(!IS_OWN()){b.innerHTML=ownOnly();return}
  const T=BUD.tot,R=BUD.rev,F=BUD.F,fs=F.reduce((a,x)=>a+x[1],0),mx=F[0][1],f1=x=>x.toFixed(1);
  const sk=`<div class="bdflow"><div class="bdcol"><h4>들어오는 돈 (총수입 ${f1(R.tot)})</h4><div class="bdbar" style="height:${R.tax/R.tot*100}%;background:#1f6bff"><b>국세 ${f1(R.tax)}</b><span>${Math.round(R.tax/R.tot*100)}%</span></div><div class="bdbar" style="height:${(R.tot-R.tax)/R.tot*100}%;background:#7aa7ff"><b>세외수입·기금 ${f1(R.tot-R.tax)}</b><span>${Math.round((R.tot-R.tax)/R.tot*100)}%</span></div></div>
   <div class="bdmid">→<small>쓰는 돈<br><b>${f1(T.final)}</b><br>(국회 확정)</small>→<small style="margin-top:8px">남는 돈 약 ${f1(R.tot-T.final)}<br>→ 미래대응기금·<br>채무 관리</small></div>
   <div class="bdcol wide"><h4>나가는 돈 (분야별, 정부안 합계 ${f1(fs)}*)</h4>${F.map(x=>`<div class="bdbar" style="height:${x[1]/fs*100}%;background:hsl(${210+F.indexOf(x)*12},70%,${45+F.indexOf(x)*3}%)"><b>${esc(x[0])} ${f1(x[1])}</b><span>${(x[1]/fs*100).toFixed(1)}%</span></div>`).join('')}</div></div>`;
  b.innerHTML=`<div class="prsum"><div><b>${f1(T.final)}조</b><span>총지출 (국회 확정)</span></div><div><b>+${((T.final/T.prev-1)*100).toFixed(1)}%</b><span>올해 본예산 ${f1(T.prev)}조 대비</span></div><div><b>${f1(R.tot)}조</b><span>총수입 (정부안)</span></div><div><b>+${((R.tax/R.taxPrev-1)*100).toFixed(1)}%</b><span>국세수입 ${f1(R.taxPrev)}→${f1(R.tax)}조</span></div><div><b>48.3%</b><span>국가채무 / GDP (정부안)</span></div><div><b>−0.1%</b><span>관리재정수지 / GDP</span></div></div>
  <h3 style="margin:16px 0 6px">돈의 흐름</h3>${sk}
  <h3 style="margin:16px 0 6px">분야별 편성 (12개 분야)</h3><div class="tbl"><table class="hrt"><thead><tr><th>분야</th><th class="num">정부안</th><th class="num">비중</th><th class="num">전년 대비</th><th class="num">국회 확정</th><th></th></tr></thead><tbody>${F.map(x=>`<tr><td><b>${esc(x[0])}</b></td><td class="num">${f1(x[1])}</td><td class="num">${(x[1]/fs*100).toFixed(1)}%</td><td class="num">+${x[2]}%</td><td class="num">${x[3]==null?'<small>보도 없음</small>':f1(x[3])}</td><td style="width:30%"><div class="cmvb"><i style="width:${x[1]/mx*100}%"></i></div></td></tr>`).join('')}</tbody></table></div>
  <h3 style="margin:16px 0 6px">국회에서 바뀐 것 (정부안 ${f1(T.gov)} → 확정 ${f1(T.final)}, +4.1조)</h3>
  <ul class="ixlog"><li>감액 6.2조, 증액 10.3조</li><li>지역사랑상품권·온누리상품권 37.6조 (정부안 30.1조보다 +7.5조)</li><li>지방재정 보강 15.8조 (세계잉여금 10.8조 + 정부안 5조)</li><li>3대 민생 프로젝트 +2.9조 (일자리 20.8만 개 목표)</li><li>어린이집 3~5세 급·간식비 1,541억 신규, 지역인재장학금 +1,600억, 참전명예수당 월 49→59만 원</li></ul>
  <h3 style="margin:16px 0 6px">우리 센터와 가까운 돈</h3><ul class="ixlog"><li><b>보건복지부 153.3조 확정</b> — 보건의료 약 20.6조(지역·필수의료, 바이오헬스). 운동·재활과 이어지는 건강증진·노인 돌봄 사업 공고를 지켜볼 만해요.</li><li><b>문화·체육·관광 11.6조 (+20.4%)</b> — 12개 분야 중 증가율 3위. 생활체육·국민체력 관련 지원사업이 늘 가능성.</li><li><b>산업·중소기업 41조 (+29%)</b> — 소상공인 지원·지역상품권(37.6조) 결제 매출 기회.</li><li><b>상반기 75% 배정 (637.2조)</b> — 지원사업 공고가 1~6월에 몰려요.</li></ul>
  <p class="meta">* 분야별 금액은 기금·회계 사이 주고받는 돈(내부거래) 처리 기준이 총지출과 달라서, 분야 합계(${f1(fs)}조)가 총지출과 딱 맞지 않아요. 비중은 분야 합계 기준. 확정 분야 금액은 보도된 6개만 있고, 나머지는 기획재정부 확정 자료가 나오면 바꿔요.</p>
  <h3 style="margin:16px 0 6px">출처</h3><ul class="ixlog">${BUD.S.map(([t,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>`};
try{window.BM_PN=Object.fromEntries(LR_PARTS.map(p=>[p[0],p[1]]))}catch(e){}
/* v5m: 예산 흐름 드릴다운 — 클릭하면 오른쪽으로 한 칸씩 깊게, 뒤로 가기. 금액은 억 원 단위로 정확히. */
const BDS={kg:0,mtn:2,mcst:4,iss:1};
const BDU=['https://gonggam.korea.kr/newsContentView.es?b_list=9&code_cd=0101000000&content=NC002&mid=a12503000000&nPage=1&news_id=958c1579-a34b-4d81-be6d-46c98d02bd96&section_id=NCCD_POLICY','https://www.issueon.co.kr/news/articleView.html?idxno=14571','https://news.mtn.co.kr/article/2026120311050064567','https://mohw.go.kr/board.es?act=view&bid=0027&list_no=1492776&mid=a10503010100&nPage=1','https://supple.kr/news/cmx6vb29ibbe8qv7i886t3zil'];
const BDN=['정책주간지 K-공감 (정부안)','이슈온 (국회 확정)','MTN (복지부 확정)','보건복지부 보도자료','서플 (문체부 체육 예산 확정)'];
/* 노드: [이름, 억원, 출처번호, 설명, 자식, 옵션{prev, fin, ov(겹칠 수 있음), center}] */
const N=(n,v,s,d,c,o)=>({n,v,s,d,c:c||[],o:o||{}});
const BDT=N('2027 나라 살림',null,1,'들어오는 돈과 나가는 돈. 아래에서 고르세요.',[
 N('들어오는 돈 (총수입)',8808000,0,'2027 정부안 총수입. 2026 본예산보다 205조 6,000억 원(30.4%) 늘어요.',[
  N('국세 (세금)',5844000,0,'법인세·소득세가 크게 늘어서 2026 본예산 390조 2,000억 원보다 194조 2,000억 원(49.8%) 많아요. 이 중 추가 세수 162조 3,000억 원이 미래대응기금 재원이에요.',[],{prev:3902000}),
  N('세외수입·기금 수입',2964000,0,'총수입에서 국세를 뺀 값(계산). 기사에 세부 금액은 없어요.',[])]),
 N('나가는 돈 (총지출, 국회 확정)',8250260,1,'2026.12.2 국회 본회의 확정. 정부안 820조 9,000억 원에서 감액 6조 2,000억, 증액 10조 3,000억 원. 아래 분야 금액은 정부안 기준이고, 국회 확정 금액이 보도된 분야는 따로 적었어요. 분야 합계는 내부거래 처리 때문에 총지출과 딱 맞지 않아요.',[
  N('보건·복지·고용',2890000,0,'12개 분야 중 가장 커요. 전년 대비 +9.3%.',[
   N('보건복지부',1533397,2,'국회 확정 153조 3,397억 원(역대 최대). 정부안 148조 7,697억 원에서 국회가 약 4조 5,700억 원 늘렸어요. 2026 본예산 137조 4,949억 원보다 15조 8,447억 원 증가.',[
    N('기초생활보장 4대 급여',271000,0,'생계·의료·주거·교육 급여. 2026년 22조 4,000억 원에서 늘어요 (정부안).',[],{prev:224000}),
    N('지역필수의료 지원',13000,0,'2026년 8,000억 원에서 늘어요 (정부안).',[],{prev:8000}),
    N('지역주도 의료공백 해소',3600,0,'정부안 신규.',[]),
    N('국회에서 늘린 복지부 사업 (일부)',346,2,'기사에 나온 국회 증액 항목만 합한 값이에요.',[
     N('바이오헬스 R&D',60,2,'한국형 ARPA-H 35억, 마이크로 의료로봇 20억, 지역 의료혁신 5억.',[]),
     N('디지털 헬스',60,2,'비대면 진료 체계 43억, 의료데이터 플랫폼 AI 실증 17억.',[]),
     N('공공의대 설립',43,2,'설계 41억, 교육과정 연구 2억.',[]),
     N('수도권 전공의 지원',41,2,'',[]),
     N('국립대병원',34,2,'부산 12억, 제주 8억, 강원 14억.',[]),
     N('지역필수의료 AI 모델',30,2,'',[]),
     N('의사과학자 양성',29,2,'',[]),
     N('의료기기 인증센터·AI 바이오 인재',20,2,'',[]),
     N('지역의사 지원센터',3,2,'',[])]),
    N('피지컬AI 돌봄로봇 확산 (미래대응기금)',377,2,'153조 3,397억 원 밖에 따로 잡힌 돈이에요.',[],{out:1})]),
   N('고용노동부 등 그 밖의 부처·기금',null,0,'분야 289조 원 − 복지부 정부안 148조 7,697억 원 = 140조 2,303억 원(계산). 세부 금액은 기사에 없어요.',[],{calc:2890000-1487697})]),
  N('일반·지방행정',1490000,0,'전년 대비 +22.8%. 국회 확정 149조 8,000억 원.',[
   N('지방주도성장 투자',330000,0,'2026년 16조 1,000억 원에서 2배 넘게 늘어요.',[],{prev:161000}),
   N('농어촌 기본소득',12000,0,'2026년 2,000억 원에서 늘어요.',[],{prev:2000}),
   N('국회: 지방재정 보강',158000,1,'세계잉여금 10조 8,000억 + 정부안 5조 원. 국회 확정 단계에서 정해진 금액이라 정부안 분야 금액과 겹칠 수 있어요.',[],{ov:1})],{fin:1498000}),
  N('교육',1107000,0,'전년 대비 +10.8%. 국회 확정 112조 4,000억 원.',[
   N('지방 국립대 등록금 전액 지원',2000,0,'정부안 신규.',[]),
   N('국회: 지역인재장학금 증액',1600,1,'국회에서 늘린 금액.',[],{ov:1})],{fin:1124000}),
  N('국방',733000,0,'전년 대비 +8.2%. 국회 확정 72조 7,000억 원.',[
   N('KF-21 전투기 양산',33000,0,'2026년 1조 4,000억 원에서 늘어요.',[],{prev:14000}),
   N('핵추진잠수함 관련',1000,0,'정부안 신규.',[])],{fin:727000}),
  N('산업·중소기업·에너지',412000,0,'전년 대비 +29.7%. 국회 확정 41조 원.',[
   N('반도체 투자',34000,0,'2026년 1조 3,000억 원에서 늘어요.',[],{prev:13000}),
   N('서남권 반도체 클러스터',15000,0,'기사에 따로 나온 금액. 위 반도체 투자와 겹치는지는 기사에 없어요.',[],{ov:1}),
   N('한국전력 출자',5000,0,'',[])],{fin:410000}),
  N('연구개발(R&D)',395000,0,'전년 대비 +11.2%. 국회 확정 39조 4,000억 원.',[
   N('첨단바이오',17000,0,'2026년 1조 4,000억 원에서 늘어요.',[],{prev:14000}),
   N('달 착륙선·발사체',6000,0,'2026년 2,000억 원에서 늘어요.',[],{prev:2000})],{fin:394000}),
  N('농림·수산·식품',307000,0,'전년 대비 +9.5%. 분야 안 세부 금액은 기사에 없어요.',[]),
  N('사회간접자본(SOC)',289000,0,'전년 대비 +4.0%.',[
   N('호우예방 인프라',13000,0,'2026년 1조 1,000억 원에서 늘어요. SOC·환경 중 어디에 잡혔는지는 기사에 없어요.',[],{prev:11000,ov:1})]),
  N('공공질서·안전',288000,0,'전년 대비 +5.3%.',[
   N('화재·폭발 취약사업장 지원',401,0,'',[])]),
  N('환경',146000,0,'전년 대비 +5.2%.',[
   N('녹조 개선',2030,0,'2026년 272억 원에서 약 7.5배.',[],{prev:272})]),
  N('문화·체육·관광',116000,0,'전년 대비 +20.4%. 12개 분야 중 증가율 3위.',[
   N('체육 예산 (문체부, 국회 확정)',18304,4,'전년 대비 +7.8%. 우리 센터와 가장 가까운 돈이에요.',[
    N('노후 공공체육시설 개·보수',2558,4,'올해보다 1,605억 원 늘어요.',[],{prev:953}),
    N('스포츠강좌이용권',1375,4,'올해보다 253억 원 늘어요. 유·청소년·저소득층이 쓰는 이용권이라, 센터가 가맹시설이면 매출로 이어질 수 있어요(가맹 조건은 국민체육진흥공단 공고 확인 필요).',[],{prev:1122,center:1}),
    N('충청 U대회 (하계세계대학경기대회)',469,4,'',[]),
    N('유·청소년 체육활동 지원',424,4,'올해보다 369억 원 늘어요.',[],{prev:55,center:1}),
    N('심판 양성·지원',134,4,'올해보다 63억 원 늘어요.',[],{prev:71})]),
   N('문화강국 투자',37000,0,'2026년 2조 8,000억 원에서 늘어요 (정부안, 여러 사업 묶음).',[],{prev:28000,ov:1}),
   N('콘텐츠산업 정책금융',22000,0,'2026년 1조 5,000억 원에서 늘어요.',[],{prev:15000,ov:1}),
   N('메가관광권',659,0,'',[])]),
  N('외교·통일',71000,0,'전년 대비 +1.1%. 분야 안 세부 금액은 기사에 없어요.',[])])]);
const bdWon=v=>{if(v==null)return'—';v=Math.round(v);const j=Math.floor(v/10000),e=v%10000;return (j?j.toLocaleString()+'조'+(e?' ':''):'')+(e?e.toLocaleString()+'억':'')+' 원'};
const bdFull=v=>v==null?'':(BigInt(Math.round(v))*100000000n).toLocaleString()+'원';
const bdVal=x=>x.v!=null?x.v:(x.o.calc!=null?x.o.calc:null);
/* 나머지(기사에 세부 없음) 자동 추가: 자식이 겹치지 않을 때만 */
const bdKids=x=>{const k=x.c.slice(),pv=bdVal(x);if(!k.length||pv==null)return k;const sum=k.filter(c=>!c.o.ov&&!c.o.out).reduce((a,c)=>a+(bdVal(c)||0),0);
  if(!x.o.noRest&&pv-sum>0&&x!==BDT)k.push(N('그 밖의 사업 (세부 보도 없음)',null,x.s,'위에 적힌 사업을 뺀 나머지(계산). 기사에 세부 금액이 없어요.',[],{calc:pv-sum,rest:1}));return k};
let BDP=[];
const bdNode=p=>{let x=BDT;for(const i of p)x=bdKids(x)[i];return x};
const bdPct=(a,b)=>{if(a==null||!b)return'';const r=a/b*100;return (r>=1?r.toFixed(1):r>=0.01?r.toFixed(2):r.toFixed(4))+'%'};
const bdDraw=(anim)=>{const w=document.getElementById('bdd');if(!w)return;const TOT=BDT.c[1].v;
  const cols=[];let x=BDT;cols.push({x,p:[]});for(let d=0;d<BDP.length;d++){x=bdKids(x)[BDP[d]];cols.push({x,p:BDP.slice(0,d+1)})}
  const crumbs=cols.map((c,i)=>`<a data-bdj="${i}">${esc(c.x.n)}</a>`).join(' › ');
  const col=(c,i)=>{const x=c.x,pv=bdVal(x),ks=bdKids(x),sel=BDP[i];
    const head=i?`<div class="bdh"><b>${esc(x.n)}</b><div class="bdamt">${bdWon(pv)}</div><div class="bdfull">${bdFull(pv)}</div>${x.o.prev!=null?`<div class="bdprev">2026년 ${bdWon(x.o.prev)} → ${pv!=null&&x.o.prev?((pv/x.o.prev-1)*100>=0?'+':'')+((pv/x.o.prev-1)*100).toFixed(1)+'%':''}</div>`:''}${x.o.fin?`<div class="bdprev">국회 확정 ${bdWon(x.o.fin)}</div>`:''}<p>${esc(x.d)}</p>${x.o.center?'<div class="bdctr">우리 센터와 관련</div>':''}<a class="bdsrc" href="${esc(BDU[x.s])}" target="_blank" rel="noopener">출처: ${esc(BDN[x.s])} ↗</a></div>`:`<div class="bdh"><b>${esc(x.n)}</b><p>${esc(x.d)}</p></div>`;
    const list=ks.length?`<div class="bdl">${ks.map((k,j)=>{const kv=bdVal(k);return `<div class="bdi${sel===j?' on':''}${k.o.rest?' rest':''}" data-bdi="${i}:${j}"><div class="bdi1"><span>${esc(k.n)}</span><i>›</i></div><div class="bdi2"><b>${bdWon(kv)}</b><span>${i?'위의 '+bdPct(kv,pv):''}${i>=1&&i?' · ':''}${i?'전체 '+bdPct(kv,TOT):''}</span></div><div class="cmvb"><i style="width:${pv&&kv?Math.min(100,kv/pv*100):0}%"></i></div>${k.o.ov?'<small>다른 항목과 겹칠 수 있음</small>':''}${k.o.out?'<small>위 합계 밖 별도</small>':''}</div>`}).join('')}</div>`:`<div class="bdend">여기가 마지막 단계예요.<br>더 자세한 사업별 금액은 기사에 없어요.</div>`;
    return `<div class="bdc${anim&&i===cols.length-1?' new':''}">${head}${list}</div>`};
  w.innerHTML=`<div class="bddbar"><button class="btn" data-bdb ${BDP.length?'':'disabled'}>← 뒤로</button><button class="btn" data-bdh ${BDP.length?'':'disabled'}>처음으로</button><div class="bdcr">${crumbs}</div></div><div class="bdcs">${cols.map(col).join('')}</div>`;
  const cs=w.querySelector('.bdcs');requestAnimationFrame(()=>cs.scrollTo({left:cs.scrollWidth,behavior:anim?'smooth':'auto'}));
  w.querySelectorAll('[data-bdi]').forEach(e=>e.onclick=()=>{const[i,j]=e.dataset.bdi.split(':').map(Number);BDP=BDP.slice(0,i).concat(j);bdDraw(1)});
  w.querySelectorAll('[data-bdj]').forEach(e=>e.onclick=()=>{BDP=BDP.slice(0,+e.dataset.bdj);bdDraw()});
  const bb=w.querySelector('[data-bdb]');if(bb)bb.onclick=()=>{BDP.pop();bdDraw()};
  const bh=w.querySelector('[data-bdh]');if(bh)bh.onclick=()=>{BDP=[];bdDraw()}};
const bdGo=p=>{BDP=p;bdDraw(1);const w=document.getElementById('bdd');if(w)w.scrollIntoView({behavior:'smooth',block:'start'})};
{const _r=RENDER.budget;RENDER.budget=()=>{_r();const b=document.getElementById('bd-b');if(!b||!IS_OWN())return;
  const fl=b.querySelector('.bdflow');if(!fl)return;
  fl.insertAdjacentHTML('afterend',`<h3 style="margin:16px 0 6px">자세히 보기 <small class="meta">항목을 누르면 오른쪽으로 한 칸씩 더 깊이 열려요. 금액은 억 원까지, 아래 작은 글씨는 원 단위.</small></h3><div id="bdd" class="bdd"></div>`);
  const bars=fl.querySelectorAll('.bdbar');const nIn=2;
  bars.forEach((e,k)=>{e.style.cursor='pointer';e.title='눌러서 자세히';e.onclick=()=>bdGo(k<nIn?[0,k]:[1,k-nIn])});
  const mid=fl.querySelector('.bdmid');if(mid){mid.style.cursor='pointer';mid.onclick=()=>bdGo([1])}
  b.querySelectorAll('table.hrt tbody tr').forEach((tr,k)=>{tr.style.cursor='pointer';tr.onclick=()=>bdGo([1,k])});
  bdDraw()}}
/* v5n: 예산 3단계(번 돈 → 들어온 돈 → 쓴 돈) · 연도 선택 · 그래프 · 사업 단위 드릴다운 (공식 자료) + 영어 약자 자동 풀이 시스템 */
const BX={gdp:{1960:2508,1961:3029,1962:3675,1963:5210,1964:7435,1965:8368,1966:10737,1967:13242,1968:17061,1969:22315,1970:28214,1971:34733,1972:43181,1973:56034,1974:80332,1975:107090,1976:146996,1977:189072,1978:255672,1979:329526,1980:404234,1981:505918,1982:584292,1983:695235,1984:803958,1985:902770,1986:1057445,1987:1252280,1988:1503003,1989:1707084,1990:2067126,1991:2499649,1992:2864374,1993:3256478,1994:3849966,1995:4521871,1996:5077684,1997:5605020,1998:5567869,1999:6130693,2000:6757326,2001:7327231,2002:8132254,2003:8681106,2004:9428853,2005:9951755,2006:10456632,2007:11345413,2008:12029729,2009:12553055,2010:13794602,2011:14485756,2012:15046741,2013:15709382,2014:16384848,2015:17407760,2016:18330266,2017:19342339,2018:20069745,2019:20405943,2020:20584665,2021:22219129,2022:23237815,2023:24086874,2024:25568574,2025:26633426},xpn:{1972:6610,1973:6250,1974:9770,1975:14590,1976:21080,1977:25350,1978:34210,1979:47470,1980:59630,1981:73910,1982:91170,1983:96450,1984:107670,1985:122430,1986:136380,1987:154030,1988:178400,1989:217350,1990:265930,1991:319600,1992:372440,1993:413480,1994:491240,1995:570300,1996:650380,1997:707370,1998:820571,1999:878067,2000:1002925,2001:1154620,2002:1211604,2003:1448736,2004:1559684,2005:1706121,2006:1865582,2007:1963689,2008:2114205,2009:2326597,2010:2331383,2011:2518945,2012:3547490,2013:3606860,2014:3691465,2015:3894595,2016:4091624,2017:4398860,2018:4729923,2019:5294766,2020:5768989,2021:6342778,2022:7272863,2023:6822008},tax:{1972:4760,1973:5790,1974:9150,1975:13930,1976:20930,1977:26300,1978:36610,1979:47780,1980:58250,1981:72780,1982:84190,1983:100770,1984:109200,1985:118970,1986:136340,1987:163760,1988:195260,1989:212820,1990:269130,1991:303970,1992:353330,1993:393970,1994:472610,1995:567740,1996:649610,1997:699280,1998:677977,1999:756580,2000:929347,2001:957928,2002:1039678,2003:1146642,2004:1177957,2005:1274657,2006:1380443,2007:1614591,2008:1673060,2009:1645416,2010:1777183,2011:1923812,2012:2027330,2013:2045710,2014:2069499,2015:2181647,2016:2433950,2017:2660628,2018:2949105,2019:2925154,2020:2884163,2021:3481157,2022:3987301,2023:3516467,2024:3399014},fld:{2007:[56.1,5.3,42.3,30.7,23.9,15.9,15.8,12.6,10.9,6.2,4,3.1,2.9,2.7,2.4,2.3],2008:[61.7,5.9,45.7,35.5,25.9,16.4,16.1,12.6,11.7,6.5,4.5,3.3,3.2,3.1,2.8,2.3],2009:[67.8,6.9,48.7,38.3,27.7,16.7,20.2,16.2,12.3,6.1,5.1,3.6,3.5,4.5,3,4],2010:[73.9,7.3,48.7,38.3,29,17.3,17.5,15.1,12.9,6.2,5.4,4.3,3.9,7.6,3.3,2.1],2011:[78.9,7.5,52.4,41.2,30.9,17.6,16.8,15.2,13.7,6.6,5.8,4.7,4.2,7.6,3.7,2.4],2012:[84.8,7.9,55.1,45.5,32,18.1,17.5,15.1,14.5,7,6,5.4,4.6,5.6,3.9,2.4],2013:[88.7,8.7,55.8,49.8,33.3,18.4,19,15.5,15,7.2,6.3,5.9,5,5.3,4.1,3.9],2014:[97.2,9.2,57.2,50.7,34.7,18.7,18.9,15.4,15.8,7.4,6.5,6.1,5.4,4.8,4.2,3.5],2015:[105.3,10.4,58,52.9,36.7,19.3,20.3,16.4,16.9,7.6,6.8,6.6,6.1,4.5,4.5,3],2016:[112.9,10.5,59.5,53.2,37.8,19.4,19.8,16.3,17.5,7.5,6.9,6.8,6.6,3.9,4.7,3.2],2017:[119.1,10.4,63.3,57.4,39,19.6,18.6,16,18.1,7,6.9,7,6.9,3.5,4.6,3],2018:[133.8,10.9,69,64.2,41.8,19.7,15.3,16.3,19.1,7,6.9,7.1,6.5,3.7,4.7,3],2019:[148.9,12.1,76.6,70.6,45.3,20,15.7,18.8,20.1,7.3,7.4,7.3,7.2,4.1,5.1,3],2020:[167,13.5,79,72.6,48.7,21.5,19.2,23.7,20.8,7.9,9,8.2,8,4,5.5,3.4],2021:[185,14.7,84.7,71.2,51.4,22.7,21.4,28.6,22.3,8.4,10.6,9,8.5,5.1,5.7,8.6],2022:[195,22.7,98.1,84.2,53,23.7,22.8,31.3,22.3,9,11.9,9.6,9.1,5.1,6,3.9],2023:[206,20,112.2,96.3,55.3,24.4,20.8,26,22.9,9,12.2,9.9,8.6,4.2,6.4,4.6],2024:[224.1,18.8,110.5,89.8,57.4,25.4,22.1,28,24.4,9.4,12.5,9.3,8.7,4.4,7.5,4.2],2025:[229.1,19.7,110.7,98.5,59,25.9,21,28.2,25,9.2,13,10.8,8.8,4.5,7.7,2.4],2026:[248.7,20.4,121.4,99.9,63,28,22.8,31.8,27.3,12,13.9,13,9.6,4.9,7,4]}};
const BXF=['사회복지','보건','일반·지방행정','교육','국방','농림·수산','교통·물류','산업·중소기업·에너지','공공질서·안전','통신','환경','과학기술','문화·관광','국토·지역개발','통일·외교','예비비'];
const BXS={
 sa:['열린재정 「재정사업별 예산 시계열」 (기획재정부·한국재정정보원)','https://www.openfiscaldata.go.kr/op/ko/be/UOPKOBEA05'],
 tx:['열린재정 「국세수입」 (기획재정부, 결산·예산)','https://www.openfiscaldata.go.kr/op/ko/sm/UOPKOSMA05'],
 fd:['열린재정 「분야별지출」 (본예산 총지출)','https://www.openfiscaldata.go.kr/op/ko/sm/UOPKOSMA08'],
 gdp:['세계은행 WDI 「GDP(현재 원화)」 NY.GDP.MKTP.CN — 원자료 한국은행 국민계정','https://data.worldbank.org/indicator/NY.GDP.MKTP.CN?locations=KR'],
 wbx:['세계은행 WDI 「중앙정부 지출」 GC.XPN.TOTL.CN (IMF 정부재정통계 기준)','https://data.worldbank.org/indicator/GC.XPN.TOTL.CN?locations=KR'],
 wbt:['세계은행 WDI 「중앙정부 세수」 GC.TAX.TOTL.CN (IMF 정부재정통계 기준)','https://data.worldbank.org/indicator/GC.TAX.TOTL.CN?locations=KR'],
 nabo:['국회예산정책처 「2027년 NABO 경제전망」 (2026.9.30, 명목성장률 2026년 22.0%·2027년 7.3%)','https://www.nabo.go.kr/ko/notice/releasesView.do?idx=9457'],
 fin:['이슈온 「2027 예산 국회 확정 825조 260억」 (2026.12.2 본회의)','https://www.issueon.co.kr/news/articleView.html?idxno=14571'],
 t26:['아이뉴스24 「10월까지 국세 432.2조…9월 재추계 478.6조」 (기획재정부 재정동향, 2026.11.30)','https://www.inews24.com/view/2031848'],
 law:['국세기본법 제81조의13 (비밀 유지) — 국가법령정보센터','https://www.law.go.kr/법령/국세기본법'],
 dart:['금융감독원 전자공시시스템 DART (상장사 사업보고서의 법인세비용)','https://dart.fss.or.kr']};
let BY=2027;const BXC={};const BXL={};
async function bxLoad(k){if(BXC[k])return BXC[k];if(BXL[k])return BXL[k];BXL[k]=(async()=>{try{const r=await fetch('econ/budget/'+k+'.json');if(r.ok){const j=await r.json();BXC[k]=j;return j}}catch(e){}if(!window.SB||!window.SB.storage)throw new Error('서버 연결 전');const{data,error}=await window.SB.storage.from('photos').download('budget/'+k+'.json');if(error)throw error;const j=JSON.parse(await data.text());BXC[k]=j;return j})();try{return await BXL[k]}finally{delete BXL[k]}}
const bxGdp=y=>BX.gdp[y]!=null?{v:BX.gdp[y],est:0}:y===2026?{v:Math.round(BX.gdp[2025]*1.22),est:1}:y===2027?{v:Math.round(BX.gdp[2025]*1.22*1.073),est:1}:null;
const bxTaxRow=k=>{const t=BXC.tax;if(!t)return null;return t.rows[k]||null};
const bxTax=y=>{const r=bxTaxRow('합계||');if(r&&r[y]!=null)return{v:Math.round(r[y]*1e4),src:'tx',lab:(BXC.tax.lab[y]||'').replace(/^\d+ /,'')};if(BX.tax[y]!=null)return{v:BX.tax[y],src:'wbt',lab:'중앙정부 세수(세계은행)'};return null};
const bxSpend=y=>{if(y===2027)return{v:8250260,src:'fin',lab:'국회 확정 총지출'};if(BX.fld[y])return{v:Math.round(BX.fld[y].reduce((a,b)=>a+b,0)*1e4),src:'fd',lab:'본예산 총지출(분야 합계)'};if(BX.xpn[y]!=null)return{v:BX.xpn[y],src:'wbx',lab:'중앙정부 지출(세계은행)'};return null};
const bxPct=(a,b)=>a==null||!b?'':(a/b*100>=1?(a/b*100).toFixed(1):(a/b*100).toFixed(2))+'%';
const bxSrc=k=>BXS[k]?`<a class="bdsrc" href="${esc(BXS[k][1])}" target="_blank" rel="noopener">출처: ${esc(BXS[k][0])} ↗</a>`:'';
/* ---- 세금(들어온 돈) 나무 ---- */
const TXD={'소득세':'일하거나 장사해서 번 개인 소득에 매기는 세금(근로·종합·양도소득세 등).','법인세':'회사가 번 이익에 매기는 세금. 경기·반도체 실적에 따라 크게 출렁여요.','부가가치세':'물건·서비스를 살 때 값의 10%로 붙는 세금(VAT). 실제로는 소비자가 내고 사업자가 모아서 냄.','상속세':'상속·증여로 받은 재산에 매기는 세금(상속세·증여세).','개별소비세':'자동차·유류·담배·고급품 등 특정 물건에 더 붙는 세금.','증권거래세':'주식을 팔 때 내는 세금.','인지세':'계약서 등 문서를 만들 때 내는 세금.','기타':'그 밖의 내국세(과년도 수입 등).','교통·에너지·환경세':'휘발유·경유에 붙는 목적세. 교통 시설·에너지·환경 사업에 써요.','교육세':'금융·보험 수익, 개별소비세 등에 덧붙는 목적세. 교육 재정에 써요.','관세':'외국에서 들여오는 물건에 매기는 세금.','종합부동산세':'일정 금액이 넘는 집·땅 보유자에게 매기는 세금.','주세':'술에 매기는 세금.','농어촌특별세':'농어촌 지원에 쓰려고 다른 세금에 덧붙이는 목적세.'};
function bxTaxTree(y){const R=BXC.tax.rows,g=k=>R[k]&&R[k][y]!=null?Math.round(R[k][y]*1e4):null,py=y-1,gp=k=>R[k]&&R[k][py]!=null?Math.round(R[k][py]*1e4):null;
  const leaf=(k,n)=>{const kids=n==='법인세'?[{n:'어느 기업이 냈나?',v:null,d:'국세청은 기업별 납부액을 공개하지 않아요(국세기본법 제81조의13 비밀 유지). 상장사는 사업보고서에 "법인세비용"을 공시하므로 DART에서 회사별로 볼 수 있어요. 법인세비용은 회계상 비용이라 그해 실제 납부액과 다를 수 있어요.',src:'law',c:[{n:'회사별 공시 보기 (DART)',v:null,d:'상장사 사업보고서 › 손익계산서 › 법인세비용.',src:'dart'}]}]:[];return{n,v:g(k),pv:gp(k),d:TXD[n]||'',src:'tx',c:kids}};
  const iT=['소득세','법인세','부가가치세','상속세','개별소비세','증권거래세','인지세','기타'];
  return{n:'들어온 돈 (국세)',v:g('합계||'),pv:gp('합계||'),src:'tx',d:`나라(중앙정부)가 걷은 세금 합계. ${(BXC.tax.lab[y]||'')} 기준. 지방세(취득세·재산세 등)는 시·도가 따로 걷어서 여기 없어요.`+(y===2026?' 2026년 실제로는 10월까지 432조 2,000억 원을 걷었고, 정부 재추계 전망은 478조 6,000억 원이에요.':''),c:[
   {n:'일반회계',v:g('일반회계|일반회계소계|'),pv:gp('일반회계|일반회계소계|'),src:'tx',d:'나라 살림의 기본 지갑에 들어가는 세금.',c:[
     {n:'내국세',v:g('일반회계|내국세|내국세 소계'),pv:gp('일반회계|내국세|내국세 소계'),src:'tx',d:'나라 안에서 걷는 세금(관세 빼고).',c:iT.map(n=>leaf('일반회계|내국세|'+n,n))},
     ...['교통·에너지·환경세','교육세','관세','종합부동산세'].map(n=>leaf('일반회계|'+n+'|',n))]},
   {n:'특별회계',v:g('특별회계|특별회계소계|'),pv:gp('특별회계|특별회계소계|'),src:'tx',d:'정해진 목적에만 쓰도록 따로 모으는 세금.',c:['주세','농어촌특별세'].map(n=>leaf('특별회계|'+n+'|',n))}]}}
/* ---- 쓴 돈 나무 (사업 단위) ---- */
const LV=['분야','부문','부처','프로그램','단위사업','세부사업'];
function bxBizTree(rows,D,y){const root={n:'사업별로 끝까지 보기',c:[],m:new Map(),v:0};
  for(const r of rows){let node=root;const v=r[7]/100;node.v+=v;const path=[r[0],r[1],r[2],r[4],r[5],r[6]];for(let i=0;i<6;i++){const nm=D[path[i]]||'(이름 없음)';let ch=node.m.get(nm);if(!ch){ch={n:nm,v:0,m:new Map(),c:[],lv:i,acnt:D[r[3]]};node.m.set(nm,ch)}ch.v+=v;node=ch}}
  const fin=n=>{n.c=[...n.m.values()].sort((a,b)=>b.v-a.v);delete n.m;n.c.forEach(fin);n.src='sa';if(n.lv!=null)n.d=LV[n.lv]+(n.lv===5?` · ${n.acnt||''}`:'');n.v=Math.round(n.v*100)/100};fin(root);
  root.d=`${y}년 ${y===2027?'정부안(국회 제출)':'본예산'} 세출·기금 사업 ${rows.length.toLocaleString()}개를 분야 → 부문 → 부처 → 프로그램 → 단위사업 → 세부사업으로 묶었어요. 기금 여유자금 운용·회계 사이 주고받는 돈(내부거래)까지 들어간 "총계"라서 총지출보다 커요.`;return root}
function bxSpendTree(y){const s=bxSpend(y);const kids=[];
  if(y>=2007){kids.push({n:'사업별로 끝까지 보기',v:null,d:'불러오는 중…',src:'sa',lazy:async()=>{const[D,R]=await Promise.all([bxLoad('dict'),bxLoad('y'+y)]);return bxBizTree(R,D,y)}});
   if(BX.fld[y])kids.push({n:'분야별 총지출 (공식 집계)',v:s.v,src:'fd',d:'열린재정 분야별 본예산 총지출. 내부거래를 뺀 "실제로 나가는 돈".',c:BXF.map((n,i)=>({n,v:Math.round(BX.fld[y][i]*1e4),pv:BX.fld[y-1]?Math.round(BX.fld[y-1][i]*1e4):null,src:'fd',d:'분야 합계(본예산). 사업별로 보려면 "사업별로 끝까지 보기"를 누르세요.'})).sort((a,b)=>b.v-a.v)});
   if(y===2027)kids.push({n:'분야별 (정부안, 보도 기준)',v:8209000,src:'fin',d:'2027 정부안 12개 분야(국회 확정 전 금액).',c:BUD.F.map(x=>({n:x[0],v:Math.round(x[1]*1e4),d:`전년 대비 +${x[2]}%`+(x[3]!=null?`, 국회 확정 ${x[3]}조`:''),src:'fin'}))})}
  return{n:'쓴 돈 (총지출)',v:s?s.v:null,pv:bxSpend(y-1)?bxSpend(y-1).v:null,src:s?s.src:'fd',d:s?`${s.lab}. 나라가 한 해에 실제로 쓰는 돈.`:'자료 없음',c:kids}}
function bxGdpTree(y){const g=bxGdp(y),p=bxGdp(y-1),t=bxTax(y),s=bxSpend(y);
  return{n:'번 돈 (명목 GDP)',v:g?g.v:null,pv:p?p.v:null,src:g&&g.est?'nabo':'gdp',d:(g&&g.est?'추정: 2025년 실제 값에 국회예산정책처 명목성장률을 곱했어요(한국은행 확정치는 다음 해 3월 이후). ':'')+'한 해 동안 우리나라 안에서 새로 만든 물건·서비스 값을 모두 더한 돈. "나라 전체가 번 돈".',c:[
   {n:'이 중 세금으로 걷힌 몫',v:t?t.v:null,d:t?`번 돈의 ${bxPct(t.v,g&&g.v)}를 나라가 세금으로 걷었어요 (${t.lab}).`:'자료 없음',src:t?t.src:'tx'},
   {n:'이 중 나라가 쓴 몫',v:s?s.v:null,d:s?`번 돈의 ${bxPct(s.v,g&&g.v)}만큼 나라가 썼어요 (${s.lab}).`:'자료 없음',src:s?s.src:'fd'}]}}
/* ---- 오른쪽으로 열리는 칸 (공통) ---- */
let BXP=[];
async function bxKids(n){if(n._k)return n._k;if(n.lazy){try{const t=await n.lazy();n.v=n.v??t.v;n.d=t.d;n._k=t.c}catch(e){n._k=[];n.d='자료를 못 불러왔어요: '+(e.message||e)}return n._k}return n._k=n.c||[]}
async function bxDraw(anim){const w=document.getElementById('bxd');if(!w)return;const cols=BXP;if(!cols.length){w.innerHTML='';return}
  const html=[];for(let i=0;i<cols.length;i++){const x=cols[i],ks=await bxKids(x),pv=x.v!=null?x.v:ks.reduce((a,k)=>a+(k.v||0),0),base=ks.reduce((a,k)=>a+(k.v||0),0)||pv,sel=cols[i+1];
   const ch=x.pv?((x.v/x.pv-1)*100):null;
   html.push(`<div class="bdc${anim&&i===cols.length-1?' new':''}"><div class="bdh"><b>${esc(x.n)}</b><div class="bdamt">${x.v!=null?bdWon(x.v):'—'}</div><div class="bdfull">${x.v!=null?bdFull(x.v):''}</div>${x.pv?`<div class="bdprev">전년 ${bdWon(x.pv)} → ${ch>=0?'+':''}${ch.toFixed(1)}%</div>`:''}<p>${esc(x.d||'')}</p>${bxSrc(x.src)}</div>
   ${ks.length?`<div class="bdl">${ks.map((k,j)=>`<div class="bdi${sel===k?' on':''}" data-bxi="${i}:${j}"><div class="bdi1"><span>${esc(k.n)}</span><i>›</i></div><div class="bdi2"><b>${k.v!=null?bdWon(k.v):'눌러서 보기'}</b><span>${k.v!=null&&base?'위의 '+bxPct(k.v,base):''}</span></div>${k.v!=null&&base?`<div class="cmvb"><i style="width:${Math.min(100,k.v/base*100)}%"></i></div>`:''}</div>`).join('')}</div>`:'<div class="bdend">여기가 마지막 단계예요.</div>'}</div>`)}
  const cr=cols.map((c,i)=>`<a data-bxj="${i}">${esc(c.n)}</a>`).join(' › ');
  w.innerHTML=`<div class="bddbar"><button class="btn" data-bxb ${cols.length>1?'':'disabled'}>← 뒤로</button><button class="btn" data-bxh ${cols.length>1?'':'disabled'}>처음으로</button><div class="bdcr">${BY}년 › ${cr}</div></div><div class="bdcs">${html.join('')}</div>`;
  const cs=w.querySelector('.bdcs');requestAnimationFrame(()=>cs.scrollTo({left:cs.scrollWidth,behavior:anim?'smooth':'auto'}));
  w.querySelectorAll('[data-bxi]').forEach(e=>e.onclick=async()=>{const[i,j]=e.dataset.bxi.split(':').map(Number);const k=(await bxKids(cols[i]))[j];BXP=cols.slice(0,i+1).concat(k);e.querySelector('.bdi2 b').textContent='여는 중…';bxDraw(1)});
  w.querySelectorAll('[data-bxj]').forEach(e=>e.onclick=()=>{BXP=cols.slice(0,+e.dataset.bxj+1);bxDraw()});
  const bb=w.querySelector('[data-bxb]');if(bb)bb.onclick=()=>{BXP=cols.slice(0,-1);bxDraw()};const bh=w.querySelector('[data-bxh]');if(bh)bh.onclick=()=>{BXP=cols.slice(0,1);bxDraw()}}
async function bxOpen(step){try{if(step==='tx'&&BY>=2007)await bxLoad('tax')}catch(e){}
  const root=step==='gdp'?bxGdpTree(BY):step==='tx'?(BXC.tax&&BY>=2007?bxTaxTree(BY):{n:'들어온 돈 (세금)',v:bxTax(BY)?bxTax(BY).v:null,src:'wbt',d:'세목별(소득세·법인세 등) 공식 자료는 열린재정에 2007년부터 있어요. 그 전은 세계은행 중앙정부 세수 합계만 있어요.',c:[]}):bxSpendTree(BY);
  BXP=[root];document.querySelectorAll('.bx3 .bxk').forEach(e=>e.classList.toggle('on',e.dataset.bxs===step));await bxDraw(1);const w=document.getElementById('bxd');if(w)w.scrollIntoView({behavior:'smooth',block:'nearest'})}
/* ---- 그래프 ---- */
let BXLOG=1;
function bxChart(el,series,o){const W=900,H=o.h||240,L=56,R=12,T=14,B=26;const xs=series.flatMap(s=>s.pts.map(p=>p[0])),ys=series.flatMap(s=>s.pts.map(p=>p[1])).filter(v=>v>0);if(!xs.length)return;
  const x0=o.x0||Math.min(...xs),x1=o.x1||Math.max(...xs);const lg=o.log;let y0=lg?Math.pow(10,Math.floor(Math.log10(Math.min(...ys)))):0,y1=Math.max(...ys)*1.05;if(lg)y1=Math.pow(10,Math.ceil(Math.log10(y1)));
  const X=v=>L+(v-x0)/(x1-x0)*(W-L-R),Y=v=>lg?T+(1-(Math.log10(v)-Math.log10(y0))/(Math.log10(y1)-Math.log10(y0)))*(H-T-B):T+(1-(v-y0)/(y1-y0))*(H-T-B);
  const ticks=lg?Array.from({length:Math.round(Math.log10(y1/y0))+1},(_,i)=>y0*Math.pow(10,i)):Array.from({length:5},(_,i)=>y0+(y1-y0)*i/4);
  const fy=v=>o.pct?v.toFixed(0)+'%':v>=1?(v>=100?Math.round(v).toLocaleString():(+v.toFixed(1)).toString())+'조':(v*1e4>=1?Math.round(v*1e4)+'억':v);
  let g=ticks.map(t=>`<line x1="${L}" x2="${W-R}" y1="${Y(t)}" y2="${Y(t)}" stroke="#e8edf5"/><text x="${L-6}" y="${Y(t)+4}" text-anchor="end" font-size="11" fill="#778">${fy(t)}</text>`).join('');
  for(let yr=Math.ceil(x0/10)*10;yr<=x1;yr+=10)g+=`<text x="${X(yr)}" y="${H-8}" text-anchor="middle" font-size="11" fill="#778">${yr}</text>`;
  if(BY>=x0&&BY<=x1)g+=`<line x1="${X(BY)}" x2="${X(BY)}" y1="${T}" y2="${H-B}" stroke="#1f6bff" stroke-dasharray="4 3"/><text x="${X(BY)}" y="${T+10}" font-size="12" fill="#1f6bff" text-anchor="${X(BY)>W-80?'end':'start'}" dx="${X(BY)>W-80?-4:4}">${BY}</text>`;
  for(const s of series){const p=s.pts.filter(q=>q[1]>0||!lg);if(!p.length)continue;const segs=[];let cur=[];p.forEach((q,i)=>{if(i&&q[0]-p[i-1][0]>1){segs.push(cur);cur=[]}cur.push(q)});segs.push(cur);
    for(const sg of segs)g+=`<path d="${sg.map((q,i)=>(i?'L':'M')+X(q[0]).toFixed(1)+' '+Y(q[1]).toFixed(1)).join('')}" fill="none" stroke="${s.c}" stroke-width="2.2" ${s.dash?'stroke-dasharray="5 4"':''}/>`;
    const hit=p.find(q=>q[0]===BY);if(hit)g+=`<circle cx="${X(hit[0])}" cy="${Y(hit[1])}" r="4.5" fill="${s.c}"/>`;
    const est=p.filter(q=>q[2]);if(est.length)g+=`<path d="${[p.filter(q=>!q[2]).pop()].concat(est).filter(Boolean).map((q,i)=>(i?'L':'M')+X(q[0]).toFixed(1)+' '+Y(q[1]).toFixed(1)).join('')}" fill="none" stroke="#fff" stroke-width="2.6" stroke-dasharray="3 4"/>`}
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" class="bxsvg">${g}<rect x="${L}" y="${T}" width="${W-L-R}" height="${H-T-B}" fill="transparent" class="bxhit"/></svg><div class="bxleg">${series.map(s=>`<span><i style="background:${s.c}"></i>${esc(s.n)}${s.cur!=null?` <b>${s.cur}</b>`:''}</span>`).join('')}</div>`;
  el.querySelector('.bxhit').onclick=ev=>{const r=ev.target.getBoundingClientRect();const v=x0+(ev.clientX-r.left)/r.width*(x1-x0);bxSetY(Math.max(1960,Math.min(2027,Math.round(v))))}}
function bxSeries(){const yrs=[];for(let y=1960;y<=2027;y++)yrs.push(y);const j=v=>v/1e4;
  const gd=yrs.map(y=>{const g=bxGdp(y);return g?[y,j(g.v),g.est]:null}).filter(Boolean),tx=yrs.map(y=>{const t=bxTax(y);return t?[y,j(t.v)]:null}).filter(Boolean),sp=yrs.map(y=>{const s=bxSpend(y);return s?[y,j(s.v)]:null}).filter(Boolean);return{gd,tx,sp}}
function bxCharts(){const c1=document.getElementById('bxc1'),c2=document.getElementById('bxc2'),c3=document.getElementById('bxc3');if(!c1)return;const{gd,tx,sp}=bxSeries();const at=(a)=>{const h=a.find(q=>q[0]===BY);return h?(h[1]>=1?(+h[1].toFixed(1)).toLocaleString()+'조':Math.round(h[1]*1e4)+'억'):null};
  bxChart(c1,[{n:'① 번 돈 (GDP)',c:'#1f6bff',pts:gd,cur:at(gd)},{n:'② 들어온 돈 (세금)',c:'#14a06b',pts:tx,cur:at(tx)},{n:'③ 쓴 돈 (정부 지출)',c:'#f08a24',pts:sp,cur:at(sp)}],{log:BXLOG,x0:1960,x1:2027});
  const r=(a)=>a.map(q=>{const g=gd.find(z=>z[0]===q[0]);return g?[q[0],q[1]/g[1]*100]:null}).filter(Boolean);const rt=r(tx),rs=r(sp);const at2=a=>{const h=a.find(q=>q[0]===BY);return h?h[1].toFixed(1)+'%':null};
  bxChart(c2,[{n:'세금 ÷ 번 돈',c:'#14a06b',pts:rt,cur:at2(rt)},{n:'정부 지출 ÷ 번 돈',c:'#f08a24',pts:rs,cur:at2(rs)}],{pct:1,h:200,x0:1960,x1:2027});
  if(c3){const yrs=Object.keys(BX.fld).map(Number);const top=[0,2,3,4,1,7];const col=['#1f6bff','#7a5cff','#14a06b','#e04b4b','#00a3c4','#f08a24'];bxChart(c3,top.map((i,k)=>({n:BXF[i],c:col[k],pts:yrs.map(y=>[y,BX.fld[y][i]]),cur:BX.fld[BY]?BX.fld[BY][i]+'조':null})),{h:220,x0:2007,x1:2026})}}
function bxSetY(y){BY=y;const s=document.getElementById('bx-y');if(s)s.value=y;bxCards();bxCharts();const on=document.querySelector('.bx3 .bxk.on');if(on)bxOpen(on.dataset.bxs);else{BXP=[];bxDraw()}}
function bxCards(){const el=document.getElementById('bx3');if(!el)return;const g=bxGdp(BY),t=bxTax(BY),s=bxSpend(BY);
  const card=(k,no,ttl,o,sub,src)=>`<div class="bxk" data-bxs="${k}"><div class="bxn">${no}</div><div class="bxt">${ttl}</div><div class="bxv">${o?bdWon(o.v):'자료 없음'}</div><div class="bxs">${sub}</div><div class="bxm">${src} · 눌러서 자세히 ›</div></div>`;
  el.innerHTML=card('gdp','①','번 돈 <small>나라 전체 (명목 GDP)</small>',g,g&&g.est?'추정 (국회예산정책처 성장률 적용)':'한국은행 국민계정','세계은행·한국은행')+'<div class="bxar">→<small>세금으로</small></div>'+
   card('tx','②','들어온 돈 <small>세금 (국세)</small>',t,t?`번 돈의 ${bxPct(t.v,g&&g.v)} · ${t.lab}`:'',t&&t.src==='tx'?'열린재정':'세계은행')+'<div class="bxar">→<small>예산으로</small></div>'+
   card('sp','③','쓴 돈 <small>정부 총지출</small>',s,s?`번 돈의 ${bxPct(s.v,g&&g.v)} · ${s.lab}`:'',s&&s.src==='wbx'?'세계은행':'열린재정');
  el.querySelectorAll('.bxk').forEach(e=>e.onclick=()=>bxOpen(e.dataset.bxs))}
function bxTop(){const ys=[];for(let y=2027;y>=1960;y--)ys.push(y);
  return `<div class="bxtop"><div class="bxyr"><b>연도</b><button class="btn" data-bxd="-1">◀</button><select id="bx-y">${ys.map(y=>`<option value="${y}"${y===BY?' selected':''}>${y}년${y===2027?' (예산)':y===2026?' (예산·추정)':''}</option>`).join('')}</select><button class="btn" data-bxd="1">▶</button><span class="meta">연도를 바꾸면 카드·그래프·자세히 보기가 같이 바뀌어요. 그래프를 눌러도 그 해로 가요.</span></div>
  <div id="bx3" class="bx3"></div><div id="bxd" class="bdd bxdd"></div>
  <h3 style="margin:16px 0 6px">1960년부터 지금까지 <small class="meta">단위 조 원 · 점선은 추정 · <a href="#" id="bx-log">${BXLOG?'일반 눈금으로 보기':'작은 해도 보이게(10배 눈금)'}</a></small></h3><div id="bxc1" class="bxch"></div>
  <h3 style="margin:14px 0 6px">번 돈에서 세금·지출이 차지하는 비율</h3><div id="bxc2" class="bxch"></div>
  <h3 style="margin:14px 0 6px">분야별로 쓴 돈 (2007~2026 본예산, 큰 6개 분야)</h3><div id="bxc3" class="bxch"></div>
  <details class="bxsrcs"><summary>자료 출처와 기준 (모두 공식 기관)</summary><ul class="ixlog">${Object.values(BXS).map(([t,u])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}<li>있는 해: 번 돈 1960~2025(2026·2027은 추정) · 세금·지출 합계 1972~ (2006년까지 세계은행, 2007년부터 열린재정) · 세목별·사업별 2007~2027 (2027은 정부안·예산).</li><li>세계은행 지출·세수는 IMF 정부재정통계 기준이라 우리 정부 "총지출"과 정의가 조금 달라요. 2012년 전후에 기준이 바뀌어 값이 한 번 뛰어요.</li></ul></details>
  <h3 style="margin:22px 0 6px;border-top:2px solid #e3e8f0;padding-top:14px">2027 예산 자세히 (국회 확정 보도 기준)</h3></div>`}
{const _r2=RENDER.budget;RENDER.budget=()=>{_r2();const b=document.getElementById('bd-b');if(!b||!IS_OWN())return;b.insertAdjacentHTML('afterbegin',bxTop());
  const sel=document.getElementById('bx-y');sel.onchange=()=>bxSetY(+sel.value);b.querySelectorAll('[data-bxd]').forEach(e=>e.onclick=()=>bxSetY(Math.max(1960,Math.min(2027,BY+(+e.dataset.bxd)))));
  document.getElementById('bx-log').onclick=e=>{e.preventDefault();BXLOG=BXLOG?0:1;e.target.textContent=BXLOG?'일반 눈금으로 보기':'작은 해도 보이게(10배 눈금)';bxCharts()};
  bxCards();bxCharts();bxLoad('tax').then(()=>{bxCards();bxCharts()}).catch(()=>{})}}
/* ===== 영어 약자 자동 풀이 시스템: 풀네임 · 한국어 · 설명. 대표가 항목별로 뺄 수 있음(settings/gloss.off) ===== */
