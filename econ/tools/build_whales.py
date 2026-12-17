# 13F(미국 기관 보유 공시) 요약 → econ/whales-data.js
import json,sys,re
src,out=sys.argv[1],sys.argv[2]
D=json.load(open(src)); at=D['at']; v=D['v']; F=v['f']
FUND={ # 키: 한국어 이름, 사람, 종류, 한 줄 설명, CIK
'brk':['버크셔 해서웨이','워런 버핏','투자 대가','가치 투자의 상징. 좋은 회사를 싸게 사서 오래 들고 가요.',1067983],
'blk':['블랙록','래리 핑크','자산운용사','세계 1위 자산운용사. 지수(ETF)로 거의 모든 큰 회사를 조금씩 가져요.',2012383],
'vgd':['뱅가드','존 보글이 세움','자산운용사','세계 2위 자산운용사. 지수 펀드를 처음 대중화했어요.',102909],
'nps':['국민연금','대한민국','연기금','우리 국민연금이 미국 주식에 넣은 돈이에요.',1608046],
'bwa':['브리지워터','레이 달리오','헤지펀드','세계 최대 헤지펀드. 경제 흐름(금리·물가)을 보고 크게 움직여요.',1350694],
'psq':['퍼싱 스퀘어','빌 애크먼','투자 대가','10개 남짓 회사에 몰아서 투자해요.',1336528],
'scion':['사이언','마이클 버리','투자 대가','영화 「빅쇼트」 주인공. 2025년 말 펀드를 닫아 마지막 공시예요.',1649339],
'app':['아팔루사','데이비드 테퍼','투자 대가','위기 때 과감히 사는 걸로 유명해요.',1656456],
'duq':['듀케인','스탠리 드러켄밀러','투자 대가','소로스와 함께 일했던 전설적 투자자의 가족 자산.',1536411],
'ark':['아크 인베스트','캐시 우드','자산운용사','AI·로봇·우주·유전자 같은 미래 기술에 투자해요.',1697748],
'rentec':['르네상스 테크놀로지','짐 사이먼스가 세움','퀀트(수학) 펀드','수학자들이 컴퓨터 계산만으로 사고팔아요.',1037389],
'soros':['소로스 펀드','조지 소로스','투자 대가','1992년 영국 파운드를 공격해 유명해진 투자자.',1029160],
'bx':['블랙스톤','스티븐 슈워츠먼','사모펀드','세계 최대 사모펀드. 회사·건물을 통째로 사서 키워 팔아요.',1393818],
'hml':['히말라야 캐피털','리 루','투자 대가','찰리 멍거가 돈을 맡긴 투자자. 아주 적은 종목에 집중해요.',1709323],
'bau':['바우포스트','세스 클라만','투자 대가','「안전마진」을 쓴 가치 투자자.',1061768],
'tci':['TCI','크리스 혼','헤지펀드','영국 헤지펀드. 좋은 회사 10여 곳을 오래 들고 가요.',1647251],
'cit':['시타델','켄 그리핀','헤지펀드','거래를 아주 많이 하는 대형 헤지펀드. 옵션 비중이 커요.',1423053],
'gs':['골드만삭스','미국 투자은행','투자은행','고객 돈과 자기 돈으로 거래하는 대형 은행.',886982],
}
KO=[('NVIDIA','엔비디아'),('APPLE','애플'),('MICROSOFT','마이크로소프트'),('AMAZON','아마존'),('ALPHABET','알파벳(구글)'),('META PLATFORMS','메타(페이스북)'),('BROADCOM','브로드컴'),('TESLA','테슬라'),('TAIWAN SEMICONDUCTOR','TSMC(대만 반도체)'),('BERKSHIRE','버크셔 해서웨이'),('ELI LILLY','일라이 릴리'),('JPMORGAN','JP모건'),('VISA','비자'),('MASTERCARD','마스터카드'),('WALMART','월마트'),('COSTCO','코스트코'),('NETFLIX','넷플릭스'),('ORACLE','오라클'),('ADVANCED MICRO','AMD'),('MICRON','마이크론'),('INTEL','인텔'),('QUALCOMM','퀄컴'),('PALANTIR','팔란티어'),('COCA COLA','코카콜라'),('AMERICAN EXPRESS','아메리칸 익스프레스'),('BANK OF AMER','뱅크오브아메리카'),('BANK AMERICA','뱅크오브아메리카'),('CHEVRON','셰브론'),('OCCIDENTAL','옥시덴털 석유'),('MOODYS','무디스'),('CHUBB','처브(보험)'),('KRAFT HEINZ','크래프트 하인즈'),('DELTA AIR','델타 항공'),('DAVITA','다비타(신장 투석)'),('SIRIUSXM','시리우스XM(위성 라디오)'),('LENNAR','레나(집 짓기)'),('KROGER','크로거(마트)'),('UBER','우버'),('SPACE EXPLORATION','스페이스X'),('STATE STR SPDR S&P','S&P 500 지수 ETF'),('INVESCO QQQ','나스닥100 지수 ETF(QQQ)'),('ISHARES','아이셰어즈 ETF'),('SPDR GOLD','금 ETF'),('VANGUARD','뱅가드 ETF'),('SELECT SECTOR SPDR','업종 ETF'),('SPDR SERIES','SPDR ETF'),('LAM RESEARCH','램리서치(반도체 장비)'),('APPLIED MATLS','어플라이드 머티리얼즈'),('ASML','ASML(반도체 노광 장비)'),('CROWDSTRIKE','크라우드스트라이크(보안)'),('AIRBNB','에어비앤비'),('AMPHENOL','암페놀(커넥터)'),('WESTERN DIGITAL','웨스턴디지털'),('SEAGATE','시게이트'),('SANDISK','샌디스크'),('MICROCHIP','마이크로칩'),('COREWEAVE','코어위브(AI 데이터센터)'),('GE AEROSPACE','GE 에어로스페이스'),('S&P GLOBAL','S&P 글로벌'),('CANADIAN PACIFIC','캐나디안 퍼시픽 철도'),('CANADIAN NATL','캐나디안 내셔널 철도'),('PDD','PDD(테무)'),('ALIBABA','알리바바'),('BAIDU','바이두'),('JD.COM','징둥닷컴'),('TENCENT MUSIC','텐센트 뮤직'),('EAST WEST BANCORP','이스트웨스트 은행'),('COUPANG','쿠팡'),('SHOPIFY','쇼피파이'),('COINBASE','코인베이스'),('ROBINHOOD','로빈후드'),('CIRCLE INTERNET','서클(USDC 코인)'),('BROOKFIELD','브룩필드'),('RESTAURANT BRANDS','레스토랑 브랜즈(버거킹)'),('HILTON','힐튼'),('HOWARD HUGHES','하워드 휴즈'),('CHENIERE','셰니에르(LNG)'),('MEDLINE','메드라인(의료용품)'),('JERSEY MIKES','저지 마이크스(샌드위치)'),('COREBRIDGE','코어브리지(보험)'),('UNITEDHEALTH','유나이티드헬스'),('UNITED THERAPEUTICS','유나이티드 테라퓨틱스'),('PFIZER','화이자'),('JOHNSON & JOHNSON','존슨앤드존슨'),('ABBVIE','애브비'),('ILLUMINA','일루미나(유전자 분석)'),('NATERA','나테라(유전자 검사)'),('HONEYWELL','하니웰'),('BOEING','보잉'),('EXXON','엑슨모빌'),('SHELL','셸'),('HALLIBURTON','핼리버튼'),('NIKE','나이키'),('LULULEMON','룰루레몬'),('HOME DEPOT','홈디포'),('PROCTER','P&G'),('SALESFORCE','세일즈포스'),('SERVICENOW','서비스나우'),('SNOWFLAKE','스노우플레이크'),('ZSCALER','지스케일러'),('WORKDAY','워크데이'),('DELL','델'),('CISCO','시스코'),('SUPER MICRO','슈퍼마이크로'),('ELEVANCE','엘레번스 헬스'),('GENUINE PARTS','제뉴인 파츠'),('FERGUSON','퍼거슨'),('NEWMONT','뉴몬트(금광)'),('BARRICK','배릭(금광)'),('AGNICO','아그니코 이글(금광)'),('TEMPUS','템퍼스 AI'),('ROCKET LAB','로켓랩'),('NEBIUS','네비우스(AI 클라우드)'),('CEREBRAS','세레브라스(AI 칩)'),('FOX CORP','폭스'),('UNITY','유니티'),('YPF','YPF(아르헨티나 석유)'),('TWIST','트위스트 바이오'),('10X GENOMICS','10x 지노믹스'),('CRISPR','크리스퍼 테라퓨틱스'),('BLOCK INC','블록(스퀘어)'),('APPLOVIN','앱러빈'),('EQUINIX','에퀴닉스(데이터센터)'),('DIGITAL RLTY','디지털 리얼티'),('CME GROUP','CME 그룹(거래소)'),('CAPITAL ONE','캐피털 원'),('SCHWAB','찰스 슈왑'),('STMICRO','ST마이크로'),('TEXAS INSTRS','텍사스 인스트루먼트'),('TERADYNE','테라다인'),('LUMENTUM','루멘텀(광통신)'),('BLOOM ENERGY','블룸에너지'),('VISTRA','비스트라(전력)'),('NRG','NRG 에너지'),('PG&E','PG&E(전력)'),('ENBRIDGE','엔브리지(송유관)'),('WILLIAMS COS','윌리엄스(가스관)'),('KINDER MORGAN','킨더 모건'),('ENERGY TRANSFER','에너지 트랜스퍼'),('ENTERPRISE PRODS','엔터프라이즈 프로덕츠'),('PETROLEO','페트로브라스'),('UNION PAC','유니온 퍼시픽 철도'),('MCKESSON','맥케슨'),('REGENERON','리제네론'),('SEA LTD','씨(쇼피)'),('ELECTRONIC ARTS','EA(게임)'),('EXPEDIA','익스피디아'),('ESTEE','에스티 로더'),('MONSTER','몬스터 음료'),('ALTRIA','알트리아(담배)'),('NUCOR','뉴코어(철강)'),('EOG','EOG 리소시스'),('WAYFAIR','웨이페어'),('ETSY','엣시'),('DROPBOX','드롭박스'),('RIVIAN','리비안'),('HERTZ','허츠(렌터카)'),('AMERICAN AIRLINES','아메리칸 항공'),('UNITED AIRL','유나이티드 항공'),('NORWEGIAN CRUISE','노르웨이지안 크루즈'),('CROCS','크록스'),('WHIRLPOOL','월풀'),('VERISIGN','베리사인'),('MARKETAXESS','마켓액세스'),('BITMINE','비트마인'),('BITDEER','비트디어'),('BULLISH','불리시(코인 거래소)'),('HYPERLIQUID','하이퍼리퀴드 스트래티지'),('NEW YORK TIMES','뉴욕타임스'),('TKO','TKO(UFC·WWE)'),('LIBERTY LIVE','리버티 라이브'),('LIBERTY GLOBAL','리버티 글로벌'),('VANECK','반에크 ETF'),('INVESCO EXCH','인베스코 ETF'),('MOLINA','몰리나 헬스케어'),('PERSHING SQUARE','퍼싱 스퀘어'),('INCYTE','인사이트'),('EXELIXIS','엑셀리시스'),('ALNYLAM','앨나일람'),('INSMED','인스메드'),('KINROSS','킨로스(금광)'),('FRANCO NEV','프랑코 네바다(금)'),('SLM','샐리 메이(학자금)'),('ALLY','앨리 파이낸셜'),('WEBSTER','웹스터 은행'),('AON','에이온(보험 중개)')]
def ko(n):
  u=n.upper()
  for a,b in KO:
    if u.startswith(a) or (' '+a) in ' '+u: return b
  return ' '.join(w.capitalize() if len(w)>3 else w for w in n.split()).replace(' Inc','').replace(' Corp','').replace(' Hldgs','').replace(' Ltd','')
R={}
for k,f in F.items():
  if k not in FUND: continue
  hs=f['h']; mult=1
  r=sorted(h[3]/h[4] for h in hs if h[4] and not h[2])
  if r and r[len(r)//2]<5: mult=1000  # 천 달러 단위로 낸 곳
  tot=f['tot']*mult; ptot=f['ptot']*mult
  R[k]=dict(ko=FUND[k][0],who=FUND[k][1],ty=FUND[k][2],d=FUND[k][3],cik=FUND[k][4],pe=f['pe'],pp=f['pp'],fd=f['fd'],tot=tot,ptot=ptot,cnt=f['cnt'],
    h=[[ko(h[0]),h[0],h[1],h[2],h[3]*mult,h[4],h[5]] for h in hs],
    s=[[ko(h[0]),h[0],h[1],h[2],h[3]*mult] for h in f['s']])
C={x:[[ko(a[0]),a[0],a[1],a[2]] for a in v['cons'][x] if all(t in FUND for t in a[2])] for x in ('buy','sell')}
js='/* 큰손 따라보기 자료: 미국 SEC 13F 공시 요약. tools/build_whales.py로 만듦 */\nwindow.WHD='+json.dumps(dict(at=at[:10],f=R,cons=C),ensure_ascii=False,separators=(',',':'))+';\n'
open(out,'w').write(js); print(len(js),len(R))
