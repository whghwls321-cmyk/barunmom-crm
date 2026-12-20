/* 🤖 AI › 🦾 피지컬 AI 숨은 강자: 일반인은 잘 모르지만 증권사·업계 분석가들이 공통으로 꼽는 회사.
   ① 로봇 관절(액추에이터) 부품 회사(상장)  ② 한국 회사  ③ 로봇 두뇌를 만드는 비상장 회사.
   자료: 2026-12-20 기준 공개 기사·증권사 리포트 요약(Claude 정리). 사라·팔아라 추천 아님. */
(function(){
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(typeof GLA!=='undefined')GLA.push(
 ['VLA','Vision-Language-Action model','시각-언어-행동 모델','카메라로 보고, 말로 된 지시를 이해해서, 로봇 팔·다리 움직임을 바로 만들어 내는 AI. 로봇의 "두뇌".'],
 ['BOM','Bill of Materials','부품 원가표','물건 하나를 만드는 데 들어가는 부품 목록과 값. "로봇 원가에서 관절이 몇 %"를 따질 때 써요.'],
 ['RV','Rotary Vector reducer','RV 감속기(회전 벡터 감속기)','큰 힘이 드는 로봇 허리·어깨 관절에 쓰는 튼튼한 감속기. 일본 나브테스코가 원조.'],
 ['ARR','Annual Recurring Revenue','연간 반복 매출','구독처럼 매년 꾸준히 들어오는 매출을 1년치로 환산한 값.'],
 ['JPM','J.P. Morgan','제이피모건(미국 투자은행)','미국 최대 은행. 증권 분석 리포트를 내요.']);
/* 숫자 칩: [보이는 값, 왜 그 값인지(근거)] */
const N=(v,w)=>`<button class="painum" data-w="${E(w)}">${E(v)}</button>`;
const SRC={
 jpm:['JP모건 4대 병목 요약(2026-11)','https://tramie68.substack.com/p/jp-morgan-identifies-four-bottlenecks'],
 hg:['휴머노이드 관절 공급망 지도(2026-09)','https://humanoid.guide/humanoid-actuator-supplier-landscape/'],
 ca:['투자 가능한 병목(2026-05)','https://constraintalpha.substack.com/p/humanoid-robotics-the-investable'],
 pat:['칩은 문제의 5%(PatSnap)','https://www.patsnap.com/resources/blog/articles/humanoid-robots-in-2026-chips-are-5-of-the-problem/'],
 ms:['모건스탠리 휴머노이드 25(2025-12)','https://letsdatascience.com/news/morgan-stanley-lists-25-humanoid-tech-winners-ec797029'],
 hana:['로보티즈 하나증권 리포트(2026-04)','https://www.newspim.com/news/view/20260423000081'],
 hk:['에스피지 실적 눈높이 상향(한국경제 2026-12-06)','https://www.hankyung.com/article/202612062091i'],
 fn:['"로보티즈 유일한 초과수요"(파이낸셜뉴스 2026-09)','https://www.fnnews.com/news/202609101000401979'],
 fb:['피지컬 인텔리전스 206억 달러 가치(포브스 2026-12-16)','https://www.forbes.com/sites/annatong/2026/12/16/robot-startup-physical-intelligence-raises-15-billion-at-206-billion-valuation/'],
 lw:['피지컬 AI 기업 가치 순위(2026-11)','https://getleadwave.io/blog/physical-ai-companies'],
 gv:['제네시스 AI 5억 달러 투자(2026-11)','https://valueaddvc.com/blog/genesis-ai-valuation-500m-round-3b-price-tag-vs-figure-ai-skild-ai']};
/* g: 1 관절 부품(해외) 2 한국 3 비상장 두뇌. s: 전문가 자료에 이름이 나온 곳 수(최대 3 표시) */
const C=[
 {g:1,n:'하모닉드라이브 시스템즈',en:'Harmonic Drive Systems',tk:'6324.T',c:'🇯🇵 일본',role:'정밀 감속기(관절 속 톱니)의 원조',s:3,
  one:'로봇 관절 속 "작고 정밀한 톱니"의 원조. 옵티머스에도 들어간다는 보도.',
  why:['로봇 관절은 모터가 빠르게 돌면 그 힘을 천천히·세게 바꿔 주는 감속기가 꼭 필요한데, 작고 정밀한 "하모닉 감속기"를 처음 만든 회사예요.','분석 자료 3곳이 "꼭 거쳐야 하는 병목"으로 꼽았어요. 테슬라 옵티머스 감속기를 중국 리더드라이브와 나눠 공급한다는 보도가 있어요(테슬라 확인 안 함).'],
  nums:[['세계 정밀 감속기 점유 약 40%','분석 글 작성자가 업계 자료로 쓴 수치(JP모건 숫자는 아님). 출처: JP모건 4대 병목 요약 글'],['옵티머스 1대에 감속기 약 14개','관절 공급망 지도(2026-09): 옵티머스 1대당 하모닉 감속기 약 14개']],
  risk:'중국 리더드라이브가 40~60% 싼 값으로 따라오는 중. 주가에 기대가 이미 많이 들어가 있음.',src:['jpm','hg','ca']},
 {g:1,n:'리더드라이브(绿的谐波)',en:'Leaderdrive',tk:'688017.SS',c:'🇨🇳 중국',role:'값싼 하모닉 감속기 대량 생산',s:3,
  one:'JP모건이 꼽은 관절 회사. 중국 감속기 1위, 일본산보다 훨씬 쌈.',
  why:['JP모건이 휴머노이드 관절 "추천 공급사" 3곳 중 하나로 이름을 올렸어요.','중국 휴머노이드(애지봇·유비텍)가 이 회사 감속기를 써요. 중국이 휴머노이드를 가장 많이 만드는 나라라 물량이 커요.'],
  nums:[['중국 하모닉 감속기 점유 30~40%','JP모건 추정(2026-11 리포트 요약)'],['2025년 425,158개 판매(+72%)','관절 공급망 지도(2026-09): 2025년 판매 수량, 1년 전보다 72% 증가'],['일본산 값의 40~60%','관절 공급망 지도: 중국산 하모닉 감속기 가격 보도치']],
  risk:'미국·중국 갈등으로 미국 로봇 회사가 중국 부품을 빼면 타격. 중국 본토 주식이라 한국에서 사기 번거로움.',src:['jpm','hg']},
 {g:1,n:'나브테스코',en:'Nabtesco',tk:'6268.T',c:'🇯🇵 일본',role:'큰 관절용 RV 감속기',s:2,
  one:'허리·어깨처럼 큰 힘이 드는 관절용 감속기 세계 1위.',
  why:['공장 로봇 팔 허리·어깨 관절에 들어가는 RV(Rotary Vector, 회전 벡터) 감속기의 원조예요.','휴머노이드도 다리·허리에는 큰 힘이 필요해서 병목 부품으로 꼽혀요.'],
  nums:[['RV 감속기 세계 점유 약 60%','JP모건 요약 글 작성자가 쓴 업계 수치(JP모건 숫자 아님)']],
  risk:'휴머노이드보다 기존 공장 로봇 매출 비중이 커서, 공장 투자 경기가 나쁘면 같이 흔들림.',src:['jpm','ca']},
 {g:1,n:'셰플러',en:'Schaeffler',tk:'SHA0.DE',c:'🇩🇪 독일',role:'베어링 → 휴머노이드 관절 통째 공급',s:2,
  one:'베어링 회사가 휴머노이드 관절을 통째로 공급하기 시작.',
  why:['영국 휴머노이드 회사 Humanoid의 "우선 관절 공급사"로 정해졌고, 5년간 자기 공장에 휴머노이드 수백 대를 쓰기로 했어요(2026-01).','관절을 모터·감속기·센서까지 한 덩어리로 파는 몇 안 되는 대형 회사예요.'],
  nums:[['로봇 원가의 약 50%가 관절','셰플러가 직접 밝힌 비율(관절 공급망 지도 인용)'],['휴머노이드 수백 대 도입(5년)','투자 가능한 병목 글(2026-05): Humanoid와 2026-01 협약']],
  risk:'아직 매출 대부분은 자동차 부품. 휴머노이드는 작은 비중.',src:['ca','hg']},
 {g:1,n:'THK',en:'THK',tk:'6481.T',c:'🇯🇵 일본',role:'직선으로 움직이는 관절(볼스크루·가이드)',s:2,
  one:'팔꿈치·무릎처럼 "밀고 당기는" 관절 부품의 강자.',
  why:['옵티머스 같은 로봇은 회전 관절 말고도 밀고 당기는 직선 관절을 많이 써요. 그 핵심인 볼스크루·리니어 가이드 강자예요.','투자 가능한 병목 글이 "로봇급 움직임의 기초"로 꼽았어요(NSK·하이윈과 함께).'],
  nums:[['옵티머스 1대에 롤러 스크루 14~16개','관절 공급망 지도(2026-09)']],
  risk:'중국 회사들이 롤러 스크루를 절반 값에 만들기 시작.',src:['ca','hg']},
 {g:1,n:'산화 인텔리전트',en:'Sanhua Intelligent Controls',tk:'002050.SZ',c:'🇨🇳 중국',role:'옵티머스 직선 관절 조립(보도)',s:1,
  one:'테슬라 옵티머스 관절을 조립한다고 보도된 회사.',
  why:['테슬라는 관절을 직접 설계하고 만드는 건 맡기는데, 직선 관절 조립을 산화가 맡는다는 보도가 있어요(테슬라 확인 안 함).','원래 에어컨·전기차 냉각 부품 회사라 대량 생산 실력이 검증됐어요.'],
  nums:[['옵티머스 부품의 약 70%가 중국산','중국 측 자료 주장(관절 공급망 지도 인용). 방향만 참고']],
  risk:'공급 사실이 공식 확인 안 됨. 테슬라 일정이 밀리면 기대가 꺼짐.',src:['hg']},
 {g:1,n:'투오푸 그룹',en:'Ningbo Tuopu Group',tk:'601689.SS',c:'🇨🇳 중국',role:'옵티머스 회전 관절·손 모터(보도)',s:1,
  one:'옵티머스 회전 관절·손 모터 공급 후보로 보도.',
  why:['테슬라 전기차 부품을 오래 납품해 온 회사로, 옵티머스 회전 관절 모듈과 손 모터를 맡는다는 보도가 있어요(테슬라 확인 안 함).'],
  nums:[['손 하나에 작은 모터 약 20개','관절 공급망 지도: 옵티머스 손 1개당 코어리스 모터 약 20개']],
  risk:'산화와 같음: 공식 확인 없음, 테슬라 의존.',src:['hg']},
 {g:1,n:'헤사이',en:'Hesai Group',tk:'HSAI',c:'🇨🇳 중국(미국 상장)',role:'로봇 눈(라이다 센서)',s:1,
  one:'모건스탠리가 "기초 공급사"로 꼽은 라이다(레이저 거리 센서) 회사.',
  why:['모건스탠리 휴머노이드 25곳 목록에서 엔비디아·삼성과 함께 이름이 직접 나온 센서 회사예요.','로봇이 주변 거리를 재는 라이다를 싸게 대량 생산해요.'],
  nums:[],risk:'미국의 중국 기업 제재 대상 논란이 있었음.',src:['ms']},
 {g:2,n:'로보티즈',en:'ROBOTIS',tk:'108490.KQ',c:'🇰🇷 한국',role:'작은 로봇 관절 "다이나믹셀"',s:3,
  one:'JP모건 관절 추천 3곳 중 유일한 한국 회사. 주문이 만드는 양보다 많음.',
  why:['JP모건이 휴머노이드 관절 추천 공급사로 팀켄·리더드라이브와 함께 꼽았어요.','전 세계 로봇 연구실이 쓰는 표준 관절 "다이나믹셀"을 만들어요. 매출의 약 90%가 X 시리즈 관절이에요.','파이낸셜뉴스는 로봇 업종에서 "유일하게 주문이 공급을 넘는 회사"라고 했어요.'],
  nums:[['관절 주문 2025년 약 40만 개 → 2026년 100만 개+','하나증권 박찬솔 연구원 추정(2026-04-23)'],['2026년 매출·영업이익 2배 이상 예상','하나증권(2026-04-23). 2025년 매출 389억 원, 영업이익 33억 원'],['4분기 영업이익 예상 17억 원(1주일 새 +11.3%)','한국경제 2026-12-06 에픽AI 컨센서스']],
  risk:'회사 크기가 작아 기대에 주가가 크게 출렁임. 목표가가 최근 일부 내려감(삼성·iM증권).',src:['jpm','hana','fn','hk']},
 {g:2,n:'에스피지',en:'SPG',tk:'058610.KQ',c:'🇰🇷 한국',role:'정밀 감속기·모터',s:1,
  one:'한국판 감속기 회사. 4분기 이익 예상이 1주일 만에 20% 올라감.',
  why:['모터와 감속기를 함께 만드는 한국 회사로, 휴머노이드용 정밀 감속기 국산화 기대를 받아요.','증권가 이익 예상치가 계속 오르는 중이에요.'],
  nums:[['4분기 영업이익 예상 52억 원(1주일 새 +20%)','한국경제 2026-12-06, 에픽AI 컨센서스(증권사 예상 평균)']],
  risk:'큰 휴머노이드 회사에 납품한다는 공식 발표는 아직 없음.',src:['hk']},
 {g:2,n:'현대모비스',en:'Hyundai Mobis',tk:'012330.KS',c:'🇰🇷 한국',role:'보스턴다이내믹스 아틀라스 관절',s:1,
  one:'아틀라스(보스턴다이내믹스 휴머노이드) 관절 공급 계약.',
  why:['아틀라스가 양산에 들어가면 관절을 공급하기로 계약돼 있어요. 현대차그룹 안에서 로봇 관절을 맡는 회사가 된 셈이에요.'],
  nums:[['관절이 로봇 재료비의 약 60%','현대모비스가 밝힌 비율(관절 공급망 지도 인용)']],
  risk:'매출 대부분이 자동차 부품이라 로봇 효과는 몇 년 뒤.',src:['hg']},
 {g:3,n:'피지컬 인텔리전스',en:'Physical Intelligence (π)',tk:'비상장',c:'🇺🇸 미국',role:'어떤 로봇이든 움직이는 AI 두뇌',s:3,
  one:'로봇계의 "OpenAI". 구글 딥마인드·스탠퍼드·버클리 출신이 2024년 세움.',
  why:['로봇 몸은 안 만들고, 아무 로봇에나 넣는 두뇌 AI(VLA: Vision-Language-Action, 시각-언어-행동 모델)만 만들어요.','12월 공개한 π1은 30분 걸리는 일(커피 내리기, 전선 조립)을 하고 실수도 스스로 고쳐요.','구글 계열 CapitalG, 제프 베이조스 등이 투자했어요.'],
  nums:[['기업 가치 206억 달러(약 30조 원)','포브스 2026-12-16: 15억 달러 투자 유치, 올해 초 115억 달러에서 약 1.8배'],['π1 모델 크기 80억 매개변수','포브스 2026-12-16']],
  how:'비상장이라 직접 살 수 없어요. 투자사 알파벳(GOOGL, CapitalG가 구글 자회사)으로 아주 간접적으로만 연결돼요.',risk:'아직 매출 공개 없음. 가치가 1년 새 4배라 거품 논란 가능.',src:['fb','lw']},
 {g:3,n:'스킬드 AI',en:'Skild AI',tk:'비상장',c:'🇺🇸 미국',role:'로봇 공용 두뇌 "스킬드 브레인"',s:2,
  one:'카네기멜런대 교수들이 세움. 이미 매출 1억 달러 넘김.',
  why:['로봇 종류와 상관없이 쓰는 두뇌 "Skild Brain"을 팔아요. ABB·유니버설 로봇·MiR이 자기 로봇에 넣고 있어요.','두뇌 회사 중 드물게 돈을 벌고 있어요.'],
  nums:[['기업 가치 140억~150억 달러','2026년 초 소프트뱅크 주도 약 14억 달러 투자(자료마다 140억/150억으로 다름)'],['연간 반복 매출(ARR) 1억 달러+, 유료 고객 60곳+','피지컬 AI 기업 순위 글: 2026-09 회사 발표']],
  how:'투자사 소프트뱅크그룹(9984.T)·엔비디아(NVDA)로 간접 연결.',risk:'비상장, 경쟁 두뇌 회사가 많음.',src:['lw','gv']},
 {g:3,n:'제네시스 AI',en:'Genesis AI',tk:'비상장',c:'🇺🇸 미국·🇫🇷 프랑스',role:'손재주 로봇 두뇌 + 시뮬레이션',s:2,
  one:'사람 손처럼 섬세한 일을 하는 로봇 두뇌. 11월 5억 달러 투자 유치.',
  why:['여러 회사 로봇 손을 움직이는 "GENE" 모델을 만들어요(2026-05 사람 손 같은 로봇 손 시연).','물리 시뮬레이션(가상 세계에서 로봇 연습시키기) 기술로 유명한 연구자들이 세웠어요. 6월엔 바퀴 달린 두 팔 로봇 Eno도 공개했어요.','에릭 슈미트(전 구글 회장), 로봇 석학 다니엘라 러스가 초기 투자했어요.'],
  nums:[['기업 가치 35억 달러','2026-11-17 시리즈 A 5억 달러, 투자 후 가치'],['누적 투자 6억 500만 달러','시드 1억 500만(2025-07) + 시리즈 A 5억']],
  how:'직접 투자 방법 없음.',risk:'가장 초기 단계. 매출 공개 없음.',src:['gv','lw']}
];
const GN={1:['⚙️ 로봇 관절 부품(해외 상장)','로봇 원가의 40~60%를 차지하는 관절을 만드는 회사. 누가 로봇을 팔든 이 회사들은 부품을 팔아요.'],2:['🇰🇷 한국 회사','한국 주식으로 바로 살 수 있는 관절·부품 회사.'],3:['🧠 로봇 두뇌(비상장)','로봇 몸 대신 "두뇌 AI"만 만드는 회사. 전문가들이 가장 앞섰다고 보는 3곳.']};
let FIL='all',OPEN=null;
function card(o,i){const lk=o.tk==='비상장'?`<span class="paiprv">비상장</span>`:`<small>${E(o.tk)}</small>`;
 return`<details class="paico g${o.g}"${OPEN===o.n?' open':''} data-n="${E(o.n)}"><summary><b class="pair">${i+1}</b><div class="pain"><a href="#" class="painm" data-c="${E(o.n)}" title="누르면 차트">${E(o.n)}</a> ${lk}<small>${E(o.c)} · ${E(o.role)}</small></div><div class="paione">${E(o.one)}</div><div class="paidots" title="우리가 읽은 전문가 자료 중 이름이 나온 곳 수">${'●'.repeat(o.s)}${'○'.repeat(Math.max(0,3-o.s))}</div></summary>
 <div class="paibody"><h4>🔎 전문가들이 좋다고 하는 이유</h4><ul>${o.why.map(x=>`<li>${E(x)}</li>`).join('')}</ul>
 ${o.nums.length?`<h4>🔢 숫자로 보면 <small>(누르면 근거)</small></h4><p>${o.nums.map(([v,w])=>N(v,w)).join(' ')}</p>`:''}
 ${o.how?`<h4>🧭 투자하려면</h4><p>${E(o.how)}</p>`:''}<h4>⚠️ 조심할 점</h4><p>${E(o.risk)}</p>
 <p class="paisrc">출처: ${o.src.map(k=>`<a href="${E(SRC[k][1])}" target="_blank" rel="noopener">${E(SRC[k][0])}</a>`).join(' · ')}</p></div></details>`}
function ui(el){
 const L=C.filter(o=>FIL==='all'||String(o.g)===FIL);
 const groups=[1,2,3].filter(g=>L.some(o=>o.g===g));
 el.innerHTML=`<section class="t2card paiwrap"><h3>🦾 피지컬 AI 숨은 강자 <small>일반인은 잘 모르지만 전문가들이 공통으로 꼽는 회사 · 2026-12-20 기준</small></h3>
 <div class="pailead"><b>한 줄 요약:</b> 전문가들이 입을 모으는 곳은 로봇 완성품 회사가 아니라 <b>로봇 관절(액추에이터: 모터+감속기+센서 묶음)</b> 회사와 <b>로봇 두뇌</b> 회사예요. 누가 로봇을 팔든 관절은 다 사야 해요. 금광 시대의 "곡괭이 파는 회사"예요.</div>
 <div class="paibom"><div class="paibomt">휴머노이드 원가(BOM: Bill of Materials, 부품 원가표)에서 차지하는 비율 <small>(막대·숫자 누르면 근거)</small></div>
  <div class="paibar"><span>관절</span><i class="act" style="width:50%"></i>${N('40~60%','맥킨지(투자 가능한 병목 글 인용) 40~60%, 셰플러 약 50%, 현대모비스 약 60%')}</div>
  <div class="paibar"><span>AI 칩</span><i class="chip" style="width:5%"></i>${N('약 5%','PatSnap 분석 "휴머노이드 2026: 칩은 문제의 5%"')}</div>
  <div class="pailg"><i class="act"></i>파랑 = 관절(이 화면 회사들이 파는 것) <i class="chip"></i>회색 = AI 칩(엔비디아 등, 이미 유명)</div></div>
 <div class="pailead2"><b>🧠 Claude 판단:</b> 가장 우월한 자리는 <a href="#" class="painm" data-c="하모닉드라이브 시스템즈">하모닉드라이브</a>(기술 원조)와 <a href="#" class="painm" data-c="리더드라이브(绿的谐波)">리더드라이브</a>(값싸게 대량 생산)의 싸움이에요. 앞으로 2~3년은 중국 쪽이 값으로 점유를 더 가져갈 가능성이 높아요. 두뇌는 <a href="#" class="painm" data-c="피지컬 인텔리전스">피지컬 인텔리전스</a>가 가장 앞서 있고, 실제로 돈을 버는 건 <a href="#" class="painm" data-c="스킬드 AI">스킬드 AI</a>예요.</div>
 <div class="whty">${[['all','전체 '+C.length],['1','⚙️ 관절 부품'],['2','🇰🇷 한국'],['3','🧠 두뇌(비상장)']].map(([k,n])=>`<button data-pf="${k}" class="${FIL===k?'on':''}">${E(n)}</button>`).join('')}</div>
 <p class="t2fine">● 점 = 우리가 읽은 전문가 자료(JP모건·모건스탠리 리포트 요약, 증권사 리포트, 공급망 분석 등) 중 이름이 나온 곳 수(3개 = 3곳 이상). 줄을 누르면 자세히, 회사 이름을 누르면 차트.</p>
 ${groups.map(g=>`<h4 class="paigh">${E(GN[g][0])} <small>${E(GN[g][1])}</small></h4><div class="pailist">${L.filter(o=>o.g===g).map((o,i)=>card(o,C.filter(x=>x.g===g).indexOf(o))).join('')}</div>`).join('')}
 <p class="t2fine">공부용 정리이고 사라·팔아라 추천이 아니에요. "보도"라고 적힌 공급 관계는 회사가 공식 확인하지 않은 것이에요. 투자는 본인 판단·책임이에요.</p></section>`;
 el.querySelectorAll('[data-pf]').forEach(b=>b.onclick=()=>{FIL=b.dataset.pf;ui(el)});
 el.querySelectorAll('.painm').forEach(a=>a.onclick=e=>{e.preventDefault();e.stopPropagation();const o=C.find(x=>x.n===a.dataset.c);if(!o)return;
  if(!a.closest('summary')){FIL='all';OPEN=o.n;ui(el);const d=el.querySelector(`details.paico[data-n="${CSS.escape(o.n)}"]`);if(d)d.scrollIntoView({block:'center',behavior:'smooth'});return}
  if(window.SOD&&SOD.chart)SOD.chart({n:o.n,tk:o.tk})});
 el.querySelectorAll('.painum').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const nx=b.nextElementSibling;if(nx&&nx.classList.contains('paiw')){nx.remove();return}const w=document.createElement('span');w.className='paiw';w.textContent='근거: '+b.dataset.w;b.after(w)});
 el.querySelectorAll('details.paico').forEach(d=>d.ontoggle=()=>{if(d.open)OPEN=d.dataset.n});
}
const st=document.createElement('style');st.textContent=`
.paiwrap h3 small{color:#8b95a1;font-weight:400;font-size:13px;margin-left:6px}
.pailead,.pailead2{background:#f2f8ff;border-radius:14px;padding:12px 14px;line-height:1.65;margin:8px 0;font-size:15px}.pailead2{background:#f9fafb}
.pailead2 a,.paiwrap a.painm{color:#3182f6;font-weight:700;text-decoration:none}
.paibom{border:1px solid #eef0f3;border-radius:14px;padding:10px 14px;margin:8px 0}.paibomt{font-weight:700;font-size:14px;margin-bottom:6px}.paibomt small{color:#8b95a1;font-weight:400}
.paibar{display:flex;align-items:center;gap:8px;margin:4px 0;flex-wrap:wrap}.paibar span{width:48px;font-size:13px;color:#4e5968}.paibar i{display:block;height:14px;border-radius:7px}
i.act{background:#3182f6}i.chip{background:#b0b8c1}.pailg{font-size:12px;color:#6b7684;display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap}.pailg i{width:12px;height:12px;border-radius:3px;display:inline-block}
.painum{all:unset;cursor:pointer;display:inline-block;background:#e8f3ff;color:#1b64da;border-radius:8px;padding:2px 8px;margin:2px 2px;font-weight:700;font-size:13px}
.paiw{display:block;flex-basis:100%;background:#fff8e6;border-radius:8px;padding:6px 10px;margin:4px 0;font-size:13px;color:#4e5968;line-height:1.5}
.paigh{margin:16px 0 4px;font-size:16px}.paigh small{color:#8b95a1;font-weight:400;font-size:12px;margin-left:4px}
.paico{border-top:1px solid #f2f4f6}.paico>summary{list-style:none;display:flex;align-items:center;gap:10px;padding:10px 4px;cursor:pointer;flex-wrap:wrap}.paico>summary::-webkit-details-marker{display:none}
.pair{width:24px;height:24px;border-radius:50%;background:#f2f4f6;display:flex;align-items:center;justify-content:center;font-size:12px;flex:none}
.pain{display:flex;flex-direction:column;min-width:190px}.pain small{color:#8b95a1;font-size:12px}.paiprv{font-size:11px;background:#fff0f0;color:#e03131;border-radius:6px;padding:1px 6px;width:max-content}
.paione{flex:1;min-width:200px;font-size:14px;color:#333d4b}.paidots{color:#3182f6;letter-spacing:2px;font-size:13px}
.paibody{padding:2px 8px 14px 38px;line-height:1.65;font-size:14px}.paibody h4{margin:10px 0 2px;font-size:14px}.paibody h4 small{color:#8b95a1;font-weight:400}.paibody ul{margin:2px 0;padding-left:18px}
.paisrc{font-size:12px;color:#8b95a1}.paisrc a{color:#3182f6}
@media(max-width:760px){.paibody{padding-left:8px}.pain{min-width:0;flex-basis:100%}}body.mob .paibody{padding-left:8px}body.mob .pain{flex-basis:100%}`;document.head.appendChild(st);
window.PAI={ui};
})();
