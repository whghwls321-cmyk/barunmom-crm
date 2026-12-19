#!/usr/bin/env python3
"""거시 판단 엔진 (연습 전용, 진짜 돈 없음)
금리·환율·유가·경기(구리/금)·신용·주식 추세·부동산 선행 신호를 보고
"이럴 때 보편적으로 이런 자산이 다음에 올랐다"를 5년 일봉으로 검증한 뒤,
연습 계좌 1억 원으로 주식·채권·리츠(부동산)·현물을 섞어 사고(20거래일 보유) 결과를 기록한다.
결과: econ/fc/macro.json (화면 🧭 오늘의 판단 · 🔮 예측 검증 탭이 읽음)
시세: 야후 공개 차트(키 없음). 투자 권유 아님."""
import json, os, sys, time, math, re, datetime as dt, urllib.request, urllib.parse

OUT = sys.argv[1] if len(sys.argv) > 1 else "econ/fc/macro.json"
SIG = "econ/re/signals.js"
UA = "econ-program-macro/1.0 (practice only)"
KST = dt.timezone(dt.timedelta(hours=9))
START = 100_000_000  # 연습 돈 1억 원
HOLD = 20            # 20거래일(약 한 달) 보유 후 채점
SLOT = 0.12          # 예측 하나에 연습 돈 12%

# 종목: 코드 → (이름, 자산 종류, 통화)
U = {
 "005930": ("삼성전자", "주식", "KRW"), "000660": ("SK하이닉스", "주식", "KRW"), "005380": ("현대차", "주식", "KRW"),
 "105560": ("KB금융", "주식", "KRW"), "055550": ("신한지주", "주식", "KRW"), "010950": ("S-Oil", "주식", "KRW"),
 "003490": ("대한항공", "주식", "KRW"), "005490": ("POSCO홀딩스", "주식", "KRW"), "000720": ("현대건설", "주식", "KRW"),
 "006360": ("GS건설", "주식", "KRW"), "035420": ("NAVER", "주식", "KRW"), "017670": ("SK텔레콤", "주식", "KRW"),
 "069500": ("KODEX 200", "주식", "KRW"), "QQQ": ("나스닥100 ETF", "주식", "USD"), "XLE": ("미국 에너지 ETF", "주식", "USD"),
 "XLF": ("미국 금융 ETF", "주식", "USD"), "XLU": ("미국 유틸리티 ETF", "주식", "USD"), "XLI": ("미국 산업재 ETF", "주식", "USD"),
 "SHY": ("미국 1~3년 국채", "채권", "USD"), "IEF": ("미국 7~10년 국채", "채권", "USD"), "TLT": ("미국 20년+ 국채", "채권", "USD"),
 "153130": ("KODEX 단기채권", "채권", "KRW"), "148070": ("KOSEF 국고채10년", "채권", "KRW"), "114260": ("KODEX 국고채3년", "채권", "KRW"),
 "VNQ": ("미국 리츠 ETF", "부동산", "USD"), "329200": ("TIGER 리츠부동산인프라", "부동산", "KRW"),
 "GLD": ("금 ETF", "현물", "USD"), "SLV": ("은 ETF", "현물", "USD"), "USO": ("원유 ETF", "현물", "USD"),
 "CPER": ("구리 ETF", "현물", "USD"), "DBA": ("농산물 ETF", "현물", "USD"),
}
IND = {"^TNX": "미국 10년 금리", "^IRX": "미국 3개월 금리", "KRW=X": "원/달러", "CL=F": "원유", "HG=F": "구리", "GC=F": "금",
       "HYG": "하이일드 채권", "LQD": "우량 회사채", "^KS11": "코스피", "^GSPC": "S&P500"}

# 규칙: id, 이름, 파급 경로, 산 것
RULES = [
 ("rates_down", "📉 금리 내림세", ["미국 10년 금리 ↓", "채권값 ↑", "대출 이자 ↓", "집값·리츠 ↑", "성장주 ↑"], ["TLT", "148070", "VNQ", "329200", "QQQ", "035420"]),
 ("rates_up", "📈 금리 오름세", ["금리 ↑", "은행 이자 마진 ↑", "장기채값 ↓", "단기채로 피신"], ["105560", "055550", "XLF", "SHY", "153130"]),
 ("krw_weak", "💸 원화 약세(달러 강세)", ["원/달러 ↑", "수출 기업 원화 매출 ↑", "달러 자산 원화값 ↑"], ["005930", "000660", "005380", "QQQ", "GLD"]),
 ("krw_strong", "💪 원화 강세", ["원/달러 ↓", "수입 원가 ↓", "항공·통신·내수 ↑"], ["003490", "017670", "114260"]),
 ("oil_up", "🛢 유가 급등", ["유가 ↑", "정유·에너지 이익 ↑", "물가 ↑", "금리 ↑ 걱정"], ["010950", "XLE", "USO"]),
 ("oil_down", "⛽ 유가 급락", ["유가 ↓", "항공 연료비 ↓", "물가 ↓", "금리 ↓ 기대"], ["003490", "IEF"]),
 ("cyc_up", "🏭 경기 확장(구리/금 ↑)", ["구리가 금보다 강함 = 공장이 바쁨", "철강·산업재 ↑", "원자재 ↑"], ["005490", "XLI", "CPER"]),
 ("cyc_down", "🛡 경기 둔화(구리/금 ↓)", ["금이 구리보다 강함 = 불안", "방어주·금·국채 ↑"], ["XLU", "017670", "GLD", "IEF"]),
 ("credit", "⚠️ 신용 불안", ["하이일드 채권이 우량채보다 약함", "위험 회피", "국채·금 ↑"], ["IEF", "148070", "GLD"]),
 ("risk_on", "🚀 한국 주식 상승 추세", ["코스피 60일선 위 + 한 달 상승", "외국인 돈 유입", "대형주·반도체 계속 ↑"], ["069500", "005930", "000660"]),
 ("re_boom", "🏗 개발 확정 소식 몰림", ["철도·정비·택지 확정/착공 고시 ↑", "건설 수주 ↑", "건설주·리츠 ↑"], ["000720", "006360", "329200"]),
]


def get(code, rng="5y", itv="1d"):
    sym = code + ".KS" if code.isdigit() else code
    u = "https://query1.finance.yahoo.com/v8/finance/chart/%s?range=%s&interval=%s" % (urllib.parse.quote(sym), rng, itv)
    for k in range(3):
        try:
            r = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=20).read())
            res = r["chart"]["result"][0]
            cl = res["indicators"]["quote"][0]["close"]
            out = {}
            for t, c in zip(res.get("timestamp") or [], cl):
                if c is not None:
                    out[dt.datetime.fromtimestamp(t, KST).strftime("%Y-%m-%d")] = c
            m = res.get("meta") or {}
            return out, m.get("regularMarketPrice")
        except Exception as e:
            err = e
            time.sleep(1 + k)
    print("fail", code, err)
    return {}, None


def ffill(series, days):
    o, last = [], None
    for d in days:
        last = series.get(d, last)
        o.append(last)
    return o


def chg(a, i, n, pct=True):
    if i - n < 0 or a[i] is None or a[i - n] is None or not a[i - n]:
        return None
    return (a[i] / a[i - n] - 1) * 100 if pct else a[i] - a[i - n]


def main():
    now = dt.datetime.now(KST)
    today = now.strftime("%Y-%m-%d")
    try:
        S = json.load(open(OUT))
    except Exception:
        S = {}
    S.setdefault("cash", START); S.setdefault("open", []); S.setdefault("closed", []); S.setdefault("eq", []); S.setdefault("start", today)

    raw, live = {}, {}
    for c in list(U) + list(IND):
        raw[c], live[c] = get(c)
        time.sleep(0.25)
    days = sorted(set(raw["^KS11"]) | set(raw["^GSPC"]))
    days = [d for d in days if d >= (now - dt.timedelta(days=365 * 5)).strftime("%Y-%m-%d")]
    A = {c: ffill(raw[c], days) for c in raw}
    fx = A["KRW=X"]
    def krw(c, i):  # 원화 값
        v = A[c][i]
        if v is None: return None
        return v * fx[i] if U.get(c, ("", "", "KRW"))[2] == "USD" and fx[i] else v

    # 부동산 선행 신호(최근 7일, 확정·착공·예타, 교통·정비·공급)
    re_n = 0
    try:
        t = open(SIG).read(); j = json.loads(t[t.index("{"):t.rindex("}") + 1])
        cut = (now - dt.timedelta(days=7)).strftime("%Y-%m-%d")
        re_n = sum(1 for x in j.get("items", []) if x.get("d", "") >= cut and x.get("st") in ("확정", "착공", "예타") and x.get("k") in ("교통", "정비", "공급", "산업"))
    except Exception:
        pass

    def signals(i):
        t10 = chg(A["^TNX"], i, 20, False); kr = chg(fx, i, 20); oil = chg(A["CL=F"], i, 20)
        cg = None
        if i >= 20 and all(A[k][i] and A[k][i - 20] for k in ("HG=F", "GC=F")):
            cg = ((A["HG=F"][i] / A["GC=F"][i]) / (A["HG=F"][i - 20] / A["GC=F"][i - 20]) - 1) * 100
        cr = None
        if i >= 20 and all(A[k][i] and A[k][i - 20] for k in ("HYG", "LQD")):
            cr = ((A["HYG"][i] / A["LQD"][i]) / (A["HYG"][i - 20] / A["LQD"][i - 20]) - 1) * 100
        ks = A["^KS11"]; ma = None
        if i >= 60 and all(ks[k] for k in range(i - 59, i + 1)):
            ma = sum(ks[i - 59:i + 1]) / 60
        km = chg(ks, i, 20)
        v = {"t10": t10, "kr": kr, "oil": oil, "cg": cg, "cr": cr, "km": km, "ma": (ks[i] / ma - 1) * 100 if ma else None}
        on = {
         "rates_down": t10 is not None and t10 <= -0.15, "rates_up": t10 is not None and t10 >= 0.15,
         "krw_weak": kr is not None and kr >= 1.5, "krw_strong": kr is not None and kr <= -1.5,
         "oil_up": oil is not None and oil >= 8, "oil_down": oil is not None and oil <= -8,
         "cyc_up": cg is not None and cg >= 4, "cyc_down": cg is not None and cg <= -4,
         "credit": cr is not None and cr <= -1.5, "risk_on": ma is not None and ks[i] > ma and (km or 0) > 2,
         "re_boom": False,
        }
        return on, v

    # 과거 검증: 신호 켜진 날(5일 간격) 20거래일 뒤 수익률(원화, 같은 비중) vs 코스피
    bt = {}
    N = len(days)
    for rid, nm, path, picks in RULES:
        rs, bs, last = [], [], -99
        for i in range(60, N - HOLD):
            if i - last < 5: continue
            on, _ = signals(i)
            if not on.get(rid): continue
            last = i
            r = []
            for c in picks:
                a, b = krw(c, i), krw(c, i + HOLD)
                if a and b: r.append((b / a - 1) * 100)
            if r:
                rs.append(sum(r) / len(r))
                k0, k1 = A["^KS11"][i], A["^KS11"][i + HOLD]
                if k0 and k1: bs.append((k1 / k0 - 1) * 100)
        if rs:
            s = sorted(rs)
            q = lambda p: s[min(len(s) - 1, max(0, int(round(p * (len(s) - 1)))))]
            bt[rid] = {"n": len(rs), "avg": round(sum(rs) / len(rs), 2), "p25": round(q(.25), 2), "p75": round(q(.75), 2),
                       "win": round(sum(1 for x in rs if x > 0) / len(rs) * 100, 1), "bench": round(sum(bs) / len(bs), 2) if bs else None}
        else:
            bt[rid] = {"n": 0}

    i = N - 1
    on, val = signals(i)
    on["re_boom"] = re_n >= 6
    px = {c: (live[c] if live.get(c) else A[c][i]) for c in A}
    def pkrw(c):
        v = px.get(c)
        if v is None: return None
        return v * px["KRW=X"] if U.get(c, ("", "", "KRW"))[2] == "USD" else v
    fee = lambda c, side: (0.00015 if side == "b" else 0.00215) if c.isdigit() and U[c][1] == "주식" else (0.00015 if c.isdigit() else 0.0025)

    # 1) 기간 끝난 예측 채점·팔기
    keep = []
    for p in S["open"]:
        if today >= p["end"]:
            got = 0; parts = []
            for h in p["hold"]:
                cur = pkrw(h["c"]) or h["px"]
                v = h["q"] * cur * (1 - fee(h["c"], "s")); got += v
                parts.append({"c": h["c"], "r": round((cur / h["px"] - 1) * 100, 2)})
            S["cash"] += got
            ret = (got / p["cost"] - 1) * 100
            k0, k1 = p.get("k0"), px.get("^KS11")
            p.update(done=today, ret=round(ret, 2), parts=parts, hit=ret > 0, inrng=p["exp"]["p25"] <= ret <= p["exp"]["p75"] if p["exp"].get("n") else None,
                     bench=round((k1 / k0 - 1) * 100, 2) if k0 and k1 else None)
            S["closed"].append(p)
        else:
            keep.append(p)
    S["open"] = keep

    # 2) 오늘 켜진 신호 → 과거에 통했던 것만 연습으로 사기(같은 규칙은 열린 동안 다시 안 삼)
    opened = {p["rule"] for p in S["open"]}
    eq_now = S["cash"] + sum(h["q"] * (pkrw(h["c"]) or h["px"]) for p in S["open"] for h in p["hold"])
    for rid, nm, path, picks in RULES:
        b = bt.get(rid, {})
        good = (b.get("n", 0) >= 8 and b.get("avg", 0) > 0.3 and b.get("win", 0) >= 50) or (rid == "re_boom")
        if not on.get(rid) or rid in opened or not good: continue
        budget = min(S["cash"], eq_now * SLOT)
        if budget < 1_000_000: continue
        hold, cost = [], 0
        per = budget / len(picks)
        for c in picks:
            pr = pkrw(c)
            if not pr: continue
            q = per / (pr * (1 + fee(c, "b")))
            if not c.isdigit(): q = round(q, 4)
            else: q = math.floor(q)
            if q <= 0: continue
            hold.append({"c": c, "q": q, "px": pr}); cost += q * pr * (1 + fee(c, "b"))
        if not hold: continue
        S["cash"] -= cost
        end_i = dt.date.fromisoformat(today) + dt.timedelta(days=28)
        S["open"].append({"id": rid + "-" + today, "rule": rid, "name": nm, "path": path, "date": today, "end": end_i.isoformat(),
                          "hold": hold, "cost": round(cost), "exp": b, "k0": px.get("^KS11"), "why": val})

    # 3) 평가
    eq = S["cash"]; cls = {}
    for p in S["open"]:
        v = 0
        for h in p["hold"]:
            cur = pkrw(h["c"]) or h["px"]; vv = h["q"] * cur; v += vv
            k = U[h["c"]][1]; cls.setdefault(k, [0, 0]); cls[k][0] += vv; cls[k][1] += h["q"] * h["px"]
            h["now"] = round(cur, 4)
        p["val"] = round(v); p["now_ret"] = round((v / p["cost"] - 1) * 100, 2) if p["cost"] else 0
        eq += v
    stamp = now.strftime("%Y-%m-%d %H:%M")
    if not S["eq"] or S["eq"][-1][0][:13] != stamp[:13]:
        S["eq"].append([stamp, round(eq)])
    S["eq"] = S["eq"][-2000:]
    C = S["closed"]
    byc = {}
    for p in C:
        for pt in p.get("parts", []):
            k = U.get(pt["c"], ("", "기타"))[1]; byc.setdefault(k, []).append(pt["r"])
    S["stats"] = {
        "equity": round(eq), "ret": round((eq / START - 1) * 100, 2), "cash": round(S["cash"]),
        "n": len(C), "win": round(sum(1 for p in C if p["hit"]) / len(C) * 100, 1) if C else None,
        "avg": round(sum(p["ret"] for p in C) / len(C), 2) if C else None,
        "beat": round(sum(1 for p in C if p.get("bench") is not None and p["ret"] > p["bench"]) / len(C) * 100, 1) if C else None,
        "inrng": round(sum(1 for p in C if p.get("inrng")) / len(C) * 100, 1) if C else None,
        "by_class_closed": {k: {"n": len(v), "avg": round(sum(v) / len(v), 2), "win": round(sum(1 for x in v if x > 0) / len(v) * 100, 1)} for k, v in byc.items()},
        "by_class_open": {k: {"val": round(a), "ret": round((a / b - 1) * 100, 2) if b else 0} for k, (a, b) in cls.items()},
        "kospi_since": round((px["^KS11"] / S["k_start"] - 1) * 100, 2) if S.get("k_start") and px.get("^KS11") else None,
    }
    S.setdefault("k_start", px.get("^KS11"))

    # 4) 오늘 상황(화면용)
    ind = {}
    for c, nm in IND.items():
        a = A[c]; ind[c] = {"n": nm, "p": px.get(c), "d1": chg(a, i, 1), "m1": chg(a, i, 20, c not in ("^TNX", "^IRX")), "s": [round(x, 4) for x in a[-60:] if x is not None]}
    S["at"] = stamp
    S["ind"] = ind
    S["val"] = {k: (round(v, 3) if v is not None else None) for k, v in val.items()}
    S["re_n"] = re_n
    S["rules"] = [{"id": r, "name": nm, "path": path, "picks": [{"c": c, "n": U[c][0], "k": U[c][1]} for c in picks], "on": bool(on.get(r)), "bt": bt.get(r, {}),
                   "buy": bool(on.get(r)) and ((bt.get(r, {}).get("n", 0) >= 8 and bt.get(r, {}).get("avg", 0) > 0.3 and bt.get(r, {}).get("win", 0) >= 50) or r == "re_boom")} for r, nm, path, picks in RULES]
    S["names"] = {c: [U[c][0], U[c][1]] for c in U}
    S["px"] = {c: round(pkrw(c), 2) for c in U if pkrw(c)}
    S["hist"] = {c: [[d, round(v, 4)] for d, v in list(raw[c].items())[-500:]] for c in U if raw.get(c)}
    S["px_d"] = today
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(S, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    print("ok", stamp, "equity", round(eq), "open", len(S["open"]), "closed", len(C), "on", [r for r in on if on[r]])


if __name__ == "__main__":
    main()
