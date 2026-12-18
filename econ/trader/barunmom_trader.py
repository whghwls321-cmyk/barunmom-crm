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
    r = http("GET", UPBIT + "/v1/ticker?markets=" + urllib.parse.quote(sym))
    return float(r[0]["trade_price"])


def upbit_candles(sym, minutes=60, count=200):
    unit = "days" if minutes >= 1440 else "minutes/%d" % minutes
    r = http("GET", UPBIT + "/v1/candles/%s?market=%s&count=%d" % (unit, urllib.parse.quote(sym), count))
    return [float(x["trade_price"]) for x in reversed(r)]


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
    return kw_num(kw_post(c, "ka10001", "/api/dostk/stkinfo", {"stk_cd": code}).get("cur_prc"))


def kw_daily(c, code):
    r = kw_post(c, "ka10081", "/api/dostk/chart", {"stk_cd": code, "base_dt": now().strftime("%Y%m%d"), "upd_stkpc_tp": "1"})
    rows = sorted(r.get("stk_dt_pole_chart_qry", []), key=lambda x: x.get("dt", ""))
    return [kw_num(x["cur_prc"]) for x in rows]


def kw_balance(c):
    return kw_post(c, "kt00018", "/api/dostk/acnt", {"qry_tp": "1", "dmst_stex_tp": "KRX"})


def kw_holding(c, code):
    for x in kw_balance(c).get("acnt_evlt_remn_indv_tot", []):
        if str(x.get("stk_cd", ""))[-6:] == code:
            return int(kw_num(x.get("trde_able_qty", x.get("rmnd_qty", 0)))), kw_num(x.get("pur_pric", 0))
    return 0, 0.0


def kw_order(c, code, side, qty, price=None):
    """price 없으면 시장가(trde_tp 3), 있으면 지정가(보통, trde_tp 0)"""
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
    r = kw_post(c, "ka10004", "/api/dostk/mrkcond", {"stk_cd": code})
    k = lambda side, i, t: ("%s_fpr_%s" % (side, t)) if i == 1 else ("%s_%dth_pre_%s" % (side, i, t))
    ask = [[kw_num(r.get(k("sel", i, "bid"))), kw_num(r.get(k("sel", i, "req")))] for i in range(1, 11)]
    bid = [[kw_num(r.get(k("buy", i, "bid"))), kw_num(r.get(k("buy", i, "req")))] for i in range(1, 11)]
    return {"ask": ask, "bid": bid, "tsel": kw_num(r.get("tot_sel_req")), "tbuy": kw_num(r.get("tot_buy_req")), "tm": r.get("bid_req_base_tm", "")}


def kw_chart(c, code, tf="d"):
    """차트: tf = d(일) w(주) m(월) y(년), 분(1,3,5,10,15,30,45,60), 틱(t1,t3,t5,t10,t30) -> [시간, 시가, 고가, 저가, 종가, 거래량]"""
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


def screen(c, cond, live=True, limit=60):
    """조건 검색: 1단계 전체 종목(어제 종가·시가총액)으로 거르고, 2단계 남은 것만 지금 시세로 확인"""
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
    return kw_post(c, "kt10003", "/api/dostk/ordr", {"dmst_stex_tp": "KRX", "orig_ord_no": str(ord_no), "stk_cd": code, "cncl_qty": str(int(qty))})


def kw_modify(c, ord_no, code, price, qty=0):
    return kw_post(c, "kt10002", "/api/dostk/ordr", {"dmst_stex_tp": "KRX", "orig_ord_no": str(ord_no), "stk_cd": code,
                                                    "mdfy_qty": str(int(qty)), "mdfy_uv": str(int(price)), "mdfy_cond_uv": ""})


# 주식 증권사 고르기: config.json "stock_broker" 가 "kiwoom"(기본) 또는 "kis"
def st_kiwoom(c):
    return c.get("stock_broker", "kiwoom") == "kiwoom"


def st_price(c, code):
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


def paper_fill(sym, side, qty, px, why, name=""):
    """연습 주문을 연습 계좌에 체결. 돈·수량이 모자라면 가능한 만큼만, 0이면 None"""
    with _PAPER_LOCK:
        p = paper_get()
        pos = p["pos"].get(sym)
        if side == "buy":
            fee = 0.00015
            qty = min(qty, int(p["cash"] // (px * (1 + fee)))) if px else 0
            if qty <= 0:
                return None
            cost = qty * px * (1 + fee)
            p["cash"] -= cost
            if pos:
                pos["avg"] = (pos["avg"] * pos["qty"] + qty * px) / (pos["qty"] + qty)
                pos["qty"] += qty
            else:
                p["pos"][sym] = {"qty": qty, "avg": px, "name": name, "t": now().isoformat()}
            pl = None
        else:
            have = pos["qty"] if pos else 0
            qty = min(qty, have)
            if qty <= 0:
                return None
            got = qty * px * (1 - 0.00015 - 0.0018)
            pl = got - qty * pos["avg"]
            p["cash"] += got
            pos["qty"] -= qty
            if pos["qty"] <= 0:
                del p["pos"][sym]
        p["hist"].insert(0, {"t": now().isoformat(), "sym": sym, "name": name or (pos or {}).get("name", ""), "side": side, "qty": qty, "px": px, "pl": None if pl is None else round(pl), "why": why})
        p["hist"] = p["hist"][:300]
        save(PAPER, p)
        return qty


def paper_view(c):
    p = paper_get()
    ev = 0
    rows = []
    for code, x in p["pos"].items():
        try:
            cur = st_price(c, code)
        except Exception:
            cur = x["avg"]
        ev += cur * x["qty"]
        rows.append({"code": code, "name": x.get("name", ""), "qty": x["qty"], "avg": x["avg"], "cur": cur, "eval": cur * x["qty"], "pl": (cur - x["avg"]) * x["qty"], "rt": (cur / x["avg"] - 1) * 100 if x["avg"] else 0})
    tot = p["cash"] + ev
    return {"start": p["start"], "cash": p["cash"], "eval": ev, "total": tot, "pl": tot - p["start"], "rt": (tot / p["start"] - 1) * 100 if p["start"] else 0, "rows": rows, "hist": p["hist"][:50], "t": p["t"]}


# ---------- 주문 ----------
def order(c, sym, side, amount, why="수동", price=None):
    """amount: 코인 buy=원, 코인 sell=수량 또는 'all', 주식=주 수 또는 'all'"""
    sym = sym.upper()
    coin = is_coin(sym)
    if os.path.exists(STOP) and why != "수동":
        return log("blocked", sym=sym, side=side, why="비상 정지 중")
    px = upbit_price(sym) if coin else st_price(c, sym)
    ok, why_not = live_ok(c, sym)
    if coin:
        if side == "buy":
            krw = float(amount)
            qty = krw / px
        else:
            have = upbit_holding(c, sym)[0] if ok or c["upbit"]["access_key"] else 0
            qty = have if amount == "all" else float(amount)
            krw = qty * px
    else:
        if amount == "all":
            qty = (st_holding(c, sym)[0] if ok else paper_get()["pos"].get(sym, {}).get("qty", 0))
        else:
            qty = int(amount)
        if price:
            px = float(price)
        krw = qty * px
    if krw <= 0:
        return log("skip", sym=sym, side=side, why="수량 0")
    bad = check_limits(c, sym, krw, side)
    if bad:
        print("⛔ 주문 막음:", bad)
        return log("blocked", sym=sym, side=side, krw=round(krw), why=bad)
    if not ok:
        if not coin:
            nm = ""
            try:
                nm = next((x["name"] for x in load(STOCKS, {}).get("list", []) if x["code"] == sym), "")
            except Exception:
                pass
            got = paper_fill(sym, side, int(qty), px, why, nm)
            if not got:
                return log("skip", sym=sym, side=side, why="연습 계좌에 돈이 모자라요" if side == "buy" else "연습 계좌에 그 주식이 없어요")
            qty = got
            krw = qty * px
        rec = log("paper", sym=sym, side=side, price=px, qty=qty, krw=round(krw), reason=why, not_live=why_not)
        print("📝 연습 주문(진짜로 안 보냄): %s %s %s원 — 이유: %s" % (sym, "사기" if side == "buy" else "팔기", format(round(krw), ","), ", ".join(why_not)))
    else:
        res = upbit_order(c, sym, side, krw=krw, volume=qty) if coin else st_order(c, sym, side, qty, price)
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
    if not coin and not market_open():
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
        r = order(c, sym, "buy", amt if coin else max(1, int(amt // px)), "자동:" + why)
        act = "buy:" + r.get("kind", "")
        if r.get("kind") in ("paper", "LIVE"):
            bt["pos"] = {"px": px, "qty": r["qty"], "t": now().isoformat(), "live": r["kind"] == "LIVE"}
    elif not want and pos:
        r = order(c, sym, "sell", pos["qty"] if coin else int(pos["qty"]), "자동:" + why)
        act = "sell:" + r.get("kind", "")
        if r.get("kind") in ("paper", "LIVE"):
            pl = (px - pos["px"]) * pos["qty"]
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


def sc_tick(c, sc):
    """1분마다: 갖고 있는 것 익절/손절 → 빈자리 있으면 조건 검색해서 사기"""
    t = now()
    sc.setdefault("pool", float(sc.get("budget", 0)))
    sc.setdefault("saved", 0.0)
    sc.setdefault("held", {})
    sc.setdefault("hist", [])
    sc.setdefault("cool", {})
    if not market_open():
        sc["last"] = {"t": t.isoformat(), "why": "장 시간이 아니에요 (평일 9:00~15:20)"}
        return
    tp, sl, sv = float(sc.get("tp") or 0), float(sc.get("sl") or 0), float(sc.get("save_pct") or 0)
    hm = t.hour * 60 + t.minute
    win_ok = True
    if float(sc.get("win_to") or 0):
        win_ok = float(sc.get("win_from") or 540) <= hm < float(sc["win_to"])
    days = sc.get("days") or ""
    if days and str(t.weekday()) not in str(days):
        win_ok = False
    msgs = []
    for code, h in list(sc["held"].items()):
        try:
            px = kw_quote(c, code)["px"]
        except Exception as e:
            msgs.append("%s 시세 오류" % h.get("name", code))
            continue
        h["now"] = px
        why = None
        be = float(sc.get("be_pct") or 0)
        if be:
            h["peak"] = max(h.get("peak", h["px"]), px)
            if h["peak"] >= h["px"] * (1 + be / 100):
                st = max(h["px"] * 1.0005, h["peak"] * (1 - (sl or be) / 100))
                h["stop"] = max(h.get("stop", 0), st)
        if float(sc.get("split") or 0) and not h.get("half") and sl and px >= h["px"] * (1 + sl / 100) and int(h["qty"]) >= 2:
            hq = int(h["qty"]) // 2
            r = order(c, code, "sell", hq, "검색기 %s: 1R 절반 익절" % sc.get("name", ""))
            if r.get("kind") in ("paper", "LIVE"):
                got = hq * px; part = h["cost"] * hq / h["qty"]; pl = got - part; keep = pl * sv / 100 if pl > 0 else 0
                sc["saved"] += keep; sc["pool"] += got - keep; sc["pl"] = sc.get("pl", 0) + pl
                sc["hist"].insert(0, {"t": t.isoformat(), "code": code, "name": h.get("name"), "qty": hq, "buy": h["px"], "sell": px, "bt": h.get("t"), "pl": round(pl), "saved": round(keep), "why": "1R 절반 익절", "live": r.get("kind") == "LIVE"})
                h["qty"] -= hq; h["cost"] -= part; h["half"] = True; h["stop"] = max(h.get("stop", 0), h["px"] * 1.0005)
                msgs.append("%s 절반 익절 · 나머지 손절을 본전으로" % h.get("name", code))
        if h.get("stop") and px <= h["stop"]:
            why = "이익 잠금 %.2f%%" % ((px / h["px"] - 1) * 100)
        elif tp and px >= h["px"] * (1 + tp / 100):
            why = "익절 +%.2f%%" % ((px / h["px"] - 1) * 100)
        elif sl and px <= h["px"] * (1 - sl / 100):
            why = "손절 %.2f%%" % ((px / h["px"] - 1) * 100)
        if not why:
            continue
        r = order(c, code, "sell", int(h["qty"]), "검색기 %s: %s" % (sc.get("name", ""), why))
        if r.get("kind") not in ("paper", "LIVE"):
            msgs.append("%s 팔기 막힘: %s" % (h.get("name", code), r.get("why", r.get("kind"))))
            continue
        got = h["qty"] * px
        pl = got - h["cost"]
        keep = pl * sv / 100 if pl > 0 else 0
        sc["saved"] += keep
        sc["pool"] += got - keep
        sc["pl"] = sc.get("pl", 0) + pl
        sc["n"] = sc.get("n", 0) + 1
        sc["hist"].insert(0, {"t": t.isoformat(), "code": code, "name": h.get("name"), "qty": h["qty"], "buy": h["px"], "sell": px, "bt": h.get("t"),
                              "pl": round(pl), "saved": round(keep), "why": why, "live": r.get("kind") == "LIVE"})
        sc["hist"] = sc["hist"][:200]
        sc["cool"][code] = time.time() + float(sc.get("cool_min", 30)) * 60
        del sc["held"][code]
        msgs.append("%s %s · %s원 · 떼어 둠 %s원" % (h.get("name", code), why, format(round(pl), "+,"), format(round(keep), ",")))
    maxn = int(sc.get("maxn") or 5)
    every = float(sc.get("scan_min", 3)) * 60
    today = t.strftime("%Y-%m-%d")
    dpl = sum(x.get("pl", 0) for x in sc["hist"] if str(x.get("t", "")).startswith(today))
    dn = sum(1 for x in sc["hist"] if str(x.get("bt") or "").startswith(today)) + sum(1 for h in sc["held"].values() if str(h.get("t", "")).startswith(today))
    base = float(sc.get("budget") or 0) or 1
    stop_why = None
    if float(sc.get("day_loss") or 0) and dpl <= -base * float(sc["day_loss"]) / 100:
        stop_why = "하루 손실 한도 %s%% 닿음 → 오늘은 새로 안 삼" % sc["day_loss"]
    elif float(sc.get("day_goal") or 0) and dpl >= base * float(sc["day_goal"]) / 100:
        stop_why = "하루 목표 %s%% 달성 → 오늘은 새로 안 삼" % sc["day_goal"]
    elif int(sc.get("day_max") or 0) and dn >= int(sc["day_max"]):
        stop_why = "오늘 %d번 샀음 (하루 최대) → 새로 안 삼" % dn
    if not stop_why and not win_ok:
        stop_why = "정한 거래 시간·요일이 아니라 새로 안 삼"
    if stop_why:
        msgs.append(stop_why)
    if not stop_why and len(sc["held"]) < maxn and time.time() - sc.get("_scan", 0) >= every:
        sc["_scan"] = time.time()
        found, total = screen(c, sc.get("cond", {}), live=True, limit=30)
        sc["found"] = [{"code": x["code"], "name": x["name"], "px": x["px"], "ch": x.get("ch")} for x in found[:30]]
        for x in found:
            if len(sc["held"]) >= maxn:
                break
            code = x["code"]
            if code in sc["held"] or sc["cool"].get(code, 0) > time.time():
                continue
            per = float(sc.get("per") or 0) or sc["pool"] / max(1, maxn - len(sc["held"]))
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
            qty = int(per // px) if px else 0
            if qty < 1:
                continue
            r = order(c, code, "buy", qty, "검색기 %s: 조건 맞음" % sc.get("name", ""))
            if r.get("kind") not in ("paper", "LIVE"):
                msgs.append("%s 사기 막힘: %s" % (x["name"], r.get("why", r.get("kind"))))
                continue
            bpx = r.get("price") or px
            sc["held"][code] = {"name": x["name"], "px": bpx, "qty": qty, "cost": qty * bpx, "t": t.isoformat(), "live": r.get("kind") == "LIVE"}
            sc["pool"] -= qty * bpx
            msgs.append("%s %d주 삼 (%s원)" % (x["name"], qty, format(round(qty * bpx), ",")))
        msgs.insert(0, "조건 맞는 종목 %d개" % len(found))
    sc["last"] = {"t": t.isoformat(), "why": " · ".join(msgs) or "변화 없음"}


def sc_loop():
    while True:
        try:
            if not os.path.exists(STOP):
                c = cfg()
                with _BL:
                    ss = sc_load()
                for sc in ss:
                    if sc.get("on"):
                        try:
                            sc_tick(c, sc)
                        except Exception as e:
                            sc["last"] = {"t": now().isoformat(), "why": "오류: " + str(e)[:200]}
                            log("error", screener=sc.get("id"), why=str(e)[:300])
                with _BL:
                    cur = {x.get("id"): x for x in sc_load()}
                    for sc in ss:
                        if sc.get("id") in cur:
                            # 화면에서 그 사이 바꾼 설정(on, 조건)은 살리고, 돈·보유 상태만 엔진 값으로
                            keep = cur[sc["id"]]
                            for k in ("pool", "saved", "held", "hist", "cool", "pl", "n", "last", "found", "_scan"):
                                if k in sc:
                                    keep[k] = sc[k]
                    save(SCREENERS, list(cur.values()))
        except Exception as e:
            log("error", why="sc_loop " + str(e)[:300])
        time.sleep(60)



# ---------- 경제 프로그램 화면과 잇기 (맥북 안에서만) ----------
# python3 barunmom_trader.py serve  → http://127.0.0.1:8787 (이 맥북 안에서만 열림)
# 경제 프로그램 페이지(github.io)만 부를 수 있고, 주문은 위와 똑같이 연습/실전 조건·한도를 그대로 거침.
ALLOW_ORIGINS = ("https://whghwls321-cmyk.github.io", "http://localhost:8765", "http://127.0.0.1:8765")


def serve(port=8787):
    import http.server

    class H(http.server.BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _ok_origin(self):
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
                self.send_header("Access-Control-Allow-Headers", "Content-Type")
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
                                        "paper_spent": s.get("paper_spent", 0), "stop": os.path.exists(STOP), "ip": my_ip(), "ip_err": dict(KW_IPERR)})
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
            if self.path.startswith("/account"):
                try:
                    if not st_kiwoom(c) or not st_has_key(c):
                        return self._send(200, {"ok": False, "err": "키움 키 없음"})
                    a = kw_account(c)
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
            if self.path.startswith("/screeners"):
                return self._send(200, {"ok": True, "list": sc_load(), "open": market_open()})
            if self.path.startswith("/orders"):
                try:
                    if not st_kiwoom(c) or not st_has_key(c):
                        return self._send(200, {"ok": False, "err": "키움 키 없음"})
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
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), H)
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
