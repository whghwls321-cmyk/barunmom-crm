#!/usr/bin/env python3
"""🎮 대량 시뮬레이션 (12/20 대표: "수천·수만 개를 한 번에 돌려, 하나하나 검증하지 말고")
업비트 공개 1분봉(키 없음)을 거래 많은 코인 N개 × 며칠치 받아서, 신호 × 익절 × 손절 × 보유시간 조합 수만 개를
numpy로 한 번에 계산 → 앞 70%로 고르고 뒤 30%로 검증 → 둘 다 이긴 것만 econ/sim/mass.json에 저장.
서버 매매 프로그램(barunmom_trader.py)이 이 파일을 읽어 1~5등을 시뮬레이션(진짜 돈 아님)으로 바로 돌림.
사용: python3 econ/tools/mass_sim.py econ/sim/mass.json [코인 수=30] [쪽 수=15(쪽당 200분)]"""
import json, os, sys, time, math, urllib.request, urllib.parse, datetime
import numpy as np

UP = "https://api.upbit.com/v1"
FEE = 0.05  # 업비트 원화 마켓 한쪽 수수료 %
TP = [0.2, 0.3, 0.5, 0.8, 1.2, 2.0, 3.0]
SL = [0.3, 0.5, 0.8, 1.2, 2.0, 3.0]
HS = [5, 10, 15, 30, 60, 120, 240]
W = max(HS)


def get(u):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "econ-sim"}), timeout=15) as r:
                return json.load(r)
        except Exception:
            time.sleep(1 + i)
    return None


def top(n):
    mk = [x["market"] for x in (get(UP + "/market/all") or []) if x["market"].startswith("KRW-")]
    tk = []
    for i in range(0, len(mk), 100):
        tk += get(UP + "/ticker?markets=" + ",".join(mk[i:i + 100])) or []
        time.sleep(0.15)
    tk.sort(key=lambda x: -x.get("acc_trade_price_24h", 0))
    return [x["market"] for x in tk[:n]]


def bars(mk, pages):
    out, to = [], None
    for _ in range(pages):
        r = get(UP + "/candles/minutes/1?market=%s&count=200" % mk + ("&to=" + urllib.parse.quote(to) if to else ""))
        if not r:
            break
        out += r
        to = r[-1]["candle_date_time_utc"].replace("T", " ")
        if len(r) < 200:
            break
        time.sleep(0.13)
    d = {}
    for x in out:
        d[x["candle_date_time_kst"]] = (x["opening_price"], x["high_price"], x["low_price"], x["trade_price"], x["candle_acc_trade_volume"])
    k = sorted(d)
    a = np.array([d[t] for t in k], dtype=float)
    return k, a


def roll_mean(x, n):
    c = np.cumsum(np.insert(x, 0, 0.0))
    m = np.full(len(x), np.nan)
    m[n - 1:] = (c[n:] - c[:-n]) / n
    return m


def roll_max(x, n):  # 앞 n개(자기 제외) 최대
    from numpy.lib.stride_tricks import sliding_window_view as sw
    m = np.full(len(x), np.nan)
    if len(x) > n:
        m[n:] = sw(x, n)[:-1].max(axis=1)
    return m


def roll_min(x, n):
    from numpy.lib.stride_tricks import sliding_window_view as sw
    m = np.full(len(x), np.nan)
    if len(x) > n:
        m[n:] = sw(x, n)[:-1].min(axis=1)
    return m


def rsi(c, n=14):
    d = np.diff(c, prepend=c[0])
    g, l = np.where(d > 0, d, 0.0), np.where(d < 0, -d, 0.0)
    ag, al = roll_mean(g, n), roll_mean(l, n)
    return 100 - 100 / (1 + ag / np.where(al == 0, 1e-12, al))


# 신호 목록: (id, 이름, 함수(o,h,l,c,v) -> bool 배열). id 형식은 서버 m_sig의 "g:" 규칙과 같음
def specs():
    S = []
    for L in (5, 10, 20, 30, 60, 120):
        for d in (0.2, 0.3, 0.5, 0.8, 1.0, 1.5, 2.0, 3.0):
            S.append(("g:mr:%d:%g" % (L, d), "%d분 평균보다 %g%%↓ (되돌림)" % (L, d), lambda o, h, l, c, v, L=L, d=d: c < roll_mean(c, L) * (1 - d / 100)))
        for d in (0.0, 0.2, 0.5):
            S.append(("g:brk:%d:%g" % (L, d), "%d분 고점 %s돌파" % (L, ("+%g%% " % d) if d else ""), lambda o, h, l, c, v, L=L, d=d: c > roll_max(h, L) * (1 + d / 100)))
        S.append(("g:dip:%d" % L, "%d분 저점 찍고 양봉" % L, lambda o, h, l, c, v, L=L: (l <= roll_min(l, L)) & (c > o)))
    for k in (1, 3, 5, 10, 30):
        for th in (0.3, 0.5, 1.0, 2.0):
            S.append(("g:mom:%d:%g" % (k, th), "%d분 사이 %g%%↑ (추세 타기)" % (k, th), lambda o, h, l, c, v, k=k, th=th: c > np.roll(c, k) * (1 + th / 100)))
            S.append(("g:fall:%d:%g" % (k, th), "%d분 사이 %g%%↓ (급락 줍기)" % (k, th), lambda o, h, l, c, v, k=k, th=th: c < np.roll(c, k) * (1 - th / 100)))
    for th in (15, 20, 25, 30):
        S.append(("g:rsi:%d" % th, "RSI(상대 강도 지수, 1분 14개) %d 아래" % th, lambda o, h, l, c, v, th=th: rsi(c) < th))
    for x in (2, 3, 5):
        S.append(("g:vsp:%d" % x, "거래량 %d배 + 양봉" % x, lambda o, h, l, c, v, x=x: (v > roll_mean(np.roll(v, 1), 20) * x) & (c > o)))
        S.append(("g:vsd:%d" % x, "거래량 %d배 + 음봉 (투매 줍기)" % x, lambda o, h, l, c, v, x=x: (v > roll_mean(np.roll(v, 1), 20) * x) & (c < o)))
    return S


def stat(r):
    n = len(r)
    if n < 2:
        return None
    m, s = float(r.mean()), float(r.std(ddof=1))
    se = s / math.sqrt(n)
    return {"n": n, "ev": round(m, 4), "lo": round(m - 1.96 * se, 4), "hi": round(m + 1.96 * se, 4), "wr": round(float((r > 0).mean() * 100), 1)}


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "econ/sim/mass.json"
    ncoin = int(sys.argv[2]) if len(sys.argv) > 2 else 30
    pages = int(sys.argv[3]) if len(sys.argv) > 3 else 15
    t0 = time.time()
    codes = top(ncoin)
    D = {}
    for mk in codes:
        k, a = bars(mk, pages)
        if len(a) > 600:
            D[mk] = (k, a)
    if not D:
        print("자료 없음")
        return
    S = specs()
    be = (1 + FEE / 100) / (1 - FEE / 100)
    res = []
    for sid, name, fn in S:
        tr, te = [], []  # 코인별 진입 창(window)을 모음
        for mk, (k, a) in D.items():
            o, h, l, c, v = a.T
            with np.errstate(invalid="ignore", divide="ignore"):
                sig = fn(o, h, l, c, v)
            sig = np.nan_to_num(sig.astype(float), nan=0.0).astype(bool)
            sig[:130] = False
            sig[len(c) - W - 1:] = False
            ent = np.where(sig & ~np.roll(sig, 1))[0]  # 신호가 새로 켜진 봉만 (같은 신호 연속 중복 빼기)
            if not len(ent):
                continue
            idx = ent[:, None] + 1 + np.arange(W)[None, :]
            e = c[ent][:, None]
            win = (h[idx] / e, l[idx] / e, c[idx] / e)
            cut = int(len(c) * 0.7)
            m = ent < cut
            tr.append(tuple(x[m] for x in win))
            te.append(tuple(x[~m] for x in win))
        if not tr:
            continue
        TRw = [np.concatenate([w[j] for w in tr]) for j in range(3)]
        TEw = [np.concatenate([w[j] for w in te]) for j in range(3)] if te else None

        def evals(Wd):
            H_, L_, C_ = Wd
            n = len(C_)
            if n == 0:
                return {}
            big = W + 10
            tpi = {}
            for tp in TP:
                hit = H_ >= be * (1 + tp / 100)
                tpi[tp] = np.where(hit.any(1), hit.argmax(1), big)
            sli = {}
            for sl in SL:
                hit = L_ <= 1 - sl / 100
                sli[sl] = np.where(hit.any(1), hit.argmax(1), big)
            R = {}
            sf = 1 - FEE / 100
            bf = 1 + FEE / 100
            for H in HS:
                cl = (C_[:, H - 1] * sf / bf - 1) * 100
                for sl in SL:
                    s_i = sli[sl]
                    r_sl = ((1 - sl / 100) * sf / bf - 1) * 100
                    for tp in TP:
                        t_i = tpi[tp]
                        r_tp = (be * (1 + tp / 100) * sf / bf - 1) * 100
                        r = np.where((s_i < H) & (s_i <= t_i), r_sl, np.where(t_i < H, r_tp, cl))
                        R[(tp, sl, H)] = r
            return R
        A, B = evals(TRw), (evals(TEw) if TEw else {})
        for key, r in A.items():
            a = stat(r)
            if not a or a["n"] < 30:
                continue
            b = stat(B[key]) if key in B else None
            res.append({"sig": sid, "name": name, "tp": key[0], "sl": key[1], "H": key[2], "tr": a, "te": b})
    tested = len(S) * len(TP) * len(SL) * len(HS)
    ok = [x for x in res if x["tr"]["lo"] > 0 and x["te"] and x["te"]["n"] >= 20 and x["te"]["ev"] > 0.03]
    ok.sort(key=lambda x: -min(x["tr"]["lo"], x["te"]["ev"]))
    best = sorted(res, key=lambda x: -x["tr"]["ev"])[:20]
    # 같은 신호에서 1개씩만 (비슷한 것 여러 개 대신 서로 다른 규칙)
    seen, win = set(), []
    for x in ok:
        if x["sig"] in seen:
            continue
        seen.add(x["sig"])
        win.append(x)
        if len(win) >= 30:
            break
    old = {}
    try:
        old = json.load(open(out))
    except Exception:
        pass
    kst = datetime.datetime.utcnow() + datetime.timedelta(hours=9)
    hist = (old.get("hist") or [])[-500:] + [[kst.strftime("%Y-%m-%d %H:%M"), tested, len(ok)]]
    nb = sum(len(a) for k, a in D.values())
    o = {"t": kst.strftime("%Y-%m-%d %H:%M"), "sec": round(time.time() - t0), "codes": list(D.keys()), "bars": nb,
         "from": min(k[0] for k, a in D.values()), "to": max(k[-1] for k, a in D.values()),
         "signals": len(S), "tested": tested, "valid": len(res), "passed": len(ok), "total": (old.get("total") or 0) + tested,
         "fee_rt": FEE * 2, "win": win, "best_train": best, "hist": hist,
         "how": "신호 %d개 × 익절 %d × 손절 %d × 보유 %d = %d개 조합을 한 번에. 앞 70%% 기간으로 고르고(95%% 아래쪽 > 0) 뒤 30%%로 검증(평균 +0.03%% 넘게, 20번 이상)한 것만 통과." % (len(S), len(TP), len(SL), len(HS), tested)}
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    json.dump(o, open(out, "w"), ensure_ascii=False, separators=(",", ":"))
    print("조합 %d개 · 유효 %d · 통과 %d · %d초 · 봉 %d" % (tested, len(res), len(ok), o["sec"], nb))


if __name__ == "__main__":
    main()
