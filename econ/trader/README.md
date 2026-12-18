# 바른몸 실제 주문 연결 (맥북용)

**지금은 꺼져 있어요.** 대표님이 키와 한도를 정하고 "켜"라고 하기 전까지는 진짜 주문이 나가지 않습니다.

- 주식: **키움증권 REST API** (기본, 맥에서 됨) 또는 한국투자증권 Open API — config.json `"stock_broker": "kiwoom"` 또는 `"kis"`
- 코인: 업비트 Open API
- 파이썬 기본 모듈만 써서 설치할 게 없어요. 맥북에 기본으로 있는 `python3`로 돌아가요.
- 키는 맥북의 `~/.barunmom-trader/config.json`에만 저장돼요. 웹페이지나 GitHub에는 절대 올라가지 않아요. 파일 권한은 본인만 읽기(600)예요.

## 진짜 주문이 나가는 조건 (세 개 모두 맞아야 함)

1. `config.json`의 `"live": true`. 기본값은 `false`예요.
2. 실행할 때 앞에 `BARUNMOM_LIVE=YES`를 붙임. 예: `BARUNMOM_LIVE=YES python3 barunmom_trader.py run`
3. 비상 정지 파일(`~/.barunmom-trader/STOP`)이 없음.
4. **코인(업비트)만 추가로** `"upbit": {"live": true}`. 업비트에는 모의투자가 없어서 켜는 순간 진짜 돈이에요. 그래서 키움 모의투자를 켜도 코인은 따로 켜기 전까지 연습으로만 남아요.

하나라도 아니면 주문은 **연습**으로 기록만 하고 보내지 않아요.

## 한도 (config.json `limits`)

| 항목 | 기본값 | 뜻 |
|---|---|---|
| `max_order_krw` | 100,000 | 한 번에 살 수 있는 최대 금액(원) |
| `max_daily_krw` | 300,000 | 하루에 살 수 있는 최대 금액(원) |
| `max_daily_loss_pct` | 3.0 | 하루 손실이 이 %에 닿으면 그날은 더 사지 않음 |
| `allow` | KRW-BTC, KRW-ETH, 005930 | 이 목록에 있는 종목만 주문 |

## 키 만들 때 꼭 지킬 것

- **업비트**: [Open API 관리](https://upbit.com/mypage/open_api_management)에서 "자산 조회", "주문 조회", "주문하기"만 켜요. **"출금하기"는 끕니다.** 허용 IP에는 맥북의 공인 IP를 넣어요.
- **키움증권**: [키움 REST API](https://openapi.kiwoom.com)에서 로그인 → API 사용 신청 → 앱키·시크릿키 발급. 처음에는 **모의투자**(상시 모의투자 신청 필요)로 시험해요(`"kiwoom": {"mock": true}`). 허용 IP를 묻으면 맥북 공인 IP를 넣어요. 계좌는 토큰이 정하므로 계좌번호 칸이 없어요.
- **한국투자증권**: [KIS Developers](https://apiportal.koreainvestment.com/)에서 신청해요. 처음에는 **모의투자** 키로 시험하고(`"mock": true`), 나중에 실전 키로 바꿔요.

## 쓰는 법

```bash
python3 barunmom_trader.py init        # 설정 파일 만들기
open -e ~/.barunmom-trader/config.json # 키 붙여 넣기 (대표님이 직접)
python3 barunmom_trader.py check       # 키가 맞는지 확인 (조회만 함)
python3 barunmom_trader.py status      # 연습/실전, 한도, 오늘 쓴 돈
python3 barunmom_trader.py buy KRW-BTC 10000   # 1만 원어치 사기 (설정 전엔 연습)
python3 barunmom_trader.py run         # 자동 매매 (bot.on=true 일 때)
python3 barunmom_trader.py stop        # 비상 정지
```

모든 주문과 막힌 주문은 `~/.barunmom-trader/log.jsonl`에 남아요.

## 자동 매매 (config.json `bot`)

| 항목 | 설명 |
|---|---|
| `strategy` | `ma`는 이동평균 골든·데드크로스(`fast`, `slow`로 기간을 정함). `rsi`는 30 아래에서 사고 70 위에서 팔아요. |
| `interval_min` | 코인 봉 길이(분)예요. 주식은 일봉을 써요. |
| `order_krw` | 한 번 살 때 쓰는 금액이에요. |
| `stop_loss_pct`, `take_profit_pct` | 손절과 익절 비율(%)이에요. `0`이면 쓰지 않아요. |

## 경제 프로그램 화면에서 바로 주문 (키움 주식 · 업비트 코인)

`serve`를 켜 두면 주식 종목 화면에 "키움" 상자, 코인 화면에 "업비트" 상자가 생겨요. 코인은 원화 금액으로 사고 "전부 팔기"로 팔아요(업비트 최소 5,000원).

```bash
python3 barunmom_trader.py serve   # 맥북 안에서만 열리는 연결 창구 (127.0.0.1:8787)
```

켜 두면 경제 프로그램 → 주식 → 종목 화면에 "키움증권" 상자가 생겨요. 잔고가 보이고, "키움으로 사기/팔기"를 누르면 이 프로그램으로 주문이 와요.
연습/실전 조건 3개와 한도는 똑같이 적용돼요. 경제 프로그램 페이지(github.io)에서만 부를 수 있어요.

- `"kiwoom": {"mock": true}` + live 조건이 모두 맞으면 → 키움 **모의투자 서버**로 주문(가짜 돈)
- `"mock": false` 로 바꿔야 실전 서버(진짜 돈)

## 화면에서 하는 것 (serve 켜 두면)

- **연습 ↔ 실전 전환 버튼**: 키움 상자 오른쪽 위 버튼 한 번 (serve 를 `BARUNMOM_LIVE=YES` 로 켰을 때만 바뀜)
- **주식 주문**: 시장가(가격 칸 비움) 또는 지정가(가격 입력), 오늘 안 끝난 주문 가격 바꾸기·취소, 오늘 체결 내역
- **자동 매매 여러 개**: 자동 투자 → 주식 → "+ 자동 매매 만들기", 각각 ▶ 실행 / ■ 멈추기. 맥북이 켜져 있는 동안 1분마다 확인, 주식은 평일 9:00~15:20만 주문
- 한도 없애기: `python3 barunmom_trader.py limits off` (모든 종목 · 금액 제한 없음)

## 조건 검색기 (화면 "검색기" 탭)

- 코스피·코스닥 전체 종목(키움 ka10099, 하루 한 번 저장)에서 주가·시가총액·시장·검색어로 1차로 거르고, 남은 것만 지금 시세(ka10001)로 등락률·거래량을 확인
- ▶ 실행하면 1분마다: 갖고 있는 종목이 익절 %·손절 % 에 닿으면 팔고 → 이익이 나면 그중 "떼어 둘 몫 %"는 따로 모아 두고(다시 안 씀) 나머지는 굴릴 돈에 더함(손해면 안 뗌) → 빈자리가 있으면 조건에 맞는 종목을 사요(검색 간격마다)
- 판 종목은 "다시 사기까지 기다릴 시간"이 지나야 다시 사요. 수수료·세금은 계산에 안 넣음
- 오른쪽 "실시간 손익" 창: 번 돈·들고 있는 것 손익·떼어 둔 돈·거래 기록·개선 제안
