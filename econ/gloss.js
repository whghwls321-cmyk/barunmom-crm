/* 영어 약자 풀이 목록 (CRM GLA + 경제 용어 추가) */
const GLA=[
 ['GDP','Gross Domestic Product','국내총생산','한 해 동안 나라 안에서 새로 만든 물건·서비스 값을 모두 더한 것. "나라 전체가 번 돈".'],
 ['GNI','Gross National Income','국민총소득','우리 국민이 나라 안팎에서 번 소득 합계.'],
 ['R&D','Research and Development','연구개발','새 기술·제품을 연구하고 개발하는 일과 그 예산.'],
 ['SOC','Social Overhead Capital','사회간접자본','도로·철도·항만·상하수도처럼 모두가 함께 쓰는 기반 시설.'],
 ['VAT','Value Added Tax','부가가치세','물건·서비스 값에 붙는 10% 세금.'],
 ['IMF','International Monetary Fund','국제통화기금','나라들의 돈·환율 안정을 돕는 국제기구. 정부재정통계(GFS) 기준을 만들어요.'],
 ['GFS','Government Finance Statistics','정부재정통계','IMF가 정한 나라 살림 통계 기준. 나라끼리 비교할 때 써요.'],
 ['OECD','Organisation for Economic Co-operation and Development','경제협력개발기구','주요 선진국 38개국이 모인 국제기구.'],
 ['NABO','National Assembly Budget Office','국회예산정책처','국회 소속 예산·경제 분석 기관.'],
 ['WDI','World Development Indicators','세계개발지표','세계은행이 나라별로 모아 공개하는 통계.'],
 ['LCU','Local Currency Unit','자국 통화 단위','그 나라 돈 단위. 우리나라는 원.'],
 ['DART','Data Analysis, Retrieval and Transfer System','전자공시시스템','금융감독원이 운영. 회사들이 사업보고서 등을 공개하는 곳.'],
 ['KF-21','Korean Fighter 21','한국형 전투기 21','우리나라가 개발한 전투기(보라매).'],
 ['ARPA-H','Advanced Research Projects Agency for Health','보건고등연구계획국','미국의 혁신 의료 연구 기관. 한국형은 이를 본뜬 연구 사업.'],
 ['IRP','Individual Retirement Pension','개인형 퇴직연금','퇴직금·개인 돈을 모아 노후에 받는 연금 계좌. 세액공제 혜택이 있어요.'],
 ['AI','Artificial Intelligence','인공지능','사람처럼 배우고 판단하는 컴퓨터 기술.'],
 ['ET','Eastern Time','미국 동부 시간','뉴욕 시간. 한국보다 겨울엔 14시간, 여름(서머타임)엔 13시간 늦어요. 미국 정규장은 동부 시간 9:30~16:00.'],
 ['NASDAQ','National Association of Securities Dealers Automated Quotations','나스닥','미국의 기술주 중심 주식 시장. 엔비디아·애플·테슬라 등이 여기 있어요. 키움 코드 ND.'],
 ['NYSE','New York Stock Exchange','뉴욕 증권거래소','세계에서 가장 큰 주식 시장. 코카콜라·JP모건 등. 키움 코드 NY.'],
 ['AMEX','American Stock Exchange','아멕스(NYSE American)','ETF가 많이 상장된 미국 거래소. SPY·SOXL 등. 키움 코드 NA.'],
 ['REST','Representational State Transfer','요청-응답 방식 연결','프로그램이 필요할 때마다 묻고 답을 받는 방식. 실시간으로 계속 흘러오는 방식(웹소켓)보다 1~3초 늦을 수 있어요.'],
 ['VWAP','Volume Weighted Average Price','거래량 가중 평균 가격','오늘 거래된 가격을 거래량으로 가중 평균한 값. 단타에서 기준선으로 많이 써요.'],
 ['OBV','On-Balance Volume','누적 거래량 지표','오른 날 거래량은 더하고 내린 날은 빼서 쌓은 값. 가격보다 먼저 돈이 들어오는지(매집) 보는 데 써요.'],
 ['CCI','Commodity Channel Index','상품 채널 지수','가격이 최근 20봉 평균에서 얼마나 벗어났는지. +100 위면 강한 오름, -100 아래면 강한 내림으로 봐요.'],
 ['DMI','Directional Movement Index','방향성 지수','+DI(오르는 힘)와 -DI(내리는 힘)를 비교해 추세 방향을 보는 지표. +DI가 -DI를 위로 뚫으면 매수 신호로 봐요.'],
 ['ADX','Average Directional Index','평균 방향성 지수','추세가 얼마나 강한지(방향은 상관없이). 20 아래면 옆으로 기는 장, 40 위면 아주 강한 추세.'],
 ['MFI','Money Flow Index','자금 흐름 지수','거래량까지 넣은 RSI. 0~100, 80 위면 과열(과매수), 20 아래면 과매도.'],
 ['ROC','Rate of Change','가격 변화율','지금 가격이 12봉 전보다 몇 % 오르거나 내렸는지.'],
 ['SAR','Stop And Reverse','멈춤과 뒤집기 (파라볼릭 SAR)','봉 위·아래 점으로 추세를 표시. 점이 봉 아래(빨강)면 오름 추세, 위(파랑)면 내림 추세. 점이 뒤집히는 곳을 손절·전환 신호로 써요.'],
 ['VR','Volume Ratio','거래량 비율','오른 날 거래량 ÷ 내린 날 거래량 ×100. 70 아래면 바닥권, 450 위면 과열로 봐요.'],
 ['ATR','Average True Range','평균 진폭','하루(한 봉)에 평균 얼마나 움직이는지. 손절 폭을 정할 때 써요.'],
 ['OHLC','Open, High, Low, Close','시가·고가·저가·종가','한 봉의 처음 가격, 가장 높은 가격, 가장 낮은 가격, 마지막 가격.'],
 ['MACD','Moving Average Convergence Divergence','이동평균 수렴·확산','짧은 평균(12)과 긴 평균(26)의 차이로 오르는 힘·내리는 힘을 보는 지표. 신호선(9)과 비교해요.'],
 ['RSI','Relative Strength Index','상대강도지수','최근 오른 폭과 내린 폭을 비교한 0~100 숫자. 30 아래면 "많이 떨어짐(과매도)", 70 위면 "많이 오름(과매수)"으로 봐요.'],
 ['MDD','Maximum Drawdown','최대 낙폭','가장 높았던 때에서 가장 많이 떨어진 비율. 투자하다 겪을 수 있는 가장 큰 손실 폭.'],
 ['HTS','Home Trading System','홈 트레이딩 시스템','증권사가 컴퓨터용으로 주는 주식 거래 프로그램. 시세·차트·호가·주문 창을 한 화면에 여러 개 띄워 봐요.'],
 ['MTS','Mobile Trading System','모바일 트레이딩 시스템','휴대폰 앱으로 하는 주식 거래.'],
 ['BTC','Bitcoin','비트코인','2009년 처음 나온 대표 암호화폐(코인).'],
 ['ETH','Ethereum','이더리움','두 번째로 큰 암호화폐. 계약을 자동으로 실행하는 기능이 있어요.'],
 ['IP','Internet Protocol (address)','인터넷 주소','인터넷에 연결된 기기마다 붙는 번호. 거래소는 허용한 IP에서 온 주문만 받게 할 수 있어요.'],
 ['API','Application Programming Interface','프로그램 연결 창구','프로그램끼리 자료를 주고받는 약속된 통로.'],
 ['CSV','Comma-Separated Values','쉼표 구분 표 파일','엑셀로 열 수 있는 단순한 표 파일.'],
 ['PDF','Portable Document Format','문서 파일 형식','어디서 열어도 모양이 같은 문서 파일.'],
 ['PIN','Personal Identification Number','개인 확인 번호','본인 확인용 숫자 비밀번호.'],
 ['SNS','Social Network Service','소셜 미디어','유튜브·인스타그램·블로그 같은 서비스.'],
 ['URL','Uniform Resource Locator','인터넷 주소','웹 페이지 주소.'],
 ['VAS','Visual Analogue Scale','시각 통증 척도','통증을 0(없음)~10(최악)으로 표시.'],
 ['ROM','Range of Motion','관절 가동범위','관절이 움직이는 각도.'],
 ['MMT','Manual Muscle Testing','도수 근력 검사','손으로 저항을 주며 근력을 0~5등급으로 매김.'],
 ['RPE','Rating of Perceived Exertion','운동 자각도','얼마나 힘들었는지 0~10으로 묻는 척도.'],
 ['DOMS','Delayed Onset Muscle Soreness','지연성 근육통','운동 1~3일 뒤에 오는 근육통.'],
 ['KPI','Key Performance Indicator','핵심 성과 지표','목표를 숫자로 확인하는 기준.'],
 ['OAuth','Open Authorization','외부 로그인 허락','비밀번호를 주지 않고 구글 등 계정으로 권한만 허락하는 방식.'],
 ['OSM','OpenStreetMap','오픈스트리트맵','누구나 고치는 무료 세계 지도.'],
 ['PT','Personal Training','개인 레슨','1:1 운동 지도.']];

GLA.push(
 ['CPI','Consumer Price Index','소비자물가지수','가정이 자주 사는 물건·서비스 값의 평균. 1년 전보다 몇 % 올랐는지가 "물가상승률".'],
 ['PPP','Purchasing Power Parity','구매력 평가','나라마다 물가가 달라서, 같은 돈으로 실제 살 수 있는 양으로 맞춰 비교하는 방법.'],
 ['WEO','World Economic Outlook','세계경제전망','IMF가 4월·10월 1년에 두 번 내는 나라별 경제 전망 보고서.'],
 ['FRED','Federal Reserve Economic Data','미국 연준 경제 자료 저장소','미국 세인트루이스 연방준비은행이 OECD·BIS 등 공식 자료를 모아 무료로 공개하는 곳.'],
 ['BIS','Bank for International Settlements','국제결제은행','각국 중앙은행들의 은행. 나라별 집값 지수를 모아 공개해요.'],
 ['ECOS','Economic Statistics System','한국은행 경제통계시스템','한국은행이 금리·물가·환율 등 통계를 공개하는 사이트.'],
 ['KOSIS','Korean Statistical Information Service','국가통계포털','통계청이 운영하는 나라 통계 모음 사이트.'],
 ['KOSPI','Korea Composite Stock Price Index','한국 종합주가지수','유가증권시장 전체 주식 값의 흐름을 1980년 1월 4일=100으로 나타낸 숫자.'],
 ['USD','United States Dollar','미국 달러','미국 돈 단위. 나라끼리 비교할 때 기준으로 많이 써요.'],
 ['KRW','Korean Won','대한민국 원','우리나라 돈 단위.'],
 ['MEI','Main Economic Indicators','주요 경제지표','OECD가 매달 내는 나라별 금리·주가·물가 통계 묶음.'],
 ['IFS','International Financial Statistics','국제금융통계','IMF가 모으는 나라별 금리·환율 등 금융 통계.'],
 ['WDI','World Development Indicators','세계개발지표','세계은행이 나라별로 모아 공개하는 통계.'],
 ['%p','Percentage point','퍼센트포인트','퍼센트끼리의 차이. 금리 3%→3.5%는 "0.5%p 올랐다"(0.5% 아님).']
);GLA.push(
 ['S&P','Standard & Poor\'s','스탠더드 앤드 푸어스','미국 신용평가·지수 회사. "S&P 500"은 이 회사가 고른 미국 대형주 500개 지수.'],
 ['VIX','Volatility Index','변동성 지수(공포지수)','미국 주식이 앞으로 30일 얼마나 출렁일지 옵션 가격으로 계산. 20 넘으면 불안, 30 넘으면 공포.'],
 ['DAX','Deutscher Aktienindex','독일 주가지수','독일 프랑크푸르트 증시 대표 40개 기업 지수.'],
 ['FTSE','Financial Times Stock Exchange','파이낸셜타임스·런던증권거래소 지수','영국 런던 증시 대표 100개 기업 지수(FTSE 100).'],
 ['WTI','West Texas Intermediate','서부 텍사스산 원유','미국에서 거래되는 대표 원유. 세계 기름값의 기준.'],
 ['KRX','Korea Exchange','한국거래소','코스피·코스닥 주식을 사고파는 공식 거래소.'],
 ['KOSDAQ','Korea Securities Dealers Automated Quotation','코스닥','중소·기술·바이오 기업이 많은 한국 주식시장.']
);
GLA.push(
 ['13F','Form 13F (SEC Form 13F-HR, Holdings Report)','13F 보유 주식 보고서','미국 주식을 1억 달러(약 1,350억 원) 넘게 굴리는 기관은 석 달마다, 분기가 끝나고 45일 안에 "무엇을 몇 주 들고 있나"를 미국 증권거래위원회에 내야 해요. 그래서 큰손이 산 걸 최대 4달 늦게 알 수 있어요.'],
 ['SEC','U.S. Securities and Exchange Commission','미국 증권거래위원회','미국 주식시장을 감독하는 정부 기관. 회사·기관이 낸 공시를 EDGAR 사이트에 무료로 공개해요.'],
 ['EDGAR','Electronic Data Gathering, Analysis, and Retrieval','미국 전자 공시 시스템','SEC가 운영하는 공시 사이트. 13F도 여기서 누구나 볼 수 있어요.'],
 ['CIK','Central Index Key','공시 고유 번호','SEC가 회사·기관마다 붙인 번호. 이 번호로 공시를 찾아요.'],
 ['ETF','Exchange Traded Fund','상장지수펀드','지수(예: S&P 500)를 그대로 따라가는 묶음 상품을 주식처럼 사고파는 것.'],
 ['LNG','Liquefied Natural Gas','액화 천연가스','천연가스를 아주 차갑게 해서 액체로 만든 것. 배로 실어 나라끼리 사고팔아요.'],
 ['TSMC','Taiwan Semiconductor Manufacturing Company','대만 반도체 제조 회사','세계 1위 반도체 위탁 생산 회사. 애플·엔비디아 칩을 만들어요.'],
 ['ASML','Advanced Semiconductor Materials Lithography','ASML(네덜란드 반도체 장비 회사)','최신 반도체를 찍어 내는 노광 장비를 세계에서 거의 혼자 만드는 회사.']
);
GLA.push(['CNN','Cable News Network','미국 케이블 뉴스 방송사','미국 24시간 뉴스 방송. 주식 시장 분위기를 0~100으로 보여 주는 "공포·탐욕 지수"를 매일 발표해요.']);
GLA.push(['ICC','International Criminal Court','국제형사재판소','네덜란드 헤이그에 있는 국제 재판소. 전쟁 범죄·반인도 범죄를 저지른 개인을 재판해요.']);
GLA.push(['ECB','European Central Bank','유럽중앙은행','유로를 쓰는 나라들의 중앙은행. 유로 지역 기준금리를 정해요.']);
GLA.push(['PCE','Personal Consumption Expenditures (Price Index)','개인소비지출 물가지수','미국 사람들이 쓰는 돈으로 잰 물가. 미국 중앙은행(연준)이 금리를 정할 때 가장 중요하게 보는 물가 숫자예요.']);
GLA.push(['WHO','World Health Organization','세계보건기구','유엔 소속 국제기구. 전염병 대응과 세계 사람들의 건강을 맡아요.']);
GLA.push(['EU','European Union','유럽연합','유럽 27개 나라가 하나의 시장·규칙으로 묶인 연합. 많은 나라가 유로 돈을 같이 써요.']);
GLA.push(['G20','Group of Twenty','주요 20개국','세계 경제 큰 나라 19곳과 EU·아프리카연합이 모여 경제 문제를 의논하는 회의.']);
GLA.push(['KAIST','Korea Advanced Institute of Science and Technology','한국과학기술원','대전에 본교가 있는 과학·공학 중심 국립 대학. 흔히 "카이스트"라고 불러요.']);
GLA.push(['CBS','Columbia Broadcasting System','미국 CBS 방송사','미국의 큰 지상파 방송사 가운데 하나. CBS 뉴스가 정치·사회 소식을 전해요. 우리나라 CBS(기독교방송)와는 다른 회사예요.']);
