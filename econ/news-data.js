/* 매일 아침 정리 뉴스 (자동 작업이 매일 06:50 KST에 새로 씀). 형식: {at, head, three[], world[], kr[], mk[]} 각 항목 {e,t,s,src,u} */
window.NWD={at:'12월 21일 아침',head:'산타랠리 시험대… 오늘 수출 발표, 23일 밤 미국 물가',
three:['오늘(21일) 12월 1~20일 수출 실적이 나와요. 1~10일엔 반도체 수출이 243.8% 늘어 역대 최대였어요.','이번 주 가장 큰 변수는 23일 밤 10시 반(한국 시간) 미국 11월 PCE 물가예요. 시장은 3.7%를 예상해요.','앤트로픽이 오늘부터 나스닥100 지수에 들어가고, 25일 성탄절엔 한국·미국 증시가 모두 쉬어요.'],
world:[
{e:'🇯🇵',t:'일본 방위력 대개편, 미·유럽 지지',s:'일본의 대규모 국방 개편에 미국·유럽은 찬성했고 중국·러시아는 반발했어요.',src:'유로뉴스 저녁 뉴스·12월 20일',u:'https://www.euronews.com/video/2026/12/20/latest-news-bulletin-december-20th-2026-evening'},
{e:'🇮🇱',t:'이스라엘 반정부 시위 격화, 경찰 29명 다쳐',s:'이스라엘 반정부 시위가 폭력으로 번져 경찰관이 최소 29명 다쳤어요.',src:'유로뉴스 저녁 뉴스·12월 20일',u:'https://www.euronews.com/video/2026/12/20/latest-news-bulletin-december-20th-2026-evening'},
{e:'🇾🇪',t:'사우디, 예멘 수도 공습… 10명 숨져',s:'후티 반군 측은 사우디 공습으로 사나에서 10명이 숨졌다고 밝혔어요.',src:'유로뉴스 저녁 뉴스·12월 20일',u:'https://www.euronews.com/video/2026/12/20/latest-news-bulletin-december-20th-2026-evening'},
{e:'🦠',t:'WHO 사무총장, 콩고 에볼라 현장 방문',s:'에볼라가 번진 콩고민주공화국 동부를 찾아 치료를 위한 인도적 휴전을 요청했어요.',src:'유로뉴스 저녁 뉴스·12월 20일',u:'https://www.euronews.com/video/2026/12/20/latest-news-bulletin-december-20th-2026-evening'},
{e:'🇫🇷',t:'프랑스 시위 뒤 성탄 장사 반토막',s:'경찰 7만 명이 깔린 전국 시위 뒤 도시들이 피해를 치우는 중이에요. 상인들은 성탄 매출이 50% 줄었다고 해요.',src:'유로뉴스 저녁 뉴스·12월 19~20일',u:'https://www.euronews.com/video/2026/12/20/latest-news-bulletin-december-20th-2026-evening'}],
kr:[
{e:'✈️',t:'이 대통령 오늘 귀국, 숙제 산더미',s:'G20·한미 회담을 마치고 21일 돌아와요. 국정 지지율은 29.8%로 한 달 새 5.3%p 내렸어요(한길리서치, ±3.1%p).',src:'쿠키뉴스·12월 20일',u:'https://www.kukinews.com/article/view/kuk202612200012'},
{e:'🏦',t:'한국은행 세종 이전 놓고 갈등',s:'23일 2차 공공기관 지방 이전 계획 발표를 앞두고 한은 직원과 국민의힘이 반발하고 있어요.',src:'쿠키뉴스·12월 20일',u:'https://www.kukinews.com/article/view/kuk202612200012'},
{e:'🔥',t:'광진문화예술회관 불, 6명 다쳐',s:'1층 천장에서 불이 시작돼 2명이 크게 다쳤어요. 중앙대 약대 실험실에선 황산이 새어 31명이 대피했어요.',src:'데일리25 사건·사고 브리핑·12월 20일',u:'https://www.daily25news.com/news/articleView.html?idxno=10512'},
{e:'⚖️',t:'대법원장 탄핵안 국회 통과 후 대치',s:'조희대 대법원장 탄핵소추안이 통과됐고 국민의힘은 장외투쟁 중이에요. 교육부 장관 후보는 아직 안 정해졌어요.',src:'쿠키뉴스·12월 20일',u:'https://www.kukinews.com/article/view/kuk202612200012'}],
mk:[
{e:'🎅',t:'코스피 산타랠리 올까… 4,800~5,800',s:'지난주 코스피는 1.70% 올라 5,150.48로 끝났어요. 외국인은 한 주에 5조 3,703억 원을 팔았고, NH투자증권은 이번 주 범위를 4,800~5,800으로 봤어요.',src:'파이낸셜뉴스·12월 20일',u:'https://www.fnnews.com/news/202612201825345775'},
{e:'🚢',t:'오늘 수출 발표, 반도체 기세 이어질까',s:'12월 1~10일 수출은 377억 달러(+83.4%), 반도체는 181억 달러(+243.8%)였어요. 오늘 1~20일 숫자가 나와요.',src:'파이낸셜뉴스·12월 20일',u:'https://www.fnnews.com/news/202612201825345775'},
{e:'🇺🇸',t:'23일 미국 PCE 물가, 3.7% 예상',s:'예상보다 높으면 연준 추가 금리 인상 걱정이 커져요. 연준은 9일 금리를 4.00~4.25%로 올렸어요. 같은 날 3분기 GDP 확정치(4.3% 예상)도 나와요.',src:'코인센트럴·12월 20일',u:'https://coincentral.com/the-week-ahead-us-inflation-anthropics-nasdaq-100-debut-and-santa-claus-rally-in-focus/'},
{e:'🤖',t:'앤트로픽, 오늘 나스닥100 입성',s:'21일 개장 전 앤트로픽·GM·힐튼 등 5곳이 들어가고 코어위브 등 5곳이 빠져요. S&P500엔 셰니에르 에너지가 들어가요.',src:'트레이딩키·12월 20일',u:'https://www.tradingkey.com/analysis/stocks/us-stocks/262355375-week-ahead-nov-pce-nasdaq-100-reconstitution-christmas-early-closes-tradingkey'},
{e:'📈',t:'나스닥 한 주 5.5%↑, 이번 주는 짧게',s:'지난주 나스닥 +5.51%, S&P500 +3.33%, 다우 +1.19%. 24일은 미국 오후 1시에 일찍 닫고 25일은 쉬어요.',src:'코인센트럴·12월 20일',u:'https://coincentral.com/the-week-ahead-us-inflation-anthropics-nasdaq-100-debut-and-santa-claus-rally-in-focus/'},
{e:'₿',t:'비트코인 4만 6천 달러대',s:'20일 오후(한국) 46,379달러예요. 지난주 한때 40,832달러까지 빠졌다 회복했지만 12월에만 20% 넘게 내렸어요.',src:'선데이가디언·12월 20일 15:09',u:'https://sundayguardianlive.com/business/bitcoin-price-today-december-20-2026-btc-trades-at-46379-4285-lakh-check-latest-bitcoin-price-in-usd-and-inr-market-trends-price-snapshot-more-338693/'}]
};
