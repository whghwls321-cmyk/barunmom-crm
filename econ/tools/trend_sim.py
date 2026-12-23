#!/usr/bin/env python3
"""📈 "오를 때 따라 사기"(추세 따라가기) 규칙 지난 자료 시험 (12/23 대표: "시뮬레이션 성과가 왜 항상 그대로냐")
지금 규칙 대부분이 1분봉 "내리면 사기"라 오르는 장에 안 맞고 수수료에 짐 → 1시간 봉으로 오래 들고 가는 추세 규칙을 시험.
코인 = 업비트 공개 1시간 봉(거래 많은 코인 N개 × 약 100일), 미국 = 야후 공개 1시간 봉(정규장, 약 2년).
신호 × 익절 × 손절 × 보유 시간 조합을 numpy로 한 번에 → 앞 70%로 고르고 뒤 30%로 검증 → 수수료·미끄러짐 빼고도 이기고,
"아무 때나 산 것"(기준선)보다도 나은 것만 econ/sim/trend.json에 저장. 서버(barunmom_trader.py trend_adopt)가 통과한 것만 시뮬레이션으로 돌림(진짜 돈 아님).
사용: python3 econ/tools/trend_sim.py econ/sim/trend.json"""
import json, os, sys, time, math, urllib.request, urllib.parse, datetime
import numpy as np

UP = "https://api.upbit.com/v1"
YH = "https://query1.finance.yahoo.com/v8/finance/chart/"
FEES = {"coin": 0.05, "us": 0.25}  # 한쪽 수수료 % (서버 perf.json fees와 같음)
SLIP = 0.05  # 미끄러짐 한쪽 %
US = "NVDA,TQQQ,SOXL,PLTR,INTC,SOFI,F,RIVN,MARA,IONQ,QQQ,SPY,TSLA,AMD,AAPL,MSFT,META,AMZN,GOOGL,AVGO".split(",")
STABLE = {"KRW-USDT", "KRW-USDC", "KRW-USDS", "KRW-DAI", "KRW-USD1"}
TP = [1.0, 2.0, 3.0, 5.0, 8.0, 12.0, 20.0]
SL = [1.0, 2.0, 3.0, 5.0, 8.0]
HS = [6, 12, 24, 48, 72, 120, 168]  # 보유 시간(시간)
HS_D = [72, 120, 240, 480, 960, 1440]  # 일봉: 3·5·10·20·40·60일(시간 단위)
WARM = 250


def get(u, ua="econ-trend"):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": ua}), timeout=20) as r:
                return json.load(r)
        except Exception:
            time.sleep(1 + i * 2)
    return None


def coin_top(n):
    mk = [x["market"] for x in (get(UP + "/market/all") or []) if x["market"].startswith("KRW-") and x["market"] not in STABLE]
    tk = []
    for i in range(0, len(mk), 100):
        tk += get(UP + "/ticker?markets=" + ",".join(mk[i:i + 100])) or []
        time.sleep(0.2)
    tk.sort(key=lambda x: -x.get("acc_trade_price_24h", 0))
    return [x["market"] for x in tk[:n]]


def coin_bars(mk, pages, unit="minutes/60"):
    out, to = [], None
    for _ in range(pages):
        r = get(UP + "/candles/%s?market=%s&count=200" % (unit, mk) + ("&to=" + urllib.parse.quote(to) if to else ""))
        if not r:
            break
        out += r
        to = r[-1]["candle_date_time_utc"].replace("T", " ")
        if len(r) < 200:
            break
        time.sleep(0.15)
    d = {}
    for x in out:
        t = datetime.datetime.strptime(x["candle_date_time_utc"], "%Y-%m-%dT%H:%M:%S").replace(tzinfo=datetime.timezone.utc).timestamp()
        d[t] = (t, x["opening_price"], x["high_price"], x["low_price"], x["trade_price"], x["candle_acc_trade_volume"])
    return np.array([d[k] for k in sorted(d)], dtype=float)


def us_bars(tk, rng="730d", iv="60m"):
    r = get(YH + urllib.parse.quote(tk) + "?range=%s&interval=%s&includePrePost=false" % (rng, iv), ua="Mozilla/5.0")
    try:
        res = r["chart"]["result"][0]
        q = res["indicators"]["quote"][0]
        rows = [(t, q["open"][i], q["high"][i], q["low"][i], q["close"][i], q["volume"][i] or 0) for i, t in enumerate(res["timestamp"])
                if None not in (q["open"][i], q["high"][i], q["low"][i], q["close"][i])]
        return np.array(rows, dtype=float)
    except Exception:
        return np.zeros((0, 6))


def sma(x, n):
    c = np.cumsum(np.insert(x, 0, 0.0))
    m = np.full(len(x), np.nan)
    m[n - 1:] = (c[n:] - c[:-n]) / n
    return m


def prev_max(x, n):
    from numpy.lib.stride_tricks import sliding_window_view as sw
    m = np.full(len(x), np.nan)
    if len(x) > n:
        m[n:] = sw(x, n)[:-1].max(axis=1)
    return m


def lag(x, k):
    y = np.full(len(x), np.nan)
    y[k:] = x[:-k]
    return y


# 신호: id는 서버 g_sig와 같은 식(봉 = 1시간). 전부 "오를 때 따라 사기" 계열
def specs():
    S = []
    for L in (12, 24, 48, 72, 120, 168):
        for d in (0.0, 1.0):
            S.append(("g:brk:%d:%g" % (L, d), "%d시간 고점 %s돌파" % (L, ("+%g%% " % d) if d else ""), lambda o, h, l, c, v, L=L, d=d: c > prev_max(h, L) * (1 + d / 100)))
    for k in (3, 6, 12, 24, 48):
        for th in (1.0, 2.0, 3.0, 5.0):
            S.append(("g:mom:%d:%g" % (k, th), "%d시간 사이 %g%%↑ 따라 사기" % (k, th), lambda o, h, l, c, v, k=k, th=th: c > lag(c, k) * (1 + th / 100)))
    for F in (6, 12, 24):
        for Sl in (48, 72, 120):
            S.append(("g:xma:%d:%d" % (F, Sl), "%d시간 평균이 %d시간 평균 위로 (골든 크로스)" % (F, Sl),
                      lambda o, h, l, c, v, F=F, Sl=Sl: (sma(c, F) > sma(c, Sl)) & (lag(sma(c, F), 1) <= lag(sma(c, Sl), 1))))
    for Sl in (72, 120, 240):
        for d in (0.5, 1.0, 2.0):
            S.append(("g:upd:%d:%g" % (Sl, d), "%d시간 평균 위(오르는 중) + 12시간 평균보다 %g%%↓ 눌림" % (Sl, d),
                      lambda o, h, l, c, v, Sl=Sl, d=d: (c > sma(c, Sl)) & (c < sma(c, 12) * (1 - d / 100))))
    return S


def stat(r):
    n = len(r)
    if n < 2:
        return None
    m, s = float(r.mean()), float(r.std(ddof=1))
    se = s / math.sqrt(n)
    return {"n": n, "ev": round(m, 4), "lo": round(m - 1.96 * se, 4), "hi": round(m + 1.96 * se, 4), "wr": round(float((r > 0).mean() * 100), 1)}


def run(D, fee, n_te=40, HS=HS):
    """D = {종목: 봉 배열(t,o,h,l,c,v)} → 조합별 결과"""
    S = specs()
    FE = fee + SLIP
    be = (1 + FE / 100) / (1 - FE / 100)
    sf, bf = 1 - FE / 100, 1 + FE / 100
    # 보유 시간을 봉 개수로: 시간 기준(장이 닫힌 밤·주말은 건너뜀) → 가장 긴 보유에 필요한 봉 수
    W = 1
    for k, a in D.items():
        t = a[:, 0]
        i = np.arange(WARM, max(WARM + 1, len(t) - 1))
        j = np.searchsorted(t, t[i] + max(HS) * 3600)
        W = max(W, int(np.nanmax(np.minimum(j, len(t) - 1) - i)) + 1) if len(i) else W
    W = min(W, 400)
    res, BASE = [], {}
    for sid, name, fn in [("g:any", "아무 때나 (기준선)", None)] + S:
        parts = {"tr": [], "te": []}
        tq = []
        for k, a in D.items():
            t, o, h, l, c, v = a.T
            N = len(c)
            if N < WARM + W + 50:
                continue
            last = N - W - 1
            if fn is None:
                ent = np.arange(WARM, last, 3)
            else:
                with np.errstate(invalid="ignore", divide="ignore"):
                    sig = np.nan_to_num(fn(o, h, l, c, v).astype(float), nan=0.0).astype(bool)
                prev = np.roll(sig, 1)
                prev[0] = False
                sig = sig & ~prev
                sig[:WARM] = False
                sig[last:] = False
                ent = np.where(sig)[0]
            if not len(ent):
                continue
            idx = ent[:, None] + 1 + np.arange(W)[None, :]
            e = c[ent][:, None]
            off = {H: np.clip(np.searchsorted(t, t[ent] + H * 3600) - ent - 1, 0, W - 1) for H in HS}
            win = (h[idx] / e, l[idx] / e, c[idx] / e, off)
            cut = WARM + int((last - WARM) * 0.7)
            m = ent < cut
            sel = lambda mm: (win[0][mm], win[1][mm], win[2][mm], {H: x[mm] for H, x in off.items()})
            parts["tr"].append(sel(m))
            parts["te"].append(sel(~m))
            tq.append(np.clip((ent[~m] - cut) * 3 // max(1, last - cut), 0, 2))
        if not parts["tr"]:
            continue

        def cat(P):
            if not P:
                return None
            return (np.concatenate([p[0] for p in P]), np.concatenate([p[1] for p in P]), np.concatenate([p[2] for p in P]),
                    {H: np.concatenate([p[3][H] for p in P]) for H in HS})

        def evals(Wd):
            if Wd is None or not len(Wd[2]):
                return {}
            H_, L_, C_, OF = Wd
            n = len(C_)
            big = W + 10
            ar = np.arange(n)
            tpi = {}
            for tp in TP:
                hit = H_ >= be * (1 + tp / 100)
                tpi[tp] = np.where(hit.any(1), hit.argmax(1), big)
            sli = {}
            for sl in SL:
                hit = L_ <= 1 - sl / 100
                sli[sl] = np.where(hit.any(1), hit.argmax(1), big)
            R = {}
            for H in HS:
                oh = OF[H]
                cl = (C_[ar, oh] * sf / bf - 1) * 100
                for sl in SL:
                    s_i = sli[sl]
                    r_sl = ((1 - sl / 100) * sf / bf - 1) * 100
                    for tp in TP:
                        t_i = tpi[tp]
                        r_tp = (be * (1 + tp / 100) * sf / bf - 1) * 100
                        R[(tp, sl, H)] = np.where((s_i <= oh) & (s_i <= t_i), r_sl, np.where(t_i <= oh, r_tp, cl))
            return R
        A, B = evals(cat(parts["tr"])), evals(cat(parts["te"]))
        TQ = np.concatenate(tq) if tq else None
        if fn is None:
            for key, r in A.items():
                BASE[key] = (stat(r), stat(B[key]) if key in B else None)
            continue
        for key, r in A.items():
            a = stat(r)
            if not a or a["n"] < 30:
                continue
            b = stat(B[key]) if key in B else None
            ba, bb = BASE.get(key, (None, None))
            x = {"sig": sid, "name": name, "tp": key[0], "sl": key[1], "H": key[2], "tr": a, "te": b, "base_tr": ba and ba["ev"], "base_te": bb and bb["ev"]}
            x["ex_tr"] = round(a["lo"] - (ba["ev"] if ba else 0), 4)
            x["ex_te"] = round(b["ev"] - (bb["ev"] if bb else 0), 4) if b else None
            if b and TQ is not None and len(TQ) == len(B[key]):
                x["te3"] = [round(float(B[key][TQ == j].mean()), 4) if (TQ == j).sum() >= 5 else None for j in range(3)]
            res.append(x)
    tested = len(S) * len(TP) * len(SL) * len(HS)
    # 통과 = 앞 70%: 수수료 뺀 1번 평균의 95% 아래쪽 > 0, 기준선보다 위 / 뒤 30%: n_te번 이상, 95% 아래쪽 > 0, 평균 +0.1% 넘고 기준선보다 0.1% 넘게 위, 시간순 3토막 모두 이김
    ok = [x for x in res if x["tr"]["lo"] > 0 and x["ex_tr"] > 0 and x["te"] and x["te"]["n"] >= n_te and x["te"]["lo"] > 0 and x["te"]["ev"] > 0.1
          and (x["ex_te"] or 0) > 0.1 and x.get("te3") and all(v is not None and v > 0 for v in x["te3"])]
    ok.sort(key=lambda x: -min(x["ex_tr"], x["ex_te"]))
    seen, win = set(), []
    for x in ok:
        if x["sig"] in seen:
            continue
        seen.add(x["sig"])
        win.append(x)
        if len(win) >= 20:
            break
    near = sorted([x for x in res if x["te"]], key=lambda x: -(min(x["tr"]["lo"], x["te"]["lo"])))[:10]
    return {"signals": len(S), "tested": tested, "valid": len(res), "passed": len(ok), "win": win, "near": near,
            "base": {"%g/%g/%d" % k: [v[0] and v[0]["ev"], v[1] and v[1]["ev"]] for k, v in BASE.items()}}


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "econ/sim/trend.json"
    t0 = time.time()
    o = {"mk": {}}
    try:
        old = json.load(open(out))
    except Exception:
        old = {}
    # coin·us = 1시간 봉, coind·usd = 하루 봉(며칠~두 달 들고 감 → 수수료가 움직임에 비해 작아짐)
    ctop = coin_top(int(os.environ.get("TREND_NCOIN", "30")))
    for mk in ("coin", "us", "coind", "usd"):
        t1 = time.time()
        D = {}
        daily = mk.endswith("d")
        if mk.startswith("coin"):
            for code in ctop:
                a = coin_bars(code, 5, "days") if daily else coin_bars(code, int(os.environ.get("TREND_PAGES", "12")))
                if len(a) > (400 if daily else 600):
                    D[code] = a
        else:
            for tk in US:
                a = us_bars(tk, "10y", "1d") if daily else us_bars(tk)
                if len(a) > 600:
                    D[tk] = a
                time.sleep(0.5)
        if not D:
            o["mk"][mk] = (old.get("mk") or {}).get(mk) or {"err": "자료 못 받음"}
            continue
        r = run(D, FEES[mk[:-1] if daily else mk], 30 if daily else 40, HS_D if daily else HS)
        r["tf"] = "d" if daily else "60"
        if daily:  # 신호 이름의 "시간"은 봉 개수라서 하루 봉이면 "일"
            for x in r["win"] + r["near"]:
                x["name"] = x["name"].replace("시간", "일")
        fmt = lambda s: datetime.datetime.fromtimestamp(s, datetime.timezone(datetime.timedelta(hours=9))).strftime("%Y-%m-%d %H:%M")
        r.update({"codes": list(D.keys()), "bars": int(sum(len(a) for a in D.values())), "from": fmt(min(a[0, 0] for a in D.values())),
                  "to": fmt(max(a[-1, 0] for a in D.values())), "fee": FEES[mk[:-1] if daily else mk], "slip": SLIP, "sec": round(time.time() - t1)})
        o["mk"][mk] = r
        print("%s: 종목 %d · 봉 %d · 조합 %d · 통과 %d · %d초" % (mk, len(D), r["bars"], r["tested"], r["passed"], r["sec"]))
    kst = datetime.datetime.utcnow() + datetime.timedelta(hours=9)
    o["t"] = kst.strftime("%Y-%m-%d %H:%M")
    o["sec"] = round(time.time() - t0)
    o["hist"] = (old.get("hist") or [])[-300:] + [[o["t"]] + [(o["mk"].get(m) or {}).get("passed") for m in ("coin", "us", "coind", "usd")]]
    o["how"] = ("1시간 봉·하루 봉 '오를 때 따라 사기' 신호 %d개 × 익절 %d × 손절 %d × 보유 시간 %d. 앞 70%% 기간으로 고르고 뒤 30%%로 검증, 수수료(코인 한쪽 0.05%%·미국 0.25%%)와 "
                "미끄러짐 한쪽 0.05%%를 빼고도 이기고, 같은 익절·손절·보유로 아무 때나 산 것(기준선)보다 앞·뒤 모두 나은 것만 통과. 뒤 30%%를 시간순 3토막으로 나눠 세 토막 모두 이겨야 해요."
                % (len(specs()), len(TP), len(SL), len(HS)))
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    json.dump(o, open(out, "w"), ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main()
