/* 바른몸 경제 보기 — 나라 경제 지표를 연도 하나로 연동해서 3초 요약 → 누를수록 자세히.
   데이터: econ/data.js (IMF WEO · 세계은행 WDI · FRED(OECD·BIS·IMF IFS·연준 원자료) · 한국은행). 모든 숫자에 출처 링크. */
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 나라 살림(budget.js)이 CRM 안에서 쓰던 이름들 */
const SHELL={},BIND={},RENDER={};const IS_OWN=()=>true;const ownOnly=()=>'';const LR_PARTS=[];

const EC=(()=>{
const NOW=new Date(),TY=NOW.getFullYear();
let Y=Math.min(TY,2030);const YMIN=1960,YMAX=2030;
const $=s=>document.querySelector(s);
const CN={KOR:'한국',USA:'미국',JPN:'일본',CHN:'중국',DEU:'독일',GBR:'영국',FRA:'프랑스',ITA:'이탈리아',CAN:'캐나다',AUS:'호주',IND:'인도',TWN:'대만',SGP:'싱가포르',VNM:'베트남',ADVEC:'선진국 평균',OED:'OECD 평균',WLD:'세계 평균',WEOWORLD:'세계 평균',OEMDC:'신흥·개도국 평균',ESP:'스페인',NLD:'네덜란드',CHE:'스위스',SWE:'스웨덴',NOR:'노르웨이',IDN:'인도네시아',BRA:'브라질',RUS:'러시아',MEX:'멕시코',SAU:'사우디아라비아',TUR:'튀르키예',POL:'폴란드',BEL:'벨기에',IRL:'아일랜드',ISR:'이스라엘',ARE:'아랍에미리트',THA:'태국',MYS:'말레이시아',PHL:'필리핀',NZL:'뉴질랜드',HKG:'홍콩',LUX:'룩셈부르크',QAT:'카타르',DNK:'덴마크',AUT:'오스트리아',FIN:'핀란드',PRT:'포르투갈',GRC:'그리스',ZAF:'남아프리카공화국',ARG:'아르헨티나',EGY:'이집트',NGA:'나이지리아',PAK:'파키스탄',BGD:'방글라데시',CHL:'칠레',COL:'콜롬비아',KAZ:'카자흐스탄',MAC:'마카오',ISL:'아이슬란드'};
const CCOL={KOR:'#1f6bff',USA:'#e04b4b',JPN:'#7a5cff',CHN:'#f08a24',DEU:'#14a06b',GBR:'#00a3c4',FRA:'#c2410c',ITA:'#65a30d',CAN:'#db2777',AUS:'#0891b2',IND:'#a16207',TWN:'#4338ca',SGP:'#0f766e',VNM:'#be123c',ADVEC:'#64748b',OED:'#64748b',WLD:'#111827',WEOWORLD:'#111827',OEMDC:'#94a3b8'};
const cname=c=>CN[c]||(window.CN_KO&&CN_KO[c])||(ED.names&&ED.names[c])||c;
const CMP0=['KOR','USA','JPN','CHN','DEU','WEOWORLD'];
const WBALL=['KOR','USA','JPN','CHN','DEU','GBR','FRA','ITA','CAN','AUS','IND','SGP','VNM','OED','WLD'],WB0=['KOR','USA','JPN','CHN','DEU','OED'];
const CMPALL=['KOR','USA','JPN','CHN','DEU','GBR','FRA','ITA','CAN','AUS','TWN','SGP','IND','VNM','ADVEC','WEOWORLD','OEMDC'];

/* ---------- 출처 ---------- */
const FREDO={QKRHAM770A:['BIS 민간부채 통계','가계부채 ÷ GDP (분기)'],QKRPAM770A:['BIS 민간부채 통계','민간(가계+기업) 부채 ÷ GDP (분기)'],RBKRBIS:['BIS 실효환율 통계','실질 실효환율, 2020년=100'],LREM64TTKRM156S:['OECD 주요경제지표(MEI)','고용률(15~64세)'],IRSTCI01KRM156N:['OECD 주요경제지표(MEI)','콜금리(은행끼리 하루 빌리는 금리)'],EXKOUS:['미국 연방준비제도 H.10 환율 통계','원/달러 현물 환율, 월평균'],SPASTT01KRM661N:['OECD 주요경제지표(MEI)','한국 전체 주가지수, 2015년=100 (코스피 흐름과 같음)'],IRLTLT01KRM156N:['OECD 주요경제지표(MEI)','국채 10년물 금리'],IR3TIB01KRM156N:['OECD 주요경제지표(MEI)','3개월 금리(CD 91일물 기준)'],QKRN628BIS:['BIS 주거용 부동산 가격 통계','집값 지수(명목), 2010년=100'],QKRR628BIS:['BIS 주거용 부동산 가격 통계','집값 지수(물가 뺀 실질), 2010년=100'],INTDSRKRM193N:['IMF 국제금융통계(IFS)','예금 금리']};
const IMFC={NGDP_RPCH:1,PCPIPCH:1,LUR:1,BCA_NGDPD:1,GGXWDG_NGDP:1,NGDPDPC:1,NGDPD:1,GGXCNL_NGDP:1,PPPPC:1,LP:1,PPPSH:1};
function srcOf(s){if(!s)return null;const[t,code]=s.split(':');
  if(t==='imf')return[`IMF 세계경제전망(WEO) ${weoEd()} — ${ED.imf[code]?ED.imf[code].l:code}`,`https://www.imf.org/external/datamapper/${code}@WEO/KOR`];
  if(t==='wb')return[`세계은행 WDI — ${ED.wb[code]?ED.wb[code].n:code}${ED.wb[code]&&ED.wb[code].lu?` (갱신 ${ED.wb[code].lu})`:''}`,`https://data.worldbank.org/indicator/${code}?locations=KR`];
  if(t==='fred')return[`${(FREDO[code]||[''])[0]} — ${(FREDO[code]||['',''])[1]} (FRED ${code})`,`https://fred.stlouisfed.org/series/${code}`];
  if(t==='yh')return[`Yahoo Finance 월별 시세 — ${(YN[code]||[code])[0]} (원자료 ${/K[SQ]/.test(code)?'한국거래소':'각국 거래소'})`,`https://finance.yahoo.com/quote/${encodeURIComponent(code)}`];
  if(t==='bok')return['한국은행 「기준금리 추이」 (변경일 목록)','https://www.bok.or.kr/portal/singl/baseRate/list.do?dataSeCd=01&menuNo=200643'];
  return null}
const weoEd=()=>{const s=Object.values(ED.imf)[0];const m=s&&/\(([^)]+)\)/.exec(s.s||'');return m?m[1].replace('October','10월').replace('April','4월'):'최신판'};
const srcA=s=>{const x=srcOf(s);return x?`<a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])} ↗</a>`:''};

/* ---------- 값 꺼내기 ---------- */
const imfv=(k,c,y)=>{const s=ED.imf[k];const v=s&&s.d[c]&&s.d[c][y];return v==null||v===''?null:+v};
const wbv=(k,y)=>{const s=ED.wb[k];return s&&s.d[y]!=null?+s.d[y]:null};
const wbcv=(k,c,y)=>{const s=ED.wbc&&ED.wbc[k];const v=s&&s[c]&&s[c][y];return v==null?null:+v};
function pickWb(k,y,c){if(c&&c!=='KOR'){const v=wbcv(k,c,y);return v==null?null:G('wb:'+k,v)}const b=wbv(k,y);return b==null?null:G('wb:'+k,b)}
const fav=(k,y)=>{const a=ED.fa[k]&&ED.fa[k][y];return a?{v:a[0],n:a[1]}:null};
const IMF_EST=2026; /* IMF 2026년 10월판: 2026년부터 추정·전망 */
const BOK=(ED.bok||[]).slice().sort((a,b)=>a[0]<b[0]?-1:1);
/* 한국은행 금통위(기준금리 결정) 날짜 — 2026: 한국은행 홈페이지, 2027: 한국은행 발표(SBS Biz 2026.10.29 보도) */
const MTG=['2026-01-15','2026-02-26','2026-04-10','2026-05-28','2026-07-16','2026-08-27','2026-10-22','2026-11-26','2027-01-14','2027-02-25','2027-04-09','2027-05-27','2027-07-15','2027-08-26','2027-10-15','2027-11-25'];
const MTGS=['한국은행 「통화정책방향 결정회의 일정」','https://www.bok.or.kr/portal/singl/crncyPolicyDrcMtg/listYear.do?mtgSe=A&menuNo=200755'],MTGS2=['SBS Biz 「한은, 내년 첫 금리 결정 1월 14일…금통위 일정 확정」 (2026.10.29)','https://biz.sbs.co.kr/amp/article/20000343023'];
function nextMtg(){const t=NOW.toISOString().slice(0,10);const n=MTG.find(d=>d>=t);if(!n)return null;const dd=Math.round((new Date(n)-new Date(t))/864e5);return{d:n,dd}}
const mtgTxt=()=>{const n=nextMtg();if(!n)return'';const[y,m,d]=n.d.split('-');return`다음 기준금리 결정 <b>${+y}년 ${+m}월 ${+d}일</b> (${n.dd===0?'오늘':'D-'+n.dd})`};
function bokAt(dt){let v=null;for(const[d,r]of BOK){if(d<=dt)v=r;else break}return v}
function bokYear(y){if(y<1999)return null;const end=y>=TY?NOW.toISOString().slice(0,10):y+'-12-31';return bokAt(end)}
const G=(src,v,o)=>v==null?null:Object.assign({v,src},o||{});
function pickImfWb(ik,wk,y,c,scale){c=c||'KOR';const a=imfv(ik,c,y);if(a!=null)return G('imf:'+ik,a,{est:y>=IMF_EST});if(c==='KOR'&&wk){const b=wbv(wk,y);if(b!=null)return G('wb:'+wk,scale?b*scale:b)}return null}
function pickFred(fk,y,wk){const a=fav(fk,y);if(a)return G('fred:'+fk,a.v,{part:a.n<(fk.startsWith('Q')?4:12)?a.n:0,q:fk.startsWith('Q')});if(wk){const b=wbv(wk,y);if(b!=null)return G('wb:'+wk,b)}return null}

/* ---------- 지표 목록: 이름 · 쉬운 설명 · 좋은 방향 · 연결 ---------- */
const GR=[['경기','나라가 얼마나 벌고 일자리는 어떤가'],['돈의 값','물가·금리·환율'],['자산','주가·집값·국채'],['나라 살림','빚과 적자'],['사람','인구·출산·고령화'],['산업·무역','무엇으로 버나']];
const I=[
 {k:'gdpg',g:0,n:'경제성장률',sub:'실질 GDP 성장률',u:'%',dp:1,good:1,cmp:'NGDP_RPCH',d:'나라 전체가 번 돈(물가 오른 만큼 뺀 것)이 1년 전보다 몇 % 늘었나. 보통 한국은 2% 안팎이면 "평범", 1% 아래면 "부진", 3% 넘으면 "좋음".',get:(y,c)=>pickImfWb('NGDP_RPCH','NY.GDP.MKTP.KD.ZG',y,c),rel:['unemp','exp','stock','cpi','rate']},
 {k:'emp',g:0,n:'고용률',sub:'15~64세 중 일하는 사람',u:'%',dp:1,good:1,d:'일할 나이(15~64세) 100명 중 실제로 일하는 사람 수. 실업률보다 일자리 상황을 더 정확히 보여 줘요.',get:y=>pickFred('LREM64TTKRM156S',y),rel:['unemp','gdpg']},
 {k:'unemp',g:0,n:'실업률',sub:'일하려는 사람 중 일 못 구한 비율',u:'%',dp:1,good:-1,cmp:'LUR',d:'일할 생각이 있는 사람 100명 중 일자리를 못 구한 사람 수. 낮을수록 좋아요.',get:(y,c)=>pickImfWb('LUR','SL.UEM.TOTL.ZS',y,c),rel:['gdpg','cpi','old']},
 {k:'gdppc',g:0,n:'1인당 GDP',sub:'국민 1명이 번 돈 (달러)',u:'$',dp:0,good:1,cmp:'NGDPDPC',d:'나라 전체가 번 돈을 인구로 나눈 것. 달러로 바꿔서 나라끼리 비교해요. 환율이 오르면(원화 약세) 달러로는 줄어 보여요.',get:(y,c)=>pickImfWb('NGDPDPC','NY.GDP.PCAP.CD',y,c),rel:['fx','gdpg','pop']},
 {k:'gdpusd',g:0,n:'GDP 규모',sub:'나라 전체가 번 돈 (달러)',u:'억$',dp:0,good:1,cmp:'NGDPD',d:'한 해 나라 안에서 새로 만든 물건·서비스 값을 모두 더한 것. 세계 순위를 같이 봐요.',get:(y,c)=>{const r=pickImfWb('NGDPD','NY.GDP.MKTP.CD',y,c,1e-9);return r&&Object.assign(r,{v:r.v*10})},rel:['gdppc','fx','exp']},
 {k:'cpi',g:1,n:'물가상승률',sub:'소비자물가 CPI, 1년 전 대비',u:'%',dp:1,good:0,target:2,cmp:'PCPIPCH',d:'장바구니 물건값이 1년 전보다 몇 % 올랐나. 한국은행 목표는 2%. 너무 높으면 생활비 부담, 0 아래면 경기 침체 신호.',get:(y,c)=>pickImfWb('PCPIPCH','FP.CPI.TOTL.ZG',y,c),rel:['rate','fx','gdpg','house']},
 {k:'rate',g:1,n:'기준금리',sub:'한국은행이 정하는 금리 (연말)',u:'%',dp:2,good:0,d:'모든 금리의 기준. 물가가 많이 오르면 올리고, 경기가 나쁘면 내려요. 대출·예금 이자가 따라 움직여요. 1999년부터 지금 방식.',get:(y)=>{const v=bokYear(y);return v==null?null:G('bok',v,{note:y>=TY?'오늘 기준':'연말 기준'})},rel:['cpi','bond','house','fx','stock']},
 {k:'fx',g:1,n:'원/달러 환율',sub:'1달러 = 몇 원 (연평균)',u:'원',dp:1,good:0,d:'1달러를 사려면 몇 원이 드나. 오르면 수입품·해외여행이 비싸지고 수출 기업은 유리해요.',get:y=>pickFred('EXKOUS',y,'PA.NUS.FCRF'),rel:['exp','ca','cpi','stock']},
 {k:'reer',g:1,n:'실질 실효환율',sub:'원화의 진짜 힘, 2020년=100',u:'',dp:1,good:0,d:'달러뿐 아니라 무역하는 모든 나라 돈과 비교하고 물가 차이까지 맞춘 원화 값. 100보다 낮으면 2020년보다 원화가 약해진 것(수출엔 유리, 수입품은 비쌈).',get:y=>pickFred('RBKRBIS',y),rel:['fx','exp','ca']},
 {k:'dep',g:1,n:'예금 금리',sub:'은행 예금 평균 금리',u:'%',dp:2,good:0,d:'은행에 맡기면 1년에 받는 이자율 평균.',get:y=>{const b=wbv('FR.INR.DPST',y);return b==null?null:G('wb:FR.INR.DPST',b)},rel:['rate','cpi']},
 {k:'lend',g:1,n:'대출 금리',sub:'은행 대출 평균 금리',u:'%',dp:2,good:-1,d:'은행에서 돈을 빌릴 때 1년에 내는 이자율 평균.',wcmp:'FR.INR.LEND',get:(y,c)=>pickWb('FR.INR.LEND',y,c),rel:['rate','house']},
 {k:'stock',g:2,n:'주가지수',sub:'한국 전체 주식, 2015년=100',u:'',dp:1,good:1,d:'우리나라 주식 전체 값의 흐름(OECD가 집계, 코스피와 같이 움직임). 2015년 평균을 100으로 놓고 몇 배인지.',get:y=>pickFred('SPASTT01KRM661N',y),rel:['gdpg','rate','fx','exp']},
 {k:'kospi',g:2,n:'코스피',sub:'한국 주식 대표 지수 (연평균)',u:'',dp:0,good:1,d:'유가증권시장 전체 주식값을 1980년 1월 4일=100으로 놓고 계산한 지수. 연평균값. 자세한 일별 차트는 "증권" 탭.',get:y=>{const a=yannual('^KS11',y);return a?G('yh:^KS11',a.v,{part:a.n<12&&y>=TY?a.n:0}):null},rel:['stock','gdpg','rate','fx']},
 {k:'spx',g:2,n:'미국 S&P 500',sub:'미국 대형주 지수 (연평균)',u:'',dp:0,good:1,d:'미국 대형주 500개 지수. 세계 주식시장의 기준.',get:y=>{const a=yannual('^GSPC',y);return a?G('yh:^GSPC',a.v,{part:a.n<12&&y>=TY?a.n:0}):null},rel:['kospi','fx']},
 {k:'house',g:2,n:'집값 지수',sub:'전국 주택, 2010년=100',u:'',dp:1,good:0,d:'우리나라 집값 평균 흐름(BIS가 한국부동산원 자료로 집계). 2010년을 100으로 놓고 비교. 아래 "실질"은 물가 오른 만큼 뺀 값.',get:y=>pickFred('QKRN628BIS',y),rel:['rate','lend','cpi']},
 {k:'housr',g:2,n:'실질 집값 지수',sub:'물가 뺀 집값, 2010년=100',u:'',dp:1,good:0,d:'집값에서 물가 상승분을 뺀 값. 이게 오르면 "물가보다 집값이 더 올랐다".',get:y=>pickFred('QKRR628BIS',y),rel:['house','cpi','rate']},
 {k:'bond',g:2,n:'국채 10년 금리',sub:'나라가 10년 빌릴 때 이자',u:'%',dp:2,good:0,d:'정부가 10년짜리로 돈을 빌릴 때 이자율. 시장이 보는 앞으로의 물가·성장 기대가 담겨요. 주택담보대출 금리의 바탕.',get:y=>pickFred('IRLTLT01KRM156N',y),rel:['rate','cpi','house']},
 {k:'r3m',g:2,n:'3개월 금리',sub:'CD 91일물',u:'%',dp:2,good:0,d:'은행끼리 3개월 빌려주는 금리. 기준금리를 거의 그대로 따라가요.',get:y=>pickFred('IR3TIB01KRM156N',y),rel:['rate','bond']},
 {k:'hdebt',g:3,n:'가계부채',sub:'가계 빚 ÷ GDP',u:'%',dp:1,good:-1,d:'집집마다 진 빚(주택담보대출·신용대출 등)을 모두 더해 나라가 1년 번 돈과 비교. 한국은 세계 최상위권이라 금리가 오르면 부담이 커요.',get:y=>pickFred('QKRHAM770A',y),rel:['rate','house','lend']},
 {k:'pdebt',g:3,n:'민간부채',sub:'가계+기업 빚 ÷ GDP',u:'%',dp:1,good:-1,d:'가계와 기업(금융회사 제외) 빚을 합친 것. 나라 빚(국가채무)과 따로 봐요.',get:y=>pickFred('QKRPAM770A',y),rel:['hdebt','rate']},
 {k:'debt',g:3,n:'국가채무',sub:'정부 빚 ÷ GDP',u:'%',dp:1,good:-1,cmp:'GGXWDG_NGDP',d:'중앙·지방정부 빚을 모두 더해 나라가 1년 번 돈과 비교한 것(IMF 일반정부 기준). 선진국 평균은 100%를 넘어요.',get:(y,c)=>pickImfWb('GGXWDG_NGDP','GC.DOD.TOTL.GD.ZS',y,c),rel:['bal','gdpg','bond']},
 {k:'bal',g:3,n:'재정수지',sub:'정부 수입 − 지출, GDP 대비',u:'%',dp:1,good:1,cmp:'GGXCNL_NGDP',d:'정부가 1년에 번 돈보다 더 썼으면 마이너스(적자). IMF 일반정부 기준.',get:(y,c)=>pickImfWb('GGXCNL_NGDP',null,y,c),rel:['debt','gdpg']},
 {k:'ca',g:5,n:'경상수지',sub:'해외와 거래해서 남은 돈, GDP 대비',u:'%',dp:1,good:1,cmp:'BCA_NGDPD',d:'수출·수입, 해외 투자 이자·배당 등 해외와 주고받은 돈의 차이. 플러스면 외국에서 번 돈이 더 많아요.',get:(y,c)=>pickImfWb('BCA_NGDPD','BN.CAB.XOKA.GD.ZS',y,c),rel:['exp','fx']},
 {k:'exp',g:5,n:'수출 비중',sub:'수출 ÷ GDP',u:'%',dp:1,good:0,d:'나라가 번 돈 중 수출이 차지하는 몫. 한국은 수출 의존이 큰 나라예요.',wcmp:'NE.EXP.GNFS.ZS',get:(y,c)=>pickWb('NE.EXP.GNFS.ZS',y,c),rel:['fx','ca','gdpg']},
 {k:'manuf',g:5,n:'제조업 비중',sub:'제조업 ÷ GDP',u:'%',dp:1,good:0,d:'공장에서 만드는 산업이 나라 경제에서 차지하는 몫.',wcmp:'NV.IND.MANF.ZS',get:(y,c)=>pickWb('NV.IND.MANF.ZS',y,c),rel:['exp','srv']},
 {k:'srv',g:5,n:'서비스업 비중',sub:'서비스업 ÷ GDP',u:'%',dp:1,good:0,d:'운동센터·병원·가게·금융 같은 서비스 산업의 몫.',wcmp:'NV.SRV.TOTL.ZS',get:(y,c)=>pickWb('NV.SRV.TOTL.ZS',y,c),rel:['manuf']},
 {k:'rnd',g:5,n:'R&D 투자',sub:'연구개발비 ÷ GDP',u:'%',dp:2,good:1,d:'나라 전체가 연구개발에 쓴 돈의 비율. 한국은 세계 최상위권.',wcmp:'GB.XPD.RSDV.GD.ZS',get:(y,c)=>pickWb('GB.XPD.RSDV.GD.ZS',y,c),rel:['manuf','gdpg']},
 {k:'pop',g:4,n:'인구',sub:'총인구',u:'만 명',dp:0,good:0,cmp:'LP',d:'우리나라에 사는 사람 수. 2020년 무렵부터 줄기 시작했어요.',get:(y,c)=>{const a=imfv('LP',c||'KOR',y);if(a!=null)return G('imf:LP',a*100,{est:y>=IMF_EST});if((c||'KOR')!=='KOR')return null;const b=wbv('SP.POP.TOTL',y);return b==null?null:G('wb:SP.POP.TOTL',b/1e4)},rel:['tfr','old','gdppc']},
 {k:'tfr',g:4,n:'합계출산율',sub:'여성 1명이 평생 낳는 아이 수',u:'명',dp:2,good:1,d:'인구가 줄지 않으려면 2.1명이 필요해요. 한국은 세계 최저 수준.',wcmp:'SP.DYN.TFRT.IN',get:(y,c)=>pickWb('SP.DYN.TFRT.IN',y,c),rel:['pop','old']},
 {k:'old',g:4,n:'65세 이상 비중',sub:'노인 인구 ÷ 전체',u:'%',dp:1,good:0,d:'14%를 넘으면 "고령사회", 20%를 넘으면 "초고령사회". 재활·건강관리 수요와 바로 이어져요.',wcmp:'SP.POP.65UP.TO.ZS',get:(y,c)=>pickWb('SP.POP.65UP.TO.ZS',y,c),rel:['hx','tfr','le']},
 {k:'le',g:4,n:'기대수명',sub:'태어난 아기가 평균 몇 살까지',u:'세',dp:1,good:1,d:'지금 태어난 아기가 평균적으로 살 것으로 보는 나이.',wcmp:'SP.DYN.LE00.IN',get:(y,c)=>pickWb('SP.DYN.LE00.IN',y,c),rel:['old','hx']},
 {k:'hx',g:4,n:'의료비 지출',sub:'나라 전체 의료비 ÷ GDP',u:'%',dp:1,good:0,d:'병원·약·건강관리에 쓴 돈이 나라 전체 번 돈에서 차지하는 몫(정부+개인).',wcmp:'SH.XPD.CHEX.GD.ZS',get:(y,c)=>pickWb('SH.XPD.CHEX.GD.ZS',y,c),rel:['old','le']}
];
const IK=Object.fromEntries(I.map(x=>[x.k,x]));
const SHOW_HOME=['gdpg','unemp','emp','gdppc','gdpusd','cpi','rate','fx','bond','kospi','spx','house','debt','bal','hdebt','pop','tfr','old','hx','ca','exp','manuf','rnd'];

/* ---------- 숫자 표시 ---------- */
const nf=(v,dp)=>v==null?'—':(+v).toLocaleString('ko-KR',{minimumFractionDigits:dp,maximumFractionDigits:dp});
function fmt(x,v){if(v==null)return'—';if(x.u==='$')return'$'+nf(v,0);if(x.u==='억$'){return v>=10000?nf(v/10000,2)+'조 달러':nf(v,0)+'억 달러'}if(x.u==='만 명')return nf(Math.round(v),0)+'만 명';return nf(v,x.dp)+(x.u==='%'?'%':x.u?' '+x.u:'')}
const fmtShort=(x,v)=>{if(v==null)return'—';if(x.u==='$')return'$'+nf(v,0);if(x.u==='억$')return nf(v/10000,2)+'조$';if(x.u==='만 명')return nf(v,0)+'만';return nf(v,x.dp)+(x.u==='%'?'%':'')};
function won(v){/* 원 → "1억 2,345만 원" */if(v==null)return'—';v=Math.round(v);const j=Math.floor(v/1e12),e=Math.floor(v%1e12/1e8),m=Math.floor(v%1e8/1e4);return[(j?j.toLocaleString()+'조':''),(e?e.toLocaleString()+'억':''),(m?m.toLocaleString()+'만':'')].filter(Boolean).join(' ')+' 원'}
function band(x,r){/* 전망 값의 범위: 지난 20년 실제 연간 변화 폭(표준편차) × √(몇 년 앞) */if(!r||!r.est)return null;const p=series(x,'KOR',IMF_EST-21,IMF_EST-1).filter(q=>!q[2]);if(p.length<8)return null;const pct=x.u==='%';const ch=[];for(let i=1;i<p.length;i++)ch.push(pct?p[i][1]-p[i-1][1]:Math.log(p[i][1]/p[i-1][1]));const m=ch.reduce((a,b)=>a+b,0)/ch.length,sd=Math.sqrt(ch.reduce((a,b)=>a+(b-m)**2,0)/(ch.length-1));const h=r.y-IMF_EST+1,w=sd*Math.sqrt(h)*0.674;/* 0.674 = 가운데 50% */const w2=sd*Math.sqrt(h)*1.282;/* 가운데 80% */
  return pct?{lo:r.v-w,hi:r.v+w,lo2:r.v-w2,hi2:r.v+w2,sd,n:p.length,h}:{lo:r.v*Math.exp(-w),hi:r.v*Math.exp(w),lo2:r.v*Math.exp(-w2),hi2:r.v*Math.exp(w2),sd,n:p.length,h}}
function delta(x,a,b){if(a==null||b==null)return'';const pct=['%'].includes(x.u);const d=pct?a-b:(a/b-1)*100;const s=d>0.0001?'+':d<-0.0001?'':'±';const cls=x.good===0?(Math.abs(d)<0.05?'eq':'eq'):(d*x.good>0?'good':d*x.good<0?'bad':'eq');return`<span class="${cls}">${d>0?'▲':d<0?'▼':'–'} ${s}${pct?nf(d,x.dp>1?2:1)+'%p':nf(d,1)+'%'}</span>`}
function val(x,y,c){const r=x.get(y,c);if(r)return Object.assign({y},r);return null}
function valNear(x,y,c){/* 그해 값이 없으면 가장 가까운 이전 해 */for(let k=y;k>=y-6&&k>=YMIN;k--){const r=val(x,k,c);if(r)return r}return null}
function series(x,c,y0,y1){const p=[];for(let y=y0||YMIN;y<=(y1||YMAX);y++){const r=val(x,y,c);if(r)p.push([y,r.v,r.est||r.part?1:0])}return p}
const yLab=r=>r.est?'IMF 전망':r.part?`${r.part}${r.q?'분기':'개월'} 평균`:'';

/* ---------- 큰 사건 (그래프에 표시) ---------- */
const EV=[[1973,'1차 석유 파동','기름값이 4배로 뛰어 물가가 크게 오름'],[1979,'2차 석유 파동','물가 급등, 1980년 마이너스 성장'],[1988,'서울 올림픽',''],[1997,'외환위기(IMF 구제금융)','달러가 바닥나 IMF에서 돈을 빌림. 1998년 성장 −5%, 환율 2배'],[2008,'세계 금융위기','미국 리먼 브러더스 파산. 기준금리 5.25%→2%'],[2020,'코로나19','성장 −0.7%, 기준금리 0.5%로 역대 최저'],[2022,'물가 급등·금리 인상','물가 5.1%, 기준금리 1%→3.5%']];
/* ---------- 그래프 (SVG, 마우스 올리면 값, 누르면 그 해로) ---------- */
function chart(el,S,o){o=o||{};const W=o.w||900,H=o.h||260,L=58,R=14,T=16,B=26;const all=S.filter(s=>!s.off).flatMap(s=>s.pts);if(!all.length){el.innerHTML='<div class="meta" style="padding:20px">이 기간 자료가 없어요.</div>';return}
  const x0=o.x0??Math.min(...all.map(p=>p[0])),x1=o.x1??Math.max(...all.map(p=>p[0]));let ys=all.map(p=>p[1]);let y0=Math.min(...ys),y1=Math.max(...ys);if(o.zero!==false&&y0>0&&y0<(y1-y0)*0.6)y0=0;if(y0===y1){y0-=1;y1+=1}const pad=(y1-y0)*0.08;y1+=pad;if(y0<0||o.zero===false)y0-=pad;
  const X=v=>L+(v-x0)/(x1-x0||1)*(W-L-R),Yf=v=>T+(1-(v-y0)/(y1-y0))*(H-T-B);
  const nt=5,step=niceStep((y1-y0)/nt),ticks=[];for(let t=Math.ceil(y0/step)*step;t<=y1;t+=step)ticks.push(+t.toFixed(10));
  const fy=o.fy||(v=>nf(v,step<1?1:0));
  let g=ticks.map(t=>`<line x1="${L}" x2="${W-R}" y1="${Yf(t)}" y2="${Yf(t)}" stroke="${t===0?'#b8c2d4':'#edf1f7'}"/><text x="${L-6}" y="${Yf(t)+4}" text-anchor="end" font-size="11" fill="#778">${fy(t)}</text>`).join('');
  const span=x1-x0;if(span<3){const ms=[1,2,3,6].find(k=>span*12/k<=8)||12;const m0=Math.ceil(x0*12/ms-1e-9)*ms;for(let mm=m0;mm/12<=x1+1e-9;mm+=ms){const v=mm/12,yy=Math.floor(v+1e-9),mo=Math.round((v-yy)*12)+1;g+=`<text x="${X(v)}" y="${H-8}" text-anchor="middle" font-size="11" fill="#778">${mo===1?yy+'.1':String(yy).slice(2)+'.'+mo}</text>`}}else{const xs=span>40?10:span>15?5:span>6?2:1;for(let yr=Math.ceil(x0/xs)*xs;yr<=x1;yr+=xs)g+=`<text x="${X(yr)}" y="${H-8}" text-anchor="middle" font-size="11" fill="#778">${Math.floor(yr)}</text>`}
  if(o.band)g+=`<rect x="${L}" width="${W-L-R}" y="${Yf(o.band[1])}" height="${Math.abs(Yf(o.band[0])-Yf(o.band[1]))}" fill="#e8f5ee" opacity=".7"/><text x="${W-R-4}" y="${Yf(o.band[1])+12}" text-anchor="end" font-size="11" fill="#11875d">${esc(o.bandL||'')}</text>`;
  if(o.est!=null&&o.est<=x1)g+=`<rect x="${X(Math.max(o.est-0.5,x0))}" y="${T}" width="${X(x1)-X(Math.max(o.est-0.5,x0))}" height="${H-T-B}" fill="#fff7ed"/><text x="${X(Math.max(o.est-0.5,x0))+4}" y="${T+11}" font-size="11" fill="#b45309">전망</text>`;
  if(o.ev)for(const[ey,en]of EV)if(ey>=x0&&ey<=x1)g+=`<line x1="${X(ey)}" x2="${X(ey)}" y1="${T}" y2="${H-B}" stroke="#c7cfdd" stroke-dasharray="2 3"/><text x="${X(ey)+3}" y="${H-B-4}" font-size="10" fill="#8a94a6" transform="rotate(-90 ${X(ey)+3} ${H-B-4})">${esc(en)}</text>`;
  if(o.sel!=null&&o.sel>=x0&&o.sel<=x1)g+=`<line x1="${X(o.sel)}" x2="${X(o.sel)}" y1="${T}" y2="${H-B}" stroke="#1f6bff" stroke-dasharray="4 3"/>`;
  for(const s of S){if(s.off||!s.pts.length)continue;const p=s.pts;let d='';p.forEach((q,i)=>{const gap=i&&q[0]-p[i-1][0]>(o.gapX||1.01);if(o.step&&i&&!gap)d+=`H${X(q[0]).toFixed(1)}V${Yf(q[1]).toFixed(1)}`;else d+=(i&&!gap?'L':'M')+X(q[0]).toFixed(1)+' '+Yf(q[1]).toFixed(1)});
    if(o.step&&p.length)d+=`H${X(x1).toFixed(1)}`;
    g+=`<path d="${d}" fill="none" stroke="${s.c}" stroke-width="${s.w||2.2}" ${s.dash?'stroke-dasharray="5 4"':''} stroke-linejoin="round"/>`;
    if(o.sel!=null){const h=p.find(q=>Math.abs(q[0]-o.sel)<0.01);if(h)g+=`<circle cx="${X(h[0])}" cy="${Yf(h[1])}" r="4.5" fill="${s.c}" stroke="#fff" stroke-width="1.5"/>`}}
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}">${g}<line class="hl" x1="0" x2="0" y1="${T}" y2="${H-B}" stroke="#14295a" stroke-width="1" opacity="0"/><rect x="${L}" y="${T}" width="${W-L-R}" height="${H-T-B}" fill="transparent" style="cursor:crosshair"/></svg><div class="tip"></div>${o.noLeg?'':`<div class="leg">${S.map((s,i)=>`<span data-li="${i}" class="${s.off?'off':''}"><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join('')}</div>`}`;
  const svg=el.querySelector('svg'),hit=svg.querySelector('rect:last-of-type'),tip=el.querySelector('.tip'),hl=svg.querySelector('.hl');
  const near=ev=>{const r=svg.getBoundingClientRect(),sx=(ev.clientX-r.left)/r.width*W;let v=x0+(sx-L)/(W-L-R)*(x1-x0);return{v,r,sx}};
  hit.onmousemove=ev=>{const{v,r,sx}=near(ev);const rows=S.filter(s=>!s.off).map(s=>{let b=null,bd=1e9;for(const q of s.pts){const dd=Math.abs(q[0]-v);if(dd<bd){bd=dd;b=q}}return b&&bd<=(o.snap||0.6)?[s,b]:null}).filter(Boolean);if(!rows.length){tip.style.display='none';return}
    const xx=rows[0][1][0];hl.setAttribute('x1',X(xx));hl.setAttribute('x2',X(xx));hl.setAttribute('opacity',.4);
    tip.innerHTML=`<b>${o.xl?o.xl(xx):xx+'년'}</b><br>`+rows.map(([s,q])=>`<span style="color:${s.c}">●</span> ${esc(s.n)}: <b>${o.fv?o.fv(q[1]):nf(q[1],2)}</b>${q[2]?' <i>(전망·일부)</i>':''}`).join('<br>');tip.style.display='block';const px=sx/W*r.width;tip.style.left=Math.min(px+14,r.width-tip.offsetWidth-4)+'px';tip.style.top='10px'};
  hit.onmouseleave=()=>{tip.style.display='none';hl.setAttribute('opacity',0)};
  if(o.pick)hit.onclick=ev=>{const{v}=near(ev);o.pick(Math.round(v))};
  el.querySelectorAll('[data-li]').forEach(e=>e.onclick=()=>{S[+e.dataset.li].off=!S[+e.dataset.li].off;chart(el,S,o)})}
function niceStep(r){const p=Math.pow(10,Math.floor(Math.log10(r||1))),f=r/p;return(f<1.5?1:f<3?2:f<7?5:10)*p}
function spark(x,y){const p=series(x,'KOR',y-19,y);if(p.length<2)return'';const W=180,H=34,xs=p.map(q=>q[0]),vs=p.map(q=>q[1]),a=Math.min(...vs),b=Math.max(...vs),X=v=>(v-(y-19))/19*W,Yf=v=>H-2-(v-a)/((b-a)||1)*(H-4);
  return`<svg class="tsp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${p.map((q,i)=>(i?'L':'M')+X(q[0]).toFixed(1)+' '+Yf(q[1]).toFixed(1)).join('')}" fill="none" stroke="#1f6bff" stroke-width="1.6"/><circle cx="${X(p.at(-1)[0])}" cy="${Yf(p.at(-1)[1])}" r="2.5" fill="#1f6bff"/></svg>`}

/* ---------- 나라 순위 ---------- */
function rankWb(k,y){const L=WBALL.filter(c=>!['OED','WLD'].includes(c)).map(c=>[c,wbcv(k,c,y)]).filter(q=>q[1]!=null).sort((a,b)=>b[1]-a[1]);const i=L.findIndex(q=>q[0]==='KOR');return i<0||L.length<5?null:{r:i+1,n:L.length,L}}
function rankOf(ik,y,c){const s=ED.imf[ik];if(!s)return null;const L=Object.entries(s.d).filter(([k,v])=>/^[A-Z]{3}$/.test(k)&&!['ADVEC','OEMDC','WEOWORLD'].includes(k)&&ED.names[k]&&v[y]!=null).map(([k,v])=>[k,+v[y]]).sort((a,b)=>b[1]-a[1]);const i=L.findIndex(q=>q[0]===(c||'KOR'));return i<0?null:{r:i+1,n:L.length,L}}

/* ---------- 연결: 두 지표가 같이 움직였나 (상관계수) ---------- */
function corr(a,b){const A=new Map(series(a,'KOR',YMIN,Math.min(TY-1,YMAX)).filter(q=>!q[2]).map(q=>[q[0],q[1]]));const P=series(b,'KOR',YMIN,Math.min(TY-1,YMAX)).filter(q=>!q[2]&&A.has(q[0])).map(q=>[A.get(q[0]),q[1]]);if(P.length<8)return null;const n=P.length,mx=P.reduce((s,q)=>s+q[0],0)/n,my=P.reduce((s,q)=>s+q[1],0)/n;let sxy=0,sx=0,sy=0;for(const[x,y]of P){sxy+=(x-mx)*(y-my);sx+=(x-mx)**2;sy+=(y-my)**2}return{r:sxy/Math.sqrt(sx*sy),n}}
const corrWord=r=>{const a=Math.abs(r);return(a>=0.7?'강하게 ':a>=0.4?'꽤 ':a>=0.2?'약하게 ':'거의 따로 ')+(a<0.2?'움직였어요':r>0?'같은 방향으로 움직였어요':'반대 방향으로 움직였어요')};

/* ---------- 오른쪽으로 열리는 칸 (드릴다운) ---------- */
let DD=[];/* 각 칸 = {t:'ind'|'chart'|'cmp'|'table'|'rel'|'country', k, ...} */
function ddOpen(col,append){if(!append)DD=[col];else DD.push(col);ddDraw(1)}
function ddDraw(anim){const w=$('#dd');if(!w)return;if(!DD.length){w.innerHTML='';w.style.display='none';return}w.style.display='';
  const cr=DD.map((c,i)=>`<a data-ddj="${i}">${esc(ddTitle(c))}</a>`).join(' › ');
  w.innerHTML=`<div class="ddbar"><button class="btn" data-ddb ${DD.length>1?'':'disabled'}>← 뒤로</button><button class="btn" data-ddh ${DD.length>1?'':'disabled'}>처음으로</button><button class="btn" data-ddx>✕ 닫기</button><span class="ddcr">${Y}년 › ${cr}</span></div><div class="ddcs">${DD.map((c,i)=>`<div class="ddc${c.wide?' wide':''}${anim&&i===DD.length-1?' new':''}" data-ci="${i}">${ddBody(c,i)}</div>`).join('')}</div>`;
  DD.forEach((c,i)=>{const el=w.querySelector(`[data-ci="${i}"]`);ddBind(c,el,i)});
  const cs=w.querySelector('.ddcs');requestAnimationFrame(()=>cs.scrollTo({left:cs.scrollWidth,behavior:anim?'smooth':'auto'}));
  w.querySelectorAll('[data-ddj]').forEach(e=>e.onclick=()=>{DD=DD.slice(0,+e.dataset.ddj+1);ddDraw()});
  w.querySelector('[data-ddb]').onclick=()=>{DD.pop();ddDraw()};w.querySelector('[data-ddh]').onclick=()=>{DD=DD.slice(0,1);ddDraw()};w.querySelector('[data-ddx]').onclick=()=>{DD=[];ddDraw();document.querySelectorAll('.tile.on').forEach(t=>t.classList.remove('on'))};
  glaRun()}
function ddTitle(c){const x=IK[c.k];return c.t==='ind'?x.n:c.t==='chart'?'1960년부터 그래프':c.t==='cmp'?'나라끼리 비교':c.t==='table'?'연도별 표':c.t==='rel'?'같이 움직이는 지표':c.t==='country'?cname(c.c):''}
function optBtn(t,sub,attr,on){return`<button class="opt${on?' on':''}" ${attr}>${t} <span>${sub||''} ›</span></button>`}
function ddBody(c,i){const x=IK[c.k],nx=DD[i+1];
  if(c.t==='ind'){const r=valNear(x,Y),p=r?valNear(x,r.y-1):null,rk=x.cmp?rankOf(x.cmp,r?r.y:Y):x.wcmp&&r?rankWb(x.wcmp,r.y):null;
    const krw=x.k==='gdppc'&&r?(()=>{const f=valNear(IK.fx,r.y);return f?`<div class="meta">원화로 약 <b>${won(r.v*f.v)}</b> (그해 평균 환율 ${nf(f.v,1)}원 적용)</div>`:''})():'';
    const usdk=x.k==='gdpusd'&&r?(()=>{const f=valNear(IK.fx,r.y);return f?`<div class="meta">원화로 약 <b>${won(r.v*1e8*f.v)}</b> (평균 환율 ${nf(f.v,1)}원)</div>`:''})():'';
    const tgt=x.target!=null&&r?`<div class="meta">한국은행 물가 목표 ${x.target}% 와 차이: <b>${r.v-x.target>0?'+':''}${nf(r.v-x.target,1)}%p</b></div>`:'';
    const has=k=>nx&&nx.t===k;
    return`<div class="tn">${esc(x.sub)}</div><div class="big">${r?fmt(x,r.v):'자료 없음'} <small>${r?r.y+'년':''}${r&&yLab(r)?' · '+yLab(r):''}${r&&r.note?' · '+r.note:''}</small></div>
    ${r&&r.y!==Y?`<div class="meta">${Y}년 자료가 아직 없어서 가장 최근(${r.y}년) 값이에요.</div>`:''}
    ${p?`<div>전년(${p.y}년) ${fmt(x,p.v)} → ${delta(x,r.v,p.v)}</div>`:''}${(()=>{const b=band(x,r);return b?`<div class="exp" style="background:#fff7ed">📐 <b>전망 범위</b> (IMF 값 ${fmt(x,r.v)} 기준, ${b.h}년 앞): 가능성 50% 구간 <b>${fmt(x,b.lo)} ~ ${fmt(x,b.hi)}</b>, 80% 구간 ${fmt(x,b.lo2)} ~ ${fmt(x,b.hi2)}<br><small class="meta">계산: 지난 ${b.n}년 실제 값이 해마다 바뀐 폭(표준편차 ${x.u==='%'?nf(b.sd,2)+'%p':nf(b.sd*100,1)+'%'})을 앞으로 남은 햇수에 맞춰 넓힘. IMF가 낸 공식 범위가 아니라 우리 계산이고, 실제 값이 나오면 다시 좁혀져요.</small></div>`:''})()}${krw}${usdk}${tgt}
    ${rk?`<div class="meta" style="margin-top:4px">${rk.n>60?"세계 ":"주요 "}${rk.n}개 나라 중 높은 순서로 <b>${rk.r}위</b>${x.good===1?(rk.r/rk.n<=0.5?` (상위 ${Math.max(1,Math.round(rk.r/rk.n*100))}%)`:` (하위 ${Math.max(1,Math.round((rk.n-rk.r+1)/rk.n*100))}%)`):x.good===-1?` (낮을수록 좋은 지표)`:''}</div>`:''}
    <div class="exp">${esc(x.d)}</div>${(()=>{const e=EV.find(q=>Math.abs(q[0]-(r?r.y:Y))<=1&&q[2]);return e?`<div class="meta">📌 ${e[0]}년 ${esc(e[1])}: ${esc(e[2])}</div>`:''})()}
    ${optBtn('1960년부터 그래프로 보기','','data-go="chart"',has('chart'))}
    ${x.cmp||x.wcmp?optBtn('나라끼리 비교','미국·일본·중국…','data-go="cmp"',has('cmp')):''}
    ${optBtn('연도별 표 (정확한 숫자)','','data-go="table"',has('table'))}
    ${x.rel?optBtn('같이 움직이는 지표','연결 '+x.rel.length+'개','data-go="rel"',has('rel')):''}
    ${x.k==='rate'?`<div class="meta" style="margin-top:6px">🏦 ${mtgTxt()} · <a href="${MTGS[1]}" target="_blank" rel="noopener">한국은행 일정 ↗</a></div>`:''}<div class="src">출처: ${r?srcA(r.src):'—'}</div>`}
  if(c.t==='chart'){return`<h3 style="margin-top:0">${esc(x.n)} — 한국 ${YMIN}~${YMAX}</h3><div class="ch" id="ddch${i}"></div><div class="meta">그래프를 누르면 그 해로 바뀌어요. 주황 칸 = IMF 전망.</div>${x.k==='house'?`<div class="meta">함께: 물가 뺀 실질 집값</div>`:''}`}
  if(c.t==='cmp'){const ry=valNear(x,Y)?.y||Y;const rows=(x.cmp?CMPALL:WBALL).map(cc=>[cc,x.get(ry,cc)]).filter(q=>q[1]);const mx=Math.max(...rows.map(q=>Math.abs(q[1].v)));
    return`<h3 style="margin-top:0">${esc(x.n)} — 나라끼리 (${ry}년)</h3><div class="ch" id="ddch${i}"></div>
    <div class="tw" style="max-height:340px;margin-top:8px"><table class="t"><thead><tr><th>나라</th><th>${ry}년</th><th></th></tr></thead><tbody>${rows.sort((a,b)=>b[1].v-a[1].v).map(([cc,r])=>`<tr class="${cc==='KOR'?'me':''}${nx&&nx.c===cc?' sel':''}" data-cc="${cc}" style="cursor:pointer"><td>${esc(cname(cc))}</td><td>${fmt(x,r.v)}${r.est?' <span class="tag est">전망</span>':''}</td><td style="width:35%"><div class="bar${r.v<0?' neg':''}"><i style="width:${Math.abs(r.v)/mx*100}%"></i></div></td></tr>`).join('')}</tbody></table></div><div class="meta">나라를 누르면 그 나라의 ${ry}년 모습이 열려요.</div><div class="src">출처: ${x.cmp?srcA('imf:'+x.cmp):srcA('wb:'+x.wcmp)}</div>`}
  if(c.t==='table'){const p=series(x,'KOR').reverse();return`<h3 style="margin-top:0">${esc(x.n)} — 연도별</h3><div class="tw"><table class="t"><thead><tr><th>연도</th><th>값</th><th>전년 대비</th><th>출처</th></tr></thead><tbody>${p.map((q,j)=>{const pr=p[j+1];const r=val(x,q[0]);return`<tr class="${q[0]===Y?'sel':''}"><td>${q[0]}${q[2]?' <span class="tag est">'+esc(yLab(r))+'</span>':''}</td><td>${fmt(x,q[1])}</td><td>${pr?delta(x,q[1],pr[1]):''}</td><td class="meta" style="text-align:left">${esc((srcOf(r.src)||[''])[0].split(' — ')[0])}</td></tr>`}).join('')}</tbody></table></div>`}
  if(c.t==='rel'){const L=x.rel.map(k=>[IK[k],corr(x,IK[k])]).filter(q=>q[0]);return`<h3 style="margin-top:0">${esc(x.n)}와 같이 움직이는 지표</h3><div class="meta" style="margin-bottom:6px">실제 지난 자료로 계산한 상관계수 r (−1~+1). +1에 가까우면 같이 오르내리고, −1이면 반대. 같이 움직인다고 꼭 원인이라는 뜻은 아니에요.</div>
    ${L.map(([y,cr])=>`<button class="opt${nx&&nx.k===y.k&&nx.t==='ind'?' on':''}" data-rel="${y.k}"><b>${esc(y.n)}</b> <span>${cr?`r = ${cr.r>0?'+':''}${cr.r.toFixed(2)} (${cr.n}년)`:'겹치는 해 부족'} ›</span><br><small class="meta">${cr?corrWord(cr.r):''}</small></button>`).join('')}`}
  if(c.t==='country'){const ry=c.y;const L=I.filter(z=>z.cmp).map(z=>[z,z.get(ry,c.c),z.get(ry,'KOR')]);return`<h3 style="margin-top:0">${esc(cname(c.c))} — ${ry}년</h3><table class="t"><thead><tr><th>지표</th><th>${esc(cname(c.c))}</th><th>한국</th></tr></thead><tbody>${L.map(([z,a,b])=>`<tr><td>${esc(z.n)}</td><td>${a?fmt(z,a.v):'—'}</td><td>${b?fmt(z,b.v):'—'}</td></tr>`).join('')}</tbody></table><div class="src">출처: IMF 세계경제전망(WEO) ${esc(weoEd())}</div>`}
  return''}
function ddBind(c,el,i){const x=IK[c.k];
  el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{DD=DD.slice(0,i+1);DD.push({t:b.dataset.go,k:c.k,wide:b.dataset.go==='chart'||b.dataset.go==='cmp'});ddDraw(1)});
  el.querySelectorAll('[data-rel]').forEach(b=>b.onclick=()=>{DD=DD.slice(0,i+1);DD.push({t:'ind',k:b.dataset.rel});ddDraw(1)});
  el.querySelectorAll('[data-cc]').forEach(b=>b.onclick=()=>{DD=DD.slice(0,i+1);DD.push({t:'country',k:c.k,c:b.dataset.cc,y:valNear(x,Y)?.y||Y});ddDraw(1)});
  const ch=el.querySelector('#ddch'+i);if(!ch)return;
  if(c.t==='chart'){const S=[{n:'한국 '+x.n,c:'#1f6bff',pts:series(x,'KOR')}];if(x.k==='house')S.push({n:'실질 집값',c:'#14a06b',pts:series(IK.housr,'KOR'),dash:1});if(x.k==='rate'){S.push({n:'국채 10년',c:'#7a5cff',pts:series(IK.bond,'KOR'),dash:1});S.push({n:'물가상승률',c:'#f08a24',pts:series(IK.cpi,'KOR',1999),dash:1})}
    chart(ch,S,{ev:1,sel:Y,est:x.cmp?IMF_EST:null,pick:setY,fv:v=>fmt(x,v),fy:v=>fmtShort(x,v),band:x.k==='cpi'?[1.5,2.5]:null,bandL:'물가 목표 부근',zero:x.u==='%'||x.u==='명'?undefined:false})}
  if(c.t==='cmp'){const S=(x.cmp?CMP0:WB0).map(cc=>({n:cname(cc),c:CCOL[cc]||'#999',pts:series(x,cc,x.cmp?Math.max(1980,Math.min(Y,2026)-25):1960),w:cc==='KOR'?3:1.6,dash:cc==='WEOWORLD'||cc==='OED'}));chart(ch,S,{sel:Y,est:x.cmp?IMF_EST:null,pick:setY,fv:v=>fmt(x,v),fy:v=>fmtShort(x,v),x0:x.cmp?Math.max(1980,Math.min(Y,2026)-25):1960,x1:x.cmp?2030:TY})}}

/* ---------- 화면들 ---------- */
const TABS=[['globe','지구'],['ihome','홈'],['kiwoom','내 계좌'],['screen','자동 매매'],['perf','🏆 성과표'],['kstock','주식'],['coin','코인'],['whale','큰손'],['news','뉴스'],['bot','자동 투자'],['home','경제'],['budget','나라 살림'],['hts','HTS 화면 (전문가)'],['coinpro','코인 호가창 (전문가)'],['stockpro','주식 봉 차트 (전문가)'],['botpro','자동 매매 실험실 (전문가)'],['stocks','증권 지수'],['charts','그래프 겹쳐 보기'],['two','두 해 비교'],['net','연결망'],['world','나라 비교'],['month','월별 최근 흐름'],['center','우리 센터와 연결'],['gloss','용어 사전'],['src','출처']];const TMAIN=12;const SECX=[['today','🧭 오늘의 판단'],['re','🏠 부동산'],['bond','📜 채권'],['spot','🥇 현물'],['nx','📰 뉴스'],['fc','🔮 예측 검증'],['log','📝 요청 기록']];
let tab='home';
function lead(){const g=k=>valNear(IK[k],Y),w=imfv('NGDP_RPCH','WEOWORLD',Y),r=rankOf('NGDPDPC',Y),rs=rankOf('NGDPD',Y);
  const a=g('gdpg'),c=g('cpi'),u=g('unemp'),rt=g('rate'),fx=g('fx'),pc=g('gdppc');const avg10=(()=>{const p=series(IK.gdpg,'KOR',Y-10,Y-1).filter(q=>!q[2]);return p.length?p.reduce((s,q)=>s+q[1],0)/p.length:null})();
  let verdict='';if(a&&avg10!=null){const d=a.v-avg10;verdict=d>0.7?'최근 10년 평균보다 <b>빠르게</b> 크는 해':d<-0.7?'최근 10년 평균보다 <b>느리게</b> 크는 해':'최근 10년 평균과 <b>비슷하게</b> 크는 해'}
  const mk=(()=>{if(!ED.yh)return'';const it=[['^KS11','코스피'],['^KQ11','코스닥'],['KRW=X','환율'],['^GSPC','S&P 500'],['^VIX','VIX']].map(([s,n])=>{const l=ylast(s);return l?`${n} <b>${yfmt(s,l.v)}</b> ${pchg(l.pv?(l.v/l.pv-1)*100:null)}`:''}).filter(Boolean);const l=ylast('^KS11');return it.length?`<div class="meta" style="margin-top:6px;font-size:13.5px">📈 <a href="#stocks">최근 장(${l?l.dt:''})</a>: ${it.join(' · ')} · <a href="#ihome"><b>투자 홈 →</b></a> <a href="#coin">코인 실시간 →</a> <a href="#hts">HTS →</a></div>`:''})();
  const nm=mtgTxt();
  return`<div class="lead"><b>${Y}년 한국 경제</b>${Y>=IMF_EST?' <span class="tag est">IMF 전망 포함</span>':''} — ${a?`성장 <b>${nf(a.v,1)}%</b>${w!=null?` (세계 평균 ${nf(w,1)}%)`:''}`:''}${c?` · 물가 <b>${nf(c.v,1)}%</b>`:''}${u?` · 실업 <b>${nf(u.v,1)}%</b>`:''}${rt?` · 기준금리 <b>${nf(rt.v,2)}%</b>`:''}${fx?` · 환율 <b>${nf(fx.v,0)}원</b>`:''}${pc?` · 1인당 GDP <b>$${nf(pc.v,0)}</b>`:''}${r?` (세계 ${r.r}위/${r.n})`:''}${rs?` · 경제 규모 세계 <b>${rs.r}위</b>`:''}.
  ${lights(a,c,u)}${mk}${nm?`<div class="meta" style="margin-top:4px;font-size:13.5px">🏦 ${nm} · 지금 ${nf(bokAt(NOW.toISOString().slice(0,10)),2)}%</div>`:''}
  ${verdict?`<div class="meta" style="margin-top:4px">한 줄 판단: ${verdict} (10년 평균 ${nf(avg10,1)}% 대비 ${a.v-avg10>0?'+':''}${nf(a.v-avg10,1)}%p). 카드를 누르면 자세히 열려요.</div>`:''}</div>`}
function lights(a,c,u){const av=(x,y)=>{const p=series(x,'KOR',y-10,y-1).filter(q=>!q[2]);return p.length?p.reduce((s,q)=>s+q[1],0)/p.length:null};const L=[];
  if(a){const m=av(IK.gdpg,a.y);if(m!=null){const d=a.v-m;L.push(['성장',d>=-0.3?(d>0.7?'🟢':'🟢'):d>-1.2?'🟡':'🔴',`${nf(a.v,1)}% vs 10년 평균 ${nf(m,1)}%`])}}
  if(c){const d=Math.abs(c.v-2);L.push(['물가',d<=0.7?'🟢':d<=1.5?'🟡':'🔴',`${nf(c.v,1)}% vs 목표 2%`])}
  if(u){const m=av(IK.unemp,u.y);if(m!=null){const d=u.v-m;L.push(['일자리',d<=0.2?'🟢':d<=0.8?'🟡':'🔴',`실업 ${nf(u.v,1)}% vs 10년 평균 ${nf(m,1)}%`])}}
  return L.length?`<div class="row" style="margin-top:8px;gap:14px">${L.map(([n,e,t])=>`<span><b>${e} ${n}</b> <span class="meta">${t}</span></span>`).join('')}<details class="meta" style="display:inline-block"><summary style="cursor:pointer">신호등 기준</summary>(🟢 좋음 🟡 보통 🔴 나쁨 — 기준: 성장은 10년 평균과 차이 −0.3%p 이상이면 🟢·−1.2%p까지 🟡, 물가는 2%와 차이 0.7%p 이내 🟢·1.5%p 이내 🟡, 실업은 10년 평균보다 0.2%p 이하 높으면 🟢·0.8%p까지 🟡)</details></div>`:''}
function tile(x){const r=val(x,Y)||valNear(x,Y);const p=r?valNear(x,r.y-1):null;const on=DD[0]&&DD[0].k===x.k;
  return`<div class="tile${r?'':' na'}${on?' on':''}" data-k="${x.k}">${r&&(r.est||r.part)?`<span class="tag est">${esc(yLab(r))}</span>`:r&&r.y!==Y?`<span class="tag">${r.y}년 값</span>`:''}<div class="tn">${esc(x.n)}</div><div class="tv">${r?fmtShort(x,r.v):'자료 없음'}${x.u==='원'&&r?'<small>원</small>':x.u==='명'&&r?'<small>명</small>':x.u==='세'&&r?'<small>세</small>':''}</div><div class="td">${r&&p?`전년 대비 ${delta(x,r.v,p.v)}`:'&nbsp;'}</div>${spark(x,Y)}<div class="ts">${esc(x.sub)}</div></div>`}
function home(){const m=$('#m');m.innerHTML=lead()+GR.map((g,gi)=>{const L=SHOW_HOME.map(k=>IK[k]).filter(x=>x.g===gi);if(!L.length)return'';return`<div class="grp">${esc(g[0])} <small>${esc(g[1])}</small></div><div class="tiles">${L.map(tile).join('')}</div><div class="ddslot" data-g="${gi}"></div>`}).join('')+`<p class="meta" style="margin-top:14px">▲▼ 색: 초록 = 좋아진 방향, 빨강 = 나빠진 방향, 회색 = 좋고 나쁨이 상황에 따라 다른 지표. 작은 선 = 최근 20년 흐름.</p>`;
  m.querySelectorAll('.tile').forEach(t=>t.onclick=()=>{const x=IK[t.dataset.k];placeDD(m.querySelector(`.ddslot[data-g="${x.g}"]`));ddOpen({t:'ind',k:x.k});saveHash();m.querySelectorAll('.tile').forEach(z=>z.classList.toggle('on',z===t))});
  if(DD.length){const x=IK[DD[0].k];placeDD(m.querySelector(`.ddslot[data-g="${x.g}"]`));ddDraw()}}
function placeDD(slot){let w=$('#dd');if(!w){w=document.createElement('div');w.id='dd';w.className='dd'}if(slot&&w.parentNode!==slot)slot.appendChild(w)}

let CH={ks:['gdpg','cpi','rate'],c:'KOR',y0:1960};
function charts(){const m=$('#m');m.innerHTML=`<h1>그래프 겹쳐 보기</h1><div class="meta">지표를 여러 개 골라 한 그래프에 겹쳐 봐요. 단위가 달라도 모양(오르내림)을 비교할 수 있어요.</div>
  <div class="row" style="margin:10px 0">${I.map(x=>`<button class="btn${CH.ks.includes(x.k)?' on':''}" data-ck="${x.k}" style="${CH.ks.includes(x.k)?'border-color:#1f6bff;color:#0a4dff;font-weight:700':''}">${esc(x.n)}</button>`).join('')}</div>
  <div class="row" style="margin-bottom:8px"><span class="meta">시작:</span><div class="seg">${[1960,1980,2000,2010,2020].map(v=>`<button data-cy="${v}" class="${CH.y0===v?'on':''}">${v}</button>`).join('')}</div></div>
  <div class="ch" id="chA"></div><div class="meta">점선 세로줄 = 고른 연도(${Y}). 그래프를 누르면 그 해로.</div>
  <h3>연도별 숫자</h3><div class="tw" id="chT"></div>`;
  m.querySelectorAll('[data-ck]').forEach(b=>b.onclick=()=>{const k=b.dataset.ck;CH.ks=CH.ks.includes(k)?CH.ks.filter(z=>z!==k):CH.ks.concat(k).slice(-6);charts()});
  m.querySelectorAll('[data-cy]').forEach(b=>b.onclick=()=>{CH.y0=+b.dataset.cy;charts()});
  const cols=['#1f6bff','#f08a24','#14a06b','#e04b4b','#7a5cff','#00a3c4'];const xs=CH.ks.map(k=>IK[k]);
  const pct=xs.every(x=>x.u==='%');
  const S=xs.map((x,i)=>{let p=series(x,'KOR',CH.y0);if(!pct&&p.length){const b=p[0][1]||1;p=p.map(q=>[q[0],q[1]/Math.abs(b)*100,q[2]])}return{n:x.n+(pct?'':' (첫해=100)'),c:cols[i],pts:p,x}});
  chart($('#chA'),S,{ev:1,sel:Y,pick:setY,x0:CH.y0,x1:YMAX,est:IMF_EST,fv:v=>pct?nf(v,2)+'%':nf(v,1),zero:false});
  const yrs=[];for(let y=YMAX;y>=CH.y0;y--)yrs.push(y);
  $('#chT').innerHTML=`<table class="t"><thead><tr><th>연도</th>${xs.map(x=>`<th>${esc(x.n)}</th>`).join('')}</tr></thead><tbody>${yrs.map(y=>{const v=xs.map(x=>val(x,y));if(v.every(z=>!z))return'';return`<tr class="${y===Y?'sel':''}"><td>${y}</td>${v.map((z,i)=>`<td>${z?fmt(xs[i],z.v)+(z.est||z.part?' *':''):'—'}</td>`).join('')}</tr>`}).join('')}</tbody></table>`}

let WD={k:'NGDPDPC',sort:-1};
/* ---------- 연결망: 지표끼리 실제로 같이 움직인 정도 ---------- */
let NETK='rate',WHAT={k:'rate',d:0.5};
/* 만약에: X가 1년 동안 d만큼 바뀌면, 같은 해 Y의 변화는? (과거 연간 변화끼리 회귀, 기울기 ± 표준오차 → 범위) */
function chg(x,y){const a=val(x,y),b=val(x,y-1);if(!a||!b||a.est||b.est)return null;return x.u==='%'?a.v-b.v:(a.v/b.v-1)*100}
function slope(x,yI){const P=[];for(let y=YMIN+1;y<Math.min(TY,IMF_EST);y++){const a=chg(x,y),b=chg(yI,y);if(a!=null&&b!=null)P.push([a,b])}if(P.length<10)return null;const n=P.length,mx=P.reduce((s,q)=>s+q[0],0)/n,my=P.reduce((s,q)=>s+q[1],0)/n;let sxx=0,sxy=0;for(const[a,b]of P){sxx+=(a-mx)**2;sxy+=(a-mx)*(b-my)}const bb=sxy/sxx,aa=my-bb*mx;let sse=0;for(const[a,b]of P)sse+=(b-aa-bb*a)**2;const se=Math.sqrt(sse/(n-2)/sxx);return{b:bb,se,n}}
function whatIf(){const x=IK[WHAT.k],d=WHAT.d,pct=x.u==='%';const L=(x.rel||[]).map(k=>IK[k]).filter(Boolean).map(t=>[t,slope(x,t)]).filter(q=>q[1]);
  const opts=['rate','cpi','fx','gdpg','bond','kospi','house','unemp'].filter(k=>IK[k]);
  return`<h2>만약에… <small class="meta">한 지표가 바뀌면 다른 지표는 보통 얼마나 같이 바뀌었나 (지난 자료로 계산)</small></h2>
  <div class="ins"><div class="row"><select id="wf-k">${opts.map(k=>`<option value="${k}" ${k===WHAT.k?'selected':''}>${esc(IK[k].n)}</option>`).join('')}</select><span>이(가) 1년 동안</span><input id="wf-d" type="number" step="${pct?0.25:1}" value="${d}" style="width:90px;padding:5px;border:1.5px solid #e3e8f0;border-radius:7px"><span>${pct?'%p':'%'} 바뀌면 →</span></div>
  <table class="t" style="margin-top:8px"><thead><tr><th>같이 바뀌는 지표</th><th>보통 변화</th><th>범위 (가능성 약 68%)</th><th>근거</th></tr></thead><tbody>${L.map(([t,s2])=>{const tp=t.u==='%';const v=s2.b*d,w=Math.abs(s2.se*d);const u=tp?'%p':'%';const f=z=>`${z>0?'+':''}${nf(z,2)}${u}`;return`<tr><td><b>${esc(t.n)}</b></td><td>${f(v)}</td><td>${f(v-w)} ~ ${f(v+w)}</td><td class="meta">${s2.n}개 연도, 1${pct?'%p':'%'}당 ${f(s2.b)}</td></tr>`}).join('')||'<tr><td colspan="4" class="meta">계산할 자료가 부족해요.</td></tr>'}</tbody></table>
  <p class="meta">계산: 해마다의 변화끼리 직선으로 맞춘 기울기(회귀) × 바뀐 양. 범위 = 기울기의 표준오차만큼 위아래. 같은 해 함께 움직인 정도라서 원인·결과가 반대일 수도 있고, 위기 같은 큰 사건이 섞여 있어요. 예: 한국은행은 경기가 뜨거울 때 금리를 올려서, 같은 해 주가·집값이 함께 오른 기록이 많아요(금리가 주가를 올린다는 뜻은 아님). 자료가 쌓이면 범위가 좁아져요.</p></div>`}
function net(){const m=$('#m');const ks=['gdpg','unemp','cpi','rate','fx','bond','kospi','stock','house','hdebt','debt','ca','exp','gdppc','old','tfr'].filter(k=>IK[k]);
  const E=[];for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){const a=IK[ks[i]],b=IK[ks[j]];const linked=(a.rel||[]).includes(b.k)||(b.rel||[]).includes(a.k);if(!linked)continue;const c=corr(a,b);if(c)E.push([ks[i],ks[j],c])}
  const W=900,H=560,cx=W/2,cy=H/2,R0=215;const P={};ks.forEach((k,i)=>{const t=i/ks.length*2*Math.PI-Math.PI/2;P[k]=[cx+R0*1.45*Math.cos(t),cy+R0*Math.sin(t)]});
  const sel=NETK;const es=E.filter(e=>!sel||e[0]===sel||e[1]===sel);
  let g=E.map(e=>{const on=!sel||e[0]===sel||e[1]===sel;const[a,b,c]=e;return`<line x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}" stroke="${c.r>0?'#e0322b':'#1f6bff'}" stroke-width="${1+Math.abs(c.r)*7}" opacity="${on?0.75:0.08}"/>`+(on&&sel?`<text x="${(P[a][0]+P[b][0])/2}" y="${(P[a][1]+P[b][1])/2-4}" font-size="12" text-anchor="middle" fill="#14295a" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="4">${c.r>0?'+':''}${c.r.toFixed(2)}</text>`:'')}).join('');
  g+=ks.map(k=>{const[x,y]=P[k];const on=k===sel;return`<g data-nk="${k}" style="cursor:pointer"><rect x="${x-58}" y="${y-17}" width="116" height="34" rx="17" fill="${on?'#1f6bff':'#fff'}" stroke="${on?'#1f6bff':'#c7d3ea'}" stroke-width="1.5"/><text x="${x}" y="${y+5}" text-anchor="middle" font-size="13" font-weight="700" fill="${on?'#fff':'#14295a'}">${esc(IK[k].n)}</text></g>`}).join('');
  const x=IK[sel];
  m.innerHTML=`<h1>연결망 <small class="meta">경제 지표는 몸처럼 서로 이어져 있어요</small></h1><div class="meta">선 굵기 = 실제 지난 자료에서 같이 움직인 정도(상관계수 r). 빨강 = 같은 방향, 파랑 = 반대 방향. 지표를 누르면 그 지표의 연결만 보여요.</div>
  <div class="cards2" style="grid-template-columns:2fr 1fr;margin-top:10px"><div class="ch"><svg viewBox="0 0 ${W} ${H}">${g}</svg></div>
  <div class="ins">${x?`<b class="h">${esc(x.n)}</b><div class="meta">${esc(x.d)}</div><ul>${es.sort((a,b)=>Math.abs(b[2].r)-Math.abs(a[2].r)).map(([a,b,c])=>{const o=IK[a===sel?b:a];return`<li><b>${esc(o.n)}</b>: r = ${c.r>0?'+':''}${c.r.toFixed(2)} (${c.n}년) — ${corrWord(c.r)}</li>`}).join('')||'<li class="meta">연결된 지표가 없어요.</li>'}</ul><a href="#home?y=${Y}&k=${x.k}">카드로 자세히 보기 ›</a>`:''}
  <p class="meta" style="margin-top:10px">예: 기준금리를 올리면 대출 이자가 늘어 → 소비·집값이 식고 → 물가가 내려가는 흐름이 교과서 설명이에요. 실제 숫자는 시기마다 달라서 r로 확인해요. 같이 움직였다고 꼭 원인은 아니에요.</p></div></div>`;
  m.insertAdjacentHTML('beforeend',whatIf());$('#wf-k').onchange=e=>{WHAT.k=e.target.value;WHAT.d=IK[WHAT.k].u==='%'?0.5:10;net()};$('#wf-d').onchange=e=>{WHAT.d=+e.target.value||0;net()};
  m.querySelectorAll('[data-nk]').forEach(e=>e.onclick=()=>{NETK=NETK===e.dataset.nk?null:e.dataset.nk;net()})}
let TW={a:1997};
function two(){const m=$('#m');const a=TW.a,b=Y;const ys=[];for(let y=YMAX;y>=YMIN;y--)ys.push(y);
  m.innerHTML=`<h1>두 해 비교</h1><div class="row" style="margin:8px 0"><span>비교할 해</span><select id="tw-a" style="font-size:15px;padding:5px">${ys.map(y=>`<option ${y===a?'selected':''}>${y}</option>`).join('')}</select><span>↔ 고른 연도 <b>${b}년</b> (맨 위에서 바꿈)</span><span class="meta">빠른 선택:</span>${EV.map(e=>`<button class="btn" data-twa="${e[0]}">${e[0]} ${esc(e[1])}</button>`).join('')}</div>
  <div class="tw"><table class="t"><thead><tr><th>지표</th><th>${a}년</th><th>${b}년</th><th>차이</th><th>설명</th></tr></thead><tbody>${I.map(x=>{const p=val(x,a),q=val(x,b);if(!p&&!q)return'';return`<tr><td><b>${esc(x.n)}</b></td><td>${p?fmt(x,p.v)+(p.est||p.part?' *':''):'—'}</td><td>${q?fmt(x,q.v)+(q.est||q.part?' *':''):'—'}</td><td>${p&&q?delta(x,q.v,p.v):''}</td><td class="meta" style="text-align:left;white-space:normal;min-width:220px">${esc(x.sub)}</td></tr>`}).join('')}</tbody></table></div>
  <p class="meta">* = IMF 전망이거나 그해 일부 달만의 평균. 차이: %로 된 지표는 %p(포인트) 차이, 나머지는 몇 % 늘었나.</p>
  <div class="row"><button class="btn" id="tw-csv">⬇ 모든 지표 연도별 표 내려받기(CSV, 엑셀로 열림)</button></div>`;
  $('#tw-a').onchange=e=>{TW.a=+e.target.value;two()};m.querySelectorAll('[data-twa]').forEach(e=>e.onclick=()=>{TW.a=+e.dataset.twa;two()});$('#tw-csv').onclick=csvAll}
function csvAll(){const rows=[['연도',...I.map(x=>x.n+(x.u?` (${x.u})`:''))]];for(let y=YMIN;y<=YMAX;y++)rows.push([y,...I.map(x=>{const r=val(x,y);return r?+r.v.toFixed(4):''})]);rows.push([]);rows.push(['출처: IMF WEO·세계은행 WDI·FRED(OECD·BIS·IMF IFS·연준)·한국은행. 2026년부터 IMF 값은 전망.']);
  const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');const el=document.createElement('a');el.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));el.download='한국경제지표_1960-2030.csv';el.click()}
function world(){const m=$('#m');const ind=[['NGDPDPC','1인당 GDP ($)'],['NGDPD','GDP 규모 (10억$)'],['PPPPC','1인당 GDP (구매력 PPP 기준)'],['NGDP_RPCH','경제성장률 %'],['PCPIPCH','물가상승률 %'],['LUR','실업률 %'],['GGXWDG_NGDP','국가채무 % GDP'],['BCA_NGDPD','경상수지 % GDP'],['GGXCNL_NGDP','재정수지 % GDP']];
  const s=ED.imf[WD.k];const L=Object.entries(s.d).filter(([c,v])=>v[Y]!=null&&ED.names[c]).map(([c,v])=>[c,+v[Y]]);const grp=new Set(['ADVEC','WEOWORLD','OEMDC']);
  const countries=L.filter(q=>/^[A-Z]{3}$/.test(q[0])&&!grp.has(q[0])).sort((a,b)=>(b[1]-a[1])*-WD.sort*-1);const groups=L.filter(q=>grp.has(q[0]));
  const ki=countries.findIndex(q=>q[0]==='KOR');const mx=Math.max(...L.map(q=>Math.abs(q[1])));const many=countries.length>40;
  m.innerHTML=`<h1>나라 비교 — ${Y}년${Y>=IMF_EST?' <span class="tag est">IMF 전망</span>':''}</h1><div class="row" style="margin:8px 0">${ind.map(([k,n])=>`<button class="btn" data-wk="${k}" style="${WD.k===k?'border-color:#1f6bff;color:#0a4dff;font-weight:700':''}">${esc(n)}</button>`).join('')}</div>
  ${ki>=0?`<div class="lead">한국은 <b>${countries.length}개 나라 중 ${ki+1}위</b> (${(ki+1)/countries.length<=0.5?'상위 '+Math.max(1,Math.round((ki+1)/countries.length*100)):'하위 '+Math.max(1,Math.round((countries.length-ki)/countries.length*100))}%) — ${esc(ind.find(q=>q[0]===WD.k)[1])} <b>${nf(countries[ki][1],WD.k.startsWith('NGDPD')||WD.k==='PPPPC'?0:1)}</b>${groups.map(([c,v])=>` · ${esc(cname(c))} ${nf(v,1)}`).join('')}</div>`:''}
  ${many?'':'<div class="meta">이 지표는 IMF가 주요국만 내려받아 두었어요 (세계 순위는 1인당 GDP·GDP 규모만).</div>'}
  <div class="tw"><table class="t"><thead><tr><th>순위</th><th>나라</th><th class="s" data-ws>${esc(s.l)} (${esc(s.u)}) ${WD.sort<0?'▼':'▲'}</th><th></th></tr></thead><tbody>${countries.map((q,i)=>`<tr class="${q[0]==='KOR'?'me':''}"><td>${i+1}</td><td>${esc(cname(q[0]))}</td><td>${nf(q[1],Math.abs(q[1])>=100?0:1)}</td><td style="width:35%"><div class="bar${q[1]<0?' neg':''}"><i style="width:${Math.abs(q[1])/mx*100}%"></i></div></td></tr>`).join('')}</tbody></table></div><div class="src">출처: ${srcA('imf:'+WD.k)}</div>`;
  m.querySelectorAll('[data-wk]').forEach(b=>b.onclick=()=>{WD.k=b.dataset.wk;world()});const ws=m.querySelector('[data-ws]');if(ws)ws.onclick=()=>{WD.sort*=-1;world()};
  setTimeout(()=>{const r=m.querySelector('tr.me');if(r)r.scrollIntoView({block:'center',behavior:'smooth'})},50)}

let MO={span:10};
function month(){const m=$('#m');const F=[['EXKOUS','원/달러 환율','원',1],['IRSTCI01KRM156N','콜금리','%',2],['QKRHAM770A','가계부채 ÷ GDP (분기)','%',1],['LREM64TTKRM156S','고용률 15~64세','%',1],['RBKRBIS','실질 실효환율 (2020=100)','',1],['SPASTT01KRM661N','주가지수 (2015=100)','',1],['IRLTLT01KRM156N','국채 10년 금리','%',2],['IR3TIB01KRM156N','3개월 금리 (CD)','%',2],['QKRN628BIS','집값 지수 (분기, 2010=100)','',1]];
  const last=k=>{const a=ED.fm[k];return a&&a.length?a[a.length-1]:null};const from=MO.span?TY-MO.span:1960;const fx=ym=>{const[y,mm]=ym.split('-').map(Number);return y+(mm-1)/12};
  const br=bokAt(NOW.toISOString().slice(0,10));const lastCh=BOK.at(-1);
  m.innerHTML=`<h1>월별 최근 흐름</h1><div class="row" style="margin:6px 0 10px"><span class="meta">기간:</span><div class="seg">${[[1,'1년'],[3,'3년'],[10,'10년'],[30,'30년'],[0,'전체']].map(([v,l])=>`<button data-ms="${v}" class="${MO.span===v?'on':''}">${l}</button>`).join('')}</div></div>
  <div class="cards2"><div class="ins"><b class="h">기준금리 <span style="color:#0a4dff">${nf(br,2)}%</span></b><div class="meta">마지막 변경 ${lastCh?lastCh[0]:''} (${lastCh?nf(lastCh[1],2):''}%) · 1999년부터 ${BOK.length}번 바뀜</div><div class="meta">${mtgTxt()} · 2027년 8번: ${MTG.filter(d=>d>='2027').map(d=>+d.slice(5,7)+'/'+ +d.slice(8)).join(', ')} <a href="${MTGS2[1]}" target="_blank" rel="noopener">출처 ↗</a></div><div class="ch" id="mBOK"></div><div class="src">출처: ${srcA('bok')}</div></div>
  ${F.map(([k,n,u,dp])=>{const l=last(k);return`<div class="ins"><b class="h">${esc(n)} <span style="color:#0a4dff">${l?nf(l[1],dp)+(u==='%'?'%':u?' '+u:''):'—'}</span></b><div class="meta">최근 ${l?l[0].replace('-','년 ')+'월':'—'}${k.startsWith('Q')?' 분기':''} · ${esc((FREDO[k]||[''])[0])}</div><div class="ch" id="m_${k}"></div><div class="src">출처: ${srcA('fred:'+k)}</div></div>`}).join('')}</div>`;
  m.querySelectorAll('[data-ms]').forEach(b=>b.onclick=()=>{MO.span=+b.dataset.ms;month()});
  const xl=v=>{const y=Math.floor(v+1e-6),mm=Math.round((v-y)*12)+1;return`${y}년 ${mm}월`};
  const bp=BOK.map(([d,r])=>{const[y,mm,dd]=d.split('-').map(Number);return[y+(mm-1)/12+(dd-1)/365,r]}).filter(q=>q[0]>=from-1);
  const b0=bokAt(from+'-01-01');if(b0!=null&&from>1999)bp.unshift([from,b0]);
  chart($('#mBOK'),[{n:'기준금리',c:'#1f6bff',pts:bp.filter(q=>q[0]>=from)}],{w:520,step:1,x0:Math.max(from,1999),x1:TY+(NOW.getMonth())/12,gapX:99,h:180,noLeg:1,fv:v=>nf(v,2)+'%',xl,snap:2,zero:false});
  for(const[k,n,u,dp]of F){const a=(ED.fm[k]||[]).map(([ym,v])=>[fx(ym),v]).filter(q=>q[0]>=from);chart($('#m_'+k),[{n,c:'#1f6bff',pts:a}],{w:520,h:200,noLeg:1,fv:v=>nf(v,dp)+(u==='%'?'%':u?' '+u:''),xl,gapX:0.5,snap:k.startsWith('Q')?0.3:0.1,zero:false})}}

function center(){const m=$('#m');const g=k=>valNear(IK[k],Y);const cpiS=(a,b)=>{let f=1,n=0;for(let y=a;y<=b;y++){const r=val(IK.cpi,y);if(r){f*=1+r.v/100;n++}}return{f,n}};
  const c5=cpiS(Y-4,Y),c10=cpiS(Y-9,Y),o=g('old'),o10=valNear(IK.old,(o?o.y:Y)-10),hx=g('hx'),le=g('le'),rt=g('rate'),ld=g('lend'),tfr=g('tfr'),pop=g('pop'),u=g('unemp');
  const CS=JSON.parse(localStorage.getItem('ec-center')||'{}'),price=+CS.price||50000,loan=+CS.loan||1e7;
  m.innerHTML=`<h1>우리 센터와 연결 — ${Y}년 기준</h1><div class="meta">경제 숫자가 운동·재활 센터 운영에 주는 의미. 모든 숫자는 위 지표에서 계산(출처는 각 지표 카드).</div>
  <div class="row" style="margin-top:8px"><label class="meta">우리 레슨 1회 가격 <input id="cs-price" type="number" step="1000" value="${price}" style="width:110px;padding:5px;border:1.5px solid #e3e8f0;border-radius:7px"> 원</label><label class="meta">대출(장비·인테리어) <input id="cs-loan" type="number" step="1000000" value="${loan}" style="width:130px;padding:5px;border:1.5px solid #e3e8f0;border-radius:7px"> 원</label><span class="meta">바꾸면 바로 다시 계산 (이 기기에만 저장)</span></div>
  <div class="cards2" style="margin-top:10px">
   <div class="ins"><b class="h">💰 레슨비와 물가</b>최근 5년(${Y-4}~${Y}) 물가가 누적 <b>${nf((c5.f-1)*100,1)}%</b> 올랐어요 (${c5.n}개 연도 곱해서 계산). 10년이면 <b>${nf((c10.f-1)*100,1)}%</b>.
    <ul><li>5년 전 ${price.toLocaleString()}원 레슨과 같은 값어치 = <b>${Math.round(price*c5.f).toLocaleString()}원</b> (지금 가격과 차이 ${Math.round(price*c5.f-price).toLocaleString()}원)</li><li style="display:none"> = <b>${Math.round(price*c5.f).toLocaleString()}원</b></li><li>가격을 그대로 두면 실제로는 ${nf((1-1/c5.f)*100,1)}% 깎아 준 것과 같아요.</li></ul></div>
   <div class="ins"><b class="h">🧓 고령화와 재활 수요</b>${o?`65세 이상이 <b>${nf(o.v,1)}%</b> (${o.y}년)${o10?`, 10년 전 ${nf(o10.v,1)}%보다 <b>+${nf(o.v-o10.v,1)}%p</b>`:''}.`:''}${pop&&o?` 약 <b>${nf(pop.v*o.v/100,0)}만 명</b>.`:''}
    <ul><li>${o&&o.v>=20?'초고령사회(20% 이상) — 관절·근력 재활, 낙상 예방 수요가 계속 커져요.':'고령사회 — 중장년 재활 수요가 커지는 중.'}</li>${le?`<li>기대수명 ${nf(le.v,1)}세 — "오래 건강하게" 관리 수요.</li>`:''}${hx?`<li>나라 의료비 = GDP의 ${nf(hx.v,1)}% (${hx.y}년).</li>`:''}</ul></div>
   <div class="ins"><b class="h">🏦 금리와 대출·예금</b>${rt?`기준금리 <b>${nf(rt.v,2)}%</b>`:''}${ld?` · 은행 대출 평균 <b>${nf(ld.v,2)}%</b> (${ld.y}년)`:''}.
    <ul><li>대출 ${won(loan)}이면 1년 이자 약 <b>${ld?Math.round(loan*ld.v/100).toLocaleString():'—'}원</b> (월 ${ld?Math.round(loan*ld.v/100/12).toLocaleString():'—'}원).</li>${rt&&ld?`<li>기준금리가 0.25%p 바뀌면 대출 이자도 비슷하게 움직인다고 보면 1년 약 <b>${Math.round(loan*0.0025).toLocaleString()}원</b> 차이.</li>`:''}<li>금리가 내리면 회원 소비 여력이 늘고, 오르면 줄어드는 경향(과거 자료로 확인은 그래프 탭).</li></ul></div>
   <div class="ins"><b class="h">👶 인구 변화</b>${tfr?`합계출산율 <b>${nf(tfr.v,2)}명</b> (${tfr.y}년, 유지 기준 2.1명)`:''}${pop?` · 인구 ${nf(pop.v,0)}만 명`:''}.
    <ul><li>젊은 회원 수는 줄고, 40대 이상 비중이 커지는 흐름.</li>${u?`<li>실업률 ${nf(u.v,1)}% — 낮으면 직장인 회원의 지출 여력이 안정적.</li>`:''}</ul></div>
  </div><p class="meta" style="margin-top:10px">이 화면의 판단 문장은 숫자에 기대어 만든 일반적인 경향이에요. 실제 우리 센터 매출과의 관계는 데이터가 쌓이면 CRM 매출과 연결해 좁혀 갈 수 있어요.</p>`;
  const sv=()=>{localStorage.setItem('ec-center',JSON.stringify({price:+$('#cs-price').value||50000,loan:+$('#cs-loan').value||1e7}));center()};$('#cs-price').onchange=sv;$('#cs-loan').onchange=sv}

function glossTab(){const m=$('#m');m.innerHTML=`<h1>용어 사전</h1><div class="meta">영어 약자마다 영어 풀네임 · 한국어 · 쉬운 설명. 각 화면 아래에도 그 화면에 나온 약자만 자동으로 보여요.</div><div class="glal" style="margin-top:10px">${glaU().map(glaI).join('')}</div>`}
function srcTab(){const m=$('#m');const L=new Map();for(const x of I)for(let y=YMIN;y<=YMAX;y++){const r=val(x,y);if(r&&!L.has(r.src))L.set(r.src,x.n)}
  m.innerHTML=`<h1>출처</h1><div class="meta">이 프로그램의 모든 숫자가 어디서 왔는지. 모두 공식 기관 자료이고 받은 날짜를 적었어요. ${Object.entries(ED.at||{}).map(([k,v])=>`${k==='imf'?'IMF':k==='wb'?'세계은행':k==='fred'?'FRED':k} ${v}`).join(' · ')}</div>
  <h3>지표별</h3><ul>${[...L.entries()].map(([s,n])=>`<li><b>${esc(n)}</b> — ${srcA(s)}</li>`).join('')}</ul>
  <h3>나라 살림 (번 돈 → 세금 → 지출)</h3><ul><li>기획재정부 열린재정: <a href="https://www.openfiscaldata.go.kr" target="_blank" rel="noopener">openfiscaldata.go.kr ↗</a> (국세수입·분야별 지출·세부사업)</li><li>국회예산정책처 NABO(National Assembly Budget Office) 경제전망, 국회 확정 보도 등 — 나라 살림 탭 맨 아래에 화면별 출처가 있어요.</li></ul>
  <h3>원자료 직접 확인</h3><ul><li><a href="https://ecos.bok.or.kr" target="_blank" rel="noopener">한국은행 ECOS ↗</a> (금리·물가·환율·국민계정 원자료)</li><li><a href="https://kosis.kr" target="_blank" rel="noopener">통계청 KOSIS ↗</a> (인구·고용·물가)</li><li><a href="https://www.oecd.org/en/data.html" target="_blank" rel="noopener">OECD 데이터 ↗</a></li><li><a href="https://data.worldbank.org/country/korea-republic" target="_blank" rel="noopener">세계은행 한국 ↗</a></li><li><a href="https://www.imf.org/external/datamapper/profile/KOR" target="_blank" rel="noopener">IMF 한국 ↗</a></li></ul>
  <h3>계산 규칙</h3><ul><li>IMF 자료는 ${IMF_EST}년부터 추정·전망(주황 표시). 다음 판(4월·10월)이 나오면 바뀌어요.</li><li>환율·주가·금리 연간 값 = 그해 월평균의 평균. 올해는 나온 달까지만 평균(카드에 "N개월 평균").</li><li>기준금리 연간 값 = 그해 12월 31일(올해는 오늘) 기준.</li><li>한 해 값이 없으면 최대 6년 전까지 가장 가까운 값을 보여 주고 "○○년 값"이라고 표시.</li><li>상관계수 r = 실제 연간 자료(전망 제외)로 계산한 피어슨 상관.</li></ul>`}

function budget(){const m=$('#m');m.innerHTML=`<div id="bd-b"></div>`;if(typeof RENDER.budget!=='function'){m.innerHTML='<p>나라 살림 화면을 불러오는 중…</p>';return}
  try{if(typeof BY!=='undefined')BY=2027;RENDER.budget()}catch(e){m.innerHTML+=`<p class="meta">나라 살림 화면 오류: ${esc(e.message)}</p>`}
}

/* ---------- 용어 자동 풀이 ---------- */
function glaU(){const seen=new Set();return GLA.filter(g=>!seen.has(g[0])&&seen.add(g[0]))}
const glaI=([k,en,ko,d])=>`<div class="glai"><b>${esc(k)}</b><span class="glen">${esc(en)}</span><span class="glko">${esc(ko)}</span><span class="glds">${esc(d)}</span></div>`;
let glaT=null;function glaRun(){clearTimeout(glaT);glaT=setTimeout(()=>{const bx=$('#glabox');if(tab==='gloss'){bx.style.display='none';return}const t=$('#m').innerText+' '+document.querySelector('.ft').innerText;const hit=glaU().filter(([k])=>new RegExp('(^|[^A-Za-z0-9])'+k.replace(/[&%-]/g,'\\$&')+'([^A-Za-z0-9]|$)').test(t));bx.style.display=hit.length?'':'none';bx.innerHTML=`<summary>이 화면의 영어 약자 풀이 (${hit.length}개)</summary><div class="glal">${hit.map(glaI).join('')}</div>`},300)}

/* ---------- 증권: 지수·대형주·해외 (Yahoo Finance 시세, 원자료 한국거래소 등) ---------- */
const YN={'^KS11':['코스피','한국 유가증권시장 전체 지수(1980.1.4=100)'],'^KQ11':['코스닥','한국 코스닥시장 전체 지수(1996.7.1=1000)'],'^KS200':['코스피 200','코스피 대표 200종목 지수'],'^GSPC':['S&P 500','미국 대형주 500개 지수'],'^IXIC':['나스닥','미국 기술주 중심 지수'],'^DJI':['다우존스','미국 대표 30개 기업 지수'],'^N225':['닛케이 225','일본 대표 225종목 지수'],'000001.SS':['상하이 종합','중국 상하이 증시 지수'],'^HSI':['항셍','홍콩 증시 지수'],'^GDAXI':['DAX','독일 대표 40종목 지수'],'^FTSE':['FTSE 100','영국 대표 100종목 지수'],'^TWII':['대만 가권','대만 증시 지수'],'^VIX':['VIX 공포지수','미국 주식시장이 앞으로 30일 얼마나 출렁일지 예상(20 넘으면 불안)'],'KRW=X':['원/달러 (실시간)','1달러 = 몇 원'],'GC=F':['금','금 1온스(31.1g) 선물 가격, 달러'],'CL=F':['원유(WTI)','미국 원유 1배럴(159L) 선물 가격, 달러'],'^TNX':['미국 국채 10년','미국 정부 10년 빌릴 때 금리(%)'],'JPYKRW=X':['엔/원','1엔 = 몇 원 (100엔은 ×100)'],'EURKRW=X':['유로/원','1유로 = 몇 원'],'CNYKRW=X':['위안/원','1위안 = 몇 원'],'^SOX':['필라델피아 반도체','미국 반도체 대표 30종목 지수(삼성·하이닉스에 영향 큼)'],'323410.KS':['카카오뱅크','인터넷은행'],'000810.KS':['삼성화재','보험'],'096770.KS':['SK이노베이션','정유·배터리'],'017670.KS':['SK텔레콤','통신'],'033780.KS':['KT&G','담배·인삼'],'003670.KS':['포스코퓨처엠','배터리 소재'],'011200.KS':['HMM','해운'],'259960.KS':['크래프톤','게임'],'000100.KS':['유한양행','제약'],'128940.KS':['한미약품','제약'],'090430.KS':['아모레퍼시픽','화장품'],'352820.KS':['하이브','엔터테인먼트'],'010130.KS':['고려아연','비철금속'],'009540.KS':['HD한국조선해양','조선'],'267260.KS':['HD현대일렉트릭','전력 설비'],'138040.KS':['메리츠금융지주','금융'],
 '005930.KS':['삼성전자','반도체·스마트폰'],'000660.KS':['SK하이닉스','메모리 반도체'],'373220.KS':['LG에너지솔루션','전기차 배터리'],'207940.KS':['삼성바이오로직스','바이오 의약품 위탁생산'],'005380.KS':['현대차','자동차'],'000270.KS':['기아','자동차'],'068270.KS':['셀트리온','바이오 의약품'],'105560.KS':['KB금융','은행·금융'],'055550.KS':['신한지주','은행·금융'],'035420.KS':['NAVER','인터넷'],'005490.KS':['POSCO홀딩스','철강·2차전지 소재'],'012450.KS':['한화에어로스페이스','방산·항공 엔진'],'329180.KS':['HD현대중공업','조선'],'035720.KS':['카카오','인터넷·플랫폼'],'051910.KS':['LG화학','화학·배터리 소재'],'006400.KS':['삼성SDI','배터리'],'028260.KS':['삼성물산','건설·상사·지주'],'012330.KS':['현대모비스','자동차 부품'],'034020.KS':['두산에너빌리티','발전 설비·원전'],'042660.KS':['한화오션','조선'],'086790.KS':['하나금융지주','은행·금융'],'015760.KS':['한국전력','전력'],'032830.KS':['삼성생명','보험'],'066570.KS':['LG전자','가전'],'003550.KS':['LG','지주회사'],'247540.KQ':['에코프로비엠','배터리 소재(코스닥)'],'196170.KQ':['알테오젠','바이오(코스닥)'],'028300.KQ':['HLB','바이오(코스닥)']};
window.EC_YN=YN;
const YG=[['한국 지수',['^KS11','^KQ11','^KS200']],['해외 지수',['^GSPC','^IXIC','^DJI','^SOX','^N225','000001.SS','^HSI','^GDAXI','^FTSE','^TWII']],['환율',['KRW=X','JPYKRW=X','EURKRW=X','CNYKRW=X']],['위험·원자재·금리',['^VIX','GC=F','CL=F','^TNX']]];
const YH=()=>ED.yh||{};
const ysrc=s=>`<a href="https://finance.yahoo.com/quote/${encodeURIComponent(s)}" target="_blank" rel="noopener">Yahoo Finance 시세 ↗</a>${/\.K[SQ]$|\^K[SQ]/.test(s)?' · 원자료 <a href="https://data.krx.co.kr" target="_blank" rel="noopener">한국거래소 KRX ↗</a>':''}`;
function ylast(s){const y=YH()[s];if(!y)return null;const d=y.d;if(!d.length)return null;const L=d[d.length-1],P=d[d.length-2];return{v:L[1],dt:L[0],pv:P?P[1]:null}}
function yret(s,days){const y=YH()[s];if(!y||!y.d.length)return null;const L=y.d[y.d.length-1];const t=new Date(L[0]);t.setDate(t.getDate()-days);const ts=t.toISOString().slice(0,10);let base=null;const src=days>700?y.mo:y.d;for(const q of src){if(q[0]<=ts)base=q;else break}return base?(L[1]/base[1]-1)*100:null}
function yannual(s,yr){const y=YH()[s];if(!y)return null;const a=y.mo.filter(q=>q[0].startsWith(String(yr)));if(!a.length)return null;return{v:a.reduce((x,q)=>x+q[1],0)/a.length,n:a.length}}
const pchg=v=>v==null?'—':`<span class="${v>0?'up':v<0?'dn':'eq'}">${v>0?'▲ +':v<0?'▼ ':''}${nf(v,2)}%</span>`;
const yfmt=(s,v)=>v==null?'—':(s==='^TNX'||s==='^VIX'||/KRW=X/.test(s)?nf(v,2):/\.K[SQ]$/.test(s)?nf(v,0)+'원':nf(v,2));
function ysp(s){const y=YH()[s];if(!y)return'';const p=y.d.slice(-250);if(p.length<2)return'';const W=180,H=34,vs=p.map(q=>q[1]),a=Math.min(...vs),b=Math.max(...vs);const up=p[p.length-1][1]>=p[0][1];return`<svg class="tsp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${p.map((q,i)=>(i?'L':'M')+(i/(p.length-1)*W).toFixed(1)+' '+(H-2-(q[1]-a)/((b-a)||1)*(H-4)).toFixed(1)).join('')}" fill="none" stroke="${up?'#e0322b':'#1f6bff'}" stroke-width="1.5"/></svg>`}
function y52(s){const y=YH()[s];if(!y||!y.d.length)return null;const L=y.d[y.d.length-1][0];const t=new Date(L);t.setFullYear(t.getFullYear()-1);const ts=t.toISOString().slice(0,10);const v=y.d.filter(q=>q[0]>ts).map(q=>q[1]);return v.length?{hi:Math.max(...v),lo:Math.min(...v)}:null}
function yhl(s){const y=YH()[s],l=ylast(s),w=y52(s);if(!y||!l||!w)return'';const pos=(l.v-w.lo)/((w.hi-w.lo)||1)*100;return`<div class="meta" style="margin-top:3px">52주 ${yfmt(s,w.lo)} <span style="display:inline-block;width:70px;height:6px;background:#eef3fb;border-radius:3px;position:relative;vertical-align:middle"><i style="position:absolute;left:${Math.max(0,Math.min(100,pos))}%;top:-2px;width:3px;height:10px;background:#14295a;border-radius:1px"></i></span> ${yfmt(s,w.hi)}</div>`}
const SEC=[['반도체',['005930.KS','000660.KS']],['배터리·소재',['373220.KS','006400.KS','051910.KS','247540.KQ','003670.KS','096770.KS']],['자동차',['005380.KS','000270.KS','012330.KS']],['바이오·제약',['207940.KS','068270.KS','196170.KQ','028300.KQ','000100.KS','128940.KS']],['금융',['105560.KS','055550.KS','086790.KS','138040.KS','323410.KS','032830.KS','000810.KS']],['조선·방산·전력',['012450.KS','329180.KS','042660.KS','009540.KS','034020.KS','267260.KS']],['인터넷·게임·엔터',['035420.KS','035720.KS','259960.KS','352820.KS']],['소재·에너지·기타',['005490.KS','010130.KS','015760.KS','017670.KS','033780.KS','066570.KS','003550.KS','028260.KS','011200.KS','090430.KS']]];
window.EC_SEC=SEC;
let HM='d1';
function heat(){const per={d1:['하루',s=>{const l=ylast(s);return l&&l.pv?(l.v/l.pv-1)*100:null},3],r1m:['1개월',s=>yret(s,30),15],r1y:['1년',s=>yret(s,365),60]}[HM];
  const col=v=>{if(v==null)return'#eef1f6';const a=Math.min(1,Math.abs(v)/per[2]);return v>=0?`rgba(224,50,43,${0.12+a*0.78})`:`rgba(31,107,255,${0.12+a*0.78})`};
  const secs=SEC.map(([n,L])=>{const v=L.filter(s=>YH()[s]).map(s=>[s,per[1](s)]);const ok=v.filter(q=>q[1]!=null);return{n,v,avg:ok.length?ok.reduce((a,q)=>a+q[1],0)/ok.length:null}}).sort((a,b)=>(b.avg??-999)-(a.avg??-999));
  return`<div class="grp" style="margin-top:20px">업종 지도 <small>빨강 = 오름, 파랑 = 내림, 진할수록 많이 · 업종은 평균 등락률 순</small><div class="seg" style="margin-left:8px">${['d1','r1m','r1y'].map(k=>`<button data-hm="${k}" class="${HM===k?'on':''}">${{d1:'하루',r1m:'1개월',r1y:'1년'}[k]}</button>`).join('')}</div></div>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px">${secs.map(sc=>`<div class="ins" style="padding:8px 10px"><b>${esc(sc.n)}</b> <span class="meta">평균</span> ${pchg(sc.avg)}<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">${sc.v.map(([s,v])=>`<div data-ys="${esc(s)}" style="cursor:pointer;flex:1 0 86px;background:${col(v)};color:${v!=null&&Math.abs(v)/per[2]>0.45?'#fff':'#14295a'};border-radius:7px;padding:6px 7px;font-size:12.5px"><b>${esc((YN[s]||[s])[0])}</b><br>${v==null?'—':(v>0?'+':'')+nf(v,2)+'%'}</div>`).join('')}</div></div>`).join('')}</div>`}
/* ---------- 돈 굴리기 비교: 그때 넣었으면 지금 얼마 ---------- */
let INV={y0:TY-10,amt:1e7};
function moAt(s,ym){const y=YH()[s];if(!y)return null;let v=null;for(const q of y.mo){if(q[0].slice(0,7)<=ym)v=q[1];else break}return v}
function fredAt(k,ym){const a=ED.fm[k];if(!a)return null;let v=null;for(const q of a){if(q[0]<=ym)v=q[1];else break}return v}
function invest(){const y0=INV.y0,amt=INV.amt,ym0=y0+'-01',last=ylast('^KS11'),ymN=last?last.dt.slice(0,7):NOW.toISOString().slice(0,7);const yrs=(new Date(ymN+'-01')-new Date(ym0+'-01'))/(365.25*864e5);
  const fx0=fredAt('EXKOUS',ym0)||moAt('KRW=X',ym0),fxN=(ylast('KRW=X')||{}).v||fredAt('EXKOUS',ymN);
  const R=[];const add=(n,f,note,src)=>{if(f!=null&&isFinite(f))R.push({n,f,note,src})};
  const k0=moAt('^KS11',ym0);add('코스피 (한국 주식)',k0&&last?last.v/k0:null,'지수만(배당 빼고)','yh');
  const s0=moAt('^GSPC',ym0),sN=ylast('^GSPC');add('미국 S&P 500 (원화로)',s0&&sN&&fx0&&fxN?(sN.v*fxN)/(s0*fx0):null,'달러로 사서 원화로 바꿈, 배당 빼고','yh');
  const g0=moAt('GC=F',ym0),gN=ylast('GC=F');add('금 (원화로)',g0&&gN&&fx0&&fxN?(gN.v*fxN)/(g0*fx0):null,'금 선물 가격 기준','yh');
  const h0=fredAt('QKRN628BIS',ym0.slice(0,4)+'-01'),hN=ED.fm.QKRN628BIS?ED.fm.QKRN628BIS.at(-1)[1]:null;add('집 (전국 평균 집값)',h0&&hN?hN/h0:null,'집값 지수만(세금·이자·월세 빼고)','fred');
  let dep=1,n=0;for(let y=y0;y<TY;y++){const r=val(IK.dep,y);if(r){dep*=1+r.v/100*(y===y0?1:1);n++}}const curY=val(IK.dep,TY)||valNear(IK.dep,TY);if(curY)dep*=1+curY.v/100*((NOW.getMonth()+1)/12);add('은행 예금 (이자 복리)',n?dep:null,'해마다 평균 예금 금리로 굴림, 세금 빼기 전','fred');
  let inf=1;for(let y=y0;y<TY;y++){const r=val(IK.cpi,y);if(r)inf*=1+r.v/100}const cN=val(IK.cpi,TY);if(cN)inf*=1+cN.v/100*((NOW.getMonth()+1)/12);
  R.sort((a,b)=>b.f-a.f);const mx=Math.max(...R.map(r=>r.f),inf);
  return`<div class="grp" style="margin-top:20px">돈 굴리기 비교 <small>그때 넣었으면 지금 얼마?</small></div>
  <div class="ins"><div class="row"><label>시작 <select id="iv-y">${Array.from({length:TY-1985},(_,i)=>TY-1-i).map(y=>`<option ${y===y0?'selected':''}>${y}</option>`).join('')}</select>년 1월에</label><label><input id="iv-a" type="number" step="1000000" value="${amt}" style="width:140px;padding:5px;border:1.5px solid #e3e8f0;border-radius:7px"> 원</label><span class="meta">→ ${ymN.replace('-','년 ')}월 (${nf(yrs,1)}년)</span></div>
  <table class="t" style="margin-top:8px"><thead><tr><th>어디에</th><th>지금 돈</th><th>몇 배</th><th>1년 평균</th><th>물가 뺀 실제 가치</th><th style="width:28%"></th></tr></thead><tbody>${R.map(r=>`<tr><td><b>${esc(r.n)}</b><br><small class="meta">${esc(r.note)}</small></td><td><b>${won(amt*r.f)}</b></td><td>${nf(r.f,2)}배</td><td>${pchg((Math.pow(r.f,1/yrs)-1)*100)}</td><td>${won(amt*r.f/inf)}</td><td><div class="bar"><i style="width:${r.f/mx*100}%"></i></div></td></tr>`).join('')}<tr style="background:#fffbe6"><td><b>물가 (같은 물건 값)</b><br><small class="meta">소비자물가 누적</small></td><td>${won(amt*inf)}</td><td>${nf(inf,2)}배</td><td>${pchg((Math.pow(inf,1/yrs)-1)*100)}</td><td>—</td><td><div class="bar"><i style="width:${inf/mx*100};background:#f08a24"></i></div></td></tr></tbody></table>
  <p class="meta">"물가 뺀 실제 가치" = 지금 돈 ÷ 물가 상승 배수. 이 값이 처음 넣은 ${won(amt)}보다 적으면 실제로는 손해. 수수료·세금·배당은 빼고 계산한 단순 비교이고 투자 권유가 아니에요. 출처: Yahoo Finance(지수·금·환율), BIS(집값), 세계은행(예금 금리), IMF·세계은행(물가).</p></div>`}
let ST={s:null,per:'1y',sort:'r1y',dir:-1,cmp:[]};
function stocks(){const m=$('#m');const H=YH();if(!Object.keys(H).length){m.innerHTML='<p>증권 자료를 아직 못 받았어요.</p>';return}
  const k=ylast('^KS11'),q=ylast('^KQ11'),sp=ylast('^GSPC');const dt=k?k.dt:'';
  const card=s=>{const l=ylast(s);if(!l)return'';return`<div class="tile${ST.s===s?' on':''}" data-ys="${esc(s)}"><div class="tn">${esc((YN[s]||[s])[0])}</div><div class="tv">${yfmt(s,l.v)}</div><div class="td">하루 ${pchg(l.pv?(l.v/l.pv-1)*100:null)} · 1년 ${pchg(yret(s,365))}</div>${ysp(s)}${yhl(s)}<div class="ts">${esc((YN[s]||['',''])[1])}</div></div>`};
  const rows=Object.keys(H).filter(s=>/\.K[SQ]$/.test(s)).map(s=>{const l=ylast(s);return{s,n:(YN[s]||[s])[0],f:(YN[s]||['',''])[1],p:l&&l.v,d1:l&&l.pv?(l.v/l.pv-1)*100:null,r1m:yret(s,30),r3m:yret(s,91),r1y:yret(s,365),r3y:yret(s,1095),r5y:yret(s,1826),r10y:yret(s,3652)}});
  rows.sort((a,b)=>{const x=a[ST.sort],y=b[ST.sort];if(x==null)return 1;if(y==null)return -1;return(typeof x==='string'?x.localeCompare(y):x-y)*ST.dir});
  const th=(k,l)=>`<th class="s" data-sk="${k}">${l}${ST.sort===k?(ST.dir<0?' ▼':' ▲'):''}</th>`;
  const kosY=yret('^KS11',365),spY=yret('^GSPC',365);
  m.innerHTML=`<h1>증권 <small class="meta">${esc(dt)} 장 마감 기준 · 시세는 늦을 수 있어요</small></h1>
  <div class="lead">${k?`코스피 <b>${nf(k.v,2)}</b> (하루 ${pchg(k.pv?(k.v/k.pv-1)*100:null)}, 1년 ${pchg(kosY)})`:''}${q?` · 코스닥 <b>${nf(q.v,2)}</b> (1년 ${pchg(yret('^KQ11',365))})`:''}${sp?` · 미국 S&P 500 <b>${nf(sp.v,2)}</b> (1년 ${pchg(spY)})`:''}.
   ${kosY!=null&&spY!=null?`<div class="meta" style="margin-top:4px">지난 1년 한국 주식이 미국보다 <b>${nf(Math.abs(kosY-spY),1)}%p ${kosY>spY?'더 올랐어요':'덜 올랐어요'}</b>. 카드나 종목을 누르면 차트가 열려요.</div>`:''}</div>
  ${YG.map(([g,L])=>`<div class="grp">${esc(g)}</div><div class="tiles">${L.map(card).join('')}</div>`).join('')}
  <div id="ysd"></div>
  ${heat()}
  ${invest()}
  <div class="grp" style="margin-top:20px">한국 대형주 ${rows.length}개 <small>제목을 누르면 정렬 · 종목을 누르면 차트</small></div>
  <div class="tw"><table class="t"><thead><tr>${th('n','종목')}<th>하는 일</th>${th('p','현재가')}${th('d1','하루')}${th('r1m','1개월')}${th('r3m','3개월')}${th('r1y','1년')}${th('r3y','3년')}${th('r5y','5년')}${th('r10y','10년')}<th>1년 흐름</th></tr></thead><tbody>${rows.map(r=>`<tr class="${ST.s===r.s?'sel':''}" data-ys="${esc(r.s)}" style="cursor:pointer"><td><b>${esc(r.n)}</b></td><td class="meta" style="text-align:left">${esc(r.f)}</td><td>${yfmt(r.s,r.p)}</td><td>${pchg(r.d1)}</td><td>${pchg(r.r1m)}</td><td>${pchg(r.r3m)}</td><td>${pchg(r.r1y)}</td><td>${pchg(r.r3y)}</td><td>${pchg(r.r5y)}</td><td>${pchg(r.r10y)}</td><td style="width:120px">${ysp(r.s).replace('class="tsp"','class="tsp" style="height:24px;width:110px"')}</td></tr>`).join('')}</tbody></table></div>
  <p class="meta">수익률 = 그 기간 첫날 종가 대비 지금 종가(배당 제외). 시가총액 순위는 <a href="https://data.krx.co.kr" target="_blank" rel="noopener">한국거래소 정보데이터시스템 ↗</a>에서 확인. 이 화면은 투자 권유가 아니라 흐름을 보는 용도예요. 시세 출처: Yahoo Finance(원자료 한국거래소·각국 거래소). 자료 받은 날 ${esc((ED.at||{}).yh||'')}.</p>`;
  m.querySelectorAll('[data-ys]').forEach(e=>e.onclick=()=>{ST.s=e.dataset.ys;ST.cmp=[];stocks();saveHash();setTimeout(()=>{const d=$('#ysd');if(d)d.scrollIntoView({behavior:'smooth',block:'start'})},30)});
  const ivy=$('#iv-y'),iva=$('#iv-a');if(ivy){ivy.onchange=()=>{INV.y0=+ivy.value;stocks()};iva.onchange=()=>{INV.amt=+iva.value||1e7;stocks()}}
  m.querySelectorAll('[data-hm]').forEach(e=>e.onclick=()=>{HM=e.dataset.hm;stocks()});
  m.querySelectorAll('[data-sk]').forEach(e=>e.onclick=()=>{const k=e.dataset.sk;if(ST.sort===k)ST.dir*=-1;else{ST.sort=k;ST.dir=k==='n'?1:-1}stocks()});
  if(ST.s)ydetail()}
function ydetail(){const w=$('#ysd'),s=ST.s,y=YH()[s];if(!w||!y)return;const l=ylast(s);
  const P=[['1m','1개월',30],['3m','3개월',91],['6m','6개월',182],['1y','1년',365],['2y','2년',730],['5y','5년',1826],['10y','10년',3652],['max','전체',1e6]];const per=P.find(p=>p[0]===ST.per)||P[3];
  const ser=s2=>{const z=YH()[s2];if(!z)return[];const src=per[2]<=730?z.d:z.mo;const L=src[src.length-1];if(!L)return[];const t=new Date(L[0]);t.setDate(t.getDate()-per[2]);const ts=per[2]>1e5?'0':t.toISOString().slice(0,10);return src.filter(q=>q[0]>=ts).map(q=>{const d=new Date(q[0]);return[d.getFullYear()+(d.getMonth())/12+(d.getDate()-1)/365,q[1]]})};
  const base=ser(s);let S=[{n:(YN[s]||[s])[0],c:'#1f6bff',pts:base,w:2.6}];const norm=ST.cmp.length>0;
  if(norm){const nz=p=>p.length?p.map(q=>[q[0],q[1]/p[0][1]*100]):p;S=[{n:(YN[s]||[s])[0],c:'#1f6bff',pts:nz(base),w:2.6}].concat(ST.cmp.map((c,i)=>({n:(YN[c]||[c])[0],c:['#e04b4b','#14a06b','#f08a24','#7a5cff'][i%4],pts:nz(ser(c))})))}
  const rets=[['1개월',30],['3개월',91],['6개월',182],['1년',365],['3년',1095],['5년',1826],['10년',3652]].map(([n,d])=>[n,yret(s,d)]);
  let peak=-1e18,mdd=0,pk='';for(const q of y.mo){if(q[1]>peak){peak=q[1];pk=q[0]}mdd=Math.min(mdd,(q[1]/peak-1)*100)}const fromPeak=l?(l.v/Math.max(...y.mo.map(q=>q[1]),l.v)-1)*100:null;
  const cands=['^KS11','^KQ11','^GSPC','^IXIC','^N225','005930.KS','000660.KS','GC=F'].filter(c=>c!==s&&YH()[c]);
  w.innerHTML=`<div class="dd"><div class="ddbar"><b style="font-size:16px">${esc((YN[s]||[s])[0])}</b><span class="meta">${esc((YN[s]||['',''])[1])} · ${esc(y.m.ex||'')}</span><button class="btn" id="ysx" style="margin-left:auto">✕ 닫기</button></div>
  <div style="padding:12px 14px"><div class="row"><span class="big">${l?yfmt(s,l.v):'—'}</span><span>하루 ${pchg(l&&l.pv?(l.v/l.pv-1)*100:null)}</span><span class="meta">${l?l.dt:''}</span></div>
  <div class="row" style="margin:8px 0"><div class="seg">${P.map(p=>`<button data-yp="${p[0]}" class="${p[0]===per[0]?'on':''}">${p[1]}</button>`).join('')}</div><span class="meta">겹쳐 보기:</span>${cands.map(c=>`<button class="btn" data-yc="${esc(c)}" style="${ST.cmp.includes(c)?'border-color:#1f6bff;color:#0a4dff;font-weight:700':''}">${esc((YN[c]||[c])[0])}</button>`).join('')}</div>
  <div class="ch" id="ysch"></div>${norm?'<div class="meta">겹쳐 볼 때는 기간 첫날을 100으로 맞춰 오른 폭을 비교해요.</div>':''}
  <div class="cards2" style="margin-top:10px"><div class="ins"><b class="h">기간별 수익률</b><table class="t">${rets.map(([n,v])=>`<tr><td>${n}</td><td>${pchg(v)}</td></tr>`).join('')}</table></div>
  <div class="ins"><b class="h">위험 보기</b><ul><li>역대 최고점 대비 지금 <b>${nf(fromPeak,1)}%</b></li><li>월말 기준 가장 크게 떨어졌던 폭(최고점→바닥) <b>${nf(mdd,1)}%</b></li>${y52(s)?`<li>52주 범위 ${yfmt(s,y52(s).lo)} ~ ${yfmt(s,y52(s).hi)}</li>`:''}<li>자료: ${y.mo.length?y.mo[0][0].slice(0,7):''}부터 월별 ${y.mo.length}개, 최근 2년 일별 ${y.d.length}개</li></ul></div></div>
  <div class="src">출처: ${ysrc(s)}</div></div></div>`;
  const xl=v=>{const yy=Math.floor(v+1e-9),mm=Math.floor((v-yy)*12+1e-9)+1;return per[2]<=730?`${yy}년 ${mm}월`:`${yy}년 ${mm}월`};
  chart($('#ysch'),S,{zero:false,gapX:per[2]<=730?0.05:0.2,snap:per[2]<=730?0.01:0.05,xl,fv:v=>norm?nf(v,1):yfmt(s,v),fy:v=>nf(v,norm||v<100?1:0),h:300,ev:per[2]>3000?1:0});
  $('#ysx').onclick=()=>{ST.s=null;stocks()};w.querySelectorAll('[data-yp]').forEach(e=>e.onclick=()=>{ST.per=e.dataset.yp;ydetail()});w.querySelectorAll('[data-yc]').forEach(e=>e.onclick=()=>{const c=e.dataset.yc;ST.cmp=ST.cmp.includes(c)?ST.cmp.filter(z=>z!==c):ST.cmp.concat(c);ydetail()})}

/* ---------- 한 장 리포트 (인쇄·PDF 저장) ---------- */
function report(){const w=window.open('','_blank');if(!w){alert('팝업이 막혀 있어요.');return}const rows=SHOW_HOME.map(k=>IK[k]).map(x=>{const r=valNear(x,Y),p=r?valNear(x,r.y-1):null;return`<tr><td>${esc(GR[x.g][0])}</td><td><b>${esc(x.n)}</b></td><td>${r?fmt(x,r.v):'—'}${r&&(r.est||r.part)?' *':''}${r&&r.y!==Y?` (${r.y})`:''}</td><td>${r&&p?delta(x,r.v,p.v):''}</td><td>${r?esc((srcOf(r.src)||[''])[0].split(' — ')[0]):''}</td></tr>`}).join('');
  const mk=['^KS11','^KQ11','KRW=X','^GSPC','^VIX'].map(s2=>{const l=ylast(s2);return l?`<td><b>${esc((YN[s2]||[s2])[0])}</b><br>${yfmt(s2,l.v)} ${pchg(l.pv?(l.v/l.pv-1)*100:null)}</td>`:''}).join('');
  const lead0=document.createElement('div');lead0.innerHTML=lead();lead0.querySelectorAll('details').forEach(d=>d.remove());
  w.document.write(`<!doctype html><meta charset="utf-8"><title>${Y}년 한국 경제 한 장 리포트</title><style>body{font-family:Pretendard,"Apple SD Gothic Neo",sans-serif;max-width:820px;margin:20px auto;color:#1b2333;font-size:12.5px;line-height:1.5}h1{font-size:20px;margin:0 0 6px;color:#0a4dff}table{width:100%;border-collapse:collapse;margin:8px 0}th,td{border-bottom:1px solid #e3e8f0;padding:5px 6px;text-align:left}th{background:#f0f4fb}.up{color:#e0322b}.dn{color:#1f6bff}.good{color:#11875d}.bad{color:#e0322b}.eq{color:#6b7486}.lead{border-left:4px solid #1f6bff;padding:6px 10px;background:#f6f9ff}.meta{color:#6b7486;font-size:11px}a{color:#0a4dff}button{display:none}</style>
  <h1>경제 프로그램 — ${Y}년 한국 경제 한 장 리포트</h1><div class="meta">만든 날 ${NOW.toISOString().slice(0,10)} · 자료: IMF 세계경제전망·세계은행·FRED(OECD·BIS)·한국은행·Yahoo Finance(원자료 한국거래소)</div>
  <div class="lead">${lead0.innerHTML}</div><h3>최근 장</h3><table><tr>${mk}</tr></table><h3>지표 ${SHOW_HOME.length}개</h3><table><tr><th>분야</th><th>지표</th><th>값</th><th>전년 대비</th><th>출처</th></tr>${rows}</table><p class="meta">* IMF 전망이거나 그해 일부 기간 평균. 괄호 안 연도는 그해 자료가 없어 가장 최근 값. 전체 화면: ${esc(location.href)}</p><script>onload=()=>print()<\/script>`);w.document.close()}
/* ---------- 주소에 상태 저장 (공유·새로고침해도 그대로) ---------- */
let BOOT=1;function saveHash(){if(BOOT||(window.UI2&&UI2.has(tab)))return;const q=new URLSearchParams();{const s0=new URLSearchParams((location.hash.split('?')[1])||'').get('s');if(s0&&SECX.some(x=>x[0]===tab))q.set('s',s0)}q.set('y',Y);if(tab==='home'&&DD[0])q.set('k',DD[0].k);if(tab==='stocks'&&ST.s)q.set('s',ST.s);const h='#'+tab+'?'+q.toString();if(location.hash!==h)history.replaceState(null,'',h)}
function readHash(){const h=(location.hash||(window.UI2?'#x-home':'#globe')).slice(1);const[t,qs]=h.split('?');const q=new URLSearchParams(qs||'');return{t:(TABS.some(x=>x[0]===t)||SECX.some(x=>x[0]===t)||(window.UI2&&UI2.has(t)))?t:(window.UI2?'x-home':'globe'),y:q.get('y')?+q.get('y'):null,k:q.get('k'),s:q.get('s')}}
/* ---------- 찾기 ---------- */
function searchInit(){const inp=$('#eq'),box=$('#eqr');let L=[],sel=0;
  const all=()=>[...I.map(x=>({t:x.n,s:x.sub,go:()=>{location.hash='#home?y='+Y+'&k='+x.k}})),...Object.entries(YN).map(([k,v])=>({t:v[0],s:v[1]+' · 증권',go:()=>{location.hash='#stocks?y='+Y+'&s='+encodeURIComponent(k)}})),...TABS.map(([k,n])=>({t:n,s:'화면',go:()=>{location.hash='#'+k}})),...glaU().map(g=>({t:g[0],s:g[2]+' · 용어',go:()=>{location.hash='#gloss'}}))];
  const show=()=>{const v=inp.value.trim().toLowerCase();if(!v){box.style.display='none';return}L=all().filter(o=>(o.t+' '+o.s).toLowerCase().includes(v)).slice(0,14);sel=0;box.innerHTML=L.length?L.map((o,i)=>`<a data-i="${i}" class="${i===sel?'on':''}">${esc(o.t)}<small>${esc(o.s)}</small></a>`).join(''):'<a class="meta">찾는 게 없어요</a>';box.style.display='block';box.querySelectorAll('[data-i]').forEach(a=>a.onmousedown=e=>{e.preventDefault();pick(+a.dataset.i)})};
  const pick=i=>{const o=L[i];if(!o)return;inp.value='';box.style.display='none';inp.blur();o.go()};
  inp.oninput=show;inp.onfocus=show;inp.onblur=()=>setTimeout(()=>box.style.display='none',150);
  inp.onkeydown=e=>{if(e.key==='ArrowDown'){sel=Math.min(L.length-1,sel+1)}else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1)}else if(e.key==='Enter'){pick(sel);return}else if(e.key==='Escape'){inp.value='';show();return}else return;e.preventDefault();box.querySelectorAll('[data-i]').forEach(a=>a.classList.toggle('on',+a.dataset.i===sel))};
  document.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement.tagName!=='INPUT'&&document.activeElement.tagName!=='SELECT'){e.preventDefault();inp.focus()}})}
/* ---------- 연도 · 탭 ---------- */
function setY(y){Y=Math.max(YMIN,Math.min(YMAX,y));saveHash();$('#ey').value=Y;$('#eyr').value=Y;$('#eyt').textContent=Y>=IMF_EST?'IMF 전망 포함':Y===TY-1?'잠정':'실적';$('#eyt').className='tag'+(Y>=IMF_EST?' est':'');
  if(tab==='budget'&&typeof bxSetY==='function'){try{bxSetY(Math.min(2027,Y))}catch(e){}}else render();glaRun()}
function secDraw(){const sx=SECX.some(x=>x[0]===tab);if(!sx)try{localStorage.setItem('ec-last',tab)}catch(e){}document.body.classList.toggle('secx',sx);document.querySelectorAll('#secbar a').forEach(a=>a.classList.toggle('on',sx?a.dataset.s===tab:a.dataset.s==='stock'))}
function render(){if(window.UI2){UI2.shell();UI2.mark(tab)}if(window.UI2&&UI2.has(tab)){if(window.SUBBAR)SUBBAR.hide();if(window.TS&&TS.stop)TS.stop();if(window.TR)TR.stop();if(window.GL)GL.stop();document.body.classList.remove('trmode','secx');{const w=$('#dd');if(w)w.remove()}UI2.page(tab,document.getElementById('m'));glaRun();return}if(window.UI2)UI2.leave();secDraw();if(window.SUBBAR)SUBBAR.hide();if(SECX.some(x=>x[0]===tab)){if(window.TS&&TS.stop)TS.stop();if(window.TR)TR.stop();if(window.GL)GL.stop();document.body.classList.remove('trmode');AS.page(tab,document.getElementById('m'));return}document.querySelectorAll('#tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===tab));{const mb=document.getElementById('tmore');if(mb){const k=TABS.findIndex(x=>x[0]===tab);mb.classList.toggle('on',k>=TMAIN);mb.querySelector('span').textContent=k>=TMAIN?TABS[k][1]:'더보기';document.getElementById('tmenu').classList.remove('open')}}if(window.TR&&tab!=='coinpro'&&tab!=='hts')TR.stop();if(window.GL&&tab!=='globe')GL.stop();{const tr=['globe','whale','news','ihome','kiwoom','screen','perf','hts','kstock','coin','bot','budget','coinpro','stockpro','botpro'].includes(tab);document.body.classList.toggle('trmode',tr)}const f={home,budget,stocks,charts,two,net,world,month,center,gloss:glossTab,src:srcTab,globe:()=>GL.boot(),whale:()=>WH.boot(),news:()=>NW.boot(),coin:()=>TS.coin(),kstock:()=>TS.stock(),bot:()=>TS.bot(),ihome:()=>TS.home(),screen:()=>{window.TS&&TS.stop&&TS.stop();KW.scPage(document.getElementById('m'))},perf:()=>{window.TS&&TS.stop&&TS.stop();PF.page(document.getElementById('m'))},kiwoom:()=>{window.TS&&TS.stop&&TS.stop();KW.page(document.getElementById('m'))},coinpro:()=>TR.coin(),stockpro:()=>TR.stock(),botpro:()=>TR.bot(),hts:()=>TR.hts()}[tab]||home;if(tab!=='home'){const w=$('#dd');if(w)w.remove();}f();if(tab==='home'&&DD.length)ddDraw();glaRun()}
function boot(){if(!window.ED){$('#m').innerHTML='<p>자료 파일(econ/data.js)을 못 불러왔어요.</p>';return}
  const s=$('#ey');for(let y=YMAX;y>=YMIN;y--)s.insertAdjacentHTML('beforeend',`<option value="${y}">${y}년${y>=IMF_EST?' (전망)':''}</option>`);s.onchange=()=>setY(+s.value);
  const r=$('#eyr');r.oninput=()=>setY(+r.value);document.querySelectorAll('[data-yd]').forEach(b=>b.onclick=()=>setY(Y+(+b.dataset.yd)));
  {const sb=$('#secbar');if(sb){sb.innerHTML=`<a data-s="today" href="#today">🧭 오늘의 판단</a><a data-s="stock" href="#">📈 주식</a>`+SECX.filter(x=>x[0]!=='today').map(([k,n])=>`<a data-s="${k}" href="#${k}">${n}</a>`).join('');sb.querySelector('[data-s=stock]').onclick=e=>{e.preventDefault();let l='globe';try{l=localStorage.getItem('ec-last')||'globe'}catch(_){}location.hash='#'+l}}}
  $('#tabs').innerHTML=TABS.slice(0,TMAIN).map(([k,n])=>`<a href="#${k}" data-t="${k}">${esc(n)}</a>`).join('')+`<div class="tmw"><button id="tmore" type="button"><span>더보기</span> ▾</button><div id="tmenu" class="tmenu">${TABS.slice(TMAIN).map(([k,n])=>`<a href="#${k}" data-t="${k}">${esc(n)}</a>`).join('')}</div></div>`;$('#tmore').onclick=e=>{e.stopPropagation();$('#tmenu').classList.toggle('open')};document.addEventListener('click',()=>{const t=$('#tmenu');if(t)t.classList.remove('open')});
  const go=()=>{const h=readHash();tab=h.t;if(h.y&&h.y!==Y){Y=Math.max(YMIN,Math.min(YMAX,h.y));s.value=Y;r.value=Y}if(tab==='home'&&h.k&&IK[h.k]&&(!DD[0]||DD[0].k!==h.k))DD=[{t:'ind',k:h.k}];if(tab==='stocks'&&h.s)ST.s=h.s;render();if(tab==='home'&&h.k){const t=document.querySelector(`.tile[data-k="${h.k}"]`);if(t){t.classList.add('on');setTimeout(()=>{const d=$('#dd');(d||t).scrollIntoView({behavior:'smooth',block:'center'})},60)}}if(tab==='stocks'&&h.s)setTimeout(()=>{const d=$('#ysd');if(d)d.scrollIntoView({behavior:'smooth',block:'start'})},60);saveHash()};addEventListener('hashchange',go);searchInit();$('#erp').onclick=report;
  $('#ftat').textContent='자료 받은 날: '+Object.values(ED.at||{}).sort().pop();
  document.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;if(e.key==='ArrowLeft')setY(Y-1);if(e.key==='ArrowRight')setY(Y+1)});
  Y=Math.min(TY,YMAX);const h0=readHash();if(h0.y)Y=h0.y;s.value=Y;r.value=Y;tab=h0.t;setY(Y);BOOT=0;go()}
return{boot,setY,I,val}})();
/* 새 버전 자동 반영: 1분마다 econ/ver.json 확인 → 화면 버전과 다르면 입력 중이 아닐 때 새로고침 */
(function(){const me=((document.querySelector('script[src*="econ/econ.js"]')||{}).src||'').split('v=')[1];if(!me)return;
 setInterval(async()=>{try{const j=await fetch('econ/ver.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.json());if(j.v&&j.v!==me){const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;location.reload()}}catch(e){}},60000)})();

/* 맨 위 탭(부동산·채권·현물·뉴스·예측 검증) 밑 세부 탭 줄 — 주식 탭과 같은 모양 */
window.SUBBAR=(function(){const N=()=>document.getElementById('subbar');
 function get(tab,def,ok){let s=null;try{s=new URLSearchParams((location.hash.split('?')[1])||'').get('s')}catch(_){}if(!s)try{s=localStorage.getItem('sub-'+tab)}catch(_){}return s&&(!ok||ok.includes(s))?s:def}
 function set(tab,items,cur,pick){const n=N();if(!n)return;n.innerHTML=items.map(([k,l,t])=>`<a data-k="${k}" class="${k===cur?'on':''}" href="#${tab}?s=${k}"${t?` title="${t}"`:''}>${l}</a>`).join('');n.style.display='';
  n.onclick=e=>{const a=e.target.closest('a[data-k]');if(!a)return;e.preventDefault();const k=a.dataset.k;n.querySelectorAll('a').forEach(x=>x.classList.toggle('on',x===a));try{localStorage.setItem('sub-'+tab,k)}catch(_){}
   const q=new URLSearchParams((location.hash.split('?')[1])||'');q.set('s',k);history.replaceState(null,'','#'+tab+'?'+q.toString());pick(k);const m=document.getElementById('m');if(m&&m.getBoundingClientRect().top<0)window.scrollTo({top:0,behavior:'smooth'})}}
 function hide(){const n=N();if(n){n.innerHTML='';n.style.display='none'}}
 function show(root,k){root.querySelectorAll('[data-sx]').forEach(el=>{const L=el.dataset.sx.split(' ');el.style.display=(L.includes(k)||L.includes('*'))?'':'none'})}
 return{get,set,hide,show}})();
