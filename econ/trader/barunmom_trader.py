#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
바른몸 실제 주문 연결 프로그램 (맥북에서 실행)
- 코인: 업비트 Open API / 주식: 키움증권 REST API (기본) 또는 한국투자증권 Open API (KIS)
- 파이썬 기본 모듈만 사용 (설치할 것 없음)
- 키는 이 맥북의 ~/.barunmom-trader/config.json 에만 저장 (웹페이지·저장소에 절대 안 올라감)

안전장치 (기본은 전부 "연습"):
  1) config.json 의 "live": true            ← 대표가 직접 바꿔야 함
  2) 실행할 때 환경변수 BARUNMOM_LIVE=YES   ← 대표가 직접 붙여야 함
  3) ~/.barunmom-trader/STOP 파일이 없어야 함 ← `stop` 명령으로 즉시 만들어짐
  세 가지가 모두 맞아야만 진짜 주문이 나가고, 하나라도 아니면 주문은 기록만 하고 보내지 않음(연습).
  그 밖에: 1회 최대 금액, 하루 최대 금액, 하루 손실 한도(%), 허용 종목 목록.

명령:
  python3 barunmom_trader.py init                 설정 파일 만들기 (키 칸은 비어 있음)
  python3 barunmom_trader.py status               지금 상태(연습/실전, 한도, 오늘 쓴 돈)
  python3 barunmom_trader.py check                키가 맞는지 확인 (잔고 조회만, 주문 안 함)
  python3 barunmom_trader.py price KRW-BTC        현재가 (코인)
  python3 barunmom_trader.py price 005930         현재가 (주식, 키움 키 필요)
  python3 barunmom_trader.py buy KRW-BTC 10000    1만 원어치 사기 (코인은 원 단위 금액)
  python3 barunmom_trader.py buy 005930 1         1주 사기 (주식은 주 수, 시장가)
  python3 barunmom_trader.py sell KRW-BTC all     전부 팔기
  python3 barunmom_trader.py run                  자동 매매 (설정의 bot 전략, 1분마다 확인)
  python3 barunmom_trader.py stop                 비상 정지 (STOP 파일 생성, 자동 매매 즉시 멈춤)
  python3 barunmom_trader.py resume               비상 정지 풀기
  python3 barunmom_trader.py log                  최근 기록 20개
  python3 barunmom_trader.py serve                경제 프로그램 화면과 연결 (127.0.0.1:8787, 이 맥북 안에서만)
"""
import base64, datetime, hashlib, hmac, json, os, sys, threading, time, urllib.parse, urllib.request, uuid

HOME = os.path.expanduser(os.environ.get("BARUNMOM_HOME", "~/.barunmom-trader"))
CFG = os.path.join(HOME, "config.json")
STOP = os.path.join(HOME, "STOP")
LOG = os.path.join(HOME, "log.jsonl")
STATE = os.path.join(HOME, "state.json")
TOKEN = os.path.join(HOME, "kis_token.json")
UPBIT = os.environ.get("BARUNMOM_UPBIT_URL", "https://api.upbit.com")
KIS_REAL = os.environ.get("BARUNMOM_KIS_URL", "https://openapi.koreainvestment.com:9443")
KIS_MOCK = os.environ.get("BARUNMOM_KIS_MOCK_URL", "https://openapivts.koreainvestment.com:29443")
KW_REAL = os.environ.get("BARUNMOM_KW_URL", "https://api.kiwoom.com")
KW_MOCK = os.environ.get("BARUNMOM_KW_MOCK_URL", "https://mockapi.kiwoom.com")
KW_TOKEN = os.path.join(HOME, "kiwoom_token.json")
KST = datetime.timezone(datetime.timedelta(hours=9))
VER = "cloud-8g-trendone"
CLOUD = os.environ.get("BARUNMOM_CLOUD") == "1"  # GitHub 등 클라우드: 키움 없이 공개 시세(야후·업비트)로 연습만

DEFAULT = {
    "_설명": "키는 이 파일에만 저장됩니다. 출금 권한은 절대 켜지 마세요. live를 true로 바꾸고 BARUNMOM_LIVE=YES 로 실행해야만 진짜 주문이 나갑니다.",
    "live": False,
    "upbit": {"access_key": "", "secret_key": "", "live": False, "_주의": "업비트는 모의투자가 없어서 live 가 켜지면 진짜 돈이에요. 키움 모의와 따로 켜도록 나눠 둠."},
    "stock_broker": "kiwoom",
    "kiwoom": {"app_key": "", "secret_key": "", "mock": True},
    "kis": {"app_key": "", "app_secret": "", "account": "", "mock": True},
    "limits": {
        "max_order_krw": 100000,
        "max_daily_krw": 300000,
        "max_daily_loss_pct": 3.0,
        "allow": ["KRW-BTC", "KRW-ETH", "005930"],
    },
    "bot": {"on": False, "symbol": "KRW-BTC", "strategy": "ma", "fast": 5, "slow": 20, "interval_min": 60,
            "order_krw": 50000, "stop_loss_pct": 5.0, "take_profit_pct": 0},
}


# ---------- 공통 ----------
def now():
    return datetime.datetime.now(KST)


def today():
    return now().strftime("%Y-%m-%d")


def load(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return default


def save(path, obj):
    os.makedirs(HOME, exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
    os.chmod(tmp, 0o600)
    os.replace(tmp, path)


def log(kind, **kw):
    os.makedirs(HOME, exist_ok=True)
    rec = {"t": now().isoformat(timespec="seconds"), "kind": kind}
    rec.update(kw)
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    os.chmod(LOG, 0o600)
    return rec


def cfg():
    c = load(CFG, None)
    if c is None:
        sys.exit("설정 파일이 없어요. 먼저 `python3 barunmom_trader.py init` 을 실행하세요.")
    for k, v in DEFAULT.items():
        c.setdefault(k, v)
    for k, v in DEFAULT["limits"].items():
        c["limits"].setdefault(k, v)
    c["upbit"].setdefault("live", False)
    return c


def is_coin(sym):
    return sym.upper().startswith("KRW-")


def live_ok(c, sym=None):
    """진짜 주문이 나갈 수 있는지 + 이유. 코인은 업비트 live 도 따로 켜야 함(업비트엔 모의투자가 없음)."""
    why = []
    if CLOUD:
        why.append("클라우드(GitHub)에서는 연습만")
    if sym and is_coin(sym) and not c["upbit"].get("live"):
        why.append('config.json 의 "upbit": {"live"} 가 false (업비트는 진짜 돈이라 따로 켜야 함)')
    if not c.get("live"):
        why.append('config.json 의 "live" 가 false')
    if os.environ.get("BARUNMOM_LIVE") != "YES":
        why.append("BARUNMOM_LIVE=YES 없이 실행")
    if os.path.exists(STOP):
        why.append("비상 정지(STOP 파일) 켜져 있음")
    return (not why), why


def http(method, url, headers=None, body=None, timeout=10):
    data = None
    h = {"Accept": "application/json"}
    if headers:
        h.update(headers)
    if body is not None:
        data = json.dumps(body).encode()
        h["Content-Type"] = "application/json; charset=utf-8"
    req = urllib.request.Request(url, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            out = json.loads(r.read().decode() or "null")
            if isinstance(out, dict) and r.headers.get("cont-yn") == "Y" and r.headers.get("next-key"):
                out["_next"] = r.headers.get("next-key")
            return out
    except urllib.error.HTTPError as e:
        txt = e.read().decode(errors="replace")
        raise RuntimeError("HTTP %s %s" % (e.code, txt[:300]))


# ---------- 업비트 ----------
def _b64(b):
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def upbit_jwt(c, params=None):
    ak, sk = c["upbit"]["access_key"], c["upbit"]["secret_key"]
    if not ak or not sk:
        raise RuntimeError("업비트 키가 비어 있어요 (config.json upbit)")
    payload = {"access_key": ak, "nonce": str(uuid.uuid4())}
    if params:
        q = urllib.parse.unquote(urllib.parse.urlencode(params, doseq=True))
        payload["query_hash"] = hashlib.sha512(q.encode()).hexdigest()
        payload["query_hash_alg"] = "SHA512"
    head = _b64(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    body = _b64(json.dumps(payload, separators=(",", ":")).encode())
    sig = _b64(hmac.new(sk.encode(), (head + "." + body).encode(), hashlib.sha256).digest())
    return "Bearer " + head + "." + body + "." + sig


def upbit_price(sym):
    q = _CB["d"].get(sym) if time.time() - _CB["t"] < 3 else None
    if q:
        return q["px"]
    r = http("GET", UPBIT + "/v1/ticker?markets=" + urllib.parse.quote(sym))
    return float(r[0]["trade_price"])


def upbit_candles(sym, minutes=60, count=200):
    unit = "days" if minutes >= 1440 else "minutes/%d" % minutes
    r = http("GET", UPBIT + "/v1/candles/%s?market=%s&count=%d" % (unit, urllib.parse.quote(sym), count))
    return [float(x["trade_price"]) for x in reversed(r)]


COIN_NAME = {"KRW-BTC": "비트코인", "KRW-ETH": "이더리움", "KRW-XRP": "리플", "KRW-SOL": "솔라나", "KRW-DOGE": "도지코인",
             "KRW-ADA": "에이다", "KRW-TRX": "트론", "KRW-AVAX": "아발란체", "KRW-LINK": "체인링크", "KRW-SUI": "수이"}


_CB = {"t": 0, "d": {}}
_CM = {"t": 0, "l": []}


def coin_markets():
    """업비트 원화(KRW) 마켓 전체 종목 + 한국어 이름 (6시간마다 새로)"""
    if _CM["l"] and time.time() - _CM["t"] < 6 * 3600:
        return _CM["l"]
    try:
        r = http("GET", UPBIT + "/v1/market/all?isDetails=false")
        L = [(x["market"], x.get("korean_name") or x["market"]) for x in r if str(x.get("market", "")).startswith("KRW-")]
        if L:
            _CM.update(t=time.time(), l=L)
            for m, n in L:
                COIN_NAME.setdefault(m, n)
    except Exception:
        pass
    return _CM["l"] or [(m, n) for m, n in COIN_NAME.items()]


def _cq(r):
    m = r["market"]
    return {"code": m, "name": COIN_NAME.get(m, m.split("-")[-1]), "px": float(r["trade_price"]), "ch": float(r.get("signed_change_rate") or 0) * 100,
            "v": float(r.get("acc_trade_volume_24h") or 0), "val": float(r.get("acc_trade_price_24h") or 0), "o": float(r.get("opening_price") or 0),
            "h": float(r.get("high_price") or 0), "l": float(r.get("low_price") or 0), "pc": float(r.get("prev_closing_price") or 0), "coin": True, "cur": "KRW"}


def coin_bulk(age=1.0):
    """원화 마켓 전 종목 시세를 한 번에 (요청 1번) — 1초 저장"""
    if _CB["d"] and time.time() - _CB["t"] < age:
        return _CB["d"]
    try:
        r = http("GET", UPBIT + "/v1/ticker/all?quote_currencies=KRW")
    except Exception:
        ms = [m for m, n in coin_markets()]
        r = []
        for i in range(0, len(ms), 100):
            r += http("GET", UPBIT + "/v1/ticker?markets=" + ",".join(ms[i:i + 100]))
    coin_markets()
    _CB.update(t=time.time(), d={x["market"]: _cq(x) for x in r if str(x.get("market", "")).startswith("KRW-")})
    return _CB["d"]


def coin_top(n=30):
    """24시간 거래대금 많은 순 상위 n개 (n=0이면 전부)"""
    d = coin_bulk(5.0)
    L = sorted(d.values(), key=lambda q: -q.get("val", 0))
    return [q["code"] for q in (L[:n] if n else L)]


def coin_list(spec, dflt="KRW-BTC,KRW-ETH,KRW-XRP,KRW-SOL,KRW-DOGE"):
    """감시 목록: 'ALL' = 원화 마켓 전부, 'TOP30' = 거래대금 상위 30개, 아니면 쉼표 목록"""
    s = str(spec or dflt).strip().upper()
    if s == "ALL":
        return coin_top(0)
    if s.startswith("TOP"):
        return coin_top(int(s[3:] or 30))
    return [x.strip() for x in s.split(",") if x.strip()]


def coin_quote(sym):
    """업비트 공개 시세 (키 필요 없음). 코인은 24시간 거래. 전 종목 한 번에 받은 것(2초 안) 먼저 씀."""
    try:
        q = coin_bulk(2.0).get(sym)
        if q:
            return q
    except Exception:
        pass
    r = http("GET", UPBIT + "/v1/ticker?markets=" + urllib.parse.quote(sym))[0]
    return {"code": sym, "name": COIN_NAME.get(sym, sym.split("-")[-1]), "px": float(r["trade_price"]), "ch": float(r.get("signed_change_rate") or 0) * 100,
            "v": float(r.get("acc_trade_volume_24h") or 0), "o": float(r.get("opening_price") or 0), "h": float(r.get("high_price") or 0),
            "l": float(r.get("low_price") or 0), "pc": float(r.get("prev_closing_price") or 0), "coin": True, "cur": "KRW"}


def coin_chart(sym, tf="1", pages=1):
    """업비트 봉: tf 1·3·5·10·15·30·60·240(분), d·w·m -> [시간, 시가, 고가, 저가, 종가, 거래량] (오래된 것부터). 한 번에 200개, pages만큼 더 과거로."""
    tf = str(tf or "d")
    if tf.isdigit():
        m = int(tf)
        m = min((1, 3, 5, 10, 15, 30, 60, 240), key=lambda x: abs(x - m))
        unit, fmt = "minutes/%d" % m, lambda t: t[:10] + " " + t[11:16]
    else:
        unit, fmt = {"w": "weeks", "m": "months"}.get(tf, "days"), lambda t: t[:10]
    out, to = [], None
    for _ in range(max(1, pages)):
        u = UPBIT + "/v1/candles/%s?market=%s&count=200" % (unit, urllib.parse.quote(sym)) + ("&to=" + urllib.parse.quote(to) if to else "")
        r = http("GET", u)
        if not r:
            break
        out += r
        to = r[-1]["candle_date_time_utc"].replace("T", " ")
        if len(r) < 200:
            break
        time.sleep(0.12)
    seen, rows = set(), []
    for x in sorted(out, key=lambda x: x["candle_date_time_kst"]):
        t = fmt(x["candle_date_time_kst"])
        if t in seen:
            continue
        seen.add(t)
        rows.append([t, float(x["opening_price"]), float(x["high_price"]), float(x["low_price"]), float(x["trade_price"]), float(x["candle_acc_trade_volume"])])
    return rows


def upbit_accounts(c):
    return http("GET", UPBIT + "/v1/accounts", {"Authorization": upbit_jwt(c)})


def upbit_holding(c, sym):
    cur = sym.split("-")[1]
    for a in upbit_accounts(c):
        if a.get("currency") == cur:
            return float(a.get("balance", 0)), float(a.get("avg_buy_price", 0) or 0)
    return 0.0, 0.0


def upbit_order(c, sym, side, krw=None, volume=None):
    if side == "buy":
        p = {"market": sym, "side": "bid", "ord_type": "price", "price": str(int(krw))}
    else:
        p = {"market": sym, "side": "ask", "ord_type": "market", "volume": ("%.8f" % volume).rstrip("0").rstrip(".")}
    return http("POST", UPBIT + "/v1/orders", {"Authorization": upbit_jwt(c, p)}, p)


# ---------- 한국투자증권 (KIS) ----------
def kis_base(c):
    return KIS_MOCK if c["kis"].get("mock", True) else KIS_REAL


def kis_token(c):
    k = c["kis"]
    if not k.get("app_key") or not k.get("app_secret"):
        raise RuntimeError("한국투자증권 키가 비어 있어요 (config.json kis)")
    t = load(TOKEN, {})
    key = kis_base(c) + "|" + k["app_key"][:6]
    if t.get("key") == key and t.get("exp", 0) > time.time() + 600:
        return t["token"]
    r = http("POST", kis_base(c) + "/oauth2/tokenP",
             body={"grant_type": "client_credentials", "appkey": k["app_key"], "appsecret": k["app_secret"]})
    tok = r["access_token"]
    save(TOKEN, {"key": key, "token": tok, "exp": time.time() + int(r.get("expires_in", 86400))})
    return tok


def kis_h(c, tr_id):
    k = c["kis"]
    return {"authorization": "Bearer " + kis_token(c), "appkey": k["app_key"], "appsecret": k["app_secret"],
            "tr_id": tr_id, "custtype": "P"}


def kis_price(c, code):
    q = urllib.parse.urlencode({"FID_COND_MRKT_DIV_CODE": "J", "FID_INPUT_ISCD": code})
    r = http("GET", kis_base(c) + "/uapi/domestic-stock/v1/quotations/inquire-price?" + q, kis_h(c, "FHKST01010100"))
    return float(r["output"]["stck_prpr"])


def kis_daily(c, code):
    q = urllib.parse.urlencode({"FID_COND_MRKT_DIV_CODE": "J", "FID_INPUT_ISCD": code, "FID_PERIOD_DIV_CODE": "D", "FID_ORG_ADJ_PRC": "1"})
    r = http("GET", kis_base(c) + "/uapi/domestic-stock/v1/quotations/inquire-daily-price?" + q, kis_h(c, "FHKST01010400"))
    return [float(x["stck_clpr"]) for x in reversed(r["output"])]


def kis_acct(c):
    a = c["kis"].get("account", "").replace("-", "")
    if len(a) < 10:
        raise RuntimeError('계좌번호를 "12345678-01" 형식으로 넣어 주세요 (config.json kis.account)')
    return a[:8], a[8:10]


def kis_balance(c):
    cano, prd = kis_acct(c)
    q = urllib.parse.urlencode({"CANO": cano, "ACNT_PRDT_CD": prd, "AFHR_FLPR_YN": "N", "OFL_YN": "", "INQR_DVSN": "02",
                                "UNPR_DVSN": "01", "FUND_STTL_ICLD_YN": "N", "FNCG_AMT_AUTO_RDPT_YN": "N", "PRCS_DVSN": "00",
                                "CTX_AREA_FK100": "", "CTX_AREA_NK100": ""})
    tr = "VTTC8434R" if c["kis"].get("mock", True) else "TTTC8434R"
    return http("GET", kis_base(c) + "/uapi/domestic-stock/v1/trading/inquire-balance?" + q, kis_h(c, tr))


def kis_holding(c, code):
    for x in kis_balance(c).get("output1", []):
        if x.get("pdno") == code:
            return int(x.get("hldg_qty", 0)), float(x.get("pchs_avg_pric", 0) or 0)
    return 0, 0.0


def kis_order(c, code, side, qty):
    cano, prd = kis_acct(c)
    mock = c["kis"].get("mock", True)
    tr = {"buy": "VTTC0012U" if mock else "TTTC0012U", "sell": "VTTC0011U" if mock else "TTTC0011U"}[side]
    body = {"CANO": cano, "ACNT_PRDT_CD": prd, "PDNO": code, "ORD_DVSN": "01", "ORD_QTY": str(int(qty)), "ORD_UNPR": "0"}
    return http("POST", kis_base(c) + "/uapi/domestic-stock/v1/trading/order-cash", kis_h(c, tr), body)



# ---------- 키움증권 REST API (맥에서 됨, openapi.kiwoom.com) ----------
# 토큰 au10001 POST /oauth2/token · 현재가 ka10001 /api/dostk/stkinfo · 일봉 ka10081 /api/dostk/chart
# 잔고 kt00018 /api/dostk/acnt · 매수 kt10000 / 매도 kt10001 /api/dostk/ordr (계좌는 토큰이 정함)
def kw_base(c):
    return KW_MOCK if c["kiwoom"].get("mock", True) else KW_REAL


def kw_num(v):
    try:
        return abs(float(str(v).replace(",", "").replace("+", "").strip() or 0))
    except ValueError:
        return 0.0


def kw_token(c):
    k = c["kiwoom"]
    if not k.get("app_key") or not k.get("secret_key"):
        raise RuntimeError("키움증권 키가 비어 있어요 (config.json kiwoom)")
    t = load(KW_TOKEN, {})
    key = kw_base(c) + "|" + k["app_key"][:6]
    if t.get("key") == key and t.get("exp", 0) > time.time() + 600:
        return t["token"]
    r = http("POST", kw_base(c) + "/oauth2/token", body={"grant_type": "client_credentials", "appkey": k["app_key"], "secretkey": k["secret_key"]})
    if str(r.get("return_code", "0")) not in ("0", "None") or not r.get("token"):
        raise RuntimeError("키움 토큰 발급 실패: %s" % r.get("return_msg", r))
    exp = time.time() + 20 * 3600
    try:
        exp = datetime.datetime.strptime(r["expires_dt"], "%Y%m%d%H%M%S").replace(tzinfo=KST).timestamp()
    except Exception:
        pass
    save(KW_TOKEN, {"key": key, "token": r["token"], "exp": exp})
    return r["token"]


_KW_LAST = [0.0]
_KW_LOCK = threading.Lock()


def _kw_gap():
    # 키움 호출 제한(초당 몇 번) 넘지 않게 0.22초 간격
    with _KW_LOCK:
        w = 0.22 - (time.time() - _KW_LAST[0])
        if w > 0:
            time.sleep(w)
        _KW_LAST[0] = time.time()


KW_IPERR = {}
_MYIP = {"ip": "", "t": 0}


def my_ip():
    """이 맥북의 바깥 인터넷 주소 (5분 저장)"""
    if time.time() - _MYIP["t"] > 300:
        try:
            with urllib.request.urlopen("https://api.ipify.org", timeout=5) as f:
                _MYIP["ip"] = f.read().decode().strip()[:45]
        except Exception:
            pass
        _MYIP["t"] = time.time()
    return _MYIP["ip"]


def kw_post(c, api_id, path, body, cont=None, _retry=True):
    try:
        r = _kw_post(c, api_id, path, body, cont)
        KW_IPERR.clear()
        return r
    except RuntimeError as e:
        m = str(e)
        if "IP" in m or "8010" in m:
            if _retry:
                # 인터넷 주소가 바뀌면 옛 주소로 받은 토큰도 막힘 → 토큰 새로 받고 한 번 더
                try:
                    os.remove(KW_TOKEN)
                except OSError:
                    pass
                return kw_post(c, api_id, path, body, cont, False)
            _MYIP["t"] = 0
            KW_IPERR.update({"msg": m[:200], "ip": my_ip(), "t": now().isoformat()})
        raise


def _kw_post(c, api_id, path, body, cont=None):
    h = {"authorization": "Bearer " + kw_token(c), "api-id": api_id, "cont-yn": "Y" if cont else "N", "next-key": cont or "",
         "Content-Type": "application/json;charset=UTF-8"}
    _kw_gap()
    r = http("POST", kw_base(c) + path, h, body)
    if isinstance(r, dict) and str(r.get("return_code", "0")) not in ("0",):
        raise RuntimeError("키움 %s 실패: %s" % (api_id, r.get("return_msg", r)))
    return r


def kw_price(c, code):
    if is_coin(code):
        return upbit_price(code.upper())
    if CLOUD:
        return yh_quote(code)["px"]
    if is_us(code):
        return kw_us_quote(c, code)["px"]
    return kw_num(kw_post(c, "ka10001", "/api/dostk/stkinfo", {"stk_cd": code}).get("cur_prc"))


def kw_daily(c, code):
    if is_us(code):
        return [r[4] for r in kw_us_chart(c, code, "d")]
    r = kw_post(c, "ka10081", "/api/dostk/chart", {"stk_cd": code, "base_dt": now().strftime("%Y%m%d"), "upd_stkpc_tp": "1"})
    rows = sorted(r.get("stk_dt_pole_chart_qry", []), key=lambda x: x.get("dt", ""))
    return [kw_num(x["cur_prc"]) for x in rows]


def kw_balance(c):
    return kw_post(c, "kt00018", "/api/dostk/acnt", {"qry_tp": "1", "dmst_stex_tp": "KRX"})


def kw_holding(c, code):
    if is_us(code):
        return kw_us_holding(c, code)
    for x in kw_balance(c).get("acnt_evlt_remn_indv_tot", []):
        if str(x.get("stk_cd", ""))[-6:] == code:
            return int(kw_num(x.get("trde_able_qty", x.get("rmnd_qty", 0)))), kw_num(x.get("pur_pric", 0))
    return 0, 0.0


def kw_order(c, code, side, qty, price=None):
    """price 없으면 시장가(trde_tp 3), 있으면 지정가(보통, trde_tp 0)"""
    if is_us(code):
        return kw_us_order(c, code, side, qty, price)
    api = {"buy": "kt10000", "sell": "kt10001"}[side]
    body = {"dmst_stex_tp": "KRX", "stk_cd": code, "ord_qty": str(int(qty)), "ord_uv": str(int(price)) if price else "",
            "trde_tp": "0" if price else "3", "cond_uv": ""}
    return kw_post(c, api, "/api/dostk/ordr", body)


STOCKS = os.path.join(HOME, "stocks.json")


def kw_stock_list(c, force=False):
    """코스피·코스닥 전체 종목 (하루 한 번 받아 저장)"""
    old = load(STOCKS, None)
    if old and not force and old.get("d") == today():
        return old["list"]
    out = []
    for mk, mn in (("0", "코스피"), ("10", "코스닥")):
        cont = None
        for _ in range(30):
            r = kw_post(c, "ka10099", "/api/dostk/stkinfo", {"mrkt_tp": mk}, cont)
            for x in r.get("list", []):
                code = str(x.get("code", "")).strip()
                if len(code) != 6:
                    continue
                out.append({"code": code, "name": str(x.get("name", "")).strip(), "mk": mn, "px": kw_num(x.get("lastPrice")),
                            "sh": kw_num(x.get("listCount")), "up": x.get("upName", ""), "warn": x.get("orderWarning", "0"),
                            "st": x.get("state", ""), "audit": x.get("auditInfo", "")})
            cont = r.get("_next")
            if not cont:
                break
    seen = set()
    out = [x for x in out if not (x["code"] in seen or seen.add(x["code"]))]
    if out:
        save(STOCKS, {"d": today(), "list": out})
    return out


def kw_quote(c, code):
    if is_coin(code):
        return coin_quote(code.upper())
    if CLOUD:
        return yh_quote(code)
    if is_us(code):
        return kw_us_quote(c, code)
    r = kw_post(c, "ka10001", "/api/dostk/stkinfo", {"stk_cd": code})
    sg = lambda v: float(str(v or "0").replace(",", "").replace("+", "") or 0)
    return {"code": code, "name": r.get("stk_nm", ""), "px": kw_num(r.get("cur_prc")), "ch": sg(r.get("flu_rt")),
            "v": kw_num(r.get("trde_qty")), "o": kw_num(r.get("open_pric")), "h": kw_num(r.get("high_pric")), "l": kw_num(r.get("low_pric")),
            "per": sg(r.get("per")), "pbr": sg(r.get("pbr")), "cap": kw_num(r.get("mac"))}


def kw_pages(c, api, path, body, key, pages):
    """연속 조회(cont-yn/next-key)로 여러 쪽 모으기 — 최근 것부터 옴"""
    out, cont = [], None
    for _ in range(max(1, pages)):
        r = kw_post(c, api, path, body, cont)
        out += r.get(key, []) or []
        cont = r.get("_next")
        if not cont:
            break
    return out


def kw_orderbook(c, code):
    """호가 10단계: ka10004 /api/dostk/mrkcond"""
    if is_us(code):
        return kw_us_orderbook(c, code)
    r = kw_post(c, "ka10004", "/api/dostk/mrkcond", {"stk_cd": code})
    k = lambda side, i, t: ("%s_fpr_%s" % (side, t)) if i == 1 else ("%s_%dth_pre_%s" % (side, i, t))
    ask = [[kw_num(r.get(k("sel", i, "bid"))), kw_num(r.get(k("sel", i, "req")))] for i in range(1, 11)]
    bid = [[kw_num(r.get(k("buy", i, "bid"))), kw_num(r.get(k("buy", i, "req")))] for i in range(1, 11)]
    return {"ask": ask, "bid": bid, "tsel": kw_num(r.get("tot_sel_req")), "tbuy": kw_num(r.get("tot_buy_req")), "tm": r.get("bid_req_base_tm", "")}


def kw_chart(c, code, tf="d"):
    """차트: tf = d(일) w(주) m(월) y(년), 분(1,3,5,10,15,30,45,60), 틱(t1,t3,t5,t10,t30) -> [시간, 시가, 고가, 저가, 종가, 거래량]"""
    if is_coin(code):
        return coin_chart(code.upper(), tf, 3 if str(tf).isdigit() else 1)
    if CLOUD:
        return yh_chart(code, tf)
    if is_us(code):
        return kw_us_chart(c, code, tf)
    tf = str(tf or "d")
    f = lambda x, k: kw_num(x.get(k)) or None
    if tf.isdigit() or (tf.startswith("t") and tf[1:].isdigit()):
        tick = tf.startswith("t")
        L = kw_pages(c, "ka10079" if tick else "ka10080", "/api/dostk/chart", {"stk_cd": code, "tic_scope": tf[1:] if tick else tf, "upd_stkpc_tp": "1"},
                     "stk_tic_chart_qry" if tick else "stk_min_pole_chart_qry", 1 if tick else 2)
        rows = sorted(reversed(L), key=lambda x: x.get("cntr_tm", ""))
        out = []
        for x in rows:
            t = str(x.get("cntr_tm", ""))
            if len(t) < 12:
                continue
            out.append(["%s-%s-%s %s:%s%s" % (t[:4], t[4:6], t[6:8], t[8:10], t[10:12], (":" + t[12:14]) if tick else ""), f(x, "open_pric"), f(x, "high_pric"), f(x, "low_pric"), kw_num(x.get("cur_prc")), kw_num(x.get("trde_qty"))])
        return out
    api, key = {"w": ("ka10082", "stk_stk_pole_chart_qry"), "m": ("ka10083", "stk_mth_pole_chart_qry"), "y": ("ka10094", "stk_yr_pole_chart_qry")}.get(tf, ("ka10081", "stk_dt_pole_chart_qry"))
    L = kw_pages(c, api, "/api/dostk/chart", {"stk_cd": code, "base_dt": now().strftime("%Y%m%d"), "upd_stkpc_tp": "1"}, key, {"d": 3, "w": 2}.get(tf, 1))
    seen = set()
    rows = sorted([x for x in L if x.get("dt") and not (x["dt"] in seen or seen.add(x["dt"]))], key=lambda x: x.get("dt", ""))
    return [["%s-%s-%s" % (x["dt"][:4], x["dt"][4:6], x["dt"][6:8]), f(x, "open_pric"), f(x, "high_pric"), f(x, "low_pric"), kw_num(x.get("cur_prc")), kw_num(x.get("trde_qty"))] for x in rows if x.get("dt")]


# ---------- 미국 주식 (키움 REST /api/us/*) ----------
# 종목코드는 티커(AAPL 등). 값은 달러(USD), 원화 환산은 키움이 주는 기준환율(base_exrt).
import re as _re
US_RE = _re.compile(r"^[A-Z][A-Z.\-]{0,9}$")
US_EXF = os.path.join(HOME, "us_ex.json")
try:
    from zoneinfo import ZoneInfo
    ET = ZoneInfo("America/New_York")
except Exception:  # 오래된 파이썬: 겨울(EST) 기준
    ET = datetime.timezone(datetime.timedelta(hours=-5))
# 자주 거래되는 미국 종목 (거래소: ND 나스닥, NY 뉴욕, NA 아멕스)
US_POP = [
    ("NVDA", "ND", "엔비디아"), ("AAPL", "ND", "애플"), ("MSFT", "ND", "마이크로소프트"), ("AMZN", "ND", "아마존"), ("GOOGL", "ND", "알파벳 A"),
    ("META", "ND", "메타"), ("TSLA", "ND", "테슬라"), ("AVGO", "ND", "브로드컴"), ("AMD", "ND", "AMD"), ("NFLX", "ND", "넷플릭스"),
    ("PLTR", "ND", "팔란티어"), ("COIN", "ND", "코인베이스"), ("MSTR", "ND", "스트래티지"), ("INTC", "ND", "인텔"), ("MU", "ND", "마이크론"),
    ("QCOM", "ND", "퀄컴"), ("ARM", "ND", "ARM 홀딩스"), ("SMCI", "ND", "슈퍼마이크로"), ("ADBE", "ND", "어도비"), ("COST", "ND", "코스트코"),
    ("PEP", "ND", "펩시코"), ("CSCO", "ND", "시스코"), ("PYPL", "ND", "페이팔"), ("ABNB", "ND", "에어비앤비"), ("MRVL", "ND", "마벨"),
    ("SOFI", "ND", "소파이"), ("HOOD", "ND", "로빈후드"), ("RIVN", "ND", "리비안"), ("LCID", "ND", "루시드"), ("MARA", "ND", "마라 홀딩스"),
    ("RIOT", "ND", "라이엇 플랫폼스"), ("IONQ", "NY", "아이온큐"), ("RGTI", "ND", "리게티"), ("QUBT", "ND", "퀀텀 컴퓨팅"), ("SOUN", "ND", "사운드하운드"),
    ("APP", "ND", "앱러빈"), ("CRWD", "ND", "크라우드스트라이크"), ("PANW", "ND", "팔로알토"), ("ASML", "ND", "ASML"), ("TQQQ", "ND", "나스닥 3배(TQQQ)"),
    ("SQQQ", "ND", "나스닥 -3배(SQQQ)"), ("QQQ", "ND", "나스닥100(QQQ)"), ("SOXL", "NA", "반도체 3배(SOXL)"), ("SOXS", "NA", "반도체 -3배(SOXS)"), ("SPY", "NA", "S&P500(SPY)"),
    ("TSLL", "ND", "테슬라 2배(TSLL)"), ("NVDL", "ND", "엔비디아 2배(NVDL)"), ("TSM", "NY", "TSMC"), ("BRK.B", "NY", "버크셔 B"), ("JPM", "NY", "JP모건"),
    ("V", "NY", "비자"), ("MA", "NY", "마스터카드"), ("WMT", "NY", "월마트"), ("XOM", "NY", "엑슨모빌"), ("UNH", "NY", "유나이티드헬스"),
    ("LLY", "NY", "일라이 릴리"), ("JNJ", "NY", "존슨앤드존슨"), ("KO", "NY", "코카콜라"), ("DIS", "NY", "디즈니"), ("BA", "NY", "보잉"),
    ("ORCL", "NY", "오라클"), ("CRM", "NY", "세일즈포스"), ("UBER", "NY", "우버"), ("SNOW", "NY", "스노우플레이크"), ("NKE", "NY", "나이키"),
    ("GME", "NY", "게임스탑"), ("BABA", "NY", "알리바바"), ("NIO", "NY", "니오"), ("F", "NY", "포드"), ("GM", "NY", "GM"),
    ("OKLO", "NY", "오클로"), ("SMR", "NY", "뉴스케일"), ("VST", "NY", "비스트라"), ("CEG", "ND", "컨스털레이션"), ("RKLB", "ND", "로켓랩"),
    ("ASTS", "ND", "AST 스페이스모바일"), ("HIMS", "NY", "힘스앤허스"), ("CVNA", "NY", "카바나"), ("DELL", "NY", "델"), ("ANET", "NY", "아리스타"),
]
US_NAME = {t: n for t, e, n in US_POP}
_FX = {"v": 0.0, "t": 0}


def is_us(sym):
    s = str(sym or "").upper()
    return bool(US_RE.match(s)) and not s.startswith("KRW-")


def et_now():
    return datetime.datetime.now(ET)


def us_open(ext=False):
    """미국 정규장 9:30~16:00 (뉴욕 시간, 서머타임 자동) = 한국 겨울 23:30~06:00 / 여름 22:30~05:00. ext=True면 프리·애프터(4:00~20:00)까지"""
    t = et_now()
    m = t.hour * 60 + t.minute
    return t.weekday() < 5 and ((240 <= m < 1200) if ext else (570 <= m < 960))


def next_open(us=False, ext=False):
    """다음 장 열리는 시각(한국 시간 ISO). 지금 열려 있으면 None. 공휴일은 모름(평일 기준)."""
    if us:
        if us_open(ext):
            return None
        t = et_now()
        h, m = (4, 0) if ext else (9, 30)
        d = t.replace(hour=h, minute=m, second=0, microsecond=0)
        if d <= t:
            d += datetime.timedelta(days=1)
        while d.weekday() >= 5:
            d += datetime.timedelta(days=1)
        return d.astimezone(KST).isoformat()
    if market_open():
        return None
    t = now()
    d = t.replace(hour=9, minute=0, second=0, microsecond=0)
    if d <= t:
        d += datetime.timedelta(days=1)
    while d.weekday() >= 5:
        d += datetime.timedelta(days=1)
    return d.isoformat()


def us_hours_kst():
    t = et_now().replace(hour=9, minute=30, second=0, microsecond=0)
    a = t.astimezone(KST)
    b = (t + datetime.timedelta(minutes=390)).astimezone(KST)
    return "%02d:%02d~%02d:%02d" % (a.hour, a.minute, b.hour, b.minute)


def us_ex(c, tk):
    """티커의 거래소(ND/NY/NA). 목록에 없으면 세 곳 다 물어보고 저장"""
    tk = tk.upper()
    for t, e, n in US_POP:
        if t == tk:
            return e
    m = load(US_EXF, {})
    if m.get(tk):
        return m[tk]
    for e in ("ND", "NY", "NA"):
        try:
            r = kw_post(c, "usa20100", "/api/us/mrkcond", {"stex_tp": e, "stk_cd": tk})
            if kw_num(r.get("cur_prc")) > 0:
                m[tk] = e
                save(US_EXF, m)
                return e
        except Exception:
            continue
    raise RuntimeError("미국 종목 %s 을(를) 나스닥·뉴욕·아멕스에서 못 찾음" % tk)


def _sg(v):
    try:
        return float(str(v or "0").replace(",", "").replace("+", "") or 0)
    except ValueError:
        return 0.0


def kw_us_quote(c, tk):
    tk = tk.upper()
    e = us_ex(c, tk)
    r = kw_post(c, "usa20100", "/api/us/mrkcond", {"stex_tp": e, "stk_cd": tk})
    fx = kw_num(r.get("base_exrt"))
    if fx:
        _FX.update(v=fx, t=time.time())
    return {"code": tk, "name": US_NAME.get(tk) or r.get("stk_nm") or tk, "px": kw_num(r.get("cur_prc")), "ch": _sg(r.get("flu_rt")),
            "v": kw_num(r.get("acc_trde_qty")), "o": kw_num(r.get("open_pric")), "h": kw_num(r.get("high_pric")), "l": kw_num(r.get("low_pric")),
            "pc": kw_num(r.get("base_close_pric")), "fx": fx or usd_krw(c), "ex": e, "cur": "USD", "us": True}


def usd_krw(c):
    """달러 환율 (키움 기준환율, 10분 저장)"""
    if _FX["v"] and time.time() - _FX["t"] < 600:
        return _FX["v"]
    try:
        if CLOUD:
            _FX.update(v=yh_quote("KRW=X")["px"], t=time.time())
            return _FX["v"]
        kw_us_quote(c, "AAPL")
    except Exception:
        pass
    return _FX["v"] or 1450.0


def kw_us_orderbook(c, tk):
    tk = tk.upper()
    r = kw_post(c, "usa20101", "/api/us/mrkcond", {"stex_tp": us_ex(c, tk), "stk_cd": tk})
    ask = [[kw_num(r.get("sel_%dbid" % i)), kw_num(r.get("sel_%dbid_req" % i))] for i in range(1, 11)]
    bid = [[kw_num(r.get("buy_%dbid" % i)), kw_num(r.get("buy_%dbid_req" % i))] for i in range(1, 11)]
    if not ask[0][0] and r.get("fpr_sel_bid"):
        ask[0][0] = kw_num(r.get("fpr_sel_bid"))
    if not bid[0][0] and r.get("fpr_buy_bid"):
        bid[0][0] = kw_num(r.get("fpr_buy_bid"))
    return {"ask": ask, "bid": bid, "tsel": sum(x[1] for x in ask), "tbuy": sum(x[1] for x in bid), "tm": r.get("bid_tm", ""), "cur": "USD"}


def kw_us_chart(c, tk, tf="d", pages=None):
    """미국 차트: 틱 usa06010, 분 usa06011, 일 06012, 주 06013, 월 06014, 년 06015 (시간은 뉴욕 시간)"""
    tk = tk.upper()
    tf = str(tf or "d")
    e = us_ex(c, tk)
    f = lambda x, k: kw_num(x.get(k)) or None
    base = {"stex_tp": e, "stk_cd": tk, "upd_stkpc_tp": "1", "exrt_appl_tp": "0"}
    if tf.isdigit() or (tf.startswith("t") and tf[1:].isdigit()):
        tick = tf.startswith("t")
        L = kw_pages(c, "usa06010" if tick else "usa06011", "/api/us/chart", dict(base, tic_scope=tf[1:] if tick else tf), "result_list", pages or (1 if tick else 2))
        out, seen = [], set()
        for x in sorted(L, key=lambda x: str(x.get("cntr_tm", ""))):
            t = str(x.get("cntr_tm", ""))
            if len(t) < 12 or (t in seen and not tick):
                continue
            seen.add(t)
            px = kw_num(x.get("cur_prc"))
            out.append(["%s-%s-%s %s:%s%s" % (t[:4], t[4:6], t[6:8], t[8:10], t[10:12], (":" + t[12:14]) if tick and len(t) >= 14 else ""),
                        f(x, "open_pric") or px, f(x, "high_pric") or px, f(x, "low_pric") or px, px, kw_num(x.get("trde_qty") or x.get("cntr_qty"))])
        return out
    api = {"w": "usa06013", "m": "usa06014", "y": "usa06015"}.get(tf, "usa06012")
    L = kw_pages(c, api, "/api/us/chart", dict(base, strt_dt=et_now().strftime("%Y%m%d")), "result_list", {"d": 3, "w": 2}.get(tf, 1))
    seen = set()
    rows = sorted([x for x in L if x.get("dt") and not (x["dt"] in seen or seen.add(x["dt"]))], key=lambda x: x["dt"])
    out = [["%s-%s-%s" % (x["dt"][:4], x["dt"][4:6], x["dt"][6:8]), f(x, "open_pric"), f(x, "high_pric"), f(x, "low_pric"), kw_num(x.get("cur_prc")),
            kw_num(x.get("acc_trde_qty"))] for x in rows]
    if out:  # 장 전(프리장) 오늘 봉은 시가·고가·저가가 어제 종가로만 와서 → 지금가까지 포함해 고침
        r = out[-1]
        if r[1] and r[2] == r[1] == r[3]:
            r[2], r[3] = max(r[1], r[4]), min(r[1], r[4])
    return out


def us_px_str(p):
    return ("%.2f" % p) if p >= 1 else ("%.4f" % p)


def kw_us_order(c, tk, side, qty, price=None):
    """미국 주문. 가격 없으면 지금가 ±0.5% 지정가(바로 체결되는 지정가, 시장가보다 안전)"""
    tk = tk.upper()
    if not price:
        q = kw_us_quote(c, tk)
        price = q["px"] * (1.005 if side == "buy" else 0.995)
    api = {"buy": "ust20000", "sell": "ust20001"}[side]
    return kw_post(c, api, "/api/us/ordr", {"stex_tp": us_ex(c, tk), "stk_cd": tk, "ord_qty": str(int(qty)), "ord_uv": us_px_str(float(price)), "trde_tp": "00"})


def kw_us_cancel(c, ord_no, tk):
    tk = tk.upper()
    return kw_post(c, "ust20003", "/api/us/ordr", {"orig_ord_no": str(ord_no), "stex_tp": us_ex(c, tk), "stk_cd": tk})


def kw_us_account(c):
    b = kw_post(c, "ust21070", "/api/us/acnt", {})
    rows = [{"code": x.get("stk_cd", ""), "name": x.get("frgn_stk_nm", ""), "qty": int(kw_num(x.get("poss_qty"))), "can": int(kw_num(x.get("sell_alowq"))),
             "avg": kw_num(x.get("frgn_stk_book_uv")), "cur": kw_num(x.get("now_pric")), "eval": kw_num(x.get("evlt_amt")), "pl": _sg(x.get("pl_amt")),
             "rt": _sg(x.get("pl_rt")), "eval_krw": kw_num(x.get("evlt_amt_krw")), "pl_krw": _sg(x.get("pl_amt_krw")), "fx": kw_num(x.get("exch_rate"))}
            for x in b.get("result_list", []) or [] if kw_num(x.get("poss_qty"))]
    out = {"cur": "USD", "eval": kw_num(b.get("tot_evlt_amt")), "pur": kw_num(b.get("tot_prch_amt")), "pl": _sg(b.get("tot_pl_amt")), "rt": _sg(b.get("tot_pl_rt")),
           "eval_krw": kw_num(b.get("tot_evlt_amt_krw")), "pl_krw": _sg(b.get("tot_pl_amt_krw")), "tdy_pl": _sg(b.get("tdy_pl_amt")), "rows": rows}
    try:
        d = kw_post(c, "ust21110", "/api/us/acnt", {})
        u = next((x for x in d.get("result_list", []) or [] if x.get("crnc_code") == "USD"), {})
        out["cash"] = {"krw": kw_num(d.get("krw_entra")), "usd": kw_num(u.get("fc_entra")), "usd_ord": kw_num(u.get("fc_ord_alowa"))}
    except Exception as e:
        out["cash_err"] = str(e)[:200]
    out["fx"] = usd_krw(c)
    return out


def kw_us_holding(c, tk):
    for x in kw_us_account(c)["rows"]:
        if x["code"].upper() == tk.upper():
            return x["can"] or x["qty"], x["avg"]
    return 0, 0.0


def kw_us_unfilled(c):
    r = kw_post(c, "ust21050", "/api/us/acnt", {"slby_tp": "0"})
    return [{"ord_no": x.get("ord_no"), "code": x.get("stk_cd", ""), "name": x.get("frgn_stk_nm", ""), "side": x.get("slby_tp_nm", ""),
             "qty": int(kw_num(x.get("ord_qty"))), "price": kw_num(x.get("ord_uv")), "left": int(kw_num(x.get("ord_remnq"))),
             "done": int(kw_num(x.get("cntr_qty"))), "st": x.get("ord_stat", ""), "tm": x.get("ord_time", ""), "us": True} for x in r.get("result_list", []) or []]


def screen_us(c, cond, limit=30):
    """미국 조건 검색: 자주 거래되는 종목 목록을 지금 시세로 걸러냄 (+ 화면에서 넣은 티커)"""
    g = lambda k: float(cond.get(k) or 0)
    extra = [x.strip().upper() for x in str(cond.get("us_list") or "").replace(" ", ",").split(",") if x.strip()]
    # 감시 종목(us_list)을 넣으면 그것만 봄 (호출 한도 초당 5회라 적을수록 빠름), 비우면 인기 종목 전체
    tks = extra or [t for t, e, n in US_POP if cond.get("etf") or not n.endswith(")")]
    q = str(cond.get("q") or "").strip().upper()
    out = []
    for tk in tks:
        if q and q not in tk and q not in US_NAME.get(tk, "").upper():
            continue
        try:
            x = kw_us_quote(c, tk)
        except Exception:
            continue
        if not x["px"]:
            continue
        if g("chmin") and x["ch"] < g("chmin") or g("chmax") and x["ch"] > g("chmax") or g("vmin") and x["v"] < g("vmin"):
            continue
        out.append({"code": tk, "name": x["name"], "px": x["px"], "ch": x["ch"], "v": x["v"], "mk": "미국", "cap": 0, "fx": x["fx"]})
    out.sort(key=lambda x: -abs(x["ch"]))
    return out[:limit], len(tks)


# ---------- 수수료·세금 (설정에서 바꿀 수 있음, %) ----------
FEE_DEF = {"kr_fee": 0.015, "kr_tax": 0.20, "us_fee": 0.25, "us_sec": 0.0, "coin_fee": 0.05}


def fees(sym, c=None):
    """(살 때 %, 팔 때 %) — 국내: 수수료 0.015% + 팔 때 증권거래세 0.20%(2026), 미국: 수수료 0.25%(키움 기본, 이벤트면 0.07%)"""
    f = dict(FEE_DEF)
    try:
        f.update((c or load(CFG, {})).get("fees") or {})
    except Exception:
        pass
    if is_coin(sym):  # 업비트 원화 마켓 0.05% (사고팔 때 각각, 세금 없음)
        return f["coin_fee"], f["coin_fee"]
    if is_us(sym):
        return f["us_fee"], f["us_fee"] + f["us_sec"]
    return f["kr_fee"], f["kr_fee"] + f["kr_tax"]


def be_price(px, bf, sf):
    """손익분기점: 이 값보다 비싸게 팔아야 수수료·세금 내고도 남음"""
    return px * (1 + bf / 100) / (1 - sf / 100)


def fmt_px(sym, p):
    if is_coin(sym):
        return ("%s원" % format(round(p), ",")) if p >= 100 else ("%.2f원" % p if p >= 1 else "%.4f원" % p)
    return ("$%.2f" % p) if is_us(sym) else ("%s원" % format(round(p), ","))


def krw_mult(c, sym):
    return usd_krw(c) if is_us(sym) else 1.0


def net_pl(c, sym, buy_px, sell_px, qty, fx_buy=None, fx_sell=None):
    """수수료·세금 뺀 실제 손익(원)"""
    bf, sf = fees(sym, c)
    m = krw_mult(c, sym)
    return qty * sell_px * (fx_sell or m) * (1 - sf / 100) - qty * buy_px * (fx_buy or m) * (1 + bf / 100)


def screen(c, cond, live=True, limit=60):
    """조건 검색: 1단계 전체 종목(어제 종가·시가총액)으로 거르고, 2단계 남은 것만 지금 시세로 확인"""
    if cond.get("mk") == "us":
        return screen_us(c, cond, limit)
    L = kw_stock_list(c)
    g = lambda k: float(cond.get(k) or 0)
    mk = cond.get("mk", "all")
    q = str(cond.get("q") or "").strip()
    res = []
    for x in L:
        if mk == "kospi" and x["mk"] != "코스피" or mk == "kosdaq" and x["mk"] != "코스닥":
            continue
        if cond.get("noWarn", True) and (str(x.get("warn", "0")) not in ("0", "") or "정지" in str(x.get("st", "")) or "관리" in str(x.get("st", ""))):
            continue
        if not cond.get("etf") and (not str(x.get("up", "")).strip() or any(w in x["name"] for w in ("KODEX", "TIGER", "KBSTAR", "ACE ", "SOL ", "HANARO", "ARIRANG", "KOSEF", "RISE ", "PLUS ", "ETN", "TIME ", "1Q ", "WON ", "KIWOOM ", "TRUSTON"))):
            continue
        if q and q not in x["name"] and q not in x.get("up", ""):
            continue
        px, cap = x["px"], x["px"] * x["sh"] / 1e8
        if g("pmin") and px < g("pmin") or g("pmax") and px > g("pmax"):
            continue
        if g("capmin") and cap < g("capmin") or g("capmax") and cap > g("capmax"):
            continue
        res.append(dict(x, cap=round(cap)))
    res.sort(key=lambda x: -x["cap"])
    need_live = live and any(cond.get(k) not in (None, "", 0) for k in ("chmin", "chmax", "vmin"))
    total = len(res)
    if need_live:
        out = []
        for x in res[:max(limit * 3, 150)]:
            try:
                qt = kw_quote(c, x["code"])
            except Exception:
                continue
            if g("chmin") and qt["ch"] < g("chmin") or g("chmax") and qt["ch"] > g("chmax") or g("vmin") and qt["v"] < g("vmin"):
                continue
            if g("pmin") and qt["px"] < g("pmin") or g("pmax") and qt["px"] > g("pmax"):
                continue
            out.append(dict(x, px=qt["px"], ch=qt["ch"], v=qt["v"]))
            if len(out) >= limit:
                break
        return out, total
    return res[:limit], total


def kw_deposit(c):
    return kw_post(c, "kt00001", "/api/dostk/acnt", {"qry_tp": "3"})


def kw_account(c):
    b = kw_balance(c)
    rows = [{"code": str(x.get("stk_cd", ""))[-6:], "name": x.get("stk_nm", ""), "qty": int(kw_num(x.get("rmnd_qty"))),
             "can": int(kw_num(x.get("trde_able_qty"))), "avg": kw_num(x.get("pur_pric")), "cur": kw_num(x.get("cur_prc")),
             "pl": float(str(x.get("evltv_prft", "0")).replace(",", "") or 0), "rt": float(str(x.get("prft_rt", "0")).replace(",", "") or 0)}
            for x in b.get("acnt_evlt_remn_indv_tot", [])]
    for r in rows:
        r["eval"] = r["qty"] * r["cur"]
        r["pur"] = r["qty"] * r["avg"]
    pur = kw_num(b.get("tot_pur_amt")) or sum(r["pur"] for r in rows)
    ev = kw_num(b.get("tot_evlt_amt")) or sum(r["eval"] for r in rows)
    pl = float(str(b.get("tot_evlt_pl", "") or "").replace(",", "") or 0) if b.get("tot_evlt_pl") not in (None, "") else ev - pur
    out = {"asset": kw_num(b.get("prsm_dpst_aset_amt")), "eval": ev, "pur": pur, "pl": pl,
           "rt": (pl / pur * 100) if pur else 0, "rows": rows}
    try:
        d = kw_deposit(c)
        out["cash"] = {"entr": kw_num(d.get("entr")), "ord": kw_num(d.get("ord_alow_amt")), "out": kw_num(d.get("pymn_alow_amt")),
                       "d1": kw_num(d.get("d1_entra")), "d2": kw_num(d.get("d2_entra")), "uncla": kw_num(d.get("ch_uncla"))}
    except Exception as e:
        out["cash_err"] = str(e)[:200]
    return out


def kw_unfilled(c):
    r = kw_post(c, "ka10075", "/api/dostk/acnt", {"all_stk_tp": "0", "trde_tp": "0", "stex_tp": "0"})
    return [{"ord_no": x.get("ord_no"), "code": str(x.get("stk_cd", ""))[-6:], "name": x.get("stk_nm", ""), "side": x.get("io_tp_nm", ""),
             "qty": int(kw_num(x.get("ord_qty"))), "price": kw_num(x.get("ord_pric")), "left": int(kw_num(x.get("oso_qty"))),
             "done": int(kw_num(x.get("cntr_qty"))), "st": x.get("ord_stt", ""), "tm": x.get("tm", "")} for x in r.get("oso", [])]


def kw_fills(c):
    r = kw_post(c, "ka10076", "/api/dostk/acnt", {"qry_tp": "0", "sell_tp": "0", "stex_tp": "0"})
    return [{"ord_no": x.get("ord_no"), "code": str(x.get("stk_cd", ""))[-6:], "name": x.get("stk_nm", ""), "side": x.get("io_tp_nm", ""),
             "qty": int(kw_num(x.get("cntr_qty"))), "price": kw_num(x.get("cntr_pric")), "left": int(kw_num(x.get("oso_qty"))),
             "st": x.get("ord_stt", ""), "tm": x.get("ord_tm", ""), "fee": kw_num(x.get("tdy_trde_cmsn")), "tax": kw_num(x.get("tdy_trde_tax"))} for x in r.get("cntr", [])]


def kw_cancel(c, ord_no, code, qty=0):
    if is_us(code):
        return kw_us_cancel(c, ord_no, code)
    return kw_post(c, "kt10003", "/api/dostk/ordr", {"dmst_stex_tp": "KRX", "orig_ord_no": str(ord_no), "stk_cd": code, "cncl_qty": str(int(qty))})


def kw_modify(c, ord_no, code, price, qty=0):
    return kw_post(c, "kt10002", "/api/dostk/ordr", {"dmst_stex_tp": "KRX", "orig_ord_no": str(ord_no), "stk_cd": code,
                                                    "mdfy_qty": str(int(qty)), "mdfy_uv": str(int(price)), "mdfy_cond_uv": ""})


# 주식 증권사 고르기: config.json "stock_broker" 가 "kiwoom"(기본) 또는 "kis"
def st_kiwoom(c):
    return c.get("stock_broker", "kiwoom") == "kiwoom"


def st_price(c, code):
    if is_coin(code):
        return upbit_price(code.upper())
    if CLOUD:
        return yh_quote(code)["px"]
    return kw_price(c, code) if st_kiwoom(c) else kis_price(c, code)


def st_daily(c, code):
    return kw_daily(c, code) if st_kiwoom(c) else kis_daily(c, code)


def st_holding(c, code):
    return kw_holding(c, code) if st_kiwoom(c) else kis_holding(c, code)


def st_order(c, code, side, qty, price=None):
    return kw_order(c, code, side, qty, price) if st_kiwoom(c) else kis_order(c, code, side, qty)


def st_has_key(c):
    return bool(c["kiwoom"]["app_key"]) if st_kiwoom(c) else bool(c["kis"]["app_key"])

# ---------- 한도 ----------
def day_state():
    s = load(STATE, {})
    if s.get("day") != today():
        s = {"day": today(), "spent": 0, "pnl": 0, "start_value": s.get("last_value")}
    return s


def check_limits(c, sym, krw, side):
    """한도. allow 에 "*" 가 있거나 비어 있으면 모든 종목, 금액·손실 한도는 0 이면 없음."""
    L = c["limits"]
    live = live_ok(c, sym)[0]
    allow = L.get("allow", [])
    if allow and "*" not in allow and sym not in allow:
        return "허용 종목 목록에 없는 종목 (%s)" % sym
    if side == "buy":
        if L.get("max_order_krw", 0) > 0 and krw > L["max_order_krw"]:
            return "1회 최대 금액 %s원 초과 (%s원)" % (format(L["max_order_krw"], ","), format(int(krw), ","))
        s = day_state()
        used = s.get("spent", 0) if live else s.get("paper_spent", 0)
        if L.get("max_daily_krw", 0) > 0 and used + krw > L["max_daily_krw"]:
            return "하루 최대 금액 %s원 초과 (오늘 %s원 사용)" % (format(L["max_daily_krw"], ","), format(int(used), ","))
        if L.get("max_daily_loss_pct", 0) > 0 and L.get("max_daily_krw", 0) > 0 and s.get("pnl", 0) < 0 and -s["pnl"] / L["max_daily_krw"] * 100 >= L["max_daily_loss_pct"]:
            return "하루 손실 한도 %.1f%% 도달 — 오늘은 더 사지 않음" % L["max_daily_loss_pct"]
    return None


# ---------- 연습 계좌 (가상 돈, 대표가 화면에서 금액을 정함) ----------
PAPER = os.path.join(HOME, "paper.json")
_PAPER_LOCK = threading.Lock()


def paper_get():
    p = load(PAPER, {})
    if not p.get("start"):
        p = {"start": 500000000, "cash": 500000000, "pos": {}, "hist": [], "t": now().isoformat()}
        save(PAPER, p)
    return p


def paper_reset(amount):
    amount = max(10000, min(10 ** 12, float(amount)))
    p = {"start": amount, "cash": amount, "pos": {}, "hist": [], "t": now().isoformat()}
    save(PAPER, p)
    return p


def paper_fill(sym, side, qty, px, why, name="", fx=1.0):
    """연습 주문을 연습 계좌(원화)에 체결. 미국 주식은 px=달러, fx=환율로 원화 환산.
    수수료·세금(fees)을 실제처럼 뺌. 돈·수량이 모자라면 가능한 만큼만, 0이면 None"""
    bf, sf = fees(sym)
    fx = float(fx or 1.0)
    with _PAPER_LOCK:
        p = paper_get()
        pos = p["pos"].get(sym)
        if side == "buy":
            fee = bf / 100
            can = p["cash"] / (px * fx * (1 + fee)) if px else 0
            qty = min(qty, (int(can * 1e8) / 1e8) if is_coin(sym) else int(can))
            if qty <= 0:
                return None
            cost = qty * px * fx * (1 + fee)
            p["cash"] -= cost
            if pos:
                pos["avg"] = (pos["avg"] * pos["qty"] + qty * px) / (pos["qty"] + qty)
                pos["cost"] = pos.get("cost", pos["avg"] * pos["qty"] * pos.get("fx", 1)) + cost
                pos["qty"] += qty
            else:
                p["pos"][sym] = {"qty": qty, "avg": px, "name": name, "t": now().isoformat(), "fx": fx, "cost": cost, "us": is_us(sym)}
            pl = None
        else:
            have = pos["qty"] if pos else 0
            qty = min(qty, have)
            if is_coin(sym) and have - qty < 1e-8:
                qty = have
            if qty <= 0:
                return None
            got = qty * px * fx * (1 - sf / 100)
            part = pos.get("cost", pos["avg"] * pos["qty"] * pos.get("fx", 1)) * qty / pos["qty"]
            pl = got - part
            if "cost" in pos:
                pos["cost"] -= part
            p["cash"] += got
            pos["qty"] -= qty
            if pos["qty"] <= 1e-9:
                del p["pos"][sym]
        p["hist"].insert(0, {"t": now().isoformat(), "sym": sym, "name": name or (pos or {}).get("name", ""), "side": side, "qty": qty, "px": px, "pl": None if pl is None else round(pl), "why": why, "us": is_us(sym), "coin": is_coin(sym) or None, "fx": fx if is_us(sym) else None})
        p["hist"] = p["hist"][:300]
        save(PAPER, p)
        return qty


def paper_view(c):
    p = paper_get()
    ev = 0
    rows = []
    for code, x in p["pos"].items():
        try:
            qc = _QC.get(code)
            cur = qc[1]["px"] if qc and time.time() - qc[0] < 15 else st_price(c, code)
            if not (qc and time.time() - qc[0] < 15):
                _QC[code] = (time.time(), {"px": cur, "name": x.get("name", "")})
        except Exception:
            cur = x["avg"]
        m = usd_krw(c) if is_us(code) else 1.0
        bf, sf = fees(code, c)
        cost = x.get("cost", x["avg"] * x["qty"] * x.get("fx", 1))
        e = cur * x["qty"] * m
        net = e * (1 - sf / 100)  # 지금 팔면 손에 남는 돈
        ev += e
        rows.append({"code": code, "name": x.get("name", ""), "qty": x["qty"], "avg": x["avg"], "cur": cur, "eval": e, "pl": net - cost,
                     "rt": (net / cost - 1) * 100 if cost else 0, "be": be_price(x["avg"], bf, sf), "rt_raw": (cur / x["avg"] - 1) * 100 if x["avg"] else 0,
                     "us": is_us(code), "coin": is_coin(code) or None, "fx": m if is_us(code) else None})
    tot = p["cash"] + ev
    return {"start": p["start"], "cash": p["cash"], "eval": ev, "total": tot, "pl": tot - p["start"], "rt": (tot / p["start"] - 1) * 100 if p["start"] else 0, "rows": rows, "hist": p["hist"][:50], "t": p["t"]}


# ---------- 주문 ----------
def order(c, sym, side, amount, why="수동", price=None, hint=None):
    """amount: 코인 buy=원, 코인 sell=수량 또는 'all', 주식=주 수 또는 'all'"""
    sym = sym.upper()
    coin = is_coin(sym)
    if os.path.exists(STOP) and why != "수동":
        return log("blocked", sym=sym, side=side, why="비상 정지 중")
    px = hint or (upbit_price(sym) if coin else st_price(c, sym))  # hint: 방금 받은 시세(호출 아끼기)
    ok, why_not = live_ok(c, sym)
    fx = 1.0
    if coin:  # 코인은 연습만: 진짜 업비트 주문은 꺼 둠 (대표가 업비트 실거래 취소, 12/18)
        ok, why_not = False, ["코인은 연습 계좌로만 (진짜 업비트 주문 꺼 둠)"]
        if side == "buy":
            krw = float(amount)
            qty = krw / px
        else:
            have = paper_get()["pos"].get(sym, {}).get("qty", 0)
            qty = have if amount == "all" else float(amount)
            krw = qty * px
    else:
        if amount == "all":
            qty = (st_holding(c, sym)[0] if ok else paper_get()["pos"].get(sym, {}).get("qty", 0))
        else:
            qty = int(amount)
        if price:
            px = float(price)
        fx = usd_krw(c) if is_us(sym) else 1.0
        krw = qty * px * fx
    if krw <= 0:
        return log("skip", sym=sym, side=side, why="수량 0")
    bad = check_limits(c, sym, krw, side)
    if bad:
        print("⛔ 주문 막음:", bad)
        return log("blocked", sym=sym, side=side, krw=round(krw), why=bad)
    if not ok:
        if coin:
            got = paper_fill(sym, side, qty, px, why, COIN_NAME.get(sym, sym), 1.0)
            if not got:
                return log("skip", sym=sym, side=side, why="연습 계좌에 돈이 모자라요" if side == "buy" else "연습 계좌에 그 코인이 없어요")
            qty = got
            krw = qty * px
        else:
            nm = US_NAME.get(sym, "")
            try:
                nm = nm or next((x["name"] for x in load(STOCKS, {}).get("list", []) if x["code"] == sym), "")
            except Exception:
                pass
            got = paper_fill(sym, side, int(qty), px, why, nm, fx)
            if not got:
                return log("skip", sym=sym, side=side, why="연습 계좌에 돈이 모자라요" if side == "buy" else "연습 계좌에 그 주식이 없어요")
            qty = got
            krw = qty * px * fx
        rec = log("paper", sym=sym, side=side, price=px, qty=qty, krw=round(krw), reason=why, not_live=why_not)
        print("📝 연습 주문(진짜로 안 보냄): %s %s %s원 — 이유: %s" % (sym, "사기" if side == "buy" else "팔기", format(round(krw), ","), ", ".join(why_not)))
    else:
        res = st_order(c, sym, side, qty, price)
        rec = log("LIVE", sym=sym, side=side, price=px, qty=qty, krw=round(krw), reason=why, result=res)
        print("✅ 진짜 주문 보냄: %s %s %s원" % (sym, "사기" if side == "buy" else "팔기", format(round(krw), ",")))
    s = day_state()
    if side == "buy":
        s["spent" if ok else "paper_spent"] = s.get("spent" if ok else "paper_spent", 0) + krw
    save(STATE, s)
    return rec


# ---------- 자동 매매 ----------
def sma(a, n):
    return sum(a[-n:]) / n if len(a) >= n else None


def rsi(a, n=14):
    if len(a) <= n:
        return None
    g = l = 0.0
    for i in range(len(a) - n, len(a)):
        d = a[i] - a[i - 1]
        g += max(d, 0)
        l += max(-d, 0)
    return 100.0 if l == 0 else 100 - 100 / (1 + g / l)


def signal(b, closes):
    if b["strategy"] == "rsi":
        r = rsi(closes)
        if r is None:
            return "hold", "자료 부족"
        return ("buy" if r < 30 else "sell" if r > 70 else "hold"), "RSI %.1f" % r
    f0, s0 = sma(closes[:-1], b["fast"]), sma(closes[:-1], b["slow"])
    f1, s1 = sma(closes, b["fast"]), sma(closes, b["slow"])
    if None in (f0, s0, f1, s1):
        return "hold", "자료 부족"
    if f0 <= s0 and f1 > s1:
        return "buy", "골든크로스 %d/%d" % (b["fast"], b["slow"])
    if f0 >= s0 and f1 < s1:
        return "sell", "데드크로스 %d/%d" % (b["fast"], b["slow"])
    return "hold", "변화 없음"


def run(c):
    b = c["bot"]
    if not b.get("on"):
        sys.exit('자동 매매가 꺼져 있어요. config.json 의 "bot": {"on": true} 로 바꾸세요.')
    sym = b["symbol"].upper()
    ok, why = live_ok(c, sym)
    print("자동 매매 시작: %s · 전략 %s · %s" % (sym, b["strategy"], "🔴 실전" if ok else "📝 연습 (" + ", ".join(why) + ")"))
    print("멈추려면 다른 터미널에서 `python3 barunmom_trader.py stop` 또는 Ctrl+C")
    pos = load(STATE, {}).get("bot_pos")
    last_bar = None
    while True:
        if os.path.exists(STOP):
            log("stopped", why="STOP 파일")
            print("⛔ 비상 정지됨. 자동 매매를 끝냅니다.")
            return
        try:
            c = cfg()
            closes = upbit_candles(sym, b["interval_min"]) if is_coin(sym) else st_daily(c, sym)
            px = closes[-1]
            sig, why_s = signal(b, closes)
            if pos and b.get("stop_loss_pct") and px <= pos["px"] * (1 - b["stop_loss_pct"] / 100):
                sig, why_s = "sell", "손절 -%.1f%%" % b["stop_loss_pct"]
            if pos and b.get("take_profit_pct") and px >= pos["px"] * (1 + b["take_profit_pct"] / 100):
                sig, why_s = "sell", "익절 +%.1f%%" % b["take_profit_pct"]
            bar = len(closes)
            if sig == "buy" and not pos and bar != last_bar:
                amt = b["order_krw"] if is_coin(sym) else max(1, int(b["order_krw"] // px))
                r = order(c, sym, "buy", amt, why_s)
                if r["kind"] in ("paper", "LIVE"):
                    pos = {"px": px, "qty": r["qty"]}
                last_bar = bar
            elif sig == "sell" and pos:
                r = order(c, sym, "sell", pos["qty"] if is_coin(sym) else int(pos["qty"]), why_s)
                if r["kind"] in ("paper", "LIVE"):
                    s = day_state()
                    s["pnl"] = s.get("pnl", 0) + (px - pos["px"]) * pos["qty"]
                    save(STATE, s)
                    pos = None
            s = load(STATE, {})
            s["bot_pos"] = pos
            save(STATE, s)
            print("%s %s %s원 · %s · %s" % (now().strftime("%H:%M"), sym, format(round(px), ","), sig, why_s))
        except Exception as e:  # 네트워크 오류 등은 기록하고 계속
            log("error", why=str(e)[:300])
            print("오류(다음 분에 다시):", e)
        for _ in range(60):
            if os.path.exists(STOP):
                break
            time.sleep(1)


# ---------- 여러 개 자동 매매 (화면에서 만들고 켜고 끔) ----------
BOTS = os.path.join(HOME, "bots.json")
import threading
_BL = threading.Lock()


def _ma_list(c, n):
    return [None if i < n - 1 else sum(c[i - n + 1:i + 1]) / n for i in range(len(c))]


def _rsi_list(c, n):
    o = [None] * len(c)
    g = l = 0.0
    for i in range(1, len(c)):
        d = c[i] - c[i - 1]
        if i <= n:
            g += max(d, 0)
            l += max(-d, 0)
            if i == n:
                g /= n
                l /= n
                o[i] = 100 - 100 / (1 + g / l) if l else 100
        else:
            g = (g * (n - 1) + max(d, 0)) / n
            l = (l * (n - 1) + max(-d, 0)) / n
            o[i] = 100 - 100 / (1 + g / l) if l else 100
    return o


def bot_want(sk, P, c):
    """화면(trade.js STR)과 같은 규칙. 1=갖고 있고 싶음, 0=안 갖고 싶음"""
    if sk == "rsi":
        n, lo, hi = int(P.get("n", 14)), float(P.get("lo", 30)), float(P.get("hi", 70))
        R = _rsi_list(c, n)
        h = 0
        for v in R:
            if v is None:
                continue
            if not h and v <= lo:
                h = 1
            elif h and v >= hi:
                h = 0
        return h, "RSI %.1f (살 때 %g 이하 · 팔 때 %g 이상)" % (R[-1] or 0, lo, hi)
    if sk == "bb":
        n, k = int(P.get("n", 20)), float(P.get("k", 2))
        h = 0
        m = sd = 0
        for i in range(n - 1, len(c)):
            w = c[i - n + 1:i + 1]
            m = sum(w) / n
            sd = (sum((x - m) ** 2 for x in w) / n) ** 0.5
            if not h and c[i] < m - k * sd:
                h = 1
            elif h and c[i] >= m:
                h = 0
        return h, "아래 띠 %s · 평균 %s" % (format(round(m - k * sd), ","), format(round(m), ","))
    s, l = int(P.get("s", 5)), int(P.get("l", 20))
    a, b = _ma_list(c, s), _ma_list(c, l)
    if a[-1] is None or b[-1] is None:
        return 0, "자료 부족"
    return (1 if a[-1] > b[-1] else 0), "%d일 평균 %s · %d일 평균 %s" % (s, format(round(a[-1]), ","), l, format(round(b[-1]), ","))


def bot_want_ohlc(sk, P, rows):
    """김직선 트레이더 방식 (화면 trade.js STR wb·rt25와 같은 규칙). rows = [[t,o,h,l,c,v], ...]"""
    n = len(rows)
    if n < 25:
        return 0, "자료 부족"
    O = [r[1] for r in rows]; Hh = [r[2] for r in rows]; Ll = [r[3] for r in rows]; C = [r[4] for r in rows]
    h, stop, tg, why = 0, 0, 0, ""
    if sk == "wb":
        tp = float(P.get("tp", 0))
        for i in range(21, n):
            w = C[i - 19:i + 1]; m1 = sum(w) / 20; sd1 = (sum((x - m1) ** 2 for x in w) / 20) ** 0.5
            u1, l1 = m1 + 2 * sd1, m1 - 2 * sd1
            w2 = O[i - 3:i + 1]; m2 = sum(w2) / 4; l2 = m2 - 4 * (sum((x - m2) ** 2 for x in w2) / 4) ** 0.5
            bd = abs(C[i] - O[i]) or 1e-9
            if not h:
                if Ll[i] <= min(l1, l2) and C[i] > l1 and min(O[i], C[i]) - Ll[i] >= bd * 0.5:
                    h, stop = 1, Ll[i]
            elif Hh[i] >= u1 * (1 - tp / 100) or C[i] < stop:
                h = 0
            why = "20·2 띠 %s~%s · 4·4 아래 띠 %s" % (format(round(l1), ","), format(round(u1), ","), format(round(l2), ","))
        return h, "더블 볼린저: " + why + (" · 손절 %s" % format(round(stop), ",") if h else "")
    if sk == "ham":
        rr = float(P.get("rr", 2)); arm = None
        for i in range(5, n):
            if not h:
                if arm and Hh[i] > arm[0]:
                    h, stop, tg, arm = 1, arm[1], arm[0] + (arm[0] - arm[1]) * rr, None
                else:
                    rg = (Hh[i] - Ll[i]) or 1e-9
                    arm = (Hh[i], Ll[i]) if C[i] < C[i - 5] and min(O[i], C[i]) - Ll[i] >= rg * 0.5 and C[i] >= Ll[i] + rg * 0.5 else None
            elif Ll[i] <= stop or Hh[i] >= tg:
                h = 0
        return h, "망치형: " + ("손절 %s · 목표 %s" % (format(round(stop), ","), format(round(tg), ",")) if h else ("다음 봉이 %s 넘으면 삼" % format(round(arm[0]), ",") if arm else "망치 기다리는 중"))
    if sk == "ma20x":
        k = int(P.get("n", 20)); ma = _ma_list(C, k)
        for i in range(k + 2, n):
            if ma[i] is None or ma[i - 2] is None:
                continue
            rg = (Hh[i] - Ll[i]) or 1e-9
            if not h and C[i] > ma[i] and C[i - 1] <= ma[i - 1] and C[i] > O[i] and abs(C[i] - O[i]) >= rg * 0.6 and ma[i] >= ma[i - 1] and ma[i - 1] <= ma[i - 2] * (1 + 1e-9):
                h = 1
            elif h and C[i] < ma[i]:
                h = 0
        return h, "%d일 평균 %s" % (k, format(round(ma[-1] or 0), ","))
    gap, look, ret = float(P.get("gap", 8)), int(P.get("look", 20)), float(P.get("ret", 25))
    ma = _ma_list(C, 22)
    for i in range(look, n):
        if not h:
            if ma[i] is not None and C[i] > O[i] and C[i - 1] < ma[i] * (1 - gap / 100):
                lw, hi = min(Ll[i - look:i + 1]), max(Hh[i - look:i + 1])
                h, tg, stop = 1, lw + (hi - lw) * ret / 100, lw
        elif Hh[i] >= tg or C[i] < stop:
            h = 0
    g = (C[-1] / ma[-1] - 1) * 100 if ma[-1] else 0
    return h, "22이평 괴리 %.1f%%" % g + (" · 목표 %s · 손절 %s" % (format(round(tg), ","), format(round(stop), ",")) if h else "")


def market_open():
    t = now()
    return t.weekday() < 5 and (9, 0) <= (t.hour, t.minute) <= (15, 19)


def bots_load():
    return load(BOTS, [])


def bots_save(b):
    save(BOTS, b)


def bot_tick(c, bt):
    sym = bt["sym"]
    coin = is_coin(sym)
    if not coin and is_us(sym) and not us_open(bool(bt.get("ext"))):
        bt["last"] = {"t": now().isoformat(), "sig": "wait", "why": "미국 장 시간이 아니에요 (한국 시간 %s)" % us_hours_kst()}
        return
    if not coin and not is_us(sym) and not market_open():
        bt["last"] = {"t": now().isoformat(), "sig": "wait", "why": "장 시간이 아니에요 (평일 9:00~15:20)"}
        return
    closes = upbit_candles(sym, 60) if coin else st_daily(c, sym)
    px = upbit_price(sym) if coin else st_price(c, sym)
    if closes:
        closes[-1] = px
    sk = bt.get("sk", "ma")
    if sk in ("wb", "rt25", "ham", "ma20x") and not coin:
        rows = [[r[0], r[1] or r[4], r[2] or r[4], r[3] or r[4], r[4], r[5]] for r in (kw_chart(c, sym, "d") or []) if r[4]]
        if rows:
            r = list(rows[-1]); r[4] = px; r[2] = max(r[2], px); r[3] = min(r[3], px); rows[-1] = r
        want, why = bot_want_ohlc(sk, bt.get("P", {}), rows)
    else:
        want, why = bot_want(sk, bt.get("P", {}), closes)
    pos = bt.get("pos")
    if pos and bt.get("sl") and px <= pos["px"] * (1 - float(bt["sl"]) / 100):
        want, why = 0, "손절 −%s%%" % bt["sl"]
    if pos and bt.get("tp") and float(bt["tp"]) > 0 and px >= pos["px"] * (1 + float(bt["tp"]) / 100):
        want, why = 0, "익절 +%s%%" % bt["tp"]
    act = "hold"
    if want and not pos and not bt.get("wait"):
        amt = float(bt.get("krw", 100000))
        r = order(c, sym, "buy", amt if coin else max(1, int(amt // (px * krw_mult(c, sym)))), "자동:" + why)
        act = "buy:" + r.get("kind", "")
        if r.get("kind") in ("paper", "LIVE"):
            bt["pos"] = {"px": px, "qty": r["qty"], "t": now().isoformat(), "live": r["kind"] == "LIVE"}
    elif not want and pos:
        r = order(c, sym, "sell", pos["qty"] if coin else int(pos["qty"]), "자동:" + why)
        act = "sell:" + r.get("kind", "")
        if r.get("kind") in ("paper", "LIVE"):
            pl = (px - pos["px"]) * pos["qty"] if coin else net_pl(c, sym, pos["px"], px, pos["qty"])
            bt["pl"] = bt.get("pl", 0) + pl
            bt["n"] = bt.get("n", 0) + 1
            s = day_state()
            s["pnl"] = s.get("pnl", 0) + pl
            save(STATE, s)
            bt["pos"] = None
            bt["wait"] = "손절" in why or "익절" in why
    if not want:
        bt["wait"] = False if not bt.get("pos") and "손절" not in why and "익절" not in why else bt.get("wait", False)
    bt["last"] = {"t": now().isoformat(), "sig": act, "want": want, "why": why, "px": px}


def bots_loop():
    while True:
        try:
            if not os.path.exists(STOP):
                c = cfg()
                with _BL:
                    bs = bots_load()
                    for bt in bs:
                        if bt.get("on"):
                            try:
                                bot_tick(c, bt)
                            except Exception as e:
                                bt["last"] = {"t": now().isoformat(), "sig": "error", "why": str(e)[:200]}
                                log("error", bot=bt.get("id"), why=str(e)[:300])
                    bots_save(bs)
        except Exception as e:
            log("error", why="bots_loop " + str(e)[:300])
        time.sleep(60)


# ---------- 조건 검색기 + 자동 매수·익절 반복 + 이익 일부 떼어 두기 ----------
SCREENERS = os.path.join(HOME, "screeners.json")


def sc_load():
    return load(SCREENERS, [])


def scalp_sig(c, code, sc):
    """스캘핑 진입: 1분봉(또는 정한 분봉)에서 ① 직전 N봉 최고가 돌파 ② 거래량이 평균의 k배 ③ 20봉 평균 위 — 셋 다 맞아야 삼"""
    tf = str(sc.get("scalp_tf") or "1")
    n = int(sc.get("scalp_n") or 5)
    vk = float(sc.get("scalp_vk") or 2)
    rows = [r for r in ((kw_us_chart(c, code, tf, 1) if is_us(code) else kw_chart(c, code, tf)) or []) if r[4]]
    if len(rows) < max(22, n + 2):
        return False, "분봉 부족"
    sc["_px"] = rows[-1][4]
    sc["_ch"] = (rows[-1][4] / rows[-21][4] - 1) * 100 if rows[-21][4] else None
    H = [r[2] or r[4] for r in rows]
    C = [r[4] for r in rows]
    V = [r[5] or 0 for r in rows]
    va = sum(V[-21:-1]) / 20 or 1
    if int(sc.get("scalp_lv") or 1) >= 2:
        # 빠르게: 방금 봉이 앞 봉보다 오르고 5봉 평균 위 + 거래량 평소 이상 → 자주 삼
        ma5 = sum(C[-5:]) / 5
        ok1, ok3 = C[-1] > C[-2], C[-1] >= ma5
        return ok1 and ok3, "%s분봉 빠르게: 앞 봉보다 %s · 5봉선 %s · 거래량 %.1f배" % (tf, "오름" if ok1 else "안 오름", "위" if ok3 else "아래", V[-1] / va)
    hi = max(H[-n - 1:-1])
    ma = sum(C[-20:]) / 20
    ok1, ok2, ok3 = C[-1] > hi, V[-1] >= va * vk, C[-1] > ma
    why = "%s분봉 %d봉 고점 %s · 거래량 %.1f배 · 20봉선 %s" % (tf, n, "돌파" if ok1 else "아래", V[-1] / va, "위" if ok3 else "아래")
    return ok1 and ok2 and ok3, why


def sc_us(sc):
    return (sc.get("cond") or {}).get("mk") == "us"


def sc_coin(sc):
    return (sc.get("cond") or {}).get("mk") == "coin"


def sc_tick(c, sc):
    """정한 간격(기본 60초, 스캘핑은 몇 초)마다: 갖고 있는 것 익절/손절 → 빈자리 있으면 조건 검색해서 사기.
    손익은 수수료·세금 뺀 실제 돈(원). 미국 주식은 달러 값 × 환율."""
    t = now()
    sc.setdefault("pool", float(sc.get("budget", 0)))
    sc.setdefault("saved", 0.0)
    sc.setdefault("held", {})
    sc.setdefault("hist", [])
    sc.setdefault("cool", {})
    us = sc_us(sc)
    if us and not us_open(bool(sc.get("ext"))):
        sc["last"] = {"t": t.isoformat(), "st": "wait", "open_at": next_open(True, bool(sc.get("ext"))),
                      "why": "미국 장 시간이 아니에요 (한국 시간 %s%s) — 열리면 자동으로 시작" % (us_hours_kst(), ", 프리·애프터 포함이면 18:00~10:00" if sc.get("ext") else "")}
        return
    if not us and not market_open():
        sc["last"] = {"t": t.isoformat(), "st": "wait", "open_at": next_open(False), "why": "장 시간이 아니에요 (평일 9:00~15:20) — 열리면 자동으로 시작"}
        return
    fx = usd_krw(c) if us else 1.0
    tp, sl, sv = float(sc.get("tp") or 0), float(sc.get("sl") or 0), float(sc.get("save_pct") or 0)
    lt = et_now() if us else t
    hm = lt.hour * 60 + lt.minute
    win_ok = True
    if float(sc.get("win_to") or 0):
        win_ok = float(sc.get("win_from") or (570 if us else 540)) <= hm < float(sc["win_to"])
    days = sc.get("days") or ""
    if days and str(lt.weekday()) not in str(days):
        win_ok = False
    msgs = []
    tag = "스캘핑" if sc.get("scalp") else "검색기"

    def close_part(code, h, q, px, why):
        """q주 팔고 장부 정리. 팔렸으면 (순손익, 떼어 둔 돈)"""
        r = order(c, code, "sell", int(q), "%s %s: %s" % (tag, sc.get("name", ""), why))
        if r.get("kind") not in ("paper", "LIVE"):
            msgs.append("%s 팔기 막힘: %s" % (h.get("name", code), r.get("why", r.get("kind"))))
            return None
        bf, sf = fees(code, c)
        got = q * px * fx * (1 - sf / 100)
        part = h["cost"] * q / h["qty"]
        pl = got - part
        keep = pl * sv / 100 if pl > 0 else 0
        sc["saved"] += keep
        sc["pool"] += got - keep
        sc["pl"] = sc.get("pl", 0) + pl
        sc["fee"] = sc.get("fee", 0) + q * px * fx * (bf + sf) / 100
        sc["hist"].insert(0, {"t": t.isoformat(), "code": code, "name": h.get("name"), "qty": q, "buy": h["px"], "sell": px, "bt": h.get("t"),
                              "pl": round(pl), "saved": round(keep), "why": why, "live": r.get("kind") == "LIVE", "us": us,
                              "sec": int(time.time() - h.get("ts", time.time())), "raw": round((px / h["px"] - 1) * 100, 3),
                              "net": round((px / be_price(h["px"], bf, sf) - 1) * 100, 3), "hr": t.hour, "sig": "scalp" if sc.get("scalp") else "screen"})
        journal_add(sc, dict(sc["hist"][0], fee=round(q * px * fx * (bf + sf) / 100), cost=round(part)))
        sc["hist"] = sc["hist"][:300]
        h["qty"] -= q
        h["cost"] -= part
        return pl, keep

    for code, h in list(sc["held"].items()):
        try:
            px = kw_quote(c, code)["px"]
        except Exception:
            msgs.append("%s 시세 오류" % h.get("name", code))
            continue
        h["now"] = px
        bf, sf = fees(code, c)
        # 수익률은 손익분기점(산 값 + 살 때 수수료 + 팔 때 수수료·세금) 넘은 뒤부터 계산 (대표 12/18)
        bep = be_price(h["px"], bf, sf)
        h["be"] = bep
        nr = lambda p: (p / bep - 1) * 100
        why = None
        be = float(sc.get("be_pct") or 0)
        if be:
            h["peak"] = max(h.get("peak", h["px"]), px)
            if h["peak"] >= bep * (1 + be / 100):
                st = max(bep * 1.0005, h["peak"] * (1 - (sl or be) / 100))
                h["stop"] = max(h.get("stop", 0), st)
        if float(sc.get("split") or 0) and not h.get("half") and sl and px >= bep * (1 + sl / 100) and int(h["qty"]) >= 2:
            res = close_part(code, h, int(h["qty"]) // 2, px, "1R 절반 익절")
            if res:
                h["half"] = True
                h["stop"] = max(h.get("stop", 0), bep * 1.0005)
                msgs.append("%s 절반 익절 · 나머지 손절을 손익분기로" % h.get("name", code))
        hold_max = float(sc.get("hold_max") or 0)
        if h.get("stop") and px <= h["stop"]:
            why = "이익 잠금 %+.2f%% (손익분기 %s)" % (nr(px), fmt_px(code, bep))
        elif tp and px >= bep * (1 + tp / 100):
            why = "익절 %+.2f%% (손익분기 %s)" % (nr(px), fmt_px(code, bep))
        elif sl and px <= h["px"] * (1 - sl / 100):
            why = "손절 %+.2f%% (손익분기 %s)" % (nr(px), fmt_px(code, bep))
        elif hold_max and time.time() - h.get("ts", time.time()) >= hold_max * 60:
            why = "시간 끝 %d분 %+.2f%% (손익분기 %s)" % (hold_max, nr(px), fmt_px(code, bep))
        if not why:
            continue
        res = close_part(code, h, int(h["qty"]), px, why)
        if not res:
            continue
        sc["n"] = sc.get("n", 0) + 1
        sc["cool"][code] = time.time() + float(sc.get("cool_min", 30)) * 60
        del sc["held"][code]
        sc.setdefault("ev", []).insert(0, {"t": now().isoformat(), "m": "%s 팖 %s · %s원" % (h.get("name", code), why, format(round(res[0]), "+,")), "code": code, "side": "sell", "pl": round(res[0]), "px": px})
    maxn = int(sc.get("maxn") or 0) or 10 ** 6  # 0 = 무제한 (대표 12/18)
    every = float(sc.get("scan_min", 3)) * 60
    today = t.strftime("%Y-%m-%d")
    dpl = sum(x.get("pl", 0) for x in sc["hist"] if str(x.get("t", "")).startswith(today))
    dn = sum(1 for x in sc["hist"] if str(x.get("bt") or "").startswith(today) and x.get("why") != "1R 절반 익절") + sum(1 for h in sc["held"].values() if str(h.get("t", "")).startswith(today))
    base = float(sc.get("budget") or 0) or 1
    stop_why = None
    if sc.get("no_new"):
        stop_why = sc.get("no_new_why") or "정리 중 → 새로 안 삼"
    elif float(sc.get("day_loss") or 0) and dpl <= -base * float(sc["day_loss"]) / 100:
        stop_why = "하루 손실 한도 %s%% 닿음 → 오늘은 새로 안 삼" % sc["day_loss"]
    elif float(sc.get("day_goal") or 0) and dpl >= base * float(sc["day_goal"]) / 100:
        stop_why = "하루 목표 %s%% 달성 → 오늘은 새로 안 삼" % sc["day_goal"]
    elif int(sc.get("day_max") or 0) and dn >= int(sc["day_max"]):
        stop_why = "오늘 %d번 샀음 (하루 최대) → 새로 안 삼" % dn
    elif int(sc.get("loss_streak") or 0):
        k = int(sc["loss_streak"])
        last = [x for x in sc["hist"] if str(x.get("t", "")).startswith(today) and x.get("why") != "1R 절반 익절"][:k]
        if len(last) >= k and all(x.get("pl", 0) < 0 for x in last):
            stop_why = "%d번 연속 손실 → 오늘은 쉼" % k
    if not stop_why and not win_ok:
        stop_why = "정한 거래 시간·요일이 아니라 새로 안 삼"
    if stop_why:
        msgs.append(stop_why)
    if not stop_why and len(sc["held"]) < maxn and time.time() - sc.get("_scan", 0) >= every:
        sc["_scan"] = time.time()
        if us and sc.get("scalp") and int(sc.get("scalp_lv") or 1) >= 2 and (sc.get("cond") or {}).get("us_list"):
            # 빠른 미국 스캘핑: 시세 따로 안 묻고 감시 종목 분봉만 바로 봄 (호출 절반)
            tks = [x.strip().upper() for x in str(sc["cond"]["us_list"]).split(",") if x.strip()]
            found, total = [{"code": tk, "name": US_NAME.get(tk, tk), "px": 0, "ch": None} for tk in tks], len(tks)
        else:
            found, total = screen(c, sc.get("cond", {}), live=True, limit=30)
        sc["found"] = [{"code": x["code"], "name": x["name"], "px": x["px"], "ch": x.get("ch")} for x in found[:30]]
        tried = 0
        chk = []
        for x in found:
            if len(sc["held"]) >= maxn:
                break
            code = x["code"]
            if code in sc["held"] or sc["cool"].get(code, 0) > time.time():
                continue
            if sc.get("scalp"):
                tried += 1
                if tried > int(sc.get("scalp_k") or 6):  # 호출 한도 때문에 한 번에 몇 종목만 분봉 확인
                    break
                try:
                    ok, swhy = scalp_sig(c, code, sc)
                except Exception as e:
                    ok, swhy = False, str(e)[:60]
                if not x["px"] and sc.get("_px"):
                    x["px"], x["ch"] = sc.pop("_px"), sc.pop("_ch", None)
                chk.append({"code": code, "name": x["name"], "px": x["px"], "ch": x.get("ch"), "ok": ok, "why": swhy})
                if not ok:
                    continue
            per = float(sc.get("per") or 0) or (sc["pool"] / max(1, maxn - len(sc["held"])) if maxn < 10 ** 6 else float(sc.get("budget") or sc["pool"]) / 10)
            rk = float(sc.get("risk_pct") or 0)
            if rk and sl:
                per = min(per, (sc["pool"] + sc.get("saved", 0) + sum(h["cost"] for h in sc["held"].values())) * rk / sl)
            per = min(per, sc["pool"])
            px = x["px"] or kw_quote(c, code)["px"]
            wk = float(sc.get("wick") or 0)
            if wk:
                try:
                    q = kw_quote(c, code)
                    rg = (q.get("h") or 0) - (q.get("l") or 0)
                    if rg > 0 and ((q["h"] - q["px"]) / rg * 100 > wk or q["px"] < (q.get("o") or 0)):
                        continue
                except Exception:
                    pass
            bf, sf = fees(code, c)
            one = px * fx * (1 + bf / 100) if px else 0
            qty = int(per // one) if one else 0
            if qty < 1 and one and sc["pool"] >= one:
                qty = 1  # 한 종목 몫보다 비싸도 굴리는 돈으로 1주는 삼
            if qty < 1:
                msgs.append("%s 1주 값(%s원)보다 굴리는 돈이 적어 못 삼" % (x["name"], format(round(one), ",")))
                continue
            r = order(c, code, "buy", qty, "%s %s: %s" % (tag, sc.get("name", ""), swhy if sc.get("scalp") else "조건 맞음"))
            if r.get("kind") not in ("paper", "LIVE"):
                msgs.append("%s 사기 막힘: %s" % (x["name"], r.get("why", r.get("kind"))))
                continue
            bpx = r.get("price") or px
            qty = int(r.get("qty") or qty)
            cost = qty * bpx * fx * (1 + bf / 100)
            sc["held"][code] = {"name": x["name"], "px": bpx, "qty": qty, "cost": cost, "t": t.isoformat(), "ts": time.time(), "live": r.get("kind") == "LIVE", "us": us, "fx": fx}
            sc["pool"] -= cost
            msgs.append("%s %d주 삼 (%s원)" % (x["name"], qty, format(round(cost), ",")))
            sc.setdefault("ev", []).insert(0, {"t": now().isoformat(), "m": "%s %d주 삼 %s" % (x["name"], qty, fmt_px(code, bpx)), "code": code, "side": "buy", "px": bpx})
        msgs.insert(0, "조건 맞는 종목 %d개" % len(found))
        sc["chk"] = chk if sc.get("scalp") else [{"code": x["code"], "name": x["name"], "px": x["px"], "ch": x.get("ch"), "ok": True, "why": "조건 맞음"} for x in found[:10]]
        sc["scan_t"] = t.isoformat()
        sc["scan_n"] = total
    why = " · ".join(msgs) or "변화 없음"
    sc["last"] = {"t": t.isoformat(), "st": "stop" if stop_why else "run", "stop_why": stop_why, "why": why, "fx": fx if us else None,
                  "dpl": round(dpl), "dn": dn, "next_scan": sc.get("_scan", 0) + every if not stop_why else None}
    ev = sc.setdefault("ev", [])
    for m in msgs:
        if m.startswith("조건 맞는 종목") or "주 삼 (" in m or "못 삼" in m or (ev and ev[0].get("m") == m):
            continue
        ev.insert(0, {"t": t.isoformat(), "m": m})
    del ev[40:]


def sc_loop():
    """검색기마다 정한 간격(tick_s 초, 기본 60)으로 돌림. 스캘핑은 3~10초."""
    while True:
        nap = 5.0  # 화면에서 막 켠 것도 5초 안에 첫 확인
        try:
            if not os.path.exists(STOP):
                c = cfg()
                with _BL:
                    ss = sc_load()
                ran = False
                for sc in ss:
                    if sc.get("on") and not sc.get("hf"):
                        every = max(3.0, float(sc.get("tick_s") or 60))
                        nap = min(nap, every)
                        if time.time() - float(sc.get("_tick", 0)) < every - 0.5:
                            continue
                        sc["_tick"] = time.time()
                        ran = True
                        try:
                            sc_tick(c, sc)
                        except Exception as e:
                            sc["last"] = {"t": now().isoformat(), "why": "오류: " + str(e)[:200]}
                            log("error", screener=sc.get("id"), why=str(e)[:300])
                if ran:
                    with _BL:
                        cur = {x.get("id"): x for x in sc_load()}
                        for sc in ss:
                            if sc.get("id") in cur:
                                # 화면에서 그 사이 바꾼 설정(on, 조건)은 살리고, 돈·보유 상태만 엔진 값으로
                                keep = cur[sc["id"]]
                                for k in ("pool", "saved", "held", "hist", "cool", "pl", "n", "fee", "last", "found", "_scan", "_tick", "chk", "ev", "scan_t", "scan_n"):
                                    if k in sc:
                                        keep[k] = sc[k]
                        save(SCREENERS, list(cur.values()))
        except Exception as e:
            log("error", why="sc_loop " + str(e)[:300])
        time.sleep(nap)


# ---------- 매매 일지 (모든 끝난 거래 + 규칙 저장) ----------
JOURNAL = os.path.join(HOME, "journal.jsonl")
RULES = os.path.join(HOME, "rules.json")
_JL = threading.Lock()
RULE_KEYS = ("hf", "scalp", "scalp_lv", "tp", "sl", "hold_s", "hold_max", "maxn", "tick_s", "be_pct", "split", "day_loss", "day_max", "cool_min", "sig_mode", "jump", "dip")


def rule_desc(sc):
    if sc.get("hf"):
        sm = sc.get("sig_mode") or "up"
        sig = {"up": "안 내려가는 틱", "strict": "3틱 연속 오름", "jump": "한 틱에 +%s%% 튐" % (sc.get("jump") or 0.1), "dip": "−%s%% 빠졌다 반등" % (sc.get("dip") or 0.15)}.get(sm, sm)
        return "초고속(%s에 삼): 손익분기+%s%% 익절·−%s%% 손절·%s초 정리·동시 %s" % (sig, sc.get("tp"), sc.get("sl"), sc.get("hold_s"), sc.get("maxn") or "무제한")
    if sc.get("scalp"):
        return "%s: 손익분기+%s%% 익절·−%s%% 손절·%s분 정리·동시 %s종목" % ("빠른 스캘핑(1분봉 오름)" if int(sc.get("scalp_lv") or 1) >= 2 else "스캘핑(1분봉 돌파+거래량)", sc.get("tp"), sc.get("sl"), sc.get("hold_max") or "-", sc.get("maxn"))
    return "조건 검색: 손익분기+%s%% 익절·−%s%% 손절·동시 %s종목" % (sc.get("tp"), sc.get("sl"), sc.get("maxn"))


def rule_save(sc):
    """켜질 때마다 규칙을 저장 (같은 설정이면 한 번만)"""
    key = json.dumps({k: sc.get(k) for k in RULE_KEYS}, sort_keys=True) + "|" + json.dumps(sc.get("cond") or {}, sort_keys=True)
    rid = hashlib.sha1(key.encode()).hexdigest()[:10]
    with _JL:
        R = load(RULES, [])
        if not any(r.get("rid") == rid for r in R):
            R.append({"rid": rid, "t": now().isoformat(), "sid": sc.get("id"), "name": sc.get("name"), "desc": rule_desc(sc),
                      "params": {k: sc.get(k) for k in RULE_KEYS if sc.get(k) not in (None, "")}, "cond": sc.get("cond")})
            save(RULES, R[-500:])
    return rid


def journal_add(sc, rec):
    rec = dict(rec, sid=sc.get("id"), rule=sc.get("name"), rid=rule_save(sc), desc=rule_desc(sc))
    with _JL:
        os.makedirs(HOME, exist_ok=True)
        with open(JOURNAL, "a", encoding="utf-8") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")


def journal_read(n=5000):
    try:
        lines = open(JOURNAL, encoding="utf-8").read().splitlines()[-n:]
    except FileNotFoundError:
        lines = []
    out = []
    for x in lines:
        try:
            out.append(json.loads(x))
        except Exception:
            pass
    return out


# ---------- 초고속 스캘핑 (hf): 1~2초마다 가격 보고 오르는 틱에 사고 몇십 초 안에 정리 ----------
HF_US = "NVDA,TQQQ,SOXL,PLTR,INTC,SOFI,F,RIVN,MARA,IONQ"
HF_KR = "005930,000660,005380,035420,035720,068270,105560,055550,012330,028260"
HF_COIN = "KRW-BTC,KRW-ETH,KRW-XRP,KRW-SOL,KRW-DOGE,KRW-ADA,KRW-TRX,KRW-AVAX,KRW-LINK,KRW-SUI"
_HFP = {}
_QC = {}  # 시세 잠깐 저장 {code: (time, quote)} — 여러 초고속 규칙이 같은 종목을 동시에 볼 때 키움 호출 줄이기


def q_cached(c, code, age=1.0):
    x = _QC.get(code)
    if x and time.time() - x[0] < age:
        return x[1]
    q = kw_quote(c, code)
    if q and q.get("px"):
        _QC[code] = (time.time(), q)
    return q


def hf_close(c, sc, code, h, px, why, fx):
    bf, sf = fees(code, c)
    q = h["qty"] if is_coin(code) else int(h["qty"])
    r = order(c, code, "sell", q, "초고속 %s: %s" % (sc.get("name", ""), why), hint=px)
    if r.get("kind") not in ("paper", "LIVE"):
        return None
    got = q * px * fx * (1 - sf / 100)
    pl = got - h["cost"]
    sc["pool"] += got
    sc["pl"] = sc.get("pl", 0) + pl
    sc["fee"] = sc.get("fee", 0) + q * px * fx * (bf + sf) / 100
    sc["n"] = sc.get("n", 0) + 1
    bep = be_price(h["px"], bf, sf)
    sc["hist"].insert(0, {"t": now().isoformat(), "code": code, "name": h.get("name"), "qty": q, "buy": h["px"], "sell": px, "bt": h.get("t"),
                          "pl": round(pl), "saved": 0, "why": why, "live": r.get("kind") == "LIVE", "us": is_us(code),
                          "sec": round(time.time() - h.get("ts", time.time()), 1), "sig": h.get("sig"), "raw": round((px / h["px"] - 1) * 100, 3),
                          "net": round((px / bep - 1) * 100, 3), "hr": now().hour, "mv": h.get("mv")})
    journal_add(sc, dict(sc["hist"][0], fee=round(q * px * fx * (bf + sf) / 100), cost=round(h["cost"])))
    del sc["hist"][500:]
    sc["ev"].insert(0, {"t": now().isoformat(), "m": "%s 팖 %s · %s원" % (h.get("name", code), why, format(round(pl), "+,")), "code": code, "side": "sell", "pl": round(pl), "px": px})
    if is_coin(code):
        sc["hist"][0]["coin"] = True
    sc["cool"][code] = time.time() + float(sc.get("cool_s") or 0)
    del sc["held"][code]
    return pl


def hf_tick(c, sc):
    t = now()
    for k, v in (("held", {}), ("hist", []), ("cool", {}), ("ev", [])):
        sc.setdefault(k, v)
    sc.setdefault("pool", float(sc.get("budget", 0)))
    if c.get("live") and (sc.get("practice_only") or str(sc.get("id", "")).startswith(("math-", "lab-"))):
        sc["last"] = {"t": now().isoformat(), "st": "wait", "why": "연습 전용 규칙이라 실전에서는 안 돌아요 (📝 연습으로 바꾸면 다시 돌아요)"}
        return 5.0
    us = sc_us(sc)
    coin = sc_coin(sc)  # 코인은 24시간
    if not coin and ((us and not us_open(bool(sc.get("ext", 1)))) or (not us and not market_open())):
        sc["last"] = {"t": t.isoformat(), "st": "wait", "open_at": next_open(us, bool(sc.get("ext", 1))) if us else next_open(False),
                      "why": ("미국" if us else "국내") + " 장 시간이 아니에요 — 열리면 알아서 시작"}
        return 5.0
    fx = usd_krw(c) if us else 1.0
    tp, sl = float(sc.get("tp") or 0.05), float(sc.get("sl") or 0.3)
    hold_s = float(sc.get("hold_s") or 15)
    maxn = int(sc.get("maxn") or 0) or 10 ** 6  # 0 = 무제한
    lk, dflt = ("coin_list", HF_COIN) if coin else ("us_list", HF_US) if us else ("kr_list", HF_KR)
    if coin:
        watch = coin_list((sc.get("cond") or {}).get(lk) or dflt)
        if not str(sc.get("sig_mode") or "").startswith("bar:"):
            coin_bulk(1.0)  # 틱 규칙: 전 종목 시세를 한 번에 받으니 매번 전부 봄
            sc["scan_k"] = max(int(sc.get("scan_k") or 2), len(watch))
    else:
        watch = [x.strip().upper() for x in str((sc.get("cond") or {}).get(lk) or dflt).split(",") if x.strip()]
    today = t.strftime("%Y-%m-%d")
    dpl = sum(x.get("pl", 0) for x in sc["hist"] if str(x.get("t", "")).startswith(today))
    base = float(sc.get("budget") or 0) or 1
    stop_why = None
    if sc.get("no_new"):
        stop_why = sc.get("no_new_why") or "정리 중 → 새로 안 삼"
    elif float(sc.get("day_loss") or 0) and dpl <= -base * float(sc["day_loss"]) / 100:
        stop_why = "하루 손실 한도 %s%% 닿음 → 새로 안 삼" % sc["day_loss"]
    # 이번에 볼 종목: 들고 있는 것 전부 + 감시 종목 2개씩 돌아가며
    rr = int(sc.get("_rr", 0))
    picks = list(sc["held"].keys())
    for i in range(len(watch)):
        if len(picks) >= len(sc["held"]) + int(sc.get("scan_k") or 2):
            break
        tk = watch[(rr + i) % len(watch)]
        if tk not in picks:
            picks.append(tk)
    sc["_rr"] = (rr + int(sc.get("scan_k") or 2)) % max(1, len(watch))
    chk = {x["code"]: x for x in sc.get("chk") or []}
    for code in picks:
        try:
            q = q_cached(c, code)
        except Exception as e:
            continue
        px = q["px"]
        if not px:
            continue
        P = _HFP.setdefault((sc.get("id"), code), [])
        P.append(px)
        del P[:-60]
        h = sc["held"].get(code)
        bf, sf = fees(code, c)
        if h:
            h["now"] = px
            bep = be_price(h["px"], bf, sf)
            h["be"] = bep
            age = time.time() - h.get("ts", time.time())
            why = None
            if px >= bep * (1 + tp / 100):
                why = "익절 %+.2f%% (손익분기 %s)" % ((px / bep - 1) * 100, fmt_px(code, bep))
            elif px <= h["px"] * (1 - sl / 100):
                why = "손절 %+.2f%% (손익분기 %s)" % ((px / bep - 1) * 100, fmt_px(code, bep))
            elif age >= hold_s:
                why = "%d초 정리 %+.2f%% (손익분기 %s)" % (age, (px / bep - 1) * 100, fmt_px(code, bep))
            if why:
                hf_close(c, sc, code, h, px, why, fx)
            continue
        # 진입 신호: 최근 가격이 안 내려가고(직전 ≥) 3번 전보다 높거나 같음 = 짧은 오름 흐름
        mv = (P[-1] / P[-2] - 1) * 100 if len(P) >= 2 and P[-2] else 0
        up = len(P) >= 2 and P[-1] >= P[-2] and (len(P) < 3 or P[-1] >= P[-3])
        mode = sc.get("sig_mode") or "up"
        if mode == "strict":
            up = len(P) >= 3 and P[-1] > P[-2] > P[-3]
        elif mode == "jump":  # 한 번에 확 튀어 오를 때만 (직전 대비 +jump% 이상)
            up = len(P) >= 2 and mv >= float(sc.get("jump") or 0.1)
        elif mode.startswith("bar:"):  # 📐 수학 규칙: 1분봉 신호
            up = bar_sig(c, code, mode[4:])
        elif mode == "dip":  # 잠깐 확 빠졌을 때 줍기 (최근 고점 대비 -dip% 이하 + 바로 반등 시작)
            hi = max(P[-6:]) if P else px
            up = len(P) >= 3 and px <= hi * (1 - float(sc.get("dip") or 0.15) / 100) and P[-1] >= P[-2]
        why_c = "가격 흐름 %s (직전 대비 %+.3f%%)" % ("↑ 살 신호" if up else "↓ 안 삼", mv)
        chk[code] = {"code": code, "name": q.get("name", code), "px": px, "ch": q.get("ch"), "ok": up, "why": why_c}
        if stop_why or not up or len(sc["held"]) >= maxn or sc["cool"].get(code, 0) > time.time():
            continue
        if str(sc.get("id", "")).startswith("trend-") and code in _THELD and code not in sc["held"]:
            # 1/3: 추세 자리 3곳이 같은 코인(RED)을 같이 들다 한꺼번에 손절 → 다른 추세 자리가 이미 들고 있으면 안 삼
            chk[code]["why"] += " · 다른 추세 자리가 이미 들고 있어 안 삼"
            continue
        one = px * fx * (1 + bf / 100)
        per = float(sc.get("per") or 0) or (sc["pool"] / max(1, maxn - len(sc["held"])) if maxn < 10 ** 6 else float(sc.get("budget") or sc["pool"]) / 10)
        if not c.get("live"):  # 연습: 실제 연습 계좌 남은 돈의 1/4까지만 (여러 규칙이 같이 돌아도 돈이 바닥나지 않게)
            try:
                per = min(per, paper_get()["cash"] / 4)
            except Exception:
                pass
        if coin:  # 코인은 소수점 수량: 원화 금액으로 삼 (업비트 최소 주문 5,000원)
            per = min(per, sc["pool"])
            if per < 5000:
                continue
            r = order(c, code, "buy", per / (1 + bf / 100), "초고속 %s: %s" % (sc.get("name", ""), why_c), hint=px)
            if r.get("kind") not in ("paper", "LIVE"):
                continue
            qty = float(r.get("qty") or 0)
        else:
            qty = int(per // one) if one else 0
            if qty < 1 and sc["pool"] >= one and per >= one:
                qty = 1
            if qty < 1:
                continue
            r = order(c, code, "buy", qty, "초고속 %s: %s" % (sc.get("name", ""), why_c), hint=px)
            if r.get("kind") not in ("paper", "LIVE"):
                continue
            qty = int(r.get("qty") or qty)
        cost = qty * px * fx * (1 + bf / 100)
        sc["held"][code] = {"name": q.get("name", code), "px": px, "qty": qty, "cost": cost, "t": t.isoformat(), "ts": time.time(), "live": r.get("kind") == "LIVE",
                            "us": us, "fx": fx, "sig": mode, "mv": round(mv, 4), "be": be_price(px, bf, sf)}
        sc["pool"] -= cost
        if str(sc.get("id", "")).startswith("trend-"):
            _THELD.add(code)
        sc["ev"].insert(0, {"t": now().isoformat(), "m": ("%s %s개 삼 %s" % (q.get("name", code), ("%.6f" % qty).rstrip("0").rstrip("."), fmt_px(code, px))) if coin else ("%s %d주 삼 %s" % (q.get("name", code), qty, fmt_px(code, px))), "code": code, "side": "buy", "px": px})
    del sc["ev"][60:]
    sc["chk"] = sorted(chk.values(), key=lambda x: x["code"] not in sc["held"])[:12]
    sc["scan_t"], sc["scan_n"] = t.isoformat(), len(watch)
    m1 = time.time() - 60
    tpm = sum(1 for x in sc["hist"] if _ts(x.get("t")) >= m1) + sum(1 for x in sc["hist"] if _ts(x.get("bt")) >= m1) + sum(1 for h in sc["held"].values() if h.get("ts", 0) >= m1)
    dn = sum(1 for x in sc["hist"] if str(x.get("t", "")).startswith(today))
    sc["last"] = {"t": t.isoformat(), "st": "stop" if stop_why else "run", "stop_why": stop_why, "fx": fx if us else None, "dpl": round(dpl), "dn": dn,
                  "tpm": tpm, "why": "최근 1분 사고판 횟수 %d번 · 오늘 끝난 거래 %d번" % (tpm, dn)}
    return float(sc.get("tick_s") or 1)


# ---------- 📐 수학 규칙 찾기 (기대값·유의성·AI 학습) ----------
BARS_DIR = os.path.join(HOME, "bars")
MATH_F = os.path.join(HOME, "math.json")
_MATH = {"st": "idle"}
_MATHS = {}  # 시장별 마지막 계산 {"us": {...}, "kr": {...}}
_BARC = {}  # 실시간용 1분봉 잠깐 저장 {code: (time, rows)}
M_SIGS = ["any", "up", "brk5", "brk10", "brk20", "dip5", "dip10", "dip20", "mr", "vol", "ai"]
M_SIGN = {"any": "아무 때나(기준선)", "up": "1분봉이 앞 봉보다 오름", "brk5": "5봉 고점 돌파", "brk10": "10봉 고점 돌파", "brk20": "20봉 고점 돌파",
          "dip5": "5봉 저점 찍고 양봉", "dip10": "10봉 저점 찍고 양봉", "dip20": "20봉 저점 찍고 양봉", "mr": "20봉 평균보다 0.3%↓ (되돌림)",
          "vol": "거래량 3배 + 양봉", "ai": "AI 점수 상위 (로지스틱 회귀)"}
M_TP = [0.1, 0.2, 0.3, 0.5, 0.8, 1.2, 2.0]
M_SL = [0.2, 0.3, 0.5, 0.8, 1.2, 2.0]
M_H = [1, 2, 3, 5, 10, 15, 30, 60]


def bars_merge(code, rows):
    """받은 1분봉을 맥에 쌓아 두기 (돌릴수록 자료가 늘어남)"""
    os.makedirs(BARS_DIR, exist_ok=True)
    p = os.path.join(BARS_DIR, code.replace("/", "_") + ".json")
    old = load(p, [])
    d = {r[0]: r for r in old}
    for r in rows or []:
        if r and r[4]:
            d[r[0]] = r
    out = sorted(d.values(), key=lambda r: r[0])[-20000:]
    save(p, out)
    return out


def m_feat(B, i):
    c = [r[4] for r in B]
    v = [r[5] or 0 for r in B]
    ma = sum(c[i - 19:i + 1]) / 20
    va = sum(v[i - 20:i]) / 20 or 1
    hi, lo = max(r[2] for r in B[i - 19:i + 1]), min(r[3] for r in B[i - 19:i + 1])
    o = B[i][1] or c[i]
    return [(c[i] / c[i - 1] - 1) * 100, (c[i] / c[i - 5] - 1) * 100, (c[i] / ma - 1) * 100, min(5.0, v[i] / va), (c[i] - lo) / (hi - lo) if hi > lo else 0.5,
            (c[i] / o - 1) * 100, (B[i][2] - B[i][3]) / c[i] * 100]


def m_sig(B, i, s, ai=None):
    c, h, l, o = B[i][4], B[i][2], B[i][3], B[i][1] or B[i][4]
    if s.startswith("g:"):
        return g_sig(B, i, s)
    if s == "any":
        return True
    if s == "up":
        return c > B[i - 1][4]
    if s.startswith("brk"):
        n = int(s[3:])
        return c > max(r[2] for r in B[i - n:i])
    if s.startswith("dip"):
        n = int(s[3:])
        return l <= min(r[3] for r in B[i - n:i]) and c > o
    if s == "mr":
        return c < sum(r[4] for r in B[i - 19:i + 1]) / 20 * 0.997
    if s == "vol":
        return (B[i][5] or 0) > 3 * (sum((r[5] or 0) for r in B[i - 20:i]) / 20 or 1e18) and c > o
    if s == "ai" and ai:
        return ai_score(ai, m_feat(B, i)) >= ai["thr"]
    return False


def g_sig(B, i, s):
    """🎮 대량 시뮬레이션(econ/tools/mass_sim.py)이 찾은 신호: g:종류:숫자[:숫자] — 대량 계산과 같은 식"""
    try:
        p = s.split(":")
        k, a = p[1], float(p[2]) if len(p) > 2 else 0
        b = float(p[3]) if len(p) > 3 else 0
        c, h, l, o, v = B[i][4], B[i][2], B[i][3], B[i][1] or B[i][4], B[i][5] or 0
        n = int(a)
        if k == "mr":
            return i >= n and c < sum(r[4] for r in B[i - n + 1:i + 1]) / n * (1 - b / 100)
        if k == "brk":
            return i > n and c > max(r[2] for r in B[i - n:i]) * (1 + b / 100)
        if k == "dip":
            return i > n and l <= min(r[3] for r in B[i - n:i]) and c > o
        if k == "mom":
            return i > n and c > B[i - n][4] * (1 + b / 100)
        if k == "fall":
            return i > n and c < B[i - n][4] * (1 - b / 100)
        if k == "rsi":
            if i < 15:
                return False
            d = [B[j][4] - B[j - 1][4] for j in range(i - 13, i + 1)]
            g, ls = sum(x for x in d if x > 0), -sum(x for x in d if x < 0)
            return (100 - 100 / (1 + g / ls) if ls else 100) < a
        if k == "xma":  # 짧은 평균이 긴 평균 위로 막 올라섬 (골든 크로스) — 12/23 추세 규칙
            S = int(b)
            if i < S + 1:
                return False
            ma = lambda j, m: sum(r[4] for r in B[j - m + 1:j + 1]) / m
            return ma(i, n) > ma(i, S) and ma(i - 1, n) <= ma(i - 1, S)
        if k == "upd":  # 긴 평균 위(오르는 중)인데 12봉 평균보다 b% 눌림
            if i < n:
                return False
            return c > sum(r[4] for r in B[i - n + 1:i + 1]) / n and c < sum(r[4] for r in B[i - 11:i + 1]) / 12 * (1 - b / 100)
        if k in ("vsp", "vsd"):
            if i < 21:
                return False
            va = sum((r[5] or 0) for r in B[i - 20:i]) / 20
            return va > 0 and v > va * a and (c > o if k == "vsp" else c < o)
    except Exception:
        return False
    return False


MASS_ADOPT = False


def mass_adopt(c):
    """🎮 대량 시뮬레이션 결과(main 브랜치 econ/sim/mass.json)에서 앞뒤 기간 둘 다 이긴 1~5등을 시뮬레이션으로 바로 돌림"""
    if c.get("live"):
        return
    if not MASS_ADOPT:  # 12/28: 대량 시뮬레이션이 뽑은 1분봉 규칙이 실제로는 520번 −92,614원 → 새로 뽑지 않고 자리는 끔(들고 있는 건 정리될 때까지)
        with _BL:
            ss = sc_load()
            ch = False
            for s in ss:
                if str(s.get("id", "")).startswith("mass-coin-") and s.get("on") and not s.get("held"):
                    s["on"] = False
                    s.pop("no_new", None)
                    ch = True
                elif str(s.get("id", "")).startswith("mass-coin-") and s.get("on") and not s.get("no_new"):
                    s["no_new"] = True  # 들고 있는 건 원래 규칙대로 팔고, 새로는 안 삼
                    s["no_new_why"] = "대량 시뮬레이션 규칙 쉼 → 들고 있는 것만 정리, 새로 안 삼"
                    ch = True
                    log("mass", id=s["id"], why="대량 시뮬레이션 규칙 자동 채택 쉼: 실제로 520번 −92,614원이라 1분봉 규칙은 시험만 계속해요")
            if ch:
                save(SCREENERS, ss)
        return
    m = http("GET", "https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/main/econ/sim/mass.json?t=%d" % int(time.time() // 600), timeout=20)
    if not isinstance(m, dict) or "win" not in m:
        return
    with _BL:
        ss = sc_load()
        ch = False
        # 12/21: 이번 대량 계산에서 통과 못 한 자리(통과 수보다 뒤 번호)는 끔 — 지난번에 뽑힌 규칙이 계속 지면서 도는 것 막기
        for wi in range(len(m["win"][:5]), 5):
            old = next((s for s in ss if s.get("id") == "mass-coin-%d" % (wi + 1)), None)
            if old and old.get("on") and not old.get("held"):
                old["on"] = False
                ch = True
                log("mass", id=old["id"], why="대량 시뮬레이션 %s: 강화된 기준을 통과한 규칙이 %d개뿐이라 이 자리는 쉬어요" % (m.get("t"), len(m["win"])))
        for wi, x in enumerate(m["win"][:5]):
            mid = "mass-coin-%d" % (wi + 1)
            new = {"id": mid, "name": "🎮 대량 %d등 🪙 · %s %d분" % (wi + 1, x.get("name") or x["sig"], x["H"]), "hf": 1, "on": True, "ext": 1, "tick_s": 2, "scan_k": 2,
                   "maxn": 0, "practice_only": True, "sig_mode": "bar:" + x["sig"], "tp": x["tp"], "sl": x["sl"], "hold_s": x["H"] * 60, "cool_s": 0, "day_loss": 3,
                   "budget": 1000000, "cond": {"mk": "coin"}, "mass_t": m.get("t")}
            old = next((s for s in ss if s.get("id") == mid), None)
            if old:
                if old.get("sig_mode") == new["sig_mode"] and old.get("tp") == new["tp"] and old.get("sl") == new["sl"] and old.get("hold_s") == new["hold_s"]:
                    if not old.get("on") and not old.get("guard_off"):  # 쉬던 자리에 같은 규칙이 다시 통과하면 다시 켬
                        old["on"] = True
                        ch = True
                    continue
                if old.get("guard_off") and old.get("guard_off") == rule_save(new):
                    continue
                if old.get("held"):
                    continue
                old.update(new)
                old.pop("guard_off", None)
            else:
                new["pool"] = 1000000.0
                ss.append(new)
            ch = True
            rule_save(new)
            log("mass", id=mid, why="대량 시뮬레이션 %s 통과: %s 익절 %.1f%% 손절 %.1f%% %d분" % (m.get("t"), x.get("name"), x["tp"], x["sl"], x["H"]))
        if ch:
            save(SCREENERS, ss)


def trend_adopt(c):
    """📈 추세 규칙(main 브랜치 econ/sim/trend.json): 1시간 봉 "오를 때 따라 사기" 중 지난 자료로 수수료 빼고도 앞·뒤 기간 모두 이긴 것만
    시장마다 1~3등을 trend-coin-N / trend-us-N으로 시뮬레이션(진짜 돈 아님). 통과 못 한 자리는 끔(들고 있는 건 정리될 때까지 둠)."""
    if c.get("live"):
        return
    m = http("GET", "https://raw.githubusercontent.com/whghwls321-cmyk/barunmom-crm/main/econ/sim/trend.json?t=%d" % int(time.time() // 600), timeout=20)
    if not isinstance(m, dict) or "mk" not in m:
        return
    with _BL:
        ss = sc_load()
        ch = False
        for key, flag in (("coin", "🪙"), ("us", "🇺🇸"), ("coind", "🪙 하루 봉"), ("usd", "🇺🇸 하루 봉")):
            mk = key.rstrip("d") if key.endswith("d") else key
            r = (m.get("mk") or {}).get(key) or {}
            tf = str(r.get("tf") or "60")
            if "win" not in r:
                continue
            win = r["win"][:3]
            for s0 in ss:  # 정리 중인 자리도 손절 뒤 쉬기 같게
                if str(s0.get("id", "")).startswith("trend-%s-" % key) and s0.get("cool_s") != (86400 if tf == "d" else 3600):
                    s0["cool_s"] = 86400 if tf == "d" else 3600
                    ch = True
            for wi, sid in [(i, "trend-%s-%d%s" % (key, i + 1, sfx)) for i in range(3) for sfx in ("", "b")]:
                if wi < len(win):
                    continue
                old = next((s for s in ss if s.get("id") == sid), None)
                if old and old.get("on") and not old.get("held"):
                    old["on"] = False
                    old.pop("no_new", None)
                    ch = True
                    log("trend", id=old["id"], why="추세 시험 %s: 통과 %d개뿐이라 이 자리는 쉬어요" % (m.get("t"), len(win)))
                elif old and old.get("on") and not old.get("no_new"):
                    old["no_new"] = True  # 12/28: 들고 있으면 계속 새로 사던 문제 → 들고 있는 것만 정리
                    old["no_new_why"] = "추세 시험을 이번엔 통과 못 함 → 들고 있는 것만 정리, 새로 안 삼"
                    ch = True
            for wi, x in enumerate(win):
                tid = "trend-%s-%d" % (key, wi + 1)
                lk = "coin_list" if mk == "coin" else "us_list"
                new = {"id": tid, "name": "📈 추세 %d등 %s · %s · %s" % (wi + 1, flag, x.get("name") or x["sig"], ("%d일" % (x["H"] // 24)) if tf == "d" else ("%d시간" % x["H"])), "hf": 1, "on": True, "ext": 0, "tick_s": 30,
                       "scan_k": 3, "maxn": 0, "practice_only": True, "sig_mode": "bar:tf%s:" % tf + x["sig"], "tp": x["tp"], "sl": x["sl"], "hold_s": x["H"] * 3600,
                       "cool_s": 86400 if tf == "d" else 3600, "day_loss": 5, "budget": 1000000, "cond": {"mk": mk, lk: ",".join(r.get("codes") or [])}, "trend_t": m.get("t"),
                       "why": "지난 %s~%s 1시간 봉 시험: 뒤 30%% 기간 %d번, 1번 평균 %+.2f%% (수수료·미끄러짐 뺀 값)" % (r.get("from"), r.get("to"), (x.get("te") or {}).get("n", 0), (x.get("te") or {}).get("ev", 0))}
                # 12/31: 옛 규칙이 들고 있으면 새 규칙이 자리를 못 받던 문제 → 자리 2개(N, Nb) 중 같은 규칙 또는 빈 자리를 씀
                same = lambda o: o.get("sig_mode") == new["sig_mode"] and o.get("tp") == new["tp"] and o.get("sl") == new["sl"] and o.get("hold_s") == new["hold_s"]
                cands = [next((s for s in ss if s.get("id") == t2), None) for t2 in (tid, tid + "b")]
                pick = next((i for i, o in enumerate(cands) if o and same(o)), None)
                if pick is None:
                    pick = next((i for i, o in enumerate(cands) if not o or not o.get("held")), None)
                if pick is None:
                    continue
                for i, o in enumerate(cands):  # 안 고른 자리: 다른 규칙이면 정리만
                    if i != pick and o and o.get("on") and not same(o):
                        if not o.get("held"):
                            o["on"] = False
                            o.pop("no_new", None)
                            ch = True
                        elif not o.get("no_new"):
                            o["no_new"] = True
                            o["no_new_why"] = "새로 통과한 규칙에 자리를 넘김 → 들고 있는 것만 정리, 새로 안 삼"
                            ch = True
                tid = (tid, tid + "b")[pick]
                new["id"] = tid
                old = cands[pick]
                if old:
                    if old.get("sig_mode") == new["sig_mode"] and old.get("tp") == new["tp"] and old.get("sl") == new["sl"] and old.get("hold_s") == new["hold_s"]:
                        if old.get("guard_off") and old.get("guard_off") == rule_save(new):
                            continue  # 실제로 져서 꺼진 규칙은 시험을 다시 통과해도 안 켬
                        if not old.get("on") and not old.get("guard_off"):
                            old["on"] = True
                            ch = True
                        if old.get("no_new"):
                            old.pop("no_new", None)
                            ch = True
                        if old.get("cool_s") != new["cool_s"]:  # 1/1: 손절 뒤 같은 코인을 몇 분 만에 다시 사서 또 손절하던 문제 → 한 봉(하루/1시간) 쉬기
                            old["cool_s"] = new["cool_s"]
                            ch = True
                        if old.get("name") != new["name"]:
                            old["name"] = new["name"]
                            ch = True
                        continue
                    if old.get("guard_off") and old.get("guard_off") == rule_save(new):
                        continue
                    if old.get("held"):
                        continue
                    old.update(new)
                    old.pop("guard_off", None)
                    old.pop("no_new", None)
                else:
                    new["pool"] = 1000000.0
                    ss.append(new)
                ch = True
                rule_save(new)
                log("trend", id=tid, why="추세 시험 %s 통과: %s 익절 %.1f%% 손절 %.1f%% %d시간" % (m.get("t"), x.get("name"), x["tp"], x["sl"], x["H"]))
        if ch:
            save(SCREENERS, ss)


def m_trade(B, i, tp, sl, H, bf, sf):
    """i번 봉 종가에 사서 → 다음 봉부터: 손절가 먼저 확인(보수적), 그다음 익절(손익분기+tp), H봉 지나면 종가에 정리. 수수료 뺀 % 와 끝난 봉 번호"""
    e = B[i][4]
    be = e * (1 + bf / 100) / (1 - sf / 100)
    for j in range(i + 1, min(len(B), i + H + 1)):
        if B[j][0][:10] != B[i][0][:10]:  # 날짜가 바뀌면(장 마감) 앞 봉 종가에 정리 — 밤 넘겨 들고 있지 않음
            x = B[j - 1][4]
            return (x * (1 - sf / 100)) / (e * (1 + bf / 100)) * 100 - 100, j - 1
        if B[j][3] <= e * (1 - sl / 100):
            x = e * (1 - sl / 100)
            return (x * (1 - sf / 100)) / (e * (1 + bf / 100)) * 100 - 100, j
        if B[j][2] >= be * (1 + tp / 100):
            x = be * (1 + tp / 100)
            return (x * (1 - sf / 100)) / (e * (1 + bf / 100)) * 100 - 100, j
        if j == i + H:
            x = B[j][4]
            return (x * (1 - sf / 100)) / (e * (1 + bf / 100)) * 100 - 100, j
    return None, None


def m_stat(a):
    n = len(a)
    if not n:
        return None
    w = [x for x in a if x > 0]
    ls = [x for x in a if x <= 0]
    ev = sum(a) / n
    sd = (sum((x - ev) ** 2 for x in a) / (n - 1)) ** 0.5 if n > 1 else 0
    se = sd / n ** 0.5 if n > 1 else 0
    aw = sum(w) / len(w) if w else 0
    al = sum(ls) / len(ls) if ls else 0
    return {"n": n, "wr": len(w) / n * 100, "aw": aw, "al": al, "ev": ev, "sd": sd, "t": ev / se if se else 0, "lo": ev - 1.96 * se, "hi": ev + 1.96 * se,
            "need": abs(al) / (aw + abs(al)) * 100 if (aw + abs(al)) else 100}


def ai_train(X, Y, it=300, lr=0.05):
    """로지스틱 회귀(Logistic Regression) — 순수 파이썬, 표준화 후 경사하강"""
    k = len(X[0])
    mu = [sum(x[j] for x in X) / len(X) for j in range(k)]
    sg = [max(1e-9, (sum((x[j] - mu[j]) ** 2 for x in X) / len(X)) ** 0.5) for j in range(k)]
    Z = [[(x[j] - mu[j]) / sg[j] for j in range(k)] for x in X]
    w, b = [0.0] * k, 0.0
    import math as _m
    for _ in range(it):
        gw, gb = [0.0] * k, 0.0
        for z, y in zip(Z, Y):
            p = 1 / (1 + _m.exp(-max(-30, min(30, b + sum(a * c for a, c in zip(w, z))))))
            d = p - y
            gb += d
            for j in range(k):
                gw[j] += d * z[j]
        b -= lr * gb / len(Z)
        w = [w[j] - lr * (gw[j] / len(Z) + 0.001 * w[j]) for j in range(k)]
    return {"w": w, "b": b, "mu": mu, "sg": sg}


def ai_score(m, x):
    import math as _m
    z = sum(m["w"][j] * (x[j] - m["mu"][j]) / m["sg"][j] for j in range(len(x))) + m["b"]
    return 1 / (1 + _m.exp(-max(-30, min(30, z))))


def math_run(c, mk="us", reg_only=True):
    """1분봉 전체로: ①보유시간별 움직임 분포 ②신호×익절×손절×보유 격자 기대값 ③앞 70%로 고르고 뒤 30%로 검증 ④AI(로지스틱 회귀) 학습"""
    global _MATH
    _MATH = dict(_MATH, st="run", t0=now().isoformat())
    _MATHS[mk] = dict(_MATHS.get(mk) or {}, st="run", t0=now().isoformat())
    codes = [x.strip() for x in {"us": HF_US, "kr": HF_KR, "coin": HF_COIN}.get(mk, HF_KR).split(",") if x.strip()]
    if mk == "coin":
        try:
            codes = coin_top(20) or codes  # 코인: 거래대금 상위 20개
        except Exception:
            pass
    D = {}
    for code in codes:
        try:
            rows = coin_chart(code, "1", 5) if is_coin(code) else yh_chart(code, "1", "7d") if CLOUD else kw_us_chart(c, code, "1", pages=8) if is_us(code) else kw_chart(c, code, "1")
            time.sleep(0.4)
        except Exception as e:
            rows = []
        B = [r for r in bars_merge(code, rows) if r[1] and r[2] and r[3] and r[4]]
        if is_us(code) and reg_only:  # 정규장(뉴욕 09:30~15:59)만 — 프리·애프터는 거래가 적어 움직임이 작음
            B = [r for r in B if "09:30" <= r[0][11:16] <= "15:59"]
        if len(B) >= 120:
            D[code] = B
    if not D:
        _MATH = dict(_MATH, st="err", err="1분봉 자료를 못 받았어요")
        _MATHS[mk] = _MATH
        return _MATH
    bf, sf = fees(codes[0], c)
    rt = bf + sf
    # ① 보유시간별 실제 움직임 (수학: 필요한 움직임 = 왕복 수수료)
    hz = []
    for H in M_H:
        mv = []
        for B in D.values():
            for i in range(0, len(B) - H, max(1, H // 2)):
                mv.append((B[i + H][4] / B[i][4] - 1) * 100)
        if mv:
            am = sorted(abs(x) for x in mv)
            hz.append({"H": H, "n": len(mv), "mean": sum(mv) / len(mv), "abs": sum(am) / len(am), "p50": am[len(am) // 2], "p90": am[int(len(am) * 0.9)],
                       "pfee": sum(1 for x in mv if x > rt) / len(mv) * 100, "pfee_abs": sum(1 for x in am if x > rt) / len(am) * 100})
    # ④ AI 학습 자료: 특징 7개 → "5봉 안에 손익분기+0.2% 닿나"
    for a_tp, a_h in ((0.2, 5), (0.1, 10), (0.0, 30)):  # 맞힐 목표: 이긴 비율이 5% 넘는 것부터
        X, Y, idx = [], [], []
        for code, B in D.items():
            cut = int(len(B) * 0.7)
            for i in range(25, len(B) - a_h - 1):
                r, _ = m_trade(B, i, a_tp, 2.0, a_h, bf, sf)
                if r is None:
                    continue
                X.append(m_feat(B, i))
                Y.append(1 if r > 0 else 0)
                idx.append((code, i, i < cut))
        if Y and sum(Y) / len(Y) >= 0.05:
            break
    ai = None
    tr = [k for k, z in enumerate(idx) if z[2]]
    if len(tr) >= 200 and 0 < sum(Y[k] for k in tr) < len(tr):
        ai = ai_train([X[k] for k in tr], [Y[k] for k in tr])
        sc = sorted(ai_score(ai, X[k]) for k in tr)
        ai["thr"] = sc[int(len(sc) * 0.9)]  # 학습 구간 상위 10%만
        ai["base"] = sum(Y[k] for k in tr) / len(tr) * 100
        te = [k for k, z in enumerate(idx) if not z[2]]
        hit = [Y[k] for k in te if ai_score(ai, X[k]) >= ai["thr"]]
        ai["test_n"], ai["test_hit"] = len(hit), (sum(hit) / len(hit) * 100 if hit else 0)
        ai["test_base"] = sum(Y[k] for k in te) / len(te) * 100 if te else 0
        ai["goal"] = "%d분 안에 손익분기+%.1f%% 닿기" % (a_h, a_tp)
        ai["names"] = ["1봉 수익률", "5봉 수익률", "20봉 평균과 차이", "거래량 배수", "20봉 범위 위치", "봉 몸통", "봉 길이"]
    # ②③ 격자 탐색
    sigix = {}
    for s in M_SIGS:
        if s == "ai" and not ai:
            continue
        for code, B in D.items():
            sigix[(s, code)] = [i for i in range(25, len(B) - 1) if m_sig(B, i, s, ai)]
    res = []
    for s in M_SIGS:
        if s == "ai" and not ai:
            continue
        for H in M_H:
            for tp in M_TP:
                for sl in M_SL:
                    trn, tst = [], []
                    for code, B in D.items():
                        cut = int(len(B) * 0.7)
                        nxt = 0
                        for i in sigix[(s, code)]:
                            if i < nxt:
                                continue
                            r, j = m_trade(B, i, tp, sl, H, bf, sf)
                            if r is None:
                                continue
                            nxt = j + 1
                            (trn if i < cut else tst).append(r)
                    a, b = m_stat(trn), m_stat(tst)
                    if a and a["n"] >= 20:
                        res.append({"sig": s, "H": H, "tp": tp, "sl": sl, "tr": a, "te": b})
    res.sort(key=lambda x: -x["tr"]["lo"])
    top = res[:15]
    for x in top:
        x["ok"] = bool(x["tr"]["lo"] > 0 and x["te"] and x["te"]["n"] >= 10 and x["te"]["ev"] > 0)
    best_sig = {}
    for x in res:
        if x["sig"] not in best_sig or x["tr"]["ev"] > best_sig[x["sig"]]["tr"]["ev"]:
            best_sig[x["sig"]] = x
    # 수수료 낮으면? (키움 이벤트 0.07%) — 1등 규칙만 다시 계산
    alt = None
    if top:
        x = top[0]
        a = []
        for code, B in D.items():
            nxt = 0
            for i in sigix[(x["sig"], code)]:
                if i < nxt:
                    continue
                r, j = m_trade(B, i, x["tp"], x["sl"], x["H"], 0.07 if mk != "coin" else 0.04, 0.07 if mk == "us" else 0.04 if mk == "coin" else sf)
                if r is not None:
                    a.append(r)
                    nxt = j + 1
        alt = m_stat(a)
    nb = sum(len(B) for B in D.values())
    _MATH = {"st": "ok", "t": now().isoformat(), "mk": mk, "fee_rt": rt, "codes": list(D.keys()), "bars": nb, "from": min(B[0][0] for B in D.values()),
             "to": max(B[-1][0] for B in D.values()), "hz": hz, "top": top, "by_sig": sorted(best_sig.values(), key=lambda x: -x["tr"]["ev"]), "tested": len(res),
             "ai": ai and {k: v for k, v in ai.items() if k in ("thr", "base", "test_n", "test_hit", "test_base", "names", "w", "goal")}, "alt": alt,
             "sign": M_SIGN, "win": [x for x in top if x["ok"]][:5]}
    _MATH["reg_only"] = bool(reg_only and mk == "us")
    _MATHS[mk] = _MATH
    save(MATH_F, _MATHS)
    # 찾은 규칙 저장 + 검증까지 이긴 1등은 연습으로 자동 실행 (실전이면 안 함)
    for x in _MATH["win"]:
        rule_save({"id": "math", "name": "📐 수학 규칙", "hf": 1, "sig_mode": "bar:" + x["sig"], "tp": x["tp"], "sl": x["sl"], "hold_s": x["H"] * 60, "cond": {"mk": mk}})
    for wi, x in enumerate(_MATH["win"][:5] if not c.get("live") else []):  # 검증 통과 상위 3개까지 연습으로 바로 돌림
        with _BL:
            ss = sc_load()
            mid = {"us": "math-best", "coin": "math-best-coin"}.get(mk, "math-best-kr") + ("" if wi == 0 else "-%d" % (wi + 1))
            old = next((s for s in ss if s.get("id") == mid), None)
            new = {"id": mid, "name": "📐 수학 %d등 %s · %s %d분" % (wi + 1, {"us": "🇺🇸", "coin": "🪙"}.get(mk, "🇰🇷"), M_SIGN.get(x["sig"], x["sig"]), x["H"]), "hf": 1, "on": True, "ext": 1, "tick_s": 2, "scan_k": 2,
                   "maxn": 0, "practice_only": True, "sig_mode": "bar:" + x["sig"], "tp": x["tp"], "sl": x["sl"], "hold_s": x["H"] * 60, "cool_s": 0, "day_loss": 3,
                   "budget": 1000000, "cond": {"mk": mk}}
            if old:
                if old.get("guard_off") and old.get("guard_off") == rule_save(new):
                    continue  # 연습에서 확실히 진 걸로 꺼진 규칙은 다시 안 켬
                if not old.get("held"):
                    old.update(new)
            else:
                new["pool"] = 1000000.0
                ss.append(new)
            save(SCREENERS, ss)
    _MATH["ai_model"] = ai
    _MATHS[mk] = _MATH
    return _MATH


def bar_sig(c, code, s):
    """실시간: 맥에 1분봉을 60초마다 새로 받아 마지막 '끝난' 봉에 같은 신호 계산.
    s가 "tf60:g:..."면 1시간 봉(📈 추세 규칙, econ/tools/trend_sim.py와 같은 봉: 코인 업비트 60분, 미국 야후 정규장 60분)"""
    if s.startswith("tf"):
        tf, s = s[2:].split(":", 1)
        ck = code + "@" + tf
        x = _BARC.get(ck)
        if not x or time.time() - x[0] > 300:
            try:
                if is_coin(code):
                    rows = coin_chart(code.upper(), tf, 2)
                elif tf == "d":
                    rows = yh_rows(yh_get(code, "2y", "1d", age=1800, pp=False))
                else:
                    rows = yh_rows(yh_get(code, "6mo", "%sm" % tf, age=290, pp=False))
            except Exception:
                rows = x[1] if x else []
            _BARC[ck] = x = (time.time(), [r for r in rows if r[1] and r[2] and r[3] and r[4]])
        B = x[1]
        if len(B) < 260:
            return False
        i = len(B) - 2
        k = (B[i][0], s)
        if _BARC.get("_u" + ck) == k:
            return False
        ok = g_sig(B, i, s)
        if ok:
            _BARC["_u" + ck] = k
        return ok
    x = _BARC.get(code)
    if not x or time.time() - x[0] > 60:
        try:
            rows = kw_chart(c, code, "1")
            rows = bars_merge(code, rows)
        except Exception:
            rows = x[1] if x else []
        _BARC[code] = x = (time.time(), [r for r in rows if r[1] and r[2] and r[3] and r[4]])
    B = x[1]
    if len(B) < 30:
        return False
    i = len(B) - 2  # 지금 만들어지는 봉 말고 바로 앞 끝난 봉
    k = (B[i][0], s)
    if _BARC.get("_u" + code) == k:
        return False  # 같은 봉 신호로 두 번 안 삼
    ok = m_sig(B, i, s, (_MATHS.get("coin" if is_coin(code) else "us" if is_us(code) else "kr") or {}).get("ai_model"))
    if ok:
        _BARC["_u" + code] = k
    return ok


def lab_guard():
    """연습 실험 규칙 자동 관리: 30번 넘게 했는데 95% 범위 위쪽도 0보다 작으면(확실히 짐) 자동으로 끄고,
    100번 넘게 해서 95% 범위 아래쪽이 0보다 크면(확실히 이김) '검증 통과'로 기록. 모두 rules.json·로그에 남김."""
    rows = journal_read(20000)
    with _BL:
        ss = sc_load()
        ch = False
        for sc in ss:
            if not (sc.get("practice_only") or str(sc.get("id", "")).startswith(("lab-", "math-", "keep-"))):
                continue
            rid = rule_save(sc)
            a = [float(r.get("net") or 0) for r in rows if r.get("rid") == rid]
            st = m_stat(a)
            if not st:
                continue
            sc["_st"] = {k: round(v, 3) for k, v in st.items()}
            verdict = None
            if sc.get("on") and st["n"] >= 30 and st["hi"] < 0:
                sc["on"] = False
                sc["guard_off"] = rid
                verdict = "자동으로 끔: %d번 거래, 1번당 %+.2f%%, 95%% 범위 %+.2f~%+.2f%% (확실히 짐)" % (st["n"], st["ev"], st["lo"], st["hi"])
            elif sc.get("on") and str(sc.get("id", "")).startswith("trend-") and st["n"] >= 10 and st["ev"] < -1.0:
                # 1/2: 하루 봉 추세 규칙은 거래가 느려 30번까지 기다리면 너무 많이 잃음 → 10번 넘게 1번당 −1%보다 나쁘면 끔(새로 안 사고 들고 있는 건 정리)
                if sc.get("held"):
                    if not sc.get("no_new"):
                        sc["no_new"] = True
                        sc["no_new_why"] = "실제로 %d번 1번당 %+.2f%% → 새로 안 삼" % (st["n"], st["ev"])
                        ch = True
                    sc["guard_off"] = rid
                else:
                    sc["on"] = False
                    sc["guard_off"] = rid
                    verdict = "추세 규칙 자동으로 끔: %d번 거래, 1번당 %+.2f%% (하루 봉이라 10번에서 판단)" % (st["n"], st["ev"])
            elif st["n"] >= 100 and st["lo"] > 0 and not sc.get("verified"):
                sc["verified"] = True
                verdict = "검증 통과: %d번 거래, 1번당 %+.2f%%, 95%% 범위 %+.2f~%+.2f%% (확실히 이김)" % (st["n"], st["ev"], st["lo"], st["hi"])
            if verdict:
                ch = True
                sc.setdefault("ev", []).insert(0, {"t": now().isoformat(), "m": "📋 " + verdict})
                log("lab_guard", id=sc.get("id"), why=verdict)
                with _JL:
                    R = load(RULES, [])
                    for r in R:
                        if r.get("rid") == rid:
                            r.setdefault("verdicts", []).append({"t": now().isoformat(), "v": verdict, "n": st["n"], "ev": round(st["ev"], 3)})
                    save(RULES, R)
        # 💯 점수 올리기: 확실히 이긴 규칙(30번↑, 95% 아래쪽 > 0)은 수학 순위가 바뀌어 자리를 뺏겨도 'keep-' 규칙으로 계속 돌림
        have = {rule_save(sc) for sc in ss if sc.get("on")}
        by = {}
        for r in rows:
            if r.get("rid"):
                by.setdefault(r["rid"], []).append(float(r.get("net") or 0))
        R = load(RULES, [])
        for rid, a in by.items():
            st = m_stat(a)
            if not st or st["n"] < 30 or st["lo"] <= 0 or rid in have:
                continue
            ru = next((x for x in R if x.get("rid") == rid), None)
            if not ru or not ru.get("params"):
                continue
            kid = "keep-" + rid
            if any(sc.get("id") == kid and sc.get("guard_off") for sc in ss):
                continue
            new = dict(ru["params"], cond=ru.get("cond") or {}, id=kid, name="🏅 이긴 규칙 유지 · " + str(ru.get("name") or "").replace("🏅 이긴 규칙 유지 · ", ""),
                       on=True, practice_only=True, budget=1000000, pool=1000000.0, maxn=0, hf=1, keep_from=rid)
            old = next((sc for sc in ss if sc.get("id") == kid), None)
            if old:
                if old.get("on"):
                    continue
                old.update(on=True)
            else:
                ss.append(new)
            ch = True
            log("lab_guard", id=kid, why="이긴 규칙 다시 켬: %d번, 1번당 %+.2f%%, 95%% %+.2f~%+.2f%%" % (st["n"], st["ev"], st["lo"], st["hi"]))
        if ch:
            save(SCREENERS, ss)


def math_loop():
    """30분마다 새 자료로 다시 계산 (계속 찾기) — 연습 모드에서만"""
    global _MATH
    m0 = load(MATH_F, {})
    if isinstance(m0, dict) and ("us" in m0 or "kr" in m0 or "coin" in m0):
        _MATHS.update({k: v for k, v in m0.items() if k in ("us", "kr", "coin")})
    time.sleep(20)
    last = {"us": 0, "kr": 0, "coin": 0}
    while True:
        for mk in ("us", "kr", "coin"):  # 국내·미국 둘 다: 장 열려 있으면 30분마다, 닫혀 있으면 6시간마다 (쌓인 자료로)
            try:
                c = cfg()
                opn = True if mk == "coin" else us_open(True) if mk == "us" else market_open()
                gap = 600 if mk == "coin" else 1800 if opn else 6 * 3600  # 코인은 쉬는 시간이 없어서 10분마다
                if not c.get("live") and not os.path.exists(STOP) and time.time() - last[mk] >= gap:
                    last[mk] = time.time()
                    math_run(c, mk)
                    if mk == "coin":
                        try:
                            mass_adopt(c)
                        except Exception as e:
                            log("error", where="mass", why=str(e)[:300])
                        try:
                            trend_adopt(c)
                        except Exception as e:
                            log("error", where="trend", why=str(e)[:300])
            except Exception as e:
                _MATHS[mk] = dict(_MATHS.get(mk) or {}, st="err", err=str(e)[:200])
                log("error", where="math", why=str(e)[:300])
        try:
            lab_guard()
        except Exception as e:
            log("error", where="lab_guard", why=str(e)[:300])
        time.sleep(60)


# ---------- 🏆 성과표: 매매 일지 전체를 규칙별로 모음 (파일 끝까지 이어 읽기, 매번 처음부터 안 읽음) ----------
_PERF = {"off": 0, "agg": {}, "ser": {}, "lock": threading.Lock()}


def perf_mk(code):
    code = str(code or "")
    return "coin" if code.upper().startswith("KRW-") else "us" if is_us(code) else "kr"


def perf_scan():
    with _PERF["lock"]:
        try:
            sz = os.path.getsize(JOURNAL)
        except OSError:
            return
        if sz < _PERF["off"]:
            _PERF.update(off=0, agg={}, ser={})
        with open(JOURNAL, "rb") as f:
            f.seek(_PERF["off"])
            data = f.read()
        cut = data.rfind(b"\n") + 1
        _PERF["off"] += cut
        for ln in data[:cut].decode("utf-8", "replace").splitlines():
            try:
                r = json.loads(ln)
            except Exception:
                continue
            rid = r.get("rid") or r.get("sid") or "?"
            a = _PERF["agg"].setdefault(rid, {"rid": rid, "n": 0, "s": 0.0, "ss": 0.0, "nw": 0, "sw": 0.0, "sl": 0.0, "pl": 0.0, "fee": 0.0, "sec": 0.0,
                                                 "first": r.get("t"), "codes": {}})
            x = float(r.get("net") or 0)
            a["n"] += 1
            a["s"] += x
            a["ss"] += x * x
            if x > 0:
                a["nw"] += 1
                a["sw"] += x
            else:
                a["sl"] += x
            a["pl"] += float(r.get("pl") or 0)
            a["fee"] += float(r.get("fee") or 0)
            a["sec"] += float(r.get("sec") or 0)
            a["last"] = r.get("t")
            a["sid"], a["rule"], a["desc"] = r.get("sid"), r.get("rule"), r.get("desc")
            a["mk"] = perf_mk(r.get("code"))
            a["codes"][r.get("name") or r.get("code")] = a["codes"].get(r.get("name") or r.get("code"), 0) + 1
            a["lt"] = {k: r.get(k) for k in ("t", "name", "code", "buy", "sell", "net", "pl", "why", "sec")}
            h = str(r.get("t", ""))[:13]
            sk = rid
            se = _PERF["ser"].setdefault(sk, {})
            se[h] = se.get(h, 0.0) + float(r.get("pl") or 0)


def perf_view(c):
    perf_scan()
    R = {r.get("rid"): r for r in load(RULES, [])}
    ss = {x.get("id"): x for x in sc_load()}
    out = []
    for rid, a in _PERF["agg"].items():
        n = a["n"]
        ev = a["s"] / n
        sd = ((a["ss"] - n * ev * ev) / (n - 1)) ** 0.5 if n > 1 and a["ss"] - n * ev * ev > 0 else 0
        se = sd / n ** 0.5 if n > 1 else 0
        aw = a["sw"] / a["nw"] if a["nw"] else 0
        al = a["sl"] / (n - a["nw"]) if n - a["nw"] else 0
        p = (R.get(rid) or {}).get("params") or {}
        sc = ss.get(a.get("sid")) or {}
        cur = sc.get("on") and rule_save(sc) == rid
        fast = bool(p.get("hf")) and float(p.get("hold_s") or 0) <= 300 or bool(p.get("scalp")) and float(p.get("hold_max") or 99) <= 5
        st = "on" if cur else ("verified" if sc.get("verified") and rule_save(sc) == rid else "off")
        if not cur and any("자동으로 끔" in (v.get("v") or "") for v in (R.get(rid) or {}).get("verdicts", [])):
            st = "auto_off"
        if cur and sc.get("verified"):
            st = "verified"
        out.append({"rid": rid, "sid": a.get("sid"), "name": a.get("rule"), "desc": (R.get(rid) or {}).get("desc") or a.get("desc"), "mk": a.get("mk"), "fast": fast,
                    "n": n, "wr": a["nw"] / n * 100, "ev": ev, "lo": ev - 1.96 * se, "hi": ev + 1.96 * se, "t": ev / se if se else 0, "aw": aw, "al": al,
                    "need": abs(al) / (aw + abs(al)) * 100 if (aw + abs(al)) else 100, "pl": round(a["pl"]), "fee": round(a["fee"]), "sec": a["sec"] / n,
                    "first": a.get("first"), "last": a.get("last"), "lt": a.get("lt"), "st": st, "held": len(sc.get("held") or {}) if cur else 0,
                    "verdicts": ((R.get(rid) or {}).get("verdicts") or [])[-3:], "codes": sorted(a["codes"].items(), key=lambda x: -x[1])[:5],
                    "ser": sorted(_PERF["ser"].get(rid, {}).items())[-72:]})
    out.sort(key=lambda x: -x["lo"])
    run = [{"id": x.get("id"), "name": x.get("name"), "mk": "coin" if sc_coin(x) else "us" if sc_us(x) else "kr", "fast": bool(x.get("hf")) and float(x.get("hold_s") or 0) <= 300,
            "held": len(x.get("held") or {}), "st": (x.get("last") or {}).get("st"), "why": (x.get("last") or {}).get("why"), "tpm": (x.get("last") or {}).get("tpm"),
            "open_at": (x.get("last") or {}).get("open_at"), "rid": rule_save(x)} for x in ss.values() if x.get("on")]
    mth = {}
    for mk in ("coin", "us", "kr"):
        m = _MATHS.get(mk) or {}
        t0 = (m.get("top") or [None])[0]
        mth[mk] = {"st": m.get("st"), "t": m.get("t"), "tested": m.get("tested"), "bars": m.get("bars"), "from": m.get("from"), "to": m.get("to"), "fee_rt": m.get("fee_rt"),
                   "win": [{"sig": w["sig"], "H": w["H"], "tp": w["tp"], "sl": w["sl"], "tr": w["tr"], "te": w["te"]} for w in (m.get("win") or [])],
                   "top": t0 and {"sig": t0["sig"], "H": t0["H"], "tp": t0["tp"], "sl": t0["sl"], "tr": t0["tr"], "te": t0["te"]}, "sign": m.get("sign") or M_SIGN,
                   "hz": [{"H": h["H"], "abs": h["abs"], "pfee": h["pfee"]} for h in (m.get("hz") or [])],
                   "by_sig": [{"sig": b["sig"], "H": b["H"], "tp": b["tp"], "sl": b["sl"], "tr": b["tr"], "te": b["te"]} for b in (m.get("by_sig") or [])],
                   "grid": {"sig": len(M_SIGS), "H": M_H, "tp": M_TP, "sl": M_SL}}
    return {"ok": True, "rules": out, "run": run, "math": mth, "pap": {k: v for k, v in paper_view(c).items() if k in ("start", "cash", "total", "pl", "rt")},
            "fees": {"coin": fees("KRW-BTC", c), "us": fees("AAPL", c), "kr": fees("005930", c)}, "now": now().isoformat(), "us_open": us_open(True), "kr_open": market_open()}


# ---------- ☁️ 클라우드(GitHub) 연습 실행: 키움·맥 없이 공개 시세로 ----------
KR_NAME = {"005930": "삼성전자", "000660": "SK하이닉스", "005380": "현대차", "035420": "NAVER", "035720": "카카오", "068270": "셀트리온",
           "105560": "KB금융", "055550": "신한지주", "012330": "현대모비스", "028260": "삼성물산"}
YAHOO = os.environ.get("BARUNMOM_YH_URL", "https://query1.finance.yahoo.com")
_YC = {}


def yh_sym(code):
    code = str(code).upper()
    return code + ".KS" if code.isdigit() else code.replace(".", "-") if code not in ("KRW=X",) and not code.endswith(".NYB") else code


def yh_get(code, rng="1d", interval="1m", age=20.0, pp=True):
    """야후 공개 차트(키 없음, 한 번에 시세+1분봉). 같은 종목은 age초 동안 다시 안 부름. pp=False면 정규장 봉만"""
    k = (code, rng, interval, pp)
    x = _YC.get(k)
    if x and time.time() - x[0] < age:
        return x[1]
    u = YAHOO + "/v8/finance/chart/%s?range=%s&interval=%s&includePrePost=%s" % (urllib.parse.quote(yh_sym(code)), rng, interval, "true" if pp else "false")
    r = http("GET", u, {"User-Agent": "barunmom-econ-practice/1.0"}, timeout=15)
    res = (r.get("chart") or {}).get("result") or []
    if not res:
        raise RuntimeError("야후 자료 없음 " + code)
    _YC[k] = (time.time(), res[0])
    return res[0]


def yh_rows(res):
    m = res.get("meta") or {}
    try:
        from zoneinfo import ZoneInfo as _Z
        tz = _Z(m.get("exchangeTimezoneName") or "UTC")
    except Exception:
        tz = KST
    q = ((res.get("indicators") or {}).get("quote") or [{}])[0]
    out = []
    for i, t in enumerate(res.get("timestamp") or []):
        o, h, l, c_, v = (q.get(k, [None] * (i + 1))[i] for k in ("open", "high", "low", "close", "volume"))
        if c_ is None:
            continue
        d = datetime.datetime.fromtimestamp(t, tz)
        out.append([d.strftime("%Y-%m-%d %H:%M"), o, h, l, c_, v or 0])
    return out


def yh_quote(code):
    res = yh_get(code)
    m = res.get("meta") or {}
    rows = yh_rows(res)
    px = float(rows[-1][4]) if rows else float(m.get("regularMarketPrice") or 0)
    pc = float(m.get("chartPreviousClose") or m.get("previousClose") or 0)
    code = str(code).upper()
    return {"code": code, "name": KR_NAME.get(code) or US_NAME.get(code) or m.get("shortName") or code, "px": px, "ch": (px / pc - 1) * 100 if pc else 0,
            "v": float(m.get("regularMarketVolume") or 0), "pc": pc, "us": is_us(code), "cur": m.get("currency"), "src": "yahoo"}


def yh_chart(code, tf="1", rng=None):
    tf = str(tf or "d")
    if tf.isdigit():
        res = yh_get(code, rng or "5d", "1m" if tf == "1" else "%sm" % tf if tf in ("2", "5", "15", "30", "60", "90") else "5m", age=55)
    else:
        res = yh_get(code, rng or {"w": "5y", "m": "10y"}.get(tf, "1y"), {"w": "1wk", "m": "1mo"}.get(tf, "1d"), age=600)
    return yh_rows(res)


CLOUD_LABS = [  # 🐢 일반 5 + ⚡ 고빈도 5 (화면 🧪 버튼과 같은 규칙)
    ("a", "A 평균보다 0.3%↓ 되돌림·60분", {"sig_mode": "bar:mr", "hold_s": 3600, "tp": 1.2, "sl": 2}),
    ("b", "B 20봉 저점 찍고 양봉·30분", {"sig_mode": "bar:dip20", "hold_s": 1800, "tp": 0.8, "sl": 1.2}),
    ("c", "C 20봉 고점 돌파·15분", {"sig_mode": "bar:brk20", "hold_s": 900, "tp": 1.2, "sl": 1.2}),
    ("d", "D 거래량 3배 양봉·30분", {"sig_mode": "bar:vol", "hold_s": 1800, "tp": 0.8, "sl": 0.8}),
    ("e", "E AI 점수 상위·10분", {"sig_mode": "bar:ai", "hold_s": 600, "tp": 0.3, "sl": 1.2}),
    ("f", "F ⚡ 3틱 연속 오름·30초", {"sig_mode": "strict", "hold_s": 30, "tp": 0.1, "sl": 0.2}),
    ("g", "G ⚡ 한 번에 +0.1% 튐·60초", {"sig_mode": "jump", "jump": 0.1, "hold_s": 60, "tp": 0.15, "sl": 0.25}),
    ("h", "H ⚡ −0.15% 급락 줍기·90초", {"sig_mode": "dip", "dip": 0.15, "hold_s": 90, "tp": 0.15, "sl": 0.3}),
    ("i", "I ⚡ 1분봉 오름·3분", {"sig_mode": "bar:up", "hold_s": 180, "tp": 0.2, "sl": 0.3}),
    ("j", "J ⚡ 안 내려가는 틱·15초", {"sig_mode": "up", "hold_s": 15, "tp": 0.05, "sl": 0.15}),
]


US_BIG = [  # 12/22: 미국은 수수료가 사고팔 때 각 0.25%라 작은 움직임 규칙이 수수료에 다 짐 → 수수료를 넘는 큰 움직임만 노림(익절은 손익분기 위 %)
    ("s1", "S1 평균보다 1%↓ 되돌림·3시간", {"sig_mode": "g:mr:60:1", "hold_s": 10800, "tp": 1.5, "sl": 1.5}),
    ("s2", "S2 60분 고점 돌파·2시간", {"sig_mode": "g:brk:60:0", "hold_s": 7200, "tp": 2.0, "sl": 1.2}),
    ("s3", "S3 30분 사이 1%↓ 급락 줍기·3시간", {"sig_mode": "g:fall:30:1", "hold_s": 10800, "tp": 1.5, "sl": 2.0}),
]


def cloud_seed():
    """처음이면 연습 계좌(100억)와 실험 규칙 30개(코인·미국·국내 × 10)를 만듦"""
    if not os.path.exists(PAPER):
        paper_reset(1e10)
    with _BL:
        ss = sc_load()
        have = {x.get("id") for x in ss}
        for mk, pre, flag in (("coin", "lab-coin-", "🪙 코인"), ("us", "lab-", "🇺🇸"), ("all", "lab-kr-", "🇰🇷")):
            for k, n, p in CLOUD_LABS:
                sid = pre + k
                if sid in have:
                    continue
                bar = p["sig_mode"].startswith("bar:")
                cond = {"mk": mk}
                if mk == "coin":
                    cond["coin_list"] = "TOP30" if bar else "ALL"
                x = dict(hf=1, scan_k=2 if bar else 5, maxn=0, cool_s=0, day_loss=3, tick_s=5 if bar else 2, practice_only=True, on=True, ext=1,
                         budget=1e6, pool=1e6, id=sid, name="🧪 %s · %s" % (n, flag), cond=cond)
                if mk != "coin" and not bar:
                    x["tick_s"] = 20  # 주식 공개 시세는 20초마다만 새로 받음
                x.update(p)
                ss.append(x)
        for k, n, p in US_BIG:
            sid = "lab-us-" + k
            if sid in have:
                continue
            x = dict(hf=1, scan_k=2, maxn=0, cool_s=0, day_loss=3, tick_s=20, practice_only=True, on=True, ext=1,
                     budget=1e6, pool=1e6, id=sid, name="🧪 %s · 🇺🇸 큰 움직임" % n, cond={"mk": "us"})
            x["sig_mode"] = "bar:" + p["sig_mode"]
            x.update({kk: vv for kk, vv in p.items() if kk != "sig_mode"})
            ss.append(x)
        save(SCREENERS, ss)


def score_calc(L):
    """💯 연습 매매 점수(100점): 1번 평균 수익 35 + 확실히 이기는 규칙 25 + 승률−필요 승률 20 + 손실 관리 20. 화면 perf.js score()와 같은 식"""
    cl = lambda v, a, b: max(0.0, min(1.0, (v - a) / (b - a)))
    n = sum(r.get("n", 0) for r in L)
    if not n:
        return None
    ev = sum(r.get("ev", 0) * r.get("n", 0) for r in L) / n
    wr = sum(r.get("wr", 0) * r.get("n", 0) for r in L) / n
    need = sum((r.get("need") or 50) * r.get("n", 0) for r in L) / n
    wins = [r for r in L if r.get("n", 0) >= 30 and (r.get("lo") or -1) > 0]
    ver = [r for r in wins if r["n"] >= 100]
    lose = [r for r in L if r.get("n", 0) >= 30 and (r.get("hi") or 0) < 0]
    lose_on = [r for r in lose if r.get("st") == "on"]
    cut = (now() - datetime.timedelta(hours=24)).strftime("%Y-%m-%dT%H")
    day = sum(x[1] for r in L for x in (r.get("ser") or []) if x[0] >= cut)
    p1 = round(35 * cl(ev, -.3, .3), 4); p2 = round(min(25, len(wins) * 8 + len(ver) * 4), 4); p3 = round(20 * cl(wr - need, -20, 20), 4)
    p4 = round(10 * ((1 - len(lose_on) / len(lose)) if lose else 1) + 10 * cl(day, -50000, 50000), 4)
    return {"tot": round(p1 + p2 + p3 + p4, 4), "P1": p1, "P2": p2, "P3": p3, "P4": p4, "ev": ev, "wins": len(wins), "ver": len(ver), "lose": len(lose), "loseOn": len(lose_on), "day": day, "n": n}


def cloud_out():
    """화면(🏆 성과표)이 읽을 파일: perf.json"""
    c = cfg()
    v = perf_view(c)
    try:
        sc = score_calc(v.get("rules") or [])
        old = load(os.path.join(HOME, "perf.json"), {}) or {}
        hist = ((old.get("score") or {}).get("hist") or [])
        if sc:
            k = now().strftime("%Y-%m-%dT%H")
            if hist and hist[-1][0] == k:
                hist[-1][1] = sc["tot"]
            else:
                hist.append([k, sc["tot"]])
            sc["hist"] = hist[-720:]
            v["score"] = sc
    except Exception as e:
        log("score", err=str(e))
    v["cloud"] = {"t": now().isoformat(), "ver": VER, "run": os.environ.get("GITHUB_RUN_ID"), "until": os.environ.get("_BM_UNTIL")}
    save(os.path.join(HOME, "perf.json"), v)


MKT_SYMS = ["^IRX", "^FVX", "^TNX", "^TYX", "TLT", "IEF", "SHY", "HYG", "LQD", "114260", "148070", "153130",
            "GC=F", "SI=F", "HG=F", "PL=F", "CL=F", "BZ=F", "NG=F", "ZW=F", "ZC=F", "ZS=F", "KC=F", "132030",
            "KRW=X", "DX-Y.NYB", "VNQ", "329200", "^KS11", "^GSPC"]


MKT_CHART = ["GC=F", "SI=F", "PL=F", "HG=F", "CL=F", "BZ=F", "NG=F", "ZW=F", "ZC=F", "ZS=F", "KC=F", "KRW=X", "^KS11", "329200"]


def cloud_mkt():
    """채권·현물·부동산 탭용 시세(야후 공개, 5분마다) → mkt.json"""
    q = {}
    for c in MKT_SYMS:
        try:
            r = yh_get(c, "1d", "5m", age=60)
            m = r.get("meta") or {}
            cl = [x for x in ((((r.get("indicators") or {}).get("quote") or [{}])[0]).get("close") or []) if x is not None]
            q[c] = {"p": m.get("regularMarketPrice"), "pc": m.get("chartPreviousClose") or m.get("previousClose"),
                    "n": m.get("shortName") or m.get("longName") or c, "cur": m.get("currency"),
                    "t": m.get("regularMarketTime"), "s": [round(x, 4) for x in cl[-78:]]}
        except Exception as e:
            q[c] = {"err": str(e)[:80]}
        time.sleep(0.3)
    save(os.path.join(HOME, "mkt.json"), {"t": datetime.datetime.now(KST).isoformat(timespec="seconds"), "q": q})
    # 큰 차트용 봉(시가·고가·저가·종가·거래량): 1시간마다 일봉 2년 + 5분봉 5일
    global _MKTC_T
    if time.time() - globals().get("_MKTC_T", 0) > 3300:
        _MKTC_T = time.time()
        cc = {}
        for c in MKT_CHART:
            try:
                cc[c] = {"d": [r[:1] + [round(x, 4) if isinstance(x, float) else x for x in r[1:]] for r in yh_rows(yh_get(c, "2y", "1d", age=600))],
                         "m5": [r[:1] + [round(x, 4) if isinstance(x, float) else x for x in r[1:]] for r in yh_rows(yh_get(c, "5d", "5m", age=600))]}
                for r in cc[c]["d"]:
                    r[0] = r[0][:10]
            except Exception as e:
                cc[c] = {"err": str(e)[:80]}
            time.sleep(0.4)
        save(os.path.join(HOME, "mktc.json"), {"t": datetime.datetime.now(KST).isoformat(timespec="seconds"), "c": cc})


def cloud_run(secs):
    """GitHub에서: 규칙 엔진(hf_loop)·수학(math_loop)을 secs초 돌리고, 5분마다 perf.json 쓰고 동기화 스크립트 실행"""
    import subprocess
    end = time.time() + secs
    os.environ["_BM_UNTIL"] = datetime.datetime.fromtimestamp(end, KST).isoformat()
    os.makedirs(HOME, exist_ok=True)
    c0 = load(CFG, None) or {}
    c0.update(live=False, limits={"allow": ["*"], "max_order_krw": 0, "max_daily_krw": 0, "max_daily_loss_pct": 0})
    save(CFG, c0)  # 클라우드: 키 없음, 연습만, 모든 종목
    cloud_seed()
    threading.Thread(target=hf_loop, daemon=True).start()
    threading.Thread(target=math_loop, daemon=True).start()
    sync = os.environ.get("BARUNMOM_SYNC")
    last = 0
    while time.time() < end:
        time.sleep(10)
        if time.time() - last >= 300 or time.time() >= end:
            last = time.time()
            try:
                cloud_out()
            except Exception as e:
                log("error", where="cloud_out", why=str(e)[:300])
            try:
                cloud_mkt()
            except Exception as e:
                log("error", where="cloud_mkt", why=str(e)[:300])
            if sync:
                subprocess.run(["bash", sync], timeout=120)
    cloud_out()
    if sync:
        subprocess.run(["bash", sync], timeout=120)


def _ts(s):
    try:
        return datetime.datetime.fromisoformat(str(s)).timestamp()
    except Exception:
        return 0


_THELD = set()  # 추세 자리들이 들고 있는 종목(같은 종목 겹쳐 사지 않기)


def hf_loop():
    """초고속 스캘핑 전용 줄 (sc_loop와 따로, 1초 안팎 간격)"""
    while True:
        nap = 2.0
        try:
            if not os.path.exists(STOP):
                with _BL:
                    ss = sc_load()
                act = [x for x in ss if x.get("on") and x.get("hf")]
                _THELD.clear()
                _THELD.update(k for x in ss if str(x.get("id", "")).startswith("trend-") for k in (x.get("held") or {}))
                if act:
                    c = cfg()
                    for sc in act:
                        try:
                            nap = min(nap, hf_tick(c, sc))
                        except Exception as e:
                            sc["last"] = {"t": now().isoformat(), "why": "오류: " + str(e)[:200]}
                            log("error", screener=sc.get("id"), why=str(e)[:300])
                    with _BL:
                        cur = {x.get("id"): x for x in sc_load()}
                        for sc in act:
                            if sc.get("id") in cur:
                                keep = cur[sc["id"]]
                                for k in ("pool", "held", "hist", "cool", "pl", "n", "fee", "last", "chk", "ev", "scan_t", "scan_n", "_rr"):
                                    if k in sc:
                                        keep[k] = sc[k]
                        save(SCREENERS, list(cur.values()))
        except Exception as e:
            log("error", why="hf_loop " + str(e)[:300])
        time.sleep(max(0.3, nap))




# ---------- 경제 프로그램 화면과 잇기 (맥북 안에서만) ----------
# python3 barunmom_trader.py serve  → http://127.0.0.1:8787 (이 맥북 안에서만 열림)
# 경제 프로그램 페이지(github.io)만 부를 수 있고, 주문은 위와 똑같이 연습/실전 조건·한도를 그대로 거침.
ALLOW_ORIGINS = ("https://whghwls321-cmyk.github.io", "http://localhost:8765", "http://127.0.0.1:8765")


def serve(port=8787):
    if sys.platform == "darwin" and os.environ.get("BARUNMOM_NOSLEEP", "1") == "1":
        try:  # 맥: 이 프로그램이 도는 동안 잠자기 막기 (끝나면 caffeinate도 같이 끝남)
            import subprocess
            subprocess.Popen(["caffeinate", "-dimsu", "-w", str(os.getpid())], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception:
            pass
    import http.server

    class H(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _ok_origin(self):
            tok = os.environ.get("BARUNMOM_TOKEN", "")
            if tok and self.command != "OPTIONS" and not hmac.compare_digest(self.headers.get("X-BM-Token", ""), tok):
                return False  # 서버(24시간) 모드: 열쇠 없으면 거절
            return self.headers.get("Origin", "") in ALLOW_ORIGINS

        def _send(self, code, obj):
            b = json.dumps(obj, ensure_ascii=False).encode()
            self.send_response(code)
            o = self.headers.get("Origin", "")
            if o in ALLOW_ORIGINS:
                self.send_header("Access-Control-Allow-Origin", o)
                self.send_header("Vary", "Origin")
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(b)))
            self.end_headers()
            self.wfile.write(b)

        def do_OPTIONS(self):
            self.send_response(204 if self._ok_origin() else 403)
            if self._ok_origin():
                self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin"))
                self.send_header("Access-Control-Allow-Methods", "GET, POST")
                self.send_header("Access-Control-Allow-Headers", "Content-Type, X-BM-Token")
                self.send_header("Access-Control-Allow-Private-Network", "true")
                self.send_header("Access-Control-Max-Age", "600")
            self.end_headers()

        def do_GET(self):
            if not self._ok_origin():
                return self._send(403, {"err": "허용되지 않은 곳에서 부름"})
            c = cfg()
            ok, why = live_ok(c)
            if self.path.startswith("/status"):
                s = day_state()
                L = c["limits"]
                return self._send(200, {"ok": True, "live": ok, "why": why, "broker": "kiwoom" if st_kiwoom(c) else "kis",
                                        "mock": (c["kiwoom"] if st_kiwoom(c) else c["kis"]).get("mock", True), "cfg_live": bool(c.get("live")), "env_live": os.environ.get("BARUNMOM_LIVE") == "YES", "key": st_has_key(c),
                                        "upbit_key": bool(c["upbit"]["access_key"]), "coin_live": live_ok(c, "KRW-BTC")[0], "coin_why": live_ok(c, "KRW-BTC")[1], "limits": L, "spent": s.get("spent", 0),
                                        "paper_spent": s.get("paper_spent", 0), "stop": os.path.exists(STOP), "ip": my_ip(), "ip_err": dict(KW_IPERR),
                                        "open": market_open(), "us_open": us_open(), "us_ext": us_open(True), "us_hours": us_hours_kst(), "fx": _FX["v"],
                                        "fees": dict(FEE_DEF, **(c.get("fees") or {})), "ver": VER})
            if self.path.startswith("/coinbal"):
                try:
                    if not c["upbit"]["access_key"]:
                        return self._send(200, {"ok": False, "err": "업비트 키 없음"})
                    acc = upbit_accounts(c)
                    rows = [{"cur": a.get("currency"), "qty": float(a.get("balance", 0)) + float(a.get("locked", 0) or 0),
                             "avg": float(a.get("avg_buy_price", 0) or 0)} for a in acc]
                    return self._send(200, {"ok": True, "rows": rows})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/balance"):
                try:
                    b = kw_balance(c) if st_kiwoom(c) else kis_balance(c)
                    if st_kiwoom(c):
                        rows = [{"code": str(x.get("stk_cd", ""))[-6:], "name": x.get("stk_nm", ""), "qty": int(kw_num(x.get("rmnd_qty"))),
                                 "avg": kw_num(x.get("pur_pric")), "cur": kw_num(x.get("cur_prc")), "pl": float(str(x.get("evltv_prft", "0")).replace(",", "") or 0),
                                 "rt": float(str(x.get("prft_rt", "0")) or 0)} for x in b.get("acnt_evlt_remn_indv_tot", [])]
                        return self._send(200, {"ok": True, "asset": kw_num(b.get("prsm_dpst_aset_amt")), "eval": kw_num(b.get("tot_evlt_amt")), "rows": rows})
                    return self._send(200, {"ok": True, "raw": b})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/uslist"):
                return self._send(200, {"ok": True, "list": [{"code": t, "ex": e, "name": n} for t, e, n in US_POP], "open": us_open(), "hours": us_hours_kst()})
            if self.path.startswith("/account"):
                try:
                    if not st_kiwoom(c) or not st_has_key(c):
                        return self._send(200, {"ok": False, "err": "키움 키 없음"})
                    a = kw_us_account(c) if "mkt=us" in self.path else kw_account(c)
                    a["ok"] = True
                    a["t"] = now().isoformat()
                    return self._send(200, a)
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/stocks"):
                try:
                    return self._send(200, {"ok": True, "list": kw_stock_list(c)})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/paper"):
                try:
                    return self._send(200, dict(paper_view(c), ok=True))
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/orderbook"):
                try:
                    qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                    return self._send(200, dict(kw_orderbook(c, qs["code"][0]), ok=True))
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/chart") or self.path.startswith("/quote") or self.path.startswith("/screen?"):
                try:
                    qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
                    if self.path.startswith("/chart"):
                        return self._send(200, {"ok": True, "tf": qs.get("tf", ["d"])[0], "rows": kw_chart(c, qs["code"][0], qs.get("tf", ["d"])[0])})
                    if self.path.startswith("/quote"):
                        return self._send(200, dict(kw_quote(c, qs["code"][0]), ok=True))
                    cond = json.loads(qs.get("c", ["{}"])[0])
                    found, total = screen(c, cond, live=True, limit=int(cond.get("limit", 60)))
                    return self._send(200, {"ok": True, "rows": found, "total": total})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/feed"):
                out = []
                for sc in sc_load():
                    if not sc.get("on") and not sc.get("ev"):
                        continue
                    for e in (sc.get("ev") or [])[:30]:
                        out.append(dict(e, src=sc.get("name")))
                out.sort(key=lambda e: e.get("t", ""), reverse=True)
                return self._send(200, {"ok": True, "rows": out[:40], "now": now().isoformat()})
            if self.path.startswith("/math"):
                mk = "kr" if "mk=kr" in self.path else "coin" if "mk=coin" in self.path else "us"
                cur = _MATHS.get(mk) or {"st": "idle"}
                if "run=1" in self.path and cur.get("st") != "run":
                    def _go():
                        try:
                            c2 = cfg()
                            if not c2.get("live"):
                                math_run(c2, mk)
                        except Exception as e:
                            _MATHS[mk] = dict(_MATHS.get(mk) or {}, st="err", err=str(e)[:200])
                    _MATHS[mk] = dict(cur, st="run")
                    threading.Thread(target=_go, daemon=True).start()
                    cur = _MATHS[mk]
                return self._send(200, dict({k: v for k, v in cur.items() if k != "ai_model"}, ok=True, mk=mk))
            if self.path.startswith("/perf"):
                try:
                    return self._send(200, perf_view(c))
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:300]})
            if self.path.startswith("/journal"):
                return self._send(200, {"ok": True, "rows": journal_read(), "rules": load(RULES, []), "now": now().isoformat()})
            if self.path.startswith("/screeners"):
                return self._send(200, {"ok": True, "list": sc_load(), "open": market_open(), "us_open": us_open(), "kr_next": next_open(False),
                                        "us_next": next_open(True), "now": now().isoformat(), "ver": VER})
            if self.path.startswith("/orders"):
                try:
                    if not st_kiwoom(c) or not st_has_key(c):
                        return self._send(200, {"ok": False, "err": "키움 키 없음"})
                    if "mkt=us" in self.path:
                        return self._send(200, {"ok": True, "open": kw_us_unfilled(c), "fills": []})
                    return self._send(200, {"ok": True, "open": kw_unfilled(c), "fills": kw_fills(c)})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/bots"):
                return self._send(200, {"ok": True, "bots": bots_load(), "open": market_open()})
            if self.path.startswith("/log"):
                try:
                    lines = open(LOG, encoding="utf-8").read().splitlines()[-30:]
                except FileNotFoundError:
                    lines = []
                return self._send(200, {"ok": True, "rows": [json.loads(x) for x in lines if x.strip()]})
            return self._send(404, {"err": "없는 주소"})

        def do_POST(self):
            if not self._ok_origin():
                return self._send(403, {"err": "허용되지 않은 곳에서 부름"})
            if self.path.startswith("/paper"):
                try:
                    n = int(self.headers.get("Content-Length", 0))
                    q = json.loads(self.rfile.read(n) or b"{}")
                    paper_reset(q.get("cash", 500000000))
                    return self._send(200, dict(paper_view(cfg()), ok=True))
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/order"):
                try:
                    n = int(self.headers.get("Content-Length", 0))
                    q = json.loads(self.rfile.read(n) or b"{}")
                    sym, side, amt = str(q.get("sym", "")).upper(), q.get("side"), q.get("amount")
                    if side not in ("buy", "sell") or not sym or amt in (None, ""):
                        return self._send(400, {"ok": False, "err": "sym·side·amount 필요"})
                    pr = q.get("price")
                    r = order(cfg(), sym, side, amt if amt == "all" else str(amt), why="화면" + (" 지정가" if pr else ""), price=float(pr) if pr else None)
                    return self._send(200, {"ok": True, "rec": r})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/screeners"):
                try:
                    n = int(self.headers.get("Content-Length", 0))
                    q = json.loads(self.rfile.read(n) or b"{}")
                    with _BL:
                        ss = sc_load()
                        if self.path.startswith("/screeners/del"):
                            ss = [x for x in ss if x.get("id") != q.get("id")]
                        else:
                            q.setdefault("id", "s%d" % int(time.time() * 1000))
                            old = next((x for x in ss if x.get("id") == q["id"]), None)
                            if old:
                                if "budget" in q and float(q["budget"]) != float(old.get("budget", 0)) and not old.get("held"):
                                    old["pool"] = float(q["budget"])
                                old.update(q)
                            else:
                                q["pool"] = float(q.get("budget", 0))
                                ss.append(q)
                            log("screener", id=q["id"], on=q.get("on"))
                            cur_sc = next((x for x in ss if x.get("id") == q["id"]), None)
                            if cur_sc and cur_sc.get("on"):
                                cur_sc["_rid"] = rule_save(cur_sc)
                        save(SCREENERS, ss)
                    return self._send(200, {"ok": True, "list": ss})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/bots"):
                try:
                    n = int(self.headers.get("Content-Length", 0))
                    q = json.loads(self.rfile.read(n) or b"{}")
                    with _BL:
                        bs = bots_load()
                        if self.path.startswith("/bots/del"):
                            bs = [b for b in bs if b.get("id") != q.get("id")]
                        else:
                            q["sym"] = str(q.get("sym", "")).upper().replace(".KS", "").replace(".KQ", "")
                            if not q["sym"]:
                                return self._send(400, {"ok": False, "err": "sym 필요"})
                            q.setdefault("id", "b%d" % int(time.time() * 1000))
                            old = next((b for b in bs if b.get("id") == q["id"]), None)
                            if old:
                                keep = {k: old.get(k) for k in ("pos", "pl", "n", "last", "wait")}
                                old.update(q)
                                old.update({k: v for k, v in keep.items() if k not in q})
                            else:
                                bs.append(q)
                            log("bot", id=q["id"], on=q.get("on"), sym=q["sym"], sk=q.get("sk"))
                        bots_save(bs)
                    return self._send(200, {"ok": True, "bots": bs})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/cancel") or self.path.startswith("/modify"):
                try:
                    n = int(self.headers.get("Content-Length", 0))
                    q = json.loads(self.rfile.read(n) or b"{}")
                    c = cfg()
                    code = str(q.get("sym", ""))
                    if not live_ok(c, code)[0]:
                        return self._send(200, {"ok": False, "err": "연습 모드라 키움에 보낸 주문이 없어요"})
                    if self.path.startswith("/cancel"):
                        r = kw_cancel(c, q["ord_no"], code, q.get("qty", 0))
                    else:
                        r = kw_modify(c, q["ord_no"], code, q["price"], q.get("qty", 0))
                    log("cancel" if self.path.startswith("/cancel") else "modify", sym=code, ord_no=q.get("ord_no"), result=r)
                    return self._send(200, {"ok": True, "res": r})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/fees"):
                try:
                    n = int(self.headers.get("Content-Length", 0))
                    q = json.loads(self.rfile.read(n) or b"{}")
                    c = cfg()
                    f = dict(FEE_DEF, **(c.get("fees") or {}))
                    for k in FEE_DEF:
                        if k in q:
                            f[k] = max(0.0, min(2.0, float(q[k])))
                    c["fees"] = f
                    save(CFG, c)
                    return self._send(200, {"ok": True, "fees": f})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/live"):
                try:
                    n = int(self.headers.get("Content-Length", 0))
                    q = json.loads(self.rfile.read(n) or b"{}")
                    c = cfg()
                    on = bool(q.get("on"))
                    c["live"] = on
                    save(CFG, c)
                    log("live", on=on, by="화면")
                    ok, why = live_ok(c)
                    return self._send(200, {"ok": True, "live": ok, "why": why})
                except Exception as e:
                    return self._send(200, {"ok": False, "err": str(e)[:200]})
            if self.path.startswith("/stop"):
                os.makedirs(HOME, exist_ok=True)
                open(STOP, "w").write(now().isoformat())
                log("stop", by="화면")
                return self._send(200, {"ok": True})
            return self._send(404, {"err": "없는 주소"})

    threading.Thread(target=bots_loop, daemon=True).start()
    threading.Thread(target=sc_loop, daemon=True).start()
    threading.Thread(target=hf_loop, daemon=True).start()
    threading.Thread(target=math_loop, daemon=True).start()
    srv = http.server.ThreadingHTTPServer((os.environ.get("BARUNMOM_BIND", "127.0.0.1"), port), H)
    print("경제 프로그램과 연결 대기 중: http://127.0.0.1:%d  (이 맥북 안에서만 열림, 끄려면 Ctrl+C)" % port)
    ok, why = live_ok(cfg())
    print("지금 모드:", "🔴 실전" if ok else "📝 연습 — " + ", ".join(why))
    srv.serve_forever()

# ---------- 명령 ----------
def main(a):
    if not a or a[0] in ("-h", "--help", "help"):
        print(__doc__)
        return
    cmd = a[0]
    if cmd == "init":
        os.makedirs(HOME, exist_ok=True)
        os.chmod(HOME, 0o700)
        if os.path.exists(CFG):
            print("이미 있어요:", CFG)
        else:
            save(CFG, DEFAULT)
            print("만들었어요:", CFG, "\n이 파일을 열어 키를 붙여 넣으세요 (텍스트 편집기: open -e", CFG + ")")
        return
    if cmd == "cloud":
        cloud_run(int(a[1]) if len(a) > 1 else 19800)
        return
    if cmd == "stop":
        os.makedirs(HOME, exist_ok=True)
        open(STOP, "w").write(now().isoformat())
        log("stop")
        print("⛔ 비상 정지 켰어요. 자동 매매·진짜 주문이 모두 멈춥니다. 풀려면: resume")
        return
    if cmd == "resume":
        if os.path.exists(STOP):
            os.remove(STOP)
        log("resume")
        print("비상 정지를 풀었어요.")
        return
    if cmd == "log":
        try:
            lines = open(LOG, encoding="utf-8").read().splitlines()[-20:]
        except FileNotFoundError:
            lines = []
        print("\n".join(lines) or "기록 없음")
        return
    if cmd == "kiwoom-keys":
        # 키움 사이트에서 내려받은 App Key / App Secret 파일을 찾아 설정에 넣음 (키는 화면에 앞 4자리만 보여 줌)
        import glob, re
        if not os.path.exists(CFG):
            os.makedirs(HOME, exist_ok=True)
            os.chmod(HOME, 0o700)
            save(CFG, DEFAULT)
        dl = a[1] if len(a) > 1 else os.path.expanduser("~/Downloads")
        fs = [f for f in glob.glob(os.path.join(dl, "*")) if os.path.isfile(f) and time.time() - os.path.getmtime(f) < 6 * 3600
              and os.path.getsize(f) < 20000 and not f.endswith((".pkg", ".dmg", ".zip", ".pdf", ".png", ".jpg"))]
        fs.sort(key=os.path.getmtime, reverse=True)
        def tok(f):
            try:
                t = open(f, encoding="utf-8", errors="ignore").read()
            except Exception:
                return None
            m = sorted(re.findall(r"[A-Za-z0-9_\-]{20,}", t), key=len, reverse=True)
            return m[0] if m else None
        app = sec = None
        cand = [(f, tok(f)) for f in fs[:10]]
        cand = [(f, k) for f, k in cand if k]
        for f, k in cand:
            n = os.path.basename(f).lower()
            if sec is None and ("sec" in n or "시크릿" in n):
                sec = (f, k)
            elif app is None and ("app" in n or "앱" in n):
                app = (f, k)
        if (app is None or sec is None) and len(cand) >= 2:
            older, newer = sorted(cand[:2], key=lambda x: os.path.getmtime(x[0]))
            app, sec = app or older, sec or newer
        if not app or not sec or app[1] == sec[1]:
            sys.exit("다운로드 폴더에서 키 파일 두 개를 못 찾았어요. 찾은 파일: " + ", ".join(os.path.basename(f) for f, _ in cand))
        c = cfg()
        c["stock_broker"] = "kiwoom"
        c["kiwoom"].update({"app_key": app[1], "secret_key": sec[1], "mock": False})
        save(CFG, c)
        os.chmod(CFG, 0o600)
        try:
            os.remove(KW_TOKEN)
        except FileNotFoundError:
            pass
        print("키움 키 넣었어요 (실전 서버) — App Key %s… (%s) · Secret %s… (%s)" % (app[1][:4], os.path.basename(app[0]), sec[1][:4], os.path.basename(sec[0])))
        print("확인: python3 %s check" % sys.argv[0])
        return
    if cmd == "limits":
        c = cfg()
        if len(a) > 1 and a[1] == "off":
            c["limits"].update({"allow": ["*"], "max_order_krw": 0, "max_daily_krw": 0, "max_daily_loss_pct": 0})
            print("한도 없앰: 모든 종목 · 1회/하루 금액 제한 없음 · 손실 한도 없음")
        else:
            print(json.dumps(c["limits"], ensure_ascii=False))
        save(CFG, c)
        log("limits", v=c["limits"])
        return
    if cmd == "live":
        c = cfg()
        on = len(a) > 1 and a[1] == "on"
        c["live"] = on
        save(CFG, c)
        log("live", on=on)
        print("진짜 주문:", "🔴 켬 (serve/run 을 BARUNMOM_LIVE=YES 로 실행할 때만 나가요)" if on else "📝 끔 (연습만)")
        return
    c = cfg()
    if cmd == "status":
        ok, why = live_ok(c)
        s = day_state()
        L = c["limits"]
        print("주식 모드:", "🔴 실전 (진짜 주문 나감)" if ok else "📝 연습 — " + ", ".join(why))
        cok, cwhy = live_ok(c, "KRW-BTC")
        print("코인(업비트) 모드:", "🔴 실전 (진짜 돈)" if cok else "📝 연습 — " + ", ".join(cwhy))
        bk = "키움증권" if st_kiwoom(c) else "한국투자증권"
        mk = (c["kiwoom"] if st_kiwoom(c) else c["kis"]).get("mock", True)
        print("업비트 키:", "있음" if c["upbit"]["access_key"] else "없음", "· 주식(%s) 키:" % bk, "있음" if st_has_key(c) else "없음",
              "(%s)" % ("모의투자 서버" if mk else "실전 서버"))
        W = lambda v: format(v, ",") + "원" if v and v > 0 else "제한 없음"
        print("한도: 1회 %s · 하루 %s · 하루 손실 %s · 종목 %s" % (W(L["max_order_krw"]), W(L["max_daily_krw"]), ("%.1f%%" % L["max_daily_loss_pct"]) if L["max_daily_loss_pct"] > 0 else "제한 없음", "전부" if (not L["allow"] or "*" in L["allow"]) else ", ".join(L["allow"])))
        print("오늘 산 금액: %s원 · 오늘 손익: %s원" % (format(int(s["spent"]), ","), format(int(s.get("pnl", 0)), ",")))
        print("자동 매매:", "켜짐" if c["bot"].get("on") else "꺼짐", c["bot"]["symbol"], c["bot"]["strategy"])
        return
    if cmd == "check":
        if c["upbit"]["access_key"]:
            try:
                acc = upbit_accounts(c)
                print("업비트 OK — 자산 %d종" % len(acc))
            except Exception as e:
                print("업비트 실패:", e)
        if c["kiwoom"]["app_key"]:
            try:
                bal = kw_balance(c)
                print("키움증권 OK (%s) — 보유 종목 %d개 · 추정 자산 %s원" % ("모의투자" if c["kiwoom"].get("mock", True) else "실전",
                      len(bal.get("acnt_evlt_remn_indv_tot", [])), format(int(kw_num(bal.get("prsm_dpst_aset_amt", 0))), ",")))
            except Exception as e:
                print("키움증권 실패:", e)
        if c["kis"]["app_key"]:
            try:
                bal = kis_balance(c)
                print("한국투자증권 OK — 보유 종목 %d개" % len(bal.get("output1", [])))
            except Exception as e:
                print("한국투자증권 실패:", e)
        return
    if cmd == "price":
        sym = a[1].upper()
        print(sym, format(upbit_price(sym) if is_coin(sym) else st_price(c, sym), ","), "원")
        return
    if cmd in ("buy", "sell"):
        if len(a) < 3:
            sys.exit("예: buy KRW-BTC 10000  /  sell 005930 all")
        order(c, a[1], cmd, a[2] if a[2] == "all" else a[2])
        return
    if cmd == "run":
        run(c)
        return
    if cmd == "serve":
        serve(int(a[1]) if len(a) > 1 else 8787)
        return
    sys.exit("모르는 명령: " + cmd + " (help 로 목록 보기)")


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except KeyboardInterrupt:
        print("\n멈췄어요.")
    except RuntimeError as e:
        sys.exit("오류: %s" % e)
